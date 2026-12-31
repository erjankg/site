// Вкладка «Аудит» в макете: что было криво, как стало, что решает Эржан. На сайт не попадает (см. look.ts).
// Снимки «было / стало» лежат рядом с макетом (scripts/mockup/audit → папка audit/), в сборку сайта их нет.
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { BackgroundArt } from "@/app/BackgroundArt";
import { useMediaQuery } from "@/app/useRailMode";
import { setLookTab } from "./look";
import { ChampArt } from "./parts";

type Pair = { k: string; w: number; h: number; t: string; d: string; go: string; then?: string[] };
const PAIRS: Pair[] = [
  { k: "glass", w: 624, h: 688, t: "Стекло", d: "Было чёрное на чёрном. Теперь сквозь него виден фон, свет идёт по верхнему краю, а фильтры утоплены.", go: "winrate" },
  { k: "names", w: 624, h: 688, t: "Матчапы чемпа", d: "От имени оставалось 1–3 буквы. Теперь имя целиком, винрейт цветом, вкладки в один ряд.", go: "winrate", then: ["Винрейт:"] },
  { k: "draft", w: 624, h: 1350, t: "Драфт на телефоне", d: "Страница ездила, совет ИИ и разбор были далеко внизу. Теперь всё на одном экране: чемпионы, совет, разбор — вкладками.", go: "draft-cap" },
  { k: "roles", w: 624, h: 470, t: "Фильтр ролей", d: "На пяти страницах он был разный. Теперь везде один.", go: "stats" },
  { k: "items", w: 624, h: 688, t: "Предметы", d: "Названия рвались на слоги, цены стояли вразнобой. Теперь слова целые, цены в линию.", go: "items" },
  { k: "hero", w: 624, h: 528, t: "Страница чемпа", d: "Вместо двух блоков — одна шапка: арт, тир, винрейт, пик, бан и место.", go: "hero-10001" },
  { k: "picker", w: 624, h: 896, t: "Выбор чемпиона", d: "Добавил поиск. Окно закрывается свайпом вниз и кнопкой «Назад» на телефоне.", go: "winrate", then: ["Винрейт:", "Сменить чемпиона"] },
  { k: "tiers", w: 624, h: 768, t: "Тир-лист", d: "Справа была дыра. Теперь пять чемпов в ряд, а в «Своём» все имена целиком.", go: "tiers" },
  { k: "stats", w: 576, h: 640, t: "Статы на узком телефоне", d: "На экране 360 обрезались 27 имён. Теперь все целиком, а у иконок есть подписи.", go: "stats" },
  { k: "modes", w: 624, h: 1120, t: "Режимы драфта", d: "Третий режим не влезал на экран. Теперь видно все три, нажимается вся карточка.", go: "draft" },
];

const SMALL: [string, string][] = [
  ["Цифры", "Везде запятая и ровные знаки: 53,40%, а было 53,4% и 51.7%"],
  ["Слова", "«Пик» и «Бан» вместо PR и BR, «Патч» вместо Patch"],
  ["Даты", "Все в одном виде: 09.12.2026"],
  ["Патчи и темы карты", "Выбираются в нашем окне, а не в системном списке"],
  ["Поиск в драфте", "Находит чемпа с любой линии, а не только с выбранной"],
  ["Язык сайта", "Можно сменить с телефона: Настройки"],
  ["Оценка ИИ", "В сумме всегда 100%, а бывало 49 и 52"],
  ["Оценка хода", "Число 0–100 всплывает на стекле и читается поверх иконок"],
  ["Английский", "Имена и предметы больше не режутся"],
  ["Свой тир-лист", "Пустые ряды ниже, есть подсказка «зажми и потяни»"],
  ["Профиль", "Поля соцсетей не вылезают за край на узком телефоне"],
  ["Планшет", "«Мета» и «Свой» больше не слипаются"],
  ["ПК", "Имена и предметы целиком, колонки драфта стоят вровень"],
];

const ASK = [
  "Новый вид целиком: берём или оставляем как сейчас.",
  "Арт чемпа в его шапке и на карточках драфта.",
  "Цвет винрейта: выше 50,5 зелёный, ниже 49,5 красный.",
  "На ПК выбранный пункт меню белый, как на телефоне.",
  "Кружок со стрелкой на твоих чемпах в драфте: нажал — выбрал линию.",
  "Короткие тексты на карточках драфта и новые слова: «Советы ИИ», «Против кого», «С кем», «Темы».",
];

const LATER = [
  "Перевод сайта готов наполовину: на английском меню и часть вкладок остаются русскими.",
  "Страница чемпа и «Винрейт: чемп» показывают почти одно и то же. Можно оставить одну.",
  "В истории карты часть названий на английском, например Bounty System. Это данные, их правит Claude Code.",
  "На живом телефоне я не смотрел, только на компьютере в размере телефона. Если у тебя где-то криво — напиши страницу.",
];

