// «Пульт стрима» (#overlay?edit=1, коротко /pult/) — только для Эржана, своя страница без меню сайта.
// Сверху всегда живой вид стрима, под ним раздел «Матч»: всё, что меняется между играми, в одно нажатие.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy, Minus, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { EntityPickerDialog } from "@/components/EntityPicker";
import { Panel } from "@/components/Panel";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useIndex, useRatings } from "@/live/hooks";
import type { TRole } from "@/live/types";
import { BuildPick } from "./BuildPick";
import { DEMO, loadOverlay, newOverlayKey, overlayUrl, saveOverlay, type Block, type Donation, type OverlayState, type Pick, type RankIconName, type Scene } from "./overlay";

const LANE: Record<TRole, string> = { Baron: "Топ", Jungle: "Лес", Mid: "Мид", Dragon: "АДК", Support: "Сапп" };
const RANK_ICONS: [RankIconName, string][] = [["Diamond", "Алмаз"], ["Master", "Мастер"], ["Grandmaster", "Грандмастер"], ["Challenger", "Претендент"], ["Sovereign", "Суверен"]];
const BLOCKS: [Block, string][] = [["build", "Сборка"], ["runes", "Руны"], ["counters", "Контрпики"], ["duo", "Дуэты"], ["spells", "Заклинания"]];
/** Включённые блоки. То же правило в public/overlay/overlay.js (queue) */
const blocksOf = (s: OverlayState): Block[] => s.blocks ?? (s.block === "all" ? BLOCKS.map(([k]) => k) : s.block && s.block !== "swap" ? [s.block] : ["build", "runes"]);
const DATA_RANKS = [["diamond_plus", "Алмаз+"], ["master_plus", "Мастер+"], ["challenger", "Прет.+"], ["apex", "Высший"]] as const;
const SCENES: [Scene, string][] = [["start", "Скоро начнём"], ["game", "Игра"], ["draft", "Драфт"], ["talk", "Общение"], ["break", "Перерыв"], ["end", "Конец"]];
const btn = "press glass-ctl flex h-12 items-center justify-center gap-2 rounded-md px-3 text-base font-semibold";
const on = "bg-txt text-txt-inv";

const MINE = ["Volibear", "Sion", "Fiora"]; // пока нет своих последних
// третье — коротко, для телефона: все четыре видны сразу, без прокрутки вбок
const TABS = [["match", "Матч", "Матч"], ["show", "Что показывать", "Показ"], ["scenes", "Заставки", "Заставки"], ["obs", "Настройки и OBS", "OBS"]] as const;
type Tab = (typeof TABS)[number][0];

