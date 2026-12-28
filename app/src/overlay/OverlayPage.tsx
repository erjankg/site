// «Пульт стрима» (#overlay?edit=1) — только для Эржана. Слева кнопки, справа живой вид того, что сейчас в OBS.
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { EntityPickerDialog } from "@/components/EntityPicker";
import { Panel } from "@/components/Panel";
import { SectionHeader } from "@/components/SectionHeader";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useIndex } from "@/live/hooks";
import type { TRole } from "@/live/types";
import { loadOverlay, newOverlayKey, overlayUrl, saveOverlay, type Block, type Donation, type OverlayState, type RankIconName, type Scene } from "./overlay";

const LANE: Record<TRole, string> = { Baron: "Топ", Jungle: "Лес", Mid: "Мид", Dragon: "АДК", Support: "Сапп" };
const RANK_ICONS: [RankIconName, string][] = [["Diamond", "Алмаз"], ["Master", "Мастер"], ["Grandmaster", "Грандмастер"], ["Challenger", "Претендент"], ["Sovereign", "Суверен"]];
const BLOCKS: [Block, string][] = [["build", "Сборка"], ["runes", "Руны"], ["counters", "Контрпики"], ["duo", "Дуэты"], ["spells", "Заклинания"], ["all", "Все по очереди"]];
const DATA_RANKS = [["diamond_plus", "Алмаз+"], ["master_plus", "Мастер+"], ["challenger", "Прет.+"], ["apex", "Высший"]] as const;
const SCENES: [Scene, string][] = [["start", "Скоро начнём"], ["game", "Игра"], ["draft", "Драфт"], ["talk", "Общение"], ["break", "Перерыв"], ["end", "Конец"]];
const btn = "press glass-ctl flex h-12 items-center justify-center gap-2 rounded-md px-3 text-base font-semibold";
const on = "bg-txt text-txt-inv";

