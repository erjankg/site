// «Сравнение» до / после для одного чемпиона, предмета или руны — по патчноутам (patches/<патч>/notes.json).
// Ищем патчи, где эта штука менялась (от новых к старым), по умолчанию открыт её последний патч изменений:
// так каждого можно сравнить «до → после», даже если в последнем патче его не трогали.
// Чемпион: вкладки P · Q · W · E · R и «Статы»; в каждой — описание умения и строки «было → стало» с разницей.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { dirOf } from "@/lib/patchHistory";
import { DirIcon, type ChangeDir } from "@/components/PatchLine";
import { championDetails } from "@/data/championDetails";
import { loadNotes, loadPatches, useLoad, type NoteRow, type PatchNoteRef } from "./patchLive";
import { useSpellTexts } from "./spellTexts";
import { useLang } from "@/i18n";
import { ABILITY_ICONS } from "@/data/abilityIcons";
import { fmtDateISO } from "@/i18n";
import { useNew } from "@/look/look";
import { Chev, patchTiles, PickSheet } from "@/look/parts";
import { resolveImg } from "@/lib/resolveImg";

// Иконка умения; если картинки нет (у Tencent у пары чемпионов битые ссылки) — буква P/Q/W/E/R.
function SkillImg({ src, letter }: { src?: string; letter: string }) {
  const [bad, setBad] = useState(false);
  const url = src ? resolveImg(src) : "";
  if (!url || url === "data:," || bad) return <span className="truncate">{letter}</span>;
  return <img src={url} alt={letter} width={26} height={26} onError={() => setBad(true)} className="size-[26px] shrink-0 rounded-md object-cover" />;
}

export type ChangeKind = "champion" | "item" | "rune";
type Found = { patch: string; date: string; rows: NoteRow[] };

const BATCH = 8; // сколько патчноутов грузим за раз
const WANT = 6; // сколько патчей с изменениями ищем за один заход
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9а-яё]/g, "");
// расстояние Левенштейна (сколько букв поменять, чтобы слова совпали)
function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return d[b.length];
}
const detailsByNorm = new Map(Object.entries(championDetails).map(([k, v]) => [norm(k), { key: k, v }]));

// ── разница «было → стало»: по первой группе чисел («57/90/123» → «60/95/130» = «+3/+5/+7») ──
const GROUP_RE = /-?\d+(?:[.,]\d+)?(?:\s*\/\s*-?\d+(?:[.,]\d+)?)*/;
const nums = (s: string) => s.match(GROUP_RE)?.[0].split("/").map((x) => parseFloat(x.trim().replace(",", "."))) ?? null;
const fmt = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return (r > 0 ? "+" : r < 0 ? "−" : "±") + String(Math.abs(r)).replace(".", ",");
};
function delta(before: string, after: string): string | null {
  const a = nums(before);
  const b = nums(after);
  if (!a || !b) return null;
  if (a.length === b.length) {
    if (a.every((x, i) => x === b[i])) return null; // числа те же (поменялось что-то другое) — разницу не пишем
    return a.map((x, i) => fmt(b[i] - x)).join("/");
  }
  if (a.length === 1 || b.length === 1) return null;
  return null;
}
// Подпись строки по-русски: часть lineRu до двоеточия (иначе английский label)
const labelOf = (r: NoteRow, ru: boolean) => {
  const ln = ru ? r.lineRu ?? r.line : r.line;
  const i = ln.indexOf(":");
  return i > 0 && i < 80 ? ln.slice(0, i) : r.label ?? "";
};
const sideOf = (r: NoteRow, ru: boolean, which: "before" | "after") => {
  const ln = ru ? r.lineRu ?? r.line : r.line;
  const i = ln.indexOf(":");
  const body = i > 0 ? ln.slice(i + 1) : ln;
  const parts = body.split("→");
  if (parts.length === 2) return parts[which === "before" ? 0 : 1].trim();
  return (which === "before" ? r.before : r.after) ?? "";
};