/** Открыть страницу в новом виде и, если надо, нажать там нужную вкладку. */
function openPage(p: Pair) {
  setLookTab("new");
  window.location.hash = p.go;
  window.scrollTo(0, 0);
  const steps = [...(p.then ?? [])];
  let n = 0;
  const id = window.setInterval(() => {
    if (!steps.length || ++n > 60) return window.clearInterval(id);
    const el = [...document.querySelectorAll<HTMLElement>("button")].find((b) => b.offsetParent && (b.textContent?.trim().startsWith(steps[0]) || b.getAttribute("aria-label") === steps[0]));
    if (el) {
      steps.shift();
      el.click();
    }
  }, 120);
}

export function AuditPage() {
  const [now, setNow] = useState(true); // на снимках: «Было» / «Стало» — одно на все карточки
  const wide = useMediaQuery("(min-width: 900px)");
  const card = (p: Pair) => (
    <article key={p.k} className="surface au-card">
      <button type="button" className="au-pic" style={{ aspectRatio: `${p.w} / ${Math.min(p.h, 900)}` }} onClick={() => setNow((v) => !v)} aria-label={`${p.t}: ${now ? "было" : "стало"}. Нажми, чтобы сменить`}>
        <img src={`audit/${p.k}-a.webp`} width={p.w} height={p.h} alt="" loading="lazy" decoding="async" data-on={now || undefined} />
        <img src={`audit/${p.k}-b.webp`} width={p.w} height={p.h} alt="" loading="lazy" decoding="async" data-on={!now || undefined} />
      </button>
      <div className="au-text">
        <div className="min-w-0">
          <h3>
            {p.t} <small data-now={now || undefined}>{now ? "было" : "стало"}</small>
          </h3>
          <p>{p.d}</p>
        </div>
        <button type="button" onClick={() => openPage(p)} aria-label={`Открыть: ${p.t}`} title="Открыть страницу" className="press glass-ctl au-go">
          <ArrowRight className="size-5" />
        </button>
      </div>
    </article>
  );
  return (
    <>
      <BackgroundArt />
      <main className="au">
        <header>
          <h1>Аудит</h1>
          <p>Прошёл страницы и окна на телефоне, планшете и ПК. Сайт не менялся: всё новое — только во вкладке «Новый вид».</p>
        </header>

        <dl className="nw-tiles au-nums">
          <Num label="Обрезано слов" from={395} to={0} />
          <Num label="Бледных слов" from={30} to={6} />
          <Num label="Слоёв размытия" from={68} to={60} />
        </dl>
        <p className="au-note">Считал на телефоне шириной 390. На узком, 360, обрезанных слов было 449, стало 0; на ПК было 234, стало 0. Бледные — те, что плохо видно на фоне. Чем меньше слоёв размытия, тем легче телефону.</p>

        <h2>Было и стало</h2>
        {wide ? (
          <div className="au-cols">
            <div>{PAIRS.filter((_, i) => i % 2 === 0).map(card)}</div>
            <div>{PAIRS.filter((_, i) => i % 2 === 1).map(card)}</div>
          </div>
        ) : (
          <div className="au-list">{PAIRS.map(card)}</div>
        )}

        <h2>Стекло теперь разное</h2>
        <div className="au-glass">
          <Glass className="surface" t="Плита" d="таблицы и списки" />
          <Glass className="surface" t="Витрина" d="шапка чемпа, режимы драфта" art />
          <Glass className="surface" team="blue" t="Цветное" d="команды в драфте" />
          <Glass className="surface" float t="Плавающее" d="меню и кнопка хода" />
          <Glass className="au-tray" t="Лоток" d="фильтры и вкладки, утоплен" />
          <Glass className="au-win" t="Окно" d="выбор чемпа, патчи" />
        </div>

        <h2>Ещё поправил</h2>
        <dl className="surface au-rows">
          {SMALL.map(([a, b]) => (
            <div key={a}>
              <dt>{a}</dt>
              <dd>{b}</dd>
            </div>
          ))}
        </dl>

        <h2>Решаешь ты</h2>
        <ol className="surface au-ask">
          {ASK.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="au-note">Напиши «берём» или номера, которые убрать.</p>

        <h2>Не трогал</h2>
        <ul className="surface au-rows au-later">
          {LATER.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </main>

      <div role="radiogroup" aria-label="Снимки" className="au-flip">
        <button type="button" role="radio" aria-checked={now} onClick={() => setNow(true)}>
          Было
        </button>
        <button type="button" role="radio" aria-checked={!now} onClick={() => setNow(false)}>
          Стало
        </button>
      </div>
    </>
  );
}

function Num({ label, from, to }: { label: string; from: number; to: number }) {
  return (
    <div className="nw-tile">
      <dt>{label}</dt>
      <dd>
        <span className="au-from">{from}</span> <ArrowRight aria-label="стало" className="inline size-3.5 opacity-60" /> {to}
      </dd>
    </div>
  );
}

function Glass({ className, t, d, art, team, float }: { className: string; t: string; d: string; art?: boolean; team?: string; float?: boolean }) {
  return (
    <div className={cn("au-kind", className)} data-team={team} data-float={float ? "" : undefined}>
      {art && <ChampArt id="Garen" />}
      <b>{t}</b>
      <span>{d}</span>
    </div>
  );
}
