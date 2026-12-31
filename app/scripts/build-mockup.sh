#!/usr/bin/env bash
# Собирает МАКЕТ сайта (тот, что в артефакте «PRO-WILDRIFT: сайт») в одну папку — для Claude Design на любом аккаунте.
# Запуск из папки app/:   bash scripts/build-mockup.sh [папка]     (по умолчанию ../mockup-dist)
# Что делает:
#   1) сборка одним index.html в демо-режиме (VITE_LOCAL_IMG=1: лобби/профиль/игроки — на демо-данных, «демо — без сервера»);
#   2) кладёт рядом картинки (public, public-img → img-pack.json) и данные с веток data-hero-tech и data-patches;
#   3) ставит заголовок «PRO-WILDRIFT: сайт» и подключает comment-width.js (подпись ширины экрана у комментариев).
# Потом всю папку публикуют артефактом (publish_files, файлы как есть: index.html, img-pack.json, *.json, папки).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(realpath -m "${1:-../mockup-dist}")"
TMP="$(mktemp -d)"
git fetch -q origin "+refs/heads/data-hero-tech:refs/remotes/origin/data-hero-tech" "+refs/heads/data-patches:refs/remotes/origin/data-patches"
VITE_LOCAL_IMG=1 npx vite build --mode single --outDir "$TMP" >/dev/null
rm -rf "$OUT" && mkdir -p "$OUT"
cp -r "$TMP"/. "$OUT"/
mkdir -p "$OUT/img" && cp -r public-img/img/. "$OUT/img/"
node scripts/pack-images.mjs "$OUT" img ic >/dev/null
ROOT="$(git rev-parse --show-toplevel)"
for b in data-hero-tech data-patches; do git -C "$ROOT" archive "origin/$b" | tar -x -C "$OUT"; done
rm -f "$OUT/README.md" "$OUT/DATA-BRIEF.md"
cp scripts/mockup/comment-width.js "$OUT/comment-width.js"
[ -d scripts/mockup/audit ] && cp -r scripts/mockup/audit "$OUT/audit"   # снимки «было / стало» для вкладки «Аудит» (только макет)
python3 - "$OUT/index.html" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
s = re.sub(r"<title>.*?</title>", "<title>PRO-WILDRIFT: сайт</title>", s, count=1, flags=re.S)
if "comment-width.js" not in s:
    s = s.replace("</body>", '<script src="comment-width.js"></script>\n</body>', 1)
open(p, "w", encoding="utf-8").write(s)
PY
rm -rf "$TMP"
echo "Макет собран: $OUT ($(du -sh "$OUT" | cut -f1))"