function useChangeSearch(kind: ChangeKind, id: string, nameEn: string) {
  const patches = useLoad("patches", loadPatches);
  const refs = useMemo<PatchNoteRef[]>(() => {
    const all = [...(patches.data?.notes ?? [])].reverse(); // новые → старые
    return all.filter((r) => !r.counts || (r.counts[kind] ?? 0) > 0);
  }, [patches.data, kind]);
  const [found, setFound] = useState<Found[]>([]);
  const [pos, setPos] = useState(0); // сколько патчноутов уже просмотрено
  const [busy, setBusy] = useState(false);
  const [goal, setGoal] = useState(WANT);

  // новая цель — начинаем заново
  useEffect(() => {
    setFound([]);
    setPos(0);
    setGoal(WANT);
  }, [kind, id, nameEn]);

  // Один заход поиска: идём пачками от новых патчей к старым, пока не найдём goal штук или не кончатся патчи.
  useEffect(() => {
    if (!refs.length) return;
    let alive = true;
    (async () => {
      let p = 0;
      const acc: Found[] = [];
      setBusy(true);
      while (alive && p < refs.length && acc.length < goal) {
        const batch = refs.slice(p, p + BATCH);
        const files = await Promise.all(batch.map((r) => loadNotes(r.patch).catch(() => null)));
        if (!alive) return;
        files.forEach((f, k) => {
          if (!f) return;
          const rows = f.rows.filter((r) => r.kind === kind && (r.id === id || (!!nameEn && norm(r.name) === norm(nameEn))));
          if (rows.length) acc.push({ patch: batch[k].patch, date: batch[k].date, rows });
        });
        p += batch.length;
        setFound([...acc]);
        setPos(p);
      }
      if (alive) setBusy(false);
    })();
    return () => {
      alive = false;
    };
  }, [refs, goal, kind, id, nameEn]);

  const done = refs.length > 0 && pos >= refs.length;
  return { found, busy: busy || patches.loading, done, more: () => setGoal((g) => g + WANT) };
}

