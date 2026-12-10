import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Check, Plus, Search as SearchIcon, Share2, SlidersHorizontal, Trash2, Inbox } from "lucide-react";
import splash from "@/styles/splash-thresh.jpg";
import { CHAMPIONS, ROLES, type Role } from "@/data/champions";
import { wrRows, statSeries, WR_SNAPSHOT_LABEL } from "@/data/wrStats";
import { Button } from "@/components/ui/button";
import { SearchField, Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Chip } from "@/components/ui/chip";
import { Switch } from "@/components/ui/switch";
import { LevelSlider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Panel } from "@/components/ui/panel";
import { Delta, Kpi, RoleTag, Sparkline, TierBadge, WinRate } from "@/components/ui/data";
import { ChampAvatar, ChampTile, PickSlotView, type TileState } from "@/components/ui/champ";
import { Rail } from "@/components/ui/rail";
import { EmptyState, Kbd, Skeleton, Spinner } from "@/components/ui/feedback";
import { RoleIcon } from "@/components/RoleIcon";
import { STATS, StatIcon, StatLine } from "@/components/ui/stat";
import { WinRateTable } from "./WinRateTable";
import { cn } from "@/lib/utils";

type Material = "graphite" | "glass-dark" | "glass-light";
type Press = "edges" | "still" | "nudge";
type Accent = "white" | "sand";

function useStored<T extends string>(key: string, initial: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    try { return (localStorage.getItem(key) as T) || initial; } catch { return initial; }
  });
  return [v, (nv: T) => { setV(nv); try { localStorage.setItem(key, nv); } catch { /* приватное окно */ } }];
}

const HEADER_H = 72; // высота липкой шапки страницы — от неё считаем липкость шапки таблицы

export default function DesignSystem() {
  const [material, setMaterial] = useStored<Material>("ds-material", "graphite");
  const [accent, setAccent] = useStored<Accent>("ds-accent", "white");

  useEffect(() => {
    const el = document.documentElement;
    if (material === "graphite") el.removeAttribute("data-material"); else el.setAttribute("data-material", material);
    if (accent === "white") el.removeAttribute("data-accent"); else el.setAttribute("data-accent", accent);
  }, [material, accent]);

  return (
    <div className="relative min-h-dvh [--hdr:0px] lg:[--hdr:72px]">
      {/* фон-арт есть только у стекла: стеклу нужно что размывать */}
      {material !== "graphite" && (
        <div aria-hidden="true" className="fixed inset-0 -z-10">
          <img src={splash} alt="" className="h-full w-full object-cover" />
          <div className={cn("absolute inset-0", material === "glass-light" ? "bg-[rgb(8_10_12/0.25)]" : "bg-[rgb(8_10_12/0.45)]")} />
        </div>
      )}

      {/* липкая только на ПК: на телефоне/планшете шапка в 2–3 строки съела бы полэкрана */}
      <header className="surface z-30 border-b border-line lg:sticky lg:top-0" style={{ minHeight: HEADER_H }}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:px-8">
          <div className="mr-auto min-w-0">
            <p className="font-display text-lg font-extrabold tracking-tight">PRO-WILDRIFT · Дизайн-система</p>
            <p className="text-sm text-txt-3">Черновик на выбор · всё ниже живое</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented<Material>
              label="Материал"
              size="sm"
              value={material}
              onChange={setMaterial}
              options={[
                { value: "graphite", label: "Графит" },
                { value: "glass-dark", label: "Тёмное стекло" },
                { value: "glass-light", label: "Светлое стекло" },
              ]}
            />
            <Segmented<Accent>
              label="Акцент"
              size="sm"
              value={accent}
              onChange={setAccent}
              options={[
                { value: "white", label: "Белый", icon: <span aria-hidden="true" className="size-3 rounded-pill bg-[#F4F5F7] ring-1 ring-black/20" /> },
                { value: "sand", label: "Песок", icon: <span aria-hidden="true" className="size-3 rounded-pill bg-[#E3C47E]" /> },
              ]}
            />
          </div>
        </div>
      </header>

      <main className="flex flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <Colors />
        <div className="grid gap-6 xl:grid-cols-2">
          <Typography />
          <SpaceAndRadius />
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Buttons />
          <Fields />
        </div>
        <Controls />
        <DataViz />
        <Panel title="Таблица — винрейты" subtitle="Реальные данные · сортировка по клику на заголовок · шапка прилипает при прокрутке">
          <WinRateTable stickyTop="calc(var(--hdr) + 12px)" />
        </Panel>
        <StatsAndItem />
        <Champion />
        <div className="grid gap-6 xl:grid-cols-[auto_minmax(0,1fr)]">
          <Navigation />
          <Feedback />
        </div>
        <Motion />
      </main>
    </div>
  );
}

