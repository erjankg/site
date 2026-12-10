import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, LayoutGrid, Users, Swords, Package, MoreHorizontal, ScrollText, Trophy, ListOrdered, CircleUser, Calculator, Hexagon, Map, Star } from "lucide-react";
import { CHAMPIONS, CHAMP_BY_ID, ROLES, ROLE_LABEL, norm, type Role } from "@/data/champions";
import { wrRows, WR_SNAPSHOT_LABEL, type Tier, type WrRow } from "@/data/wrStats";
import { Rail, type RailMode } from "@/components/ui/rail";
import { Panel, SectionHeader } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/segmented";
import { SearchField } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Kpi, TierBadge, WinRate, RoleTag, Delta } from "@/components/ui/data";
import { ChampAvatar, PickSlotView } from "@/components/ui/champ";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { StatLine, StatIcon } from "@/components/ui/stat";
import { WinRateTable } from "./WinRateTable";
import { StatsTable } from "./StatsTable";
import { cn } from "@/lib/utils";

/* БЫСТРЫЙ МАКЕТ ОБОЛОЧКИ. Цель — увидеть структуру: 10 разделов, поиск, переходы.
   Реальные данные: Мета, Чемпионы, страница чемпа (шапка), Тир-листы. Остальное — заглушки с описанием. */

type Section = "meta" | "champions" | "tiers" | "items" | "runes" | "calc" | "draft" | "map" | "patch" | "tournaments" | "profile";

/* Избранное: звёздочка на чемпе → «Мои чемпионы» сверху Меты. В макете — в памяти браузера. */
const FAV_KEY = "wr-fav";
const favListeners = new Set<() => void>();
let favs: string[] = (() => { try { return JSON.parse(localStorage.getItem(FAV_KEY) || "[]"); } catch { return []; } })();
function toggleFav(id: string) {
  favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
  try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch { /* приватное окно */ }
  favListeners.forEach((f) => f());
}
function useFavs() {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((n) => n + 1); favListeners.add(f); return () => { favListeners.delete(f); }; }, []);
  return favs;
}

/* Вкладки сеткой: на телефоне переносятся в 2-3 ряда, а не уезжают свайпом. Ширины равные — ничего не прыгает. */
function TabGrid<T extends string>({ tabs, value, onChange, label, cols }: { tabs: { value: T; label: string; soon?: boolean }[]; value: T; onChange: (v: T) => void; label: string; cols: string }) {
  return (
    <div role="tablist" aria-label={label} className={cn("grid gap-1 rounded-md bg-surface-3 p-1", cols)}>
      {tabs.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn("press relative flex h-9 coarse:h-11 min-w-0 items-center justify-center gap-1.5 rounded-[calc(var(--r-md)-4px)] px-2 text-sm font-medium [--press-r:calc(var(--r-md)-4px)]",
            value === t.value ? "bg-surface-1 text-txt shadow-raised" : "text-txt-2 hover:text-txt")}>
          <span className="truncate">{t.label}</span>
          {t.soon && <span aria-label="в работе" className="size-1.5 shrink-0 rounded-pill bg-txt-3" />}
        </button>
      ))}
    </div>
  );
}