export function ChangeHistory({ kind, id, nameEn }: { kind: ChangeKind; id: string; nameEn: string }) {
  const lang = useLang();
  const nw = useNew();
  const [all, setAll] = useState(false); // новый вид: окно «Все патчи» вместо системного списка
  const ru = lang === "ru";
  const { found, busy, done, more } = useChangeSearch(kind, id, nameEn);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => setSel(null), [kind, id]);
  const cur = found.find((f) => f.patch === sel) ?? found[0];
  // Сколько кнопок патчей влезает — по ширине самого ряда (не экрана), остальное в «Ранее».
  const rowRef = useRef<HTMLDivElement>(null);
  const [fitN, setFitN] = useState(3);
  useLayoutEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const upd = () => setFitN(Math.max(2, Math.min(8, Math.floor((el.clientWidth - 84) / 92))));
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const curIdx = cur ? found.indexOf(cur) : 0;
  const shown = (i: number) => (curIdx < fitN ? i < fitN : i < fitN - 1 || i === curIdx);

  return (
    <div className="flex flex-col gap-3">
      {/* Патчи, где менялось: последние — кнопками (сколько влезет), остальные — в шторке «Ранее» */}
      <div ref={rowRef} data-tray="patches" className="flex items-stretch gap-1.5">
        {found.map((f, i) => (
          <button
            key={f.patch}
            type="button"
            onClick={() => setSel(f.patch)}
            className={cn(
              "press h-11 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1.5 leading-tight sm:max-w-[7.5rem] sm:px-3.5",
              shown(i) ? "flex" : "hidden",
              f === cur ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            <span className="text-sm font-semibold">{f.patch}</span>
            <span className="text-xs opacity-70">{nw ? fmtDateISO(f.date) : f.date}</span>
          </button>
        ))}
        {nw && (found.length > fitN || !done) && (
          <button type="button" onClick={() => setAll(true)} aria-haspopup="dialog" className="press glass-ctl flex shrink-0 items-center justify-center gap-0.5 rounded-lg px-2.5 text-[13px] font-semibold text-txt-2">
            Ранее
            <Chev />
          </button>
        )}
        {all && (
          <PickSheet
            title="Когда менялось"
            list={patchTiles(found)}
            value={cur?.patch ?? ""}
            onPick={setSel}
            onClose={() => setAll(false)}
            more={
              done ? undefined : (
                <button type="button" disabled={busy} onClick={more} className="press glass-ctl h-11 rounded-md text-sm font-semibold text-txt disabled:opacity-50">
                  {busy ? "Ищу…" : "Искать в более старых патчах"}
                </button>
              )
            }
          />
        )}
        {!nw && (found.length > fitN || !done) && (
          <label className="glass-ctl relative flex h-11 shrink-0 items-center rounded-lg px-2.5 text-xs font-semibold text-txt-2">
            <span className="pointer-events-none">Ранее ▾</span>
            <select
              aria-label="Ранние изменения"
              value={cur?.patch ?? ""}
              onChange={(e) => (e.target.value === "__more" ? more() : setSel(e.target.value))}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              {found.map((f) => (
                <option key={f.patch} value={f.patch}>
                  {f.patch} · {f.date}
                </option>
              ))}
              {!done && <option value="__more">{busy ? "Ищу…" : "Искать в более старых патчах"}</option>}
            </select>
          </label>
        )}
      </div>

      {!cur ? (
        <p className="glass-inset rounded-md px-3 py-3 text-sm text-txt-2">
          {busy || !done ? "Ищу, в каких патчах это меняли…" : "В патчноутах изменений не нашлось."}
        </p>
      ) : (
        <>
          <p className="px-1 text-xs text-txt-3">
            Слева — как было до {cur.patch}, справа — как стало в {cur.patch}.
          </p>
          {kind === "champion" ? (
            <ChampionChanges heroId={id} nameEn={nameEn} rows={cur.rows} ru={ru} />
          ) : (
            <Rows rows={cur.rows} ru={ru} />
          )}
        </>
      )}
    </div>
  );
}

// ── чемпион: вкладки умений ──
const SLOTS = ["passive", "q", "w", "e", "r"] as const;
const SLOT_KEY: Record<string, string> = { passive: "P", q: "Q", w: "W", e: "E", r: "R", stats: "Статы", other: "Прочее" };

function ChampionChanges({ heroId, nameEn, rows, ru }: { heroId: string; nameEn: string; rows: NoteRow[]; ru: boolean }) {
  const texts = useSpellTexts(heroId);
  const det = detailsByNorm.get(norm(nameEn));
  const abil = (det?.v.abilities ?? []) as { slot: string; nameEn?: string; nameRu?: string }[];
  const slotOfPart = (part?: string, partRu?: string): string => {
    if (!part) return "other";
    const p = norm(part);
    if (p.includes("basestat") || p.includes("stats")) return "stats";
    // названия в патчноутах пишут по-разному (Judgement / Judgment) — сравниваем с допуском в 2 буквы, и по-русски тоже
    const close = (x?: string) => !!x && (norm(x) === p || p.includes(norm(x)) || norm(x).includes(p) || lev(norm(x), p) <= 2);
    const pr = norm(partRu ?? "");
    const a = abil.find((x) => close(x.nameEn)) ?? abil.find((x) => !!pr && !!x.nameRu && norm(x.nameRu) === pr);
    return a?.slot ?? "other";
  };
  const bySlot = new Map<string, NoteRow[]>();
  rows.forEach((r) => {
    const s = slotOfPart(r.part, r.partRu);
    bySlot.set(s, [...(bySlot.get(s) ?? []), r]);
  });
  const tabs = ["stats", ...SLOTS, ...(bySlot.has("other") ? ["other"] : [])];
  const firstChanged = tabs.find((t) => bySlot.has(t)) ?? "q";
  const [tab, setTab] = useState<string>(firstChanged);
  useEffect(() => setTab(firstChanged), [firstChanged, rows]);
  const nameOf = (sl: string) => {
    const a = abil.find((x) => x.slot === sl);
    return (ru ? a?.nameRu : a?.nameEn) || a?.nameEn || a?.nameRu;
  };
  const tx = texts?.[tab];
  const list = bySlot.get(tab) ?? [];

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Умения" data-tray="skills" data-word={tabs[0] === "stats" ? "" : undefined} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            title={nameOf(t) ?? SLOT_KEY[t]}
            onClick={() => setTab(t)}
            className={cn(
              "press relative flex h-10 min-w-0 items-center justify-center rounded-md px-1.5 text-sm font-bold sm:px-3",
              tab === t ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            {t === "stats" || t === "other" ? (
              <span className="truncate">{t === "stats" ? (ru ? "Статы" : "Stats") : SLOT_KEY[t]}</span>
            ) : (
              <SkillImg src={det ? ABILITY_ICONS[`${det.key}_${t}`] : undefined} letter={SLOT_KEY[t]} />
            )}
            {t !== "stats" && t !== "other" && nameOf(t) && <span className="ml-1.5 hidden min-w-0 truncate text-xs font-semibold lg:inline">{nameOf(t)}</span>}
            {bySlot.has(t) && <span className="absolute right-1 top-1 size-1.5 rounded-full bg-gold" aria-label="есть изменения" />}
          </button>
        ))}
      </div>
      {tab !== "stats" && tab !== "other" && (tx?.ru || tx?.en) && (
        <div className="glass-inset rounded-lg px-3 py-2.5">
          <p className="text-sm font-semibold">
            <span className="text-txt-3">{SLOT_KEY[tab]}</span>
            {nameOf(tab) ? ` · ${nameOf(tab)}` : ""}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-txt-2">{ru ? tx.ru ?? tx.en : tx.en ?? tx.ru}</p>
          <p className="mt-1 text-xs text-txt-3">Описание — как сейчас в игре.</p>
        </div>
      )}
      {list.length ? <Rows rows={list} ru={ru} /> : <p className="px-1 text-sm text-txt-3">В этом патче не менялось.</p>}
    </div>
  );
}