/* ─────────────────────────── Цвета ─────────────────────────── */
function Swatch({ cssVar, channel, name, note, ring }: { cssVar?: string; channel?: string; name: string; note: string; ring?: boolean }) {
  const bg = cssVar ? `var(${cssVar})` : `rgb(var(${channel}))`;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span aria-hidden="true" className={cn("size-10 shrink-0 rounded-md", ring && "ring-1 ring-inset ring-[var(--c-line-strong)]")} style={{ background: bg }} />
      <span className="min-w-0">
        <span className="block truncate text-base font-medium">{name}</span>
        <span className="block truncate text-sm text-txt-3">{note}</span>
      </span>
    </div>
  );
}

function Colors() {
  const grid = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6";
  return (
    <Panel title="Цвета" subtitle="Интерфейс — нейтральный. Цвет несут только данные и один акцент.">
      <div className="flex flex-col gap-6">
        <div>
          <h3 className="caps mb-3 text-txt-3">Поверхности</h3>
          <div className={grid}>
            <Swatch cssVar="--c-bg" name="Фон" note="--bg · страница" ring />
            <Swatch cssVar="--c-surface-1" name="Панель" note="--surface-1 · обёртка" ring />
            <Swatch cssVar="--c-surface-2" name="Вложенное" note="--surface-2 · карточки, наведение" ring />
            <Swatch cssVar="--c-surface-3" name="Поле" note="--surface-3 · ввод, трек" ring />
            <Swatch cssVar="--c-line" name="Линия" note="--line · разделители" ring />
            <Swatch cssVar="--c-line-strong" name="Линия+" note="--line-strong · фокус" ring />
          </div>
        </div>
        <div>
          <h3 className="caps mb-3 text-txt-3">Текст и акцент</h3>
          <div className={grid}>
            <Swatch channel="--txt" name="Текст" note="--txt · основной" />
            <Swatch channel="--txt-2" name="Вторичный" note="--txt-2 · пояснения" />
            <Swatch channel="--txt-3" name="Подпись" note="--txt-3 · мелкие подписи" />
            <Swatch channel="--accent" name="Акцент" note="--accent · выбор, фокус, главное" ring />
          </div>
        </div>
        <div>
          <h3 className="caps mb-3 text-txt-3">Данные</h3>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <span className="w-24 text-sm text-txt-2">Винрейт</span>
              <WinRate value={55.6} /><WinRate value={50.0} /><WinRate value={46.2} />
              <Delta value={2} srLabel="Рост" /><Delta value={-3} srLabel="Падение" /><Delta value={0} />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
              <span className="w-24 text-sm text-txt-2">Тиры</span>
              {(["S+", "S", "A", "B", "C", "D"] as const).map((t) => <TierBadge key={t} tier={t} />)}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <span className="w-24 text-sm text-txt-2">Роли</span>
              {ROLES.map((r) => <RoleTag key={r.key} role={r.key} />)}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <span className="w-24 text-sm text-txt-2">Команды</span>
              <span className="inline-flex items-center gap-2 text-base"><span className="size-2.5 rounded-pill bg-blue" />Синие</span>
              <span className="inline-flex items-center gap-2 text-base"><span className="size-2.5 rounded-pill bg-red" />Красные</span>
              <span className="tnum inline-flex items-center gap-2 text-base text-gold">3 100 <span className="text-txt-3">золото</span></span>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Типографика ─────────────────────────── */
function Typography() {
  const rows: [string, string, React.ReactNode, string][] = [
    ["44", "Герой-цифра", <span className="tnum font-display text-4xl font-bold tracking-tight">55,6%</span>, "Manrope 700"],
    ["32", "KPI", <span className="tnum font-display text-3xl font-bold tracking-tight">17,9%</span>, "Manrope 700"],
    ["24", "Заголовок раздела", <span className="font-display text-2xl font-extrabold tracking-tight">Винрейты</span>, "Manrope 800"],
    ["17", "Заголовок панели", <span className="font-display text-lg font-bold">Матчапы Ари</span>, "Manrope 700"],
    ["14", "Текст, таблицы", <span className="text-base">Сильна против статичных магов мида</span>, "Onest 400"],
    ["12", "Подписи", <span className="text-sm text-txt-2">Снимок {WR_SNAPSHOT_LABEL} · Алмаз+</span>, "Onest 400"],
    ["11", "Капс-метка", <span className="caps text-txt-3">Баны · фаза 1</span>, "Onest 600"],
  ];
  return (
    <Panel title="Шрифты" subtitle="Onest — текст (живая кириллица), Manrope — заголовки и крупные цифры. Цифры табличные — колонки ровные.">
      <div className="flex flex-col">
        {rows.map(([px, role, sample, font]) => (
          <div key={px} className="grid grid-cols-[40px_minmax(0,1fr)] items-baseline gap-x-4 border-t border-line py-3 first:border-t-0 first:pt-0 sm:grid-cols-[40px_minmax(0,1fr)_140px]">
            <span className="tnum text-sm text-txt-3">{px}</span>
            <span className="min-w-0 truncate">{sample}</span>
            <span className="hidden text-right text-sm text-txt-3 sm:block">{role} · {font}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function SpaceAndRadius() {
  const sp = [4, 8, 12, 16, 24, 32, 48, 64];
  const radii: [string, string][] = [["8", "чипы, бейджи"], ["12", "кнопки, поля"], ["16", "карточки"], ["24", "панели"], ["∞", "тумблер, точки"]];
  return (
    <Panel title="Отступы и радиусы" subtitle="Шаг 4px. Радиус растёт с размером блока — мелкое не «надувается».">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          {sp.map((v) => (
            <div key={v} className="flex items-center gap-3">
              <span className="tnum w-8 text-right text-sm text-txt-3">{v}</span>
              <span className="h-3 rounded-[3px] bg-txt-3/40" style={{ width: v * 3 }} />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-4">
          {radii.map(([r, note]) => (
            <div key={r} className="flex flex-col items-center gap-2">
              <span className="size-14 border border-line-strong bg-surface-2" style={{ borderRadius: r === "∞" ? 999 : Number(r) }} />
              <span className="tnum text-sm">{r}</span>
              <span className="text-xs text-txt-3">{note}</span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Кнопки и поля ─────────────────────────── */
function Buttons() {
  const [press, setPress] = useStored<Press>("ds-press", "edges");
  useEffect(() => {
    if (press === "edges") document.documentElement.removeAttribute("data-press");
    else document.documentElement.setAttribute("data-press", press);
  }, [press]);
  return (
    <Panel
      title="Кнопки"
      subtitle="Главная — одна на экран. Текст и иконка при нажатии НЕ масштабируются — поэтому не мылятся и не дёргаются."
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-sm text-txt-2">Как кнопка реагирует на нажатие — понажимай и выбери</span>
          <Segmented<Press>
            label="Нажатие"
            size="sm"
            value={press}
            onChange={setPress}
            options={[
              { value: "edges", label: "Края поджимаются" },
              { value: "still", label: "Только темнеет" },
              { value: "nudge", label: "Сдвиг на 1px" },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary"><Check />Подтвердить пик</Button>
          <Button>Сравнить</Button>
          <Button variant="outline"><Share2 />Поделиться</Button>
          <Button variant="ghost">Сбросить</Button>
          <Button variant="link">Все матчапы <ArrowRight /></Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Маленькая</Button>
          <Button>Обычная</Button>
          <Button size="lg">Крупная</Button>
          <Button size="icon" aria-label="Фильтры"><SlidersHorizontal /></Button>
          <Button size="icon-sm" variant="ghost" aria-label="Удалить"><Trash2 /></Button>
          <Button variant="primary" disabled>Недоступно</Button>
        </div>
        <p className="text-sm text-txt-3">Высота 44 (обычная) — палец попадает. Иконка без подписи всегда с подсказкой для скринридера.</p>
      </div>
    </Panel>
  );
}

function Fields() {
  const [q, setQ] = useState("");
  const [nick, setNick] = useState("");
  const found = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? CHAMPIONS.filter((c) => c.search.includes(n.replace(/[^a-zа-яё0-9]/g, "").replace(/ё/g, "е").replace(/й/g, "и"))) : [];
  }, [q]);
  return (
    <Panel title="Поля и поиск" subtitle="Поиск по англ. и рус. имени. «/» — фокус, Esc — очистить.">
      <div className="flex flex-col gap-4">
        <SearchField label="Поиск чемпиона" placeholder="kaisa, кайса, ли син" value={q} onValueChange={setQ} />
        <div className="flex min-h-[52px] flex-wrap items-center gap-2" aria-live="polite">
          {q && found.length === 0 && <span className="text-sm text-txt-3">Никого не нашли</span>}
          {found.slice(0, 6).map((c) => (
            <span key={c.id} className="inline-flex items-center gap-2 rounded-sm bg-surface-2 py-1 pl-1 pr-3">
              <ChampAvatar id={c.id} size={32} />
              <span className="text-base">{c.ru}</span>
            </span>
          ))}
          {!q && <span className="text-sm text-txt-3">Результаты появятся здесь — высота блока не меняется</span>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ds-nick" className="text-sm text-txt-2">Ник в игре</label>
          <Input id="ds-nick" placeholder="Например, ERjanKG" value={nick} onChange={(e) => setNick(e.target.value)} />
        </div>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Переключатели ─────────────────────────── */
function Controls() {
  const [view, setView] = useState("stats");
  const [role, setRole] = useState<Role | "all">("all");
  const [fearless, setFearless] = useState(true);
  const [level, setLevel] = useState(10);
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: CHAMPIONS.length };
    for (const c of CHAMPIONS) for (const r of c.roles) m[r] = (m[r] ?? 0) + 1;
    return m;
  }, []);
  const hp = statSeries("Aatrox", "HP");
  const ad = statSeries("Aatrox", "AD");
  return (
    <Panel title="Переключатели и фильтры" subtitle="Габариты фиксированы: переключение ничего вокруг не сдвигает.">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <span className="text-sm text-txt-2">Вкладки-виды (Главная)</span>
          <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
            <Segmented
              label="Вид"
              value={view}
              onChange={setView}
              options={[
                { value: "stats", label: "Статы" }, { value: "wr", label: "Винрейт" }, { value: "meta", label: "Метахаб" },
                { value: "tier", label: "Тир-лист" }, { value: "map", label: "Карта" },
              ]}
            />
          </div>
        </div>
        <div className="@container flex flex-col gap-2">
          <span className="text-sm text-txt-2">Чипы ролей (число — чемпионов в ростере)</span>
          <div role="group" aria-label="Роль" className="flex flex-wrap gap-1.5">
            <Chip active={role === "all"} onClick={() => setRole("all")} count={counts.all}>Все</Chip>
            {ROLES.map((r) => (
              <Chip key={r.key} collapse icon={<RoleIcon role={r.key} />} active={role === r.key} onClick={() => setRole(role === r.key ? "all" : r.key)} count={counts[r.key]} title={r.label}>
                {r.label}
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm text-txt-2">Тумблер</span>
          <label className="inline-flex h-11 w-max cursor-pointer items-center gap-3 rounded-md bg-surface-2 px-3">
            <Switch checked={fearless} onCheckedChange={setFearless} />
            <span>Фирлес</span>
            <span className="tnum inline-block w-[5.5rem] text-sm text-txt-3">{fearless ? "закрыто 10" : "выкл"}</span>
          </label>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm text-txt-2">Ползунок уровня · Аатрокс, реальные база + рост</span>
          <LevelSlider value={level} onChange={setLevel} />
          {hp && ad && (
            <div className="flex gap-6 text-base">
              <span>Здоровье <b className="tnum font-semibold">{hp[level - 1]}</b></span>
              <span>Атака <b className="tnum font-semibold">{ad[level - 1]}</b></span>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Данные ─────────────────────────── */
function DataViz() {
  const rows = useMemo(() => wrRows("diamond_plus"), []);
  const topWr = rows.reduce((a, b) => (b.wr > a.wr ? b : a));
  const topPr = rows.reduce((a, b) => (b.pr > a.pr ? b : a));
  const topBr = rows.reduce((a, b) => (b.br > a.br ? b : a));
  const hp = statSeries("Aatrox", "HP") ?? [];
  return (
    <Panel title="Данные — карточки KPI" subtitle={`Алмаз+ · снимок ${WR_SNAPSHOT_LABEL}. Числа — главные, график — там, где есть ряд.`}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={`Лучший винрейт · ${topWr.ru}`} value={topWr.wr.toFixed(1)} unit="%" delta={<Delta value={topWr.trend} srLabel="Тренд" />} foot="тренд источника" />
        <Kpi label={`Чаще всех берут · ${topPr.ru}`} value={topPr.pr.toFixed(1)} unit="%" delta={<TierBadge tier={topPr.tier} size="sm" />} foot="пикрейт" />
        <Kpi label={`Чаще всех банят · ${topBr.ru}`} value={topBr.br.toFixed(1)} unit="%" delta={<TierBadge tier={topBr.tier} size="sm" />} foot="банрейт" />
        <Kpi
          label="Здоровье Аатрокса, ур. 1→15"
          value={hp[14]?.toLocaleString("ru-RU")}
          spark={<Sparkline values={hp} label={`Здоровье Аатрокса от ${hp[0]} до ${hp[14]}`} />}
          foot={`с ${hp[0]} на 1-м уровне`}
        />
      </div>
      <p className="mt-3 text-sm text-txt-3">
        Истории винрейта по патчам в данных пока нет — поэтому спарклайн показан на росте статов (это реальный ряд), а не на выдуманном тренде.
      </p>
    </Panel>
  );
}

/* ─────────────────────────── Статы и предмет ─────────────────────────── */
function StatsAndItem() {
  return (
    <Panel
      title="Иконки статов"
      subtitle="Каждому термину — своя иконка и свой цвет, как в игре. В превью видны запасные значки: настоящие иконки подтянутся после скачивания скриптом."
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {STATS.map((s) => (
            <div key={s.key} className="flex items-center gap-3">
              <StatIcon stat={s.key} size={20} />
              <span className="min-w-0 truncate text-base">{s.ru}</span>
            </div>
          ))}
        </div>
        <article aria-label="Пример карточки предмета" className="rounded-lg bg-surface-2 p-4">
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-md bg-surface-3 text-sm text-txt-3">[иконка]</span>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold">Чёрный тесак</h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="tnum inline-flex h-7 items-center gap-1.5 rounded-sm bg-gold/15 px-2 text-sm font-semibold text-gold"><StatIcon stat="gold" size={14} />3000</span>
                <span className="inline-flex h-7 items-center rounded-sm bg-surface-3 px-2 text-sm text-txt-2">Физический</span>
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4">
            <StatLine stat="ad" value="+40" />
            <StatLine stat="ah" value="+20" />
            <StatLine stat="hp" value="+400" />
          </div>
          <p className="mt-3 text-sm text-txt-3">Цифры — с твоего скрина riftgg.</p>
        </article>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Чемпион ─────────────────────────── */
function Champion() {
  const [sel, setSel] = useState("Ahri");
  const tiles: [string, TileState, string][] = [
    ["Ahri", sel === "Ahri" ? "selected" : "free", "выбран"],
    ["Yasuo", "free", "свободен"],
    ["Zed", "ban", "забанен"],
    ["Lux", "blue", "у синих"],
    ["Darius", "red", "у красных"],
    ["Jinx", "locked", "фирлес"],
  ];
  return (
    <Panel title="Чемпион" subtitle="Аватар · плитка · слот. Состояния меняют цвет и прозрачность, но не размер.">
      <div className="grid gap-6 xl:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <span className="text-sm text-txt-2">Аватар · 24 / 32 / 40 / 48 / 64</span>
          <div className="flex items-end gap-3">
            {([24, 32, 40, 48, 64] as const).map((s) => <ChampAvatar key={s} id="Thresh" size={s} />)}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-sm text-txt-2">Плитка сетки (кликни свободную)</span>
          <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
            {tiles.map(([id, st, note]) => (
              <div key={id} className="flex flex-col items-center gap-1">
                <ChampTile id={id} state={st} onClick={() => setSel(id)} />
                <span className="text-xs text-txt-3">{note}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm text-txt-2">Слот состава</span>
          <PickSlotView state="filled" id="Thresh" team="blue" index={0} />
          <PickSlotView state="preview" id={sel} team="blue" index={1} />
          <PickSlotView state="empty" team="blue" index={2} />
        </div>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Навигация ─────────────────────────── */
function Navigation() {
  const [active, setActive] = useState("meta");
  return (
    <Panel title="Рельс" subtitle="Свёрнут — иконки, раскрыт — с подписями. Линейные иконки, без эмодзи.">
      <div className="flex gap-3">
        <div className="h-[640px]"><Rail active={active} onSelect={setActive} mode="compact" /></div>
        <div className="hidden h-[640px] sm:block"><Rail active={active} onSelect={setActive} mode="expanded" /></div>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Обратная связь ─────────────────────────── */
function Feedback() {
  return (
    <Panel title="Подсказки, уведомления, состояния" subtitle="Уведомления — снизу справа, стопкой. Пустое и загрузка держат размер будущего контента.">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <span className="text-sm text-txt-2">Подсказка и клавиши</span>
          <div className="flex flex-wrap items-center gap-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline">Наведи</Button>
              </TooltipTrigger>
              <TooltipContent>Банрейт = доля игр, где чемпиона забанили</TooltipContent>
            </Tooltip>
            <span className="inline-flex items-center gap-1.5 text-sm text-txt-2"><Kbd>/</Kbd> поиск <Kbd>Enter</Kbd> выбрать <Kbd>Esc</Kbd> снять</span>
          </div>
          <span className="mt-2 text-sm text-txt-2">Уведомления</span>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => toast("Сборка скопирована", { description: "Ари · Мид · 6 предметов" })}>Обычное</Button>
            <Button onClick={() => toast("Чемпион добавлен в сравнение", { action: { label: "Открыть", onClick: () => undefined } })}>С действием</Button>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-sm text-txt-2">Загрузка</span>
          <Spinner />
          <div className="flex flex-col gap-2" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex h-14 items-center gap-3 border-t border-line">
                <Skeleton className="size-8" />
                <Skeleton className="h-3 w-32" />
                <Skeleton className="ml-auto h-3 w-12" />
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-2">
          <EmptyState
            icon={<Inbox />}
            title="В сравнении пока никого"
            hint="Добавьте чемпиона из таблицы или со страницы чемпиона — здесь появятся их статы рядом."
            action={<Button size="sm"><Plus />Добавить чемпиона</Button>}
          />
        </div>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Движение ─────────────────────────── */
function Motion() {
  const [items, setItems] = useState<string[]>(["Ahri", "Thresh"]);
  const pool = ["Yasuo", "Lux", "Zed", "Jinx", "Darius", "Ekko", "Leona"];
  return (
    <Panel title="Движение" subtitle="120 мс — наведение, 180 — переключатели, 260 — появление нового. Анимируется только то, что реально появилось.">
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex flex-col gap-2">
          <Button onClick={() => setItems((l) => (l.length >= 7 ? ["Ahri", "Thresh"] : [...l, pool[(l.length - 2) % pool.length]]))}>
            <Plus />Добавить в список
          </Button>
          <span className="text-sm text-txt-3">Новая строка проявляется. Старые стоят на месте.</span>
        </div>
        <ul className="flex min-w-[240px] flex-1 flex-col gap-1">
          {items.map((id, i) => (
            <li key={`${id}-${i}`} className={cn("flex h-11 items-center gap-3 rounded-sm bg-surface-2 px-2", i >= 2 && "appear")}>
              <ChampAvatar id={id} size={32} />
              <span>{CHAMPIONS.find((c) => c.id === id)?.ru}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 text-sm text-txt-2">
          <span className="inline-flex items-center gap-2"><SearchIcon className="size-4" />Без пульсаций, свечений, бегущих бликов</span>
          <span>Пульсирует только функциональное: «твой ход» и мало времени</span>
          <span>Если в системе включено «меньше движения» — всё мгновенно</span>
        </div>
      </div>
    </Panel>
  );
}