function useHashRoute(): [string, (h: string) => void] {
  const [h, setH] = useState(() => location.hash.slice(1) || "meta");
  useEffect(() => {
    const on = () => setH(location.hash.slice(1) || "meta");
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return [h, (nh: string) => { location.hash = nh; window.scrollTo(0, 0); }];
}

export default function Shell() {
  const [route, go] = useHashRoute();
  const champ = route.startsWith("champion-") ? route.slice(9) : null;
  const section = (champ ? "champions" : route) as Section;
  const railMode = useRailMode();

  return (
    // рельс и контент — одним блоком по центру: на 2560 нет дыры между рельсом и контентом
    <div className="mx-auto min-h-dvh max-w-[1840px] sm:flex short:flex">
      {/* ≥600 и телефон боком: рельс слева (раскрыт ≥1200). <600: таб-бар снизу. Шкала — LAYOUT.md. */}
      <aside className="sticky top-0 hidden h-svh shrink-0 p-3 sm:block short:block short:p-2">
        <Rail active={section} onSelect={(k) => go(k)} mode={railMode} />
      </aside>

      <div className="min-w-0 flex-1">
        {/* одна колонка контента с потолком ширины: на 1920/2560 не растягиваем таблицы на весь экран */}
        <div className="w-full">
          <TopBar onPick={(id) => go(`champion-${id}`)} />
          <main className="flex flex-col gap-6 px-4 pb-28 pt-2 sm:px-6 sm:pb-10 sm:pl-3 short:pb-10">
            {champ ? <ChampionPage id={champ} onBack={() => go("champions")} go={go} /> :
              section === "meta" ? <Meta go={go} /> :
              section === "champions" ? <Champions /> :
              section === "tiers" ? <Tiers go={go} /> :
              section === "items" ? <Items /> :
              section === "runes" ? <Stub title="Руны" text="Как экран рун в игре: ключевые сверху, ветки Доминирование / Точность / Стойкость / Вдохновение колонками. Клик по руне — описание и у каких чемпов она в сборке. Тир-лист рун — в «Тир-листах»." /> :
              section === "calc" ? <Calc /> :
              section === "draft" ? <Draft /> :
              section === "map" ? <MapSection /> :
              section === "patch" ? <Stub title="Патч" text="Одна лента вместо «Патч» + «Изменения»: бафы/нерфы по патчам, фильтр по чемпу, роли, предмету. Клик по чемпу → его страница, вкладка «Патчи» — вся его история." /> :
              section === "tournaments" ? <Stub title="Турниры" text="Сетки SE/DE/GSL. Телефон: один раунд на экран + переключатель раундов, сетка листается страницей. ≥840: 2–3 раунда с линиями. ≥1200: вся сетка. Движок — твой cybersport.js." /> :
              <Stub title="Профиль" text="Вход через Google, главная роль, макс. ранг, соцсети, избранные чемпы, мои тир-листы и серии драфта." />}
          </main>
        </div>
      </div>

      <BottomTabs active={section} go={go} />
    </div>
  );
}

function useMedia(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}
function useRailMode(): RailMode {
  const wide = useMedia("(min-width: 1200px)");
  const short = useMedia("(max-height: 480px) and (orientation: landscape)");
  return short ? "mini" : wide ? "expanded" : "compact";
}

/* ── Верхняя полоса: поиск по всему сайту (Ctrl+K или /) ── */
function TopBar({ onPick }: { onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = (document.activeElement as HTMLElement)?.tagName === "INPUT";
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) { e.preventDefault(); ref.current?.focus(); }
    };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, []);
  const found = useMemo(() => (q.trim() ? CHAMPIONS.filter((c) => c.search.includes(norm(q))).slice(0, 6) : []), [q]);
  return (
    <div className="sticky top-0 z-20 bg-bg px-4 pb-2 pt-3 sm:pl-3 sm:pr-6 short:static">
      <div className="surface relative flex items-center gap-3 rounded-lg p-2 shadow-raised">
        <SearchField ref={ref} label="Поиск по сайту" placeholder="Чемпион, предмет, руна…" value={q} onValueChange={setQ} className="flex-1" shortcut="Ctrl K" />
        <span className="hidden whitespace-nowrap pr-2 text-sm text-txt-3 md:block">Патч 7.2c · данные {WR_SNAPSHOT_LABEL}</span>
        {/* результаты — выпадают ПОВЕРХ, ничего не сдвигают */}
        {found.length > 0 && (
          <ul className="absolute inset-x-2 top-full z-30 mt-2 flex flex-col gap-0.5 rounded-lg bg-pop p-2 shadow-pop">
            {found.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { setQ(""); onPick(c.id); }} className="press flex h-12 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-surface-2">
                  <ChampAvatar id={c.id} size={32} />
                  <span className="font-medium">{c.ru}</span>
                  <span className="text-sm text-txt-3">{c.name}</span>
                  <span className="ml-auto text-sm text-txt-3">Чемпион</span>
                </button>
              </li>
            ))}
            <li className="px-2 pt-1 text-xs text-txt-3">Предметы и руны появятся тут же, когда подключим их данные</li>
          </ul>
        )}
      </div>
    </div>
  );
}