export function OverlayPage() {
  const index = useIndex();
  const ratings = useRatings();
  const champs = index.data?.champions ?? [];
  const [key, setKey] = useState<string | null>(null);
  const [s, setS] = useState<OverlayState>({});
  const [note, setNote] = useState("");
  const [picker, setPicker] = useState<"me" | "enemy" | null>(null);
  const [tab, setTab] = useState<Tab>("match");
  const [links, setLinks] = useState(false);
  const [undo, setUndo] = useState<{ what: string; patch: OverlayState }[]>([]);
  const pending = useRef(0);

  useEffect(() => {
    const old = document.title;
    document.title = "Пульт стрима";
    return () => void (document.title = old);
  }, []);

  const load = useCallback(async () => {
    try {
      const o = await loadOverlay();
      if (pending.current) return; // как раз сохраняем — ответ сервера уже старый
      setKey(o.key);
      setS(o.state);
      setNote("");
    } catch {
      setNote("Нет связи с сервером. Обнови страницу.");
    }
  }, []);
  // Вернулся в пульт с другого устройства — берём свежее
  useEffect(() => {
    void load();
    const f = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [load]);

  // Экран меняем сразу, на сервер — по очереди, чтобы быстрые нажатия не перепутались
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const set = (patch: OverlayState) => {
    setS((x) => ({ ...x, ...patch }));
    pending.current++;
    chain.current = chain.current.then(() => saveOverlay(patch)).then(
      () => {
        pending.current--;
        setNote("");
      },
      () => {
        pending.current--;
        setNote("Не сохранилось. Проверь интернет и нажми ещё раз.");
        void load();
      },
    );
  };
  /** То же, но с возможностью отменить */
  const act = (what: string, patch: OverlayState) => {
    const before = Object.fromEntries(Object.keys(patch).map((k) => [k, s[k as keyof OverlayState] ?? null])) as OverlayState;
    setUndo((u) => [...u.slice(-9), { what, patch: before }]);
    set(patch);
  };
  const back = () => {
    const last = undo[undo.length - 1];
    if (!last) return;
    setUndo((u) => u.slice(0, -1));
    set(last.patch);
  };

  const byId = (id?: string | null) => champs.find((c) => c.heroId === id);
  const nameOf = (c: { nameRU: string | null; nameEN: string }) => c.nameRU || c.nameEN;
  const me = byId(s.me);
  const role = s.role ?? me?.roles[0] ?? "Baron";
  const pickMe = (id: string | null) => {
    setPicker(null);
    act("чемпион", { me: id, enemy: null, role: byId(id)?.roles[0] ?? null, ...(id && { recent: [id, ...(s.recent ?? []).filter((x) => x !== id)].slice(0, 6) }) });
  };
  // Свежий выбор последним; храним 12 — у состояния на сервере предел 4000 байт
  const pickBuild = (k: string, p: Pick) => act("сборка и руны", { picks: Object.fromEntries([...Object.entries(s.picks ?? {}).filter(([x]) => x !== k), [k, p] as const].filter(([, x]) => x.build || x.runes).slice(-12)) });
  const pickEnemy = (id: string | null) => {
    setPicker(null);
    act("враг", { enemy: id });
  };
  // Мои: последние сыгранные, потом постоянные
  const mine = [...new Set([...(s.recent ?? []), ...champs.filter((c) => MINE.includes(c.nameEN)).map((c) => c.heroId)])].slice(0, 6).map(byId);
  // Враги: все с моей линии, самые частые первыми
  const foes = useMemo(() => {
    const pr = new Map<string, number>();
    for (const r of ratings.data?.rows ?? []) if (r.role === role && r.rank === (s.dataRank ?? "master_plus")) pr.set(r.heroId, r.pr ?? 0);
    return champs.filter((c) => c.roles.includes(role) && c.heroId !== s.me).sort((a, b) => (pr.get(b.heroId) ?? 0) - (pr.get(a.heroId) ?? 0));
  }, [champs, ratings.data, role, s.me, s.dataRank]);
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const found = query ? champs.filter((c) => c.heroId !== s.me && `${c.nameRU} ${c.nameEN}`.toLowerCase().includes(query)) : foes;

  // Конец матча: счёт и чистый враг одним нажатием
  const finish = (win: boolean) => act(win ? "победа" : "поражение", win ? { wins: (s.wins ?? 0) + 1, enemy: null } : { losses: (s.losses ?? 0) + 1, enemy: null });

  if (!key) return <p className="p-4 text-base text-txt-2">{note || "Загружаем пульт…"}</p>;
  const last = undo[undo.length - 1];
  return (
    <section>
      {/* Всегда на виду: что сейчас на стриме */}
      <div className="sticky top-0 z-20 -mx-3 bg-bg/85 px-3 pb-3 pt-3 sm:-mx-5 sm:px-5">
        {DEMO ? (
          <div className="glass-inset flex min-h-11 items-center justify-between gap-3 rounded-md px-3 text-sm text-txt-2">
            <span>Демо. Здесь живой вид стрима</span>
            <a href="#winrate" data-hit="" className="shrink-0 font-semibold text-txt underline decoration-line underline-offset-2">На сайт</a>
          </div>
        ) : (
          <Preview url={overlayUrl(key, "game")} />
        )}
        <div className="mt-2 flex items-center gap-2">
          <div role="tablist" aria-label="Разделы пульта" data-tray="" className="flex min-w-0 flex-1 gap-1 md:flex-none">
            {TABS.map(([k, name, short]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} aria-label={name} className={cn("press h-11 min-w-0 flex-1 whitespace-nowrap rounded-md px-1 text-sm font-semibold sm:px-3 md:flex-none md:px-4", tab === k ? on : "glass-ctl text-txt-2")}>
                <span className="md:hidden">{short}</span>
                <span className="hidden md:inline">{name}</span>
              </button>
            ))}
          </div>
          <button type="button" disabled={!last} onClick={back} aria-label={last ? `Отменить: ${last.what}` : "Отменить"} className="press glass-ctl flex h-11 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-semibold disabled:opacity-40 md:ml-auto">
            <Undo2 className="size-5" />
            <span className="hidden sm:inline">{last ? `Отменить: ${last.what}` : "Отменить"}</span>
          </button>
        </div>
        <p role="status" className={cn("mt-2 text-base text-bad", !note && "sr-only")}>{note}</p>
      </div>

      {/* Телефон: сначала конец матча, потом выбор */}
      {tab === "match" && (
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)] items-start gap-3 md:grid-cols-[minmax(0,1fr)_320px]">
          <div className="contents min-w-0 flex-col gap-3 md:flex">
            <div className="order-2 min-w-0"><Panel title="Я">
              <div className="flex flex-wrap gap-2">
                {mine.map((c) => c && <Face key={c.heroId} id={c.nameEN} name={nameOf(c)} size={56} active={c.heroId === s.me} onClick={() => pickMe(c.heroId)} />)}
                <button type="button" onClick={() => setPicker("me")} className="press glass-ctl h-[60px] rounded-md px-4 text-sm font-semibold">Другой</button>
              </div>
              {me && me.roles.length > 1 && (
                <SegmentedControl className="mt-3" fullWidth label="Линия" value={role} onChange={(r) => set({ role: r })} options={me.roles.map((r) => ({ value: r, label: LANE[r] }))} />
              )}
              {me && <BuildPick key={me.heroId} heroId={me.heroId} role={role} rank={s.dataRank ?? "master_plus"} picks={s.picks} onPick={pickBuild} />}
            </Panel>
            </div>
            <div className="order-3 min-w-0"><Panel title={me ? `Враг, ${LANE[role].toLowerCase()}` : "Враг"}>
              <form
                className="mb-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (query && found[0]) pickEnemy(found[0].heroId), setQ("");
                }}
              >
                <Input type="search" aria-label="Найти врага" placeholder="Имя, потом Enter" value={q} onChange={(e) => setQ(e.target.value)} />
              </form>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-1.5">
                {found.map((c) => (
                  <Face key={c.heroId} id={c.nameEN} name={nameOf(c)} size={48} active={c.heroId === s.enemy} onClick={() => (pickEnemy(c.heroId === s.enemy ? null : c.heroId), setQ(""))} />
                ))}
              </div>
              {!found.length && <p className="text-base text-txt-3">Никого не нашли</p>}
            </Panel></div>
          </div>
          <div className="contents min-w-0 flex-col gap-3 md:flex">
            <div className="order-1 min-w-0"><Panel title="Матч закончился">
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => finish(true)} className="press h-16 rounded-md bg-good text-lg font-extrabold text-txt-inv">Победа</button>
                <button type="button" onClick={() => finish(false)} className="press h-16 rounded-md bg-bad text-lg font-extrabold text-txt-inv">Поражение</button>
              </div>
              <div className="tnum mt-3 flex items-center justify-between font-display text-3xl font-extrabold">
                <button type="button" aria-label="Победы: минус один" disabled={!s.wins} onClick={() => act("счёт", { wins: (s.wins ?? 0) - 1 })} className={cn(btn, "w-12 disabled:opacity-40")}><Minus className="size-5" /></button>
                <p><span className="text-good">{s.wins ?? 0}</span> <span className="text-txt-3">:</span> <span className="text-bad">{s.losses ?? 0}</span></p>
                <button type="button" aria-label="Поражения: минус один" disabled={!s.losses} onClick={() => act("счёт", { losses: (s.losses ?? 0) - 1 })} className={cn(btn, "w-12 disabled:opacity-40")}><Minus className="size-5" /></button>
              </div>
              <Field label="Очки" value={s.points == null ? "" : String(s.points)} numeric onSave={(v) => { const points = v === "" ? null : Math.min(99999, Number(v)); act("очки", s.startPoints == null ? { points, startPoints: points } : { points }); }} />
            </Panel>
            </div>
            <div className="order-4 min-w-0"><Panel title="Донат">
              <DonationForm last={s.donation} onShow={(donation) => set({ donation })} onClear={() => set({ donation: null })} />
            </Panel></div>
          </div>
        </div>
      )}

      {tab === "show" && (
        <div className="mt-2 grid items-start gap-3 md:grid-cols-2">
          <Panel title="Рядом с матчапом">
            <p className="mb-2 text-sm text-txt-2">Во время матча по очереди. Между матчами показывается всё</p>
            <div className="grid grid-cols-3 gap-2">
              {BLOCKS.map(([k, name]) => {
                const checked = blocksOf(s).includes(k);
                return (
                  <button key={k} type="button" aria-pressed={checked} onClick={() => set({ blocks: BLOCKS.map(([b]) => b).filter((b) => (b === k ? !checked : blocksOf(s).includes(b))) })} className={cn("press min-h-11 rounded-md px-2 py-2 text-sm font-semibold", checked ? on : "glass-ctl text-txt-2")}>
                    {name}
                  </button>
                );
              })}
            </div>
          </Panel>
          <Panel title="Включить и убрать">
            <Toggle label="Ранг и очки" checked={s.showRank !== false} onChange={(showRank) => set({ showRank })} />
            <Toggle label="Победы и поражения" checked={s.showScore !== false} onChange={(showScore) => set({ showScore })} />
            <Toggle label="Цель эфира" checked={s.showGoal !== false} onChange={(showGoal) => set({ showGoal })} />
            <Toggle label="Донаты" checked={s.showDonation !== false} onChange={(showDonation) => set({ showDonation })} />
            <Toggle label="Чат" checked={s.showChat !== false} onChange={(showChat) => set({ showChat })} />
          </Panel>
        </div>
      )}

      {tab === "scenes" && (
        <div className="mt-2 grid items-start gap-3 md:grid-cols-2">
          <Panel title="Перед эфиром">
            <button type="button" className={cn(btn, "w-full")} onClick={() => act("новый эфир", { wins: 0, losses: 0, enemy: null, startPoints: s.points ?? null, donation: null })}>
              Новый эфир: обнулить счёт
            </button>
            <Field label="Цель: сколько побед за эфир, 0 убирает" value={String(s.goal ?? 10)} numeric onSave={(v) => set({ goal: Math.min(99, Number(v)) })} />
            <Field label="Тема эфира" value={s.topic ?? ""} max={42} onSave={(topic) => set({ topic })} />
            <Field label="Следующий стрим" value={s.nextStream ?? ""} max={40} onSave={(nextStream) => set({ nextStream })} />
          </Panel>
          <Panel title="Таймер">
            <p className="mb-2 text-sm text-txt-2">Для «Скоро начнём» и «Перерыв»: запустить на</p>
            <div className="grid grid-cols-4 gap-2">
              {[3, 5, 10, 15].map((m) => (
                <button key={m} type="button" className={btn} onClick={() => set({ timerEnd: Date.now() + m * 60_000 })}>{m} мин</button>
              ))}
            </div>
          </Panel>
        </div>
      )}

      {tab === "obs" && (
        <div className="mt-2 grid items-start gap-3 md:grid-cols-2">
          <Panel title="Настройки">
            {!s.twitch && <p className="mb-1 text-sm text-warn">Впиши канал Twitch: без него чата на стриме нет.</p>}
            <Field label="Ник на экране" value={s.nick ?? ""} max={16} onSave={(nick) => set({ nick })} />
            <Field label="Канал Twitch для чата" value={s.twitch ?? ""} max={60} onSave={(v) => set({ twitch: v.replace(/^.*twitch\.tv\//i, "").replace(/\W/g, "") })} />
          </Panel>
          <Panel title="Ранг">
            <div role="radiogroup" aria-label="Ранг" className="grid grid-cols-5 gap-2">
              {RANK_ICONS.map(([k, name]) => (
                <button key={k} type="button" role="radio" aria-checked={(s.rankIcon ?? "Sovereign") === k} aria-label={name} title={name} onClick={() => set({ rankIcon: k })} className={cn("press grid h-14 place-items-center rounded-md", (s.rankIcon ?? "Sovereign") === k ? on : "glass-ctl")}>
                  <img src={`/icons/ranks/${k}.webp`} alt="" className="h-11 w-11 object-contain" />
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="По каким играм считать винрейт">
            <SegmentedControl fullWidth label="Ранг данных" value={s.dataRank ?? "master_plus"} onChange={(dataRank) => set({ dataRank })} options={DATA_RANKS.map(([value, label]) => ({ value, label }))} />
          </Panel>
          <Panel title="Ссылки для OBS">
            <button type="button" aria-expanded={links} onClick={() => setLinks(!links)} className={cn(btn, "w-full")}>{links ? "Спрятать" : "Показать ссылки"}</button>
            {links && <>
            <p className="mb-3 mt-3 text-sm text-txt-2">Источник «Браузер», 1920 на 1080. Не показывай ссылки на стриме.</p>
            {SCENES.map(([k, name]) => (
              <CopyLink key={k} label={`Сцена «${name}»`} url={overlayUrl(key, k)} />
            ))}
            <button
              type="button"
              className={cn(btn, "mt-2 w-full text-txt-2")}
              onClick={() => confirm("Старые ссылки в OBS перестанут работать. Сделать новые?") && newOverlayKey().then(setKey, () => setNote("Новая ссылка не создалась. Попробуй ещё раз."))}
            >
              Сделать новые ссылки
            </button>
            </>}
          </Panel>
        </div>
      )}
      {picker && <EntityPickerDialog kind="champion" title="Мой чемпион" value={s.me ?? null} onPick={pickMe} onClose={() => setPicker(null)} onClear={() => pickMe(null)} />}
    </section>
  );
}

function Face({ id, name, size, active, onClick }: { id: string; name: string; size: number; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} aria-label={name} title={name} onClick={onClick} className={cn("press grid place-items-center rounded-md p-0.5", active && "bg-txt")}>
      <ChampAvatar id={id} size={size} />
    </button>
  );
}
function Field({ label, value, numeric, max, onSave }: { label: string; value: string; numeric?: boolean; max?: number; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const save = () => v.trim() !== value && onSave(v.trim());
  return (
    <form className="mt-3" onSubmit={(e) => (e.preventDefault(), save())}>
      <label className="block text-sm text-txt-2">
        {label}
        <span className="mt-1 flex gap-2">
          <Input value={v} maxLength={max} inputMode={numeric ? "numeric" : undefined} onChange={(e) => setV(numeric ? e.target.value.replace(/\D/g, "").slice(0, 5) : e.target.value)} />
          <button type="submit" disabled={v.trim() === value} className="press h-11 shrink-0 rounded-md bg-txt px-4 text-base font-bold text-txt-inv disabled:opacity-40">Сохранить</button>
        </span>
      </label>
    </form>
  );
}
/** Донат вручную: всплывает на стриме и остаётся последним. Когда подключим сервис донатов, он будет писать сюда же. */
function DonationForm({ last, onShow, onClear }: { last?: Donation | null; onShow: (d: Donation) => void; onClear: () => void }) {
  const [name, setName] = useState("");
  const [sum, setSum] = useState("");
  const [text, setText] = useState("");
  const ready = !!name.trim() && !!sum.trim();
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        onShow({ id: Date.now(), name: name.trim(), sum: sum.trim(), text: text.trim() });
        setName(""), setSum(""), setText("");
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <Input aria-label="От кого донат" placeholder="От кого" value={name} maxLength={22} onChange={(e) => setName(e.target.value)} />
        <Input aria-label="Сумма доната" placeholder="200 сом" value={sum} maxLength={10} onChange={(e) => setSum(e.target.value)} />
      </div>
      <Input aria-label="Текст доната" placeholder="Сообщение, можно пусто" value={text} maxLength={60} onChange={(e) => setText(e.target.value)} />
      <button type="submit" disabled={!ready} className={cn(btn, "disabled:opacity-40")}>Показать донат на стриме</button>
      {last && (
        <button type="button" className={cn(btn, "text-txt-2")} onClick={onClear}>
          <span className="truncate">Убрать последний: {last.name}, {last.sum}</span>
        </button>
      )}
    </form>
  );
}
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-between gap-3 text-base">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}
function CopyLink({ label, url }: { label: string; url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={cn(btn, "mt-2 w-full")} onClick={() => navigator.clipboard.writeText(url).then(() => (setDone(true), setTimeout(() => setDone(false), 2000)), () => prompt("Скопируй ссылку", url))}>
      <Copy className="size-4" />
      {done ? "Скопировано" : label}
    </button>
  );
}
/** Сцена «Игра», как в OBS, уменьшенная. Только полосы: место под игру в пульте не нужно. */
function Preview({ url }: { url: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(e.contentRect.width));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const h = 216;
  const k = w / 1920;
  return (
    <div ref={box} className="relative w-full overflow-hidden rounded-md" style={{ height: h * k }}>
      {k > 0 && <iframe key={url} title="Как видно на стриме" src={`${url}&compact`} tabIndex={-1} className="pointer-events-none absolute left-0 top-0 w-[1920px] origin-top-left border-0" style={{ height: h, transform: `scale(${k})`, colorScheme: "light" }} />}
    </div>
  );
}