export function OverlayPage() {
  const index = useIndex();
  const champs = index.data?.champions ?? [];
  const [key, setKey] = useState<string | null>(null);
  const [s, setS] = useState<OverlayState>({});
  const [note, setNote] = useState("");
  const [picker, setPicker] = useState<"me" | "enemy" | null>(null);
  const [scene, setScene] = useState<Scene>("game");
  const pending = useRef(0);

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
  const pick = (who: "me" | "enemy", id: string | null) => {
    if (who === "enemy") set({ enemy: id });
    else set({ me: id, enemy: null, role: champs.find((c) => c.heroId === id)?.roles[0] ?? null });
    setPicker(who === "me" && id ? "enemy" : null);
  };
  const me = champs.find((c) => c.heroId === s.me);
  const enemy = champs.find((c) => c.heroId === s.enemy);

  if (!key) return <p className="p-4 text-base text-txt-2">{note || "Загружаем пульт…"}</p>;
  return (
    <section className="mx-auto flex w-full max-w-[1280px] flex-col gap-4">
      <SectionHeader title="Пульт стрима" />
      <p role="status" className={cn("text-base text-bad", !note && "sr-only")}>{note}</p>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Матч">
            <div className="grid grid-cols-2 gap-2">
              <ChampButton label="Я" name={me?.nameRU || me?.nameEN} icon={me?.nameEN} onClick={() => setPicker("me")} />
              <ChampButton label="Враг" name={enemy?.nameRU || enemy?.nameEN} icon={enemy?.nameEN} onClick={() => setPicker("enemy")} />
            </div>
            {me && me.roles.length > 1 && (
              <SegmentedControl className="mt-2" fullWidth label="Линия" value={s.role ?? me.roles[0]} onChange={(role) => set({ role })} options={me.roles.map((r) => ({ value: r, label: LANE[r] }))} />
            )}
          </Panel>
          <Panel title="Счёт за эфир">
            <Counter label="Победы" value={s.wins ?? 0} tone="text-good" onChange={(wins) => set({ wins })} />
            <Counter label="Поражения" value={s.losses ?? 0} tone="text-bad" onChange={(losses) => set({ losses })} />
            <button type="button" className={cn(btn, "mt-3 w-full")} onClick={() => confirm("Обнулить победы и поражения?") && set({ wins: 0, losses: 0, startPoints: s.points ?? null })}>
              Новый эфир: обнулить счёт
            </button>
          </Panel>
          <Panel title="Цель и донат">
            <Field label="Цель: сколько побед за эфир" value={String(s.goal ?? 10)} numeric onSave={(v) => set({ goal: Math.min(99, Number(v)) })} />
            <DonationForm last={s.donation} onShow={(donation) => set({ donation })} onClear={() => set({ donation: null })} />
          </Panel>
          <Panel title="Заставки">
            <p className="mb-2 text-sm text-txt-2">Таймер для «Скоро начнём» и «Перерыв»: запустить на</p>
            <div className="grid grid-cols-4 gap-2">
              {[3, 5, 10, 15].map((m) => (
                <button key={m} type="button" className={btn} onClick={() => set({ timerEnd: Date.now() + m * 60_000 })}>{m} мин</button>
              ))}
            </div>
            <Field label="Тема эфира" value={s.topic ?? ""} max={42} onSave={(topic) => set({ topic })} />
            <Field label="Следующий стрим" value={s.nextStream ?? ""} max={40} onSave={(nextStream) => set({ nextStream })} />
          </Panel>
          <Panel title="Ранг и очки">
            <div role="radiogroup" aria-label="Ранг" className="grid grid-cols-5 gap-2">
              {RANK_ICONS.map(([k, name]) => (
                <button key={k} type="button" role="radio" aria-checked={(s.rankIcon ?? "Sovereign") === k} aria-label={name} title={name} onClick={() => set({ rankIcon: k })} className={cn("press grid h-14 place-items-center rounded-md", (s.rankIcon ?? "Sovereign") === k ? on : "glass-ctl")}>
                  <img src={`/icons/ranks/${k}.webp`} alt="" className="h-11 w-11 object-contain" />
                </button>
              ))}
            </div>
            <Field label="Очки" value={s.points == null ? "" : String(s.points)} numeric onSave={(v) => { const points = v === "" ? null : Math.min(99999, Number(v)); set(s.startPoints == null ? { points, startPoints: points } : { points }); }} />
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Как видно на стриме">
            <div role="radiogroup" aria-label="Сцена" className="mb-3 grid grid-cols-3 gap-2">
              {SCENES.map(([k, name]) => (
                <button key={k} type="button" role="radio" aria-checked={scene === k} onClick={() => setScene(k)} className={cn("press h-11 rounded-md px-2 text-sm font-semibold", scene === k ? on : "glass-ctl text-txt-2")}>
                  {name}
                </button>
              ))}
            </div>
            <Preview url={overlayUrl(key, scene)} />
          </Panel>
          <Panel title="Что показывать">
            <div role="radiogroup" aria-label="Блок рядом с матчапом" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {BLOCKS.map(([k, name]) => (
                <button key={k} type="button" role="radio" aria-checked={(s.block ?? "build") === k} onClick={() => set({ block: k })} className={cn("press h-11 rounded-md px-2 text-sm font-semibold", (s.block ?? "build") === k ? on : "glass-ctl text-txt-2")}>
                  {name}
                </button>
              ))}
            </div>
            <Toggle label="Ранг и очки" checked={s.showRank !== false} onChange={(showRank) => set({ showRank })} />
            <Toggle label="Победы и поражения" checked={s.showScore !== false} onChange={(showScore) => set({ showScore })} />
            <Toggle label="Цель эфира" checked={s.showGoal !== false} onChange={(showGoal) => set({ showGoal })} />
            <Toggle label="Донаты" checked={s.showDonation !== false} onChange={(showDonation) => set({ showDonation })} />
            <Toggle label="Чат" checked={s.showChat !== false} onChange={(showChat) => set({ showChat })} />
          </Panel>
          <Panel title="Настройки">
            {!s.twitch && <p className="mb-1 text-sm text-warn">Впиши канал Twitch: без него чата на стриме нет.</p>}
            <Field label="Ник на экране" value={s.nick ?? ""} max={16} onSave={(nick) => set({ nick })} />
            <Field label="Канал Twitch для чата" value={s.twitch ?? ""} max={60} onSave={(v) => set({ twitch: v.replace(/^.*twitch\.tv\//i, "").replace(/\W/g, "") })} />
            <p className="mb-2 mt-4 text-sm text-txt-2">По каким играм считать винрейт</p>
            <SegmentedControl fullWidth label="Ранг данных" value={s.dataRank ?? "master_plus"} onChange={(dataRank) => set({ dataRank })} options={DATA_RANKS.map(([value, label]) => ({ value, label }))} />
          </Panel>
          <Panel title="Ссылки для OBS">
            <p className="mb-3 text-sm text-txt-2">Источник «Браузер», 1920 на 1080. Не показывай ссылки на стриме.</p>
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
          </Panel>
        </div>
      </div>
      {picker && (
        <EntityPickerDialog key={picker} kind="champion" title={picker === "me" ? "Мой чемпион" : "Враг на линии"} value={(picker === "me" ? s.me : s.enemy) ?? null} onPick={(id) => pick(picker, id)} onClose={() => setPicker(null)} onClear={() => pick(picker, null)} />
      )}
    </section>
  );
}

function ChampButton({ label, name, icon, onClick }: { label: string; name?: string | null; icon?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press glass-ctl flex min-w-0 items-center gap-3 rounded-md p-2 text-left">
      {icon ? <ChampAvatar id={icon} size={52} /> : <span className="grid size-[52px] shrink-0 place-items-center rounded-md bg-surface-3 text-txt-3"><Plus className="size-6" /></span>}
      <span className="min-w-0">
        <span className="block text-sm text-txt-3">{label}</span>
        <span className="block truncate text-base font-semibold">{name ?? "Выбрать"}</span>
      </span>
    </button>
  );
}
function Counter({ label, value, tone, onChange }: { label: string; value: number; tone: string; onChange: (v: number) => void }) {
  return (
    <div className="mt-2 flex items-center gap-2 first:mt-0">
      <span className="flex-1 text-base">{label}</span>
      <button type="button" aria-label={`${label}: минус один`} disabled={!value} onClick={() => onChange(value - 1)} className={cn(btn, "w-14 disabled:opacity-40")}><Minus className="size-5" /></button>
      <span className={cn("tnum w-12 text-center font-display text-2xl font-extrabold", tone)}>{value}</span>
      <button type="button" aria-label={`${label}: плюс один`} onClick={() => onChange(value + 1)} className={cn(btn, "w-14")}><Plus className="size-5" /></button>
    </div>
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
      className="mt-4 flex flex-col gap-2"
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
/** Та же страница, что в OBS, уменьшенная. Серое посередине — место игры. */
function Preview({ url }: { url: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setK(e.contentRect.width / 1920));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={box} className="relative w-full overflow-hidden rounded-md bg-surface-3" style={{ height: 1080 * k }}>
      {k > 0 && <iframe key={url} title="Как видно на стриме" src={url} tabIndex={-1} className="pointer-events-none absolute left-0 top-0 h-[1080px] w-[1920px] origin-top-left border-0" style={{ transform: `scale(${k})`, colorScheme: "light" }} />}
    </div>
  );
}