/* ── Нижний таб-бар (телефон/планшет): 4 главных + «Ещё» ── */
function BottomTabs({ active, go }: { active: Section; go: (h: string) => void }) {
  const [more, setMore] = useState(false);
  const main: [Section, string, typeof LayoutGrid][] = [["meta", "Мета", LayoutGrid], ["champions", "Чемпионы", Users], ["items", "Предметы", Package], ["draft", "Драфт", Swords]];
  const rest: [Section, string, typeof LayoutGrid][] = [["tiers", "Тир-листы", ListOrdered], ["runes", "Руны", Hexagon], ["calc", "Калькулятор", Calculator], ["map", "Карта", Map], ["patch", "Патч", ScrollText], ["tournaments", "Турниры", Trophy], ["profile", "Профиль", CircleUser]];
  return (
    <nav aria-label="Разделы" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg sm:hidden short:hidden">
      {more && (
        <div className="grid grid-cols-4 gap-1 border-b border-line px-2 py-2">
          {rest.map(([k, l, I]) => (
            <button key={k} type="button" onClick={() => { setMore(false); go(k); }} className={cn("press flex h-14 flex-col items-center justify-center gap-1 rounded-md text-xs", active === k ? "bg-surface-3 text-txt" : "text-txt-2")}>
              <I className="size-5" strokeWidth={1.75} />{l}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-5 gap-1 px-2 py-1.5">
        {main.map(([k, l, I]) => (
          <button key={k} type="button" aria-current={active === k ? "page" : undefined} onClick={() => { setMore(false); go(k); }} className={cn("press flex h-14 flex-col items-center justify-center gap-1 rounded-md text-xs", active === k ? "text-txt" : "text-txt-3")}>
            <I className="size-5" strokeWidth={active === k ? 2.2 : 1.75} />{l}
          </button>
        ))}
        <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className={cn("press flex h-14 flex-col items-center justify-center gap-1 rounded-md text-xs", more || rest.some(([k]) => k === active) ? "text-txt" : "text-txt-3")}>
          <MoreHorizontal className="size-5" strokeWidth={1.75} />Ещё
        </button>
      </div>
    </nav>
  );
}

/* ── Разделы ── */
const DIAMOND = wrRows("diamond_plus");

function Meta({ go }: { go: (h: string) => void }) {
  const topWr = DIAMOND.reduce((a, b) => (b.wr > a.wr ? b : a));
  const topPr = DIAMOND.reduce((a, b) => (b.pr > a.pr ? b : a));
  const topBr = DIAMOND.reduce((a, b) => (b.br > a.br ? b : a));
  const byRole = ROLES.map((r) => ({ role: r.key, rows: DIAMOND.filter((x) => x.role === r.key).sort((a, b) => b.wr - a.wr).slice(0, 3) }));
  return (
    <>
      <SectionHeader title="Мета" subtitle={`Что сильно прямо сейчас · Алмаз+ · снимок ${WR_SNAPSHOT_LABEL}`} />
      <MyChamps go={go} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ChampKpi row={topWr} label="Лучший винрейт" value={topWr.wr.toFixed(1)} go={go} />
        <ChampKpi row={topPr} label="Чаще всех берут" value={topPr.pr.toFixed(1)} go={go} />
        <ChampKpi row={topBr} label="Чаще всех банят" value={topBr.br.toFixed(1)} go={go} />
      </div>
      <Panel title="Лучшие по ролям" subtitle="Клик — страница чемпиона">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {byRole.map(({ role, rows }) => (
            <div key={role} className="flex flex-col gap-1">
              <RoleTag role={role} className="mb-1" />
              {rows.map((r) => (
                <button key={r.id} type="button" onClick={() => go(`champion-${r.id}`)} className="press flex h-12 items-center gap-3 rounded-md px-2 text-left hover:bg-surface-2">
                  <ChampAvatar id={r.id} size={32} />
                  <span className="min-w-0 flex-1 truncate">{r.ru}</span>
                  <WinRate value={r.wr} />
                </button>
              ))}
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Stub inset title="Движение меты" text="Кто вырос/упал за патч — нужна история винрейтов по патчам (сейчас в данных один снимок)." />
        <Stub inset title="Изменения патча" text="5 главных бафов/нерфов → клик в раздел «Патч»." />
      </div>
    </>
  );
}

function MyChamps({ go }: { go: (h: string) => void }) {
  const f = useFavs();
  const rows = f.map((id) => ({ c: CHAMP_BY_ID[id], r: DIAMOND.filter((x) => x.id === id).sort((a, b) => b.pr - a.pr)[0] })).filter((x) => x.c);
  return (
    <Panel inset title="Мои чемпионы" subtitle={rows.length ? "Твоё избранное — первым делом" : undefined}>
      {rows.length ? (
        <div className="flex flex-wrap gap-2">
          {rows.map(({ c, r }) => (
            <button key={c.id} type="button" onClick={() => go(`champion-${c.id}`)} className="press flex h-12 items-center gap-3 rounded-md bg-surface-3 pl-2 pr-3 text-left">
              <ChampAvatar id={c.id} size={32} />
              <span className="font-medium">{c.ru}</span>
              {r ? <><TierBadge tier={r.tier} size="sm" /><WinRate value={r.wr} /></> : <span className="text-sm text-txt-3">нет данных</span>}
            </button>
          ))}
        </div>
      ) : <p className="text-sm text-txt-2">Нажми ☆ на странице чемпиона — он появится здесь с тиром и винрейтом.</p>}
    </Panel>
  );
}

function ChampKpi({ row, label, value, go }: { row: WrRow; label: string; value: string; go: (h: string) => void }) {
  return (
    <button type="button" onClick={() => go(`champion-${row.id}`)} className="press rounded-lg text-left">
      <Kpi label={`${label} · ${row.ru}`} value={value} unit="%" delta={<TierBadge tier={row.tier} size="sm" />} foot={ROLE_LABEL[row.role]} />
    </button>
  );
}

function Champions() {
  const [view, setView] = useState<"wr" | "stats" | "grid">("wr");
  return (
    <>
      <SectionHeader
        title="Чемпионы"
        subtitle="Винрейт, статы и сетка — один раздел. Клик по чемпу открывает его страницу."
        actions={<Segmented label="Вид" size="sm" value={view} onChange={setView} options={[{ value: "wr", label: "Винрейт" }, { value: "stats", label: "Статы" }, { value: "grid", label: "Сетка" }]} />}
      />
      {view === "wr" && <Panel><WinRateTable stickyTop="var(--sticky-top)" /></Panel>}
      {view === "stats" && <Panel><StatsTable stickyTop="var(--sticky-top)" /></Panel>}
      {view === "grid" && (
        <Panel>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
            {CHAMPIONS.map((c) => (
              <a key={c.id} href={`#champion-${c.id}`} className="flex flex-col items-center gap-1.5 rounded-md p-1.5 text-center hover:bg-surface-2">
                <ChampAvatar id={c.id} size={48} />
                <span className="line-clamp-2 h-8 w-full text-xs leading-4 text-txt-2">{c.ru}</span>
              </a>
            ))}
          </div>
        </Panel>
      )}
    </>
  );
}

function ChampionPage({ id, onBack, go }: { id: string; onBack: () => void; go: (h: string) => void }) {
  const c = CHAMP_BY_ID[id];
  const rows = DIAMOND.filter((r) => r.id === id);
  const [tab, setTab] = useState("overview");
  const fav = useFavs().includes(id);
  if (!c) return <EmptyState title="Чемпион не найден" action={<Button onClick={onBack}>Назад</Button>} />;
  return (
    <>
      <div>
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft />Чемпионы</Button>
      </div>
      <Panel>
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <ChampAvatar id={c.id} size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight">{c.ru} <span className="text-lg font-semibold text-txt-3">{c.name}</span></h1>
            <div className="mt-1.5 flex flex-wrap gap-3">{c.roles.map((r: Role) => <RoleTag key={r} role={r} />)}</div>
          </div>
          <Button variant="secondary" size="icon" aria-pressed={fav} aria-label={fav ? "Убрать из избранного" : "В избранное"} title={fav ? "Убрать из избранного" : "В избранное"} onClick={() => toggleFav(id)}>
            <Star className={cn(fav && "fill-gold text-gold")} />
          </Button>
          <div className="flex w-full flex-wrap gap-3 lg:w-auto">
            {rows.length ? rows.map((r) => (
              <div key={r.role} className="grid w-full grid-cols-[auto_1fr_1fr_auto] items-center gap-3 rounded-lg bg-surface-2 px-3 py-3 sm:w-auto sm:gap-4 sm:px-4">
                <TierBadge tier={r.tier} />
                <div className="min-w-0"><div className="truncate text-xs text-txt-3 sm:text-sm">{ROLE_LABEL[r.role]} · винрейт</div><WinRate value={r.wr} className="font-display text-xl" /></div>
                <div className="min-w-0"><div className="truncate text-xs text-txt-3 sm:text-sm">пик / бан</div><span className="tnum whitespace-nowrap text-sm sm:text-base">{r.pr}% / {r.br}%</span></div>
                <Delta value={r.trend} srLabel="Тренд" />
              </div>
            )) : <span className="text-sm text-txt-3">Нет данных винрейта для Алмаз+</span>}
          </div>
        </div>
      </Panel>
      <TabGrid label="Раздел чемпиона" cols="grid-cols-3 sm:grid-cols-6 sm:max-w-3xl" value={tab} onChange={setTab} tabs={[
        { value: "overview", label: "Обзор" }, { value: "abilities", label: "Умения" }, { value: "builds", label: "Сборки" },
        { value: "counters", label: "Контры", soon: true }, { value: "guides", label: "Гайды" }, { value: "patches", label: "Патчи" },
      ]} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Stub inset title={{ overview: "Обзор", abilities: "Умения", builds: "Сборки", counters: "Контры", guides: "Гайды", patches: "История по патчам" }[tab] ?? ""} text={{
          overview: "Статы по уровням, сильные стороны, видео/стримы. Данные есть: base-stats, champion-qualities.",
          abilities: "Умения с базой и скейлом + комбо и порядок прокачки. Данные есть: abilities.json.",
          builds: "Предметы, руны, заклинания — как экран сборки в игре. Клик по предмету → раздел «Предметы».",
          counters: "Над данными ещё работаем (матчапы в 3 слоя). Вкладка стоит, наполнится, когда данные будут готовы.",
          guides: "Гайды из guides/*.json: роль, план игры по стадиям, советы.",
          patches: "Все бафы и нерфы этого чемпа по патчам, лентой: патч · что изменилось · было → стало. Позже — график винрейта по патчам, когда накопится история.",
        }[tab] ?? ""} />
        <Panel inset title="Инструменты" subtitle="Всё про этого чемпа в один клик">
          <div className="flex flex-col gap-2">
            <Button variant="secondary" className="justify-start" onClick={() => go("calc")}><Calculator />Посчитать урон</Button>
            <Button variant="secondary" className="justify-start" onClick={() => go("calc")}><Users />Сравнить с другим чемпом</Button>
            <Button variant="secondary" className="justify-start" onClick={() => go("draft")}><Swords />Взять в драфт</Button>
          </div>
        </Panel>
      </div>
    </>
  );
}

function Draft() {
  return (
    <>
      <SectionHeader title="Драфт" subtitle="Соло-тренировка, серии с фирлесом, кооп. Готовый драфтер переедет сюда как есть." actions={<Button variant="primary"><Swords />Начать драфт</Button>} />
      <div className="grid gap-4 md:grid-cols-3">
        <Stub inset title="Соло + ИИ" text="Тренируешь драфт, ИИ-кэп подсказывает: «хороший пик» / «опасно» и почему." />
        <Stub inset title="Серии и лобби" text="Bo1–Bo7, фирлес, таймер 30/45/60, стороны, глобальные баны. Чат — только внутри лобби." />
        <Stub inset title="Мини-игра" text="Угадай чемпа / драфт на время — живёт здесь же, чтобы её находили." />
      </div>
      <Panel inset title="Так выглядят слоты (из драфтера)">
        <div className="grid max-w-xl gap-2">
          <PickSlotView state="filled" id="Thresh" team="blue" index={0} />
          <PickSlotView state="active" team="blue" index={1} />
        </div>
      </Panel>
    </>
  );
}

function Items() {
  const [cat, setCat] = useState("all");
  return (
    <>
      <SectionHeader title="Предметы" subtitle="Магазин как в игре. Клик — карточка: статы, пассивка, у каких чемпов в сборке." />
      <div className="flex flex-wrap gap-2">
        {[["all", "Все"], ["ad", "Физические"], ["ap", "Магические"], ["def", "Защитные"], ["sup", "Поддержка"], ["boots", "Ботинки"], ["ench", "Чары"]].map(([k, l]) => (
          <Button key={k} size="sm" variant={cat === k ? "primary" : "secondary"} onClick={() => setCat(k)}>{l}</Button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Магазин" subtitle="Иконки предметов — из Firestore, подключим на этом шаге">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
            {Array.from({ length: 24 }, (_, i) => <Skeleton key={i} className="aspect-square w-full rounded-md" />)}
          </div>
        </Panel>
        <article className="rounded-lg bg-surface-2 p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-14 rounded-md" />
            <div>
              <h3 className="font-display text-lg font-bold">Чёрный тесак</h3>
              <span className="tnum mt-1 inline-flex h-7 items-center gap-1.5 rounded-sm bg-gold/15 px-2 text-sm font-semibold text-gold"><StatIcon stat="gold" size={14} />3000</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4">
            <StatLine stat="ad" value="+40" /><StatLine stat="ah" value="+20" /><StatLine stat="hp" value="+400" />
          </div>
          <Button variant="secondary" size="sm" className="mt-4 w-full">Посчитать в калькуляторе</Button>
        </article>
      </div>
    </>
  );
}

function Calc() {
  const [tab, setTab] = useState("dmg");
  const text: Record<string, string> = {
    dmg: "Мой чемп и цель: уровень, предметы → урон по каждому умению, эффективная броня, снижение урона.",
    build: "Собираешь 6 предметов — сразу видишь итоговые статы и как вырос урон.",
    cmp: "Два чемпа или две сборки рядом: статы на одном уровне, урон, кто кого быстрее убивает.",
    auto: "Авто-атаки: DPS, крит, ближний/дальний, хил с вампиризма.",
    arena: "Арена: симуляция дуэли 1 на 1 по секундам.",
  };
  return (
    <>
      <SectionHeader title="Калькулятор урона" subtitle="Твой calc-app целиком, в этом виде. 5 вкладок как сейчас." />
      <TabGrid label="Режим калькулятора" cols="grid-cols-3 sm:grid-cols-5 sm:max-w-2xl" value={tab} onChange={setTab} tabs={[
        { value: "dmg", label: "Урон" }, { value: "build", label: "Сборка" }, { value: "cmp", label: "Сравнение" }, { value: "auto", label: "Авто-атаки" }, { value: "arena", label: "Арена" },
      ]} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel inset title="Мой чемпион"><div className="flex flex-col gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div></Panel>
        <Panel inset title="Цель"><div className="flex flex-col gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div></Panel>
      </div>
      <Stub inset title="Результат" text={text[tab]} />
    </>
  );
}

function MapSection() {
  const [tab, setTab] = useState("eco");
  return (
    <>
      <SectionHeader title="Карта" subtitle="Экономика ущелья и тактическая доска — то, чего нет у других." actions={<Segmented label="Вид карты" size="sm" value={tab} onChange={setTab} options={[{ value: "eco", label: "Экономика" }, { value: "strata", label: "Страта" }]} />} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel>
          <div className="grid aspect-square w-full max-w-[640px] place-items-center rounded-lg bg-surface-2 text-center text-sm text-txt-3">
            {tab === "eco" ? "Карта ущелья · 14 объектов · ползунок минуты · таймеры респа · полоса золота (jungle-economy.json)" : "Тактическая доска: фишки чемпов, стрелки, рисование, сохранить/поделиться (strata-board.js)"}
          </div>
        </Panel>
        <div className="flex flex-col gap-4">
          <Stub inset title={tab === "eco" ? "Минута игры" : "Инструменты"} text={tab === "eco" ? "Ползунок 0–20 мин: что живо, что на респе, сколько золота на карте." : "Кисть, стрелка, фишки синих/красных, очистить, поделиться ссылкой."} />
          <Panel inset title="Мап-коучинг" subtitle="Разбор твоей игры по карте — от Эржана">
            <Button variant="primary" className="w-full">Записаться на разбор</Button>
          </Panel>
        </div>
      </div>
    </>
  );
}

function Tiers({ go }: { go: (h: string) => void }) {
  const [mode, setMode] = useState("meta");
  const [role, setRole] = useState<Role>("mid");
  const order: Tier[] = ["S+", "S", "A", "B", "C", "D"];
  const rows = DIAMOND.filter((r) => r.role === role);
  return (
    <>
      <SectionHeader
        title="Тир-листы"
        subtitle={({ meta: `Тиры из данных источника · Алмаз+ · ${WR_SNAPSHOT_LABEL}`, mine: "Свой тир-лист: перетаскиваешь чемпов, делишься ссылкой/картинкой (в макете показан мета-тир)", items: "Тир-лист предметов (в макете показан мета-тир чемпов)", runes: "Тир-лист рун (в макете показан мета-тир чемпов)" } as Record<string, string>)[mode]}
        actions={<Segmented label="Режим" size="sm" value={mode} onChange={setMode} options={[{ value: "meta", label: "Мета-тир" }, { value: "mine", label: "Свой" }, { value: "items", label: "Предметы" }, { value: "runes", label: "Руны" }]} />}
      />
      <div className="max-w-xl"><Segmented fullWidth label="Роль" size="sm" value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r.key, label: r.label }))} /></div>
      <Panel>
        <div className="flex flex-col">
          {order.map((t) => {
            const list = rows.filter((r) => r.tier === t).sort((a, b) => b.wr - a.wr);
            return (
              <div key={t} className="flex items-start gap-4 border-t border-line py-3 first:border-t-0 first:pt-0">
                <TierBadge tier={t} />
                <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                  {list.length ? list.map((r) => (
                    <button key={r.id} type="button" title={`${r.ru} · ${r.wr}%`} onClick={() => go(`champion-${r.id}`)} className="press rounded-md">
                      <ChampAvatar id={r.id} size={40} />
                    </button>
                  )) : <span className="py-2 text-sm text-txt-3">—</span>}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </>
  );
}

function Stub({ title, text, inset }: { title: string; text: string; inset?: boolean }) {
  const body = (
    <div className="flex flex-col gap-2">
      <span className="caps text-txt-3">Макет · раздел в работе</span>
      <p className="max-w-prose text-base text-txt-2">{text}</p>
      <div className="mt-2 flex flex-col gap-2">{[0, 1].map((i) => <Skeleton key={i} className="h-3 w-2/3" />)}</div>
    </div>
  );
  return inset ? <Panel inset title={title}>{body}</Panel> : (<><SectionHeader title={title} /><Panel>{body}</Panel></>);
}