// ── строки «было → стало» ──
// «Рецепт» (из чего собирается) в изменениях не показываем — по просьбе владельца
const isRecipe = (r: NoteRow) => /build path|recipe|рецепт/i.test(`${r.label ?? ""} ${r.line} ${r.lineRu ?? ""}`.slice(0, 40));
function Rows({ rows, ru }: { rows: NoteRow[]; ru: boolean }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {rows.filter((r) => !isRecipe(r)).map((r, i) => {
        const ln = ru ? r.lineRu ?? r.line : r.line;
        const hasArrow = ln.includes("→") || (r.before != null && r.after != null);
        if (!hasArrow)
          return (
            <li key={i} className="glass-inset rounded-md px-3 py-2 text-sm text-txt-2">
              {r.part && <span className="mr-1 text-txt-3">{ru ? r.partRu ?? r.part : r.part}:</span>}
              {ln}
            </li>
          );
        const label = labelOf(r, ru);
        const b = sideOf(r, ru, "before");
        const a = sideOf(r, ru, "after");
        const dir: ChangeDir = dirOf(`${labelOf(r, true)} ${r.label ?? ""}`, r.before ?? b, r.after ?? a);
        const d = delta(r.before ?? b, r.after ?? a);
        return (
          <li key={i} className="glass-inset grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-md px-3 py-2">
            <span className="min-w-0 text-sm font-semibold">{label}</span>
            <span className={cn("tnum text-right text-sm font-bold", dir === "up" ? "text-good" : dir === "down" ? "text-bad" : "text-txt-2")}>
              {d ?? ""}
            </span>
            <span className="col-span-2 flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
              <span className="tnum text-txt-3">{b}</span>
              <DirIcon dir={dir} />
              <span className="tnum font-semibold text-txt">{a}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
