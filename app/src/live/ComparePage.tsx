// Вкладка «Сравнение» на живых данных: два слепка (changes.json: from → to, сейчас 7.3 → 7.3h) + счётчик wr-calc.mjs.
//  А) Чемпион против себя: чемпион из патча A и патча B, предметы одинаковые.
//  Б) Предмет против себя: один чемпион (патч B), предмет из патча A и патча B, остальные предметы одинаковые.
// Табло: показатели и умения — было / стало / разница. better зелёный, worse красный, same серый.
// a или b = null → «не посчитано» + причина. Предметы с пассивкой (notModeled) — пометка «пассивка не посчитана».
// Изменения Riot, не вошедшие в счётчик (official[].inCalc === false), показываем текстом.
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { SectionHeader as PageHeader } from "@/components/SectionHeader";
import { LevelSlider } from "@/components/LevelSlider";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { loadCalc } from "./baseStatsLive";
import {
  loadChanges,
  loadPatches,
  loadSnapChampions,
  loadSnapItems,
  useLoad,
  type ChangeEntry,
  type ChangeType,
  type SnapChampion,
  type SnapItem,
} from "./patchLive";

type Verdict = "better" | "worse" | "same";
interface CmpRow {
  key: string;
  label: string;
  a: number | null;
  b: number | null;
  diff: number | null;
  verdict: Verdict;
  why?: string | null;
}
interface CmpResult {
  stats: CmpRow[];
  spells: { slot: string; slotLabel: string; icon?: string; ranks: { rank: number; rows: CmpRow[] }[] }[];
  notModeled: string[];
}
type Side = { champ: SnapChampion; level: number; items: SnapItem[] };
type CompareFn = (a: Side, b: Side) => CmpResult;

type Mode = "champ" | "item";
const MAX_EXTRA = 5;
const ruName = (x: { names?: Partial<Record<string, string>>; nameEN?: string; nameCN?: string } | undefined) =>
  x?.names?.ru || x?.names?.en || x?.nameEN || x?.nameCN || "—";

const TYPE_CLS: Record<ChangeType, string> = {
  buff: "text-good ring-good/40",
  nerf: "text-bad ring-bad/40",
  adjust: "text-txt-2 ring-line",
  new: "text-gold ring-gold/40",
  removed: "text-txt-3 ring-line",
};
const TYPE_LABEL: Record<ChangeType, string> = { buff: "баф", nerf: "нерф", adjust: "правка", new: "новое", removed: "удалено" };
const VERDICT_CLS: Record<Verdict, string> = { better: "text-good", worse: "text-bad", same: "text-txt-3" };

export function ComparePage() {
  const patches = useLoad("patches", loadPatches);
  const current = patches.data?.current ?? null;
  const changes = useLoad(current ? `changes:${current}` : null, () => loadChanges(current!));
  const from = changes.data?.from ?? null;
  const to = changes.data?.to ?? null;

  const [mode, setMode] = useState<Mode>("item");
  const champsA = useLoad(from && mode === "champ" ? `champs:${from}` : null, () => loadSnapChampions(from!));
  const champsB = useLoad(to ? `champs:${to}` : null, () => loadSnapChampions(to!));
  const itemsA = useLoad(from ? `items:${from}` : null, () => loadSnapItems(from!));
  const itemsB = useLoad(to ? `items:${to}` : null, () => loadSnapItems(to!));
  const [calc, setCalc] = useState<CompareFn | null>(null);
  const [calcErr, setCalcErr] = useState(false);
  useEffect(() => {
    loadCalc().then(
      (c) => setCalc(() => (c as unknown as { compare: CompareFn }).compare),
      () => setCalcErr(true),
    );
  }, []);

  const entries = Array.isArray(changes.data?.entries) ? changes.data!.entries : [];
  const champEntries = entries.filter((e) => e.kind === "champion");
  const itemEntries = entries.filter((e) => e.kind === "item");

  const [champId, setChampId] = useState<string | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const [extra, setExtra] = useState<string[]>([]);
  const [level, setLevel] = useState(15);
  // По умолчанию — первый изменённый чемпион / предмет.
  useEffect(() => {
    if (!champId && champEntries[0]) setChampId(champEntries[0].id);
    if (!itemId && itemEntries[0]) setItemId(itemEntries[0].id);
  }, [champEntries, itemEntries, champId, itemId]);

  const champList = useMemo(
    () => Object.values(champsB.data ?? {}).sort((a, b) => ruName(a).localeCompare(ruName(b), "ru")),
    [champsB.data],
  );
  const itemList = useMemo(
    () =>
      Object.values(itemsB.data ?? {})
        .filter((i) => i.tier !== "basic")
        .sort((a, b) => ruName(a).localeCompare(ruName(b), "ru")),
    [itemsB.data],
  );

  // Собираем стороны.
  const sides = useMemo((): { a: Side; b: Side; note?: string } | null => {
    const cB = champId ? champsB.data?.[champId] : undefined;
    if (!cB || !itemsB.data) return null;
    const same = extra.map((id) => itemsB.data![id]).filter(Boolean);
    if (mode === "champ") {
      const cA = champsA.data?.[champId!];
      if (!champsA.data) return null;
      if (!cA) return { a: { champ: cB, level, items: same }, b: { champ: cB, level, items: same }, note: `Чемпиона не было в патче ${from}.` };
      return { a: { champ: cA, level, items: same }, b: { champ: cB, level, items: same } };
    }
    if (!itemId || !itemsA.data) return null;
    const iA = itemsA.data[itemId];
    const iB = itemsB.data[itemId];
    if (!iB) return null;
    if (!iA) return { a: { champ: cB, level, items: same }, b: { champ: cB, level, items: [iB, ...same] }, note: `Предмета не было в патче ${from} — слева без него.` };
    return { a: { champ: cB, level, items: [iA, ...same] }, b: { champ: cB, level, items: [iB, ...same] } };
  }, [mode, champId, itemId, extra, level, champsA.data, champsB.data, itemsA.data, itemsB.data, from]);

  const result = useMemo(() => (calc && sides ? calc(sides.a, sides.b) : null), [calc, sides]);
  // В режиме «Предмет» цена тоже меняется в патчах — счётчик её не считает, добавляем строкой (дешевле = лучше).
  const priceRow = useMemo((): CmpRow | null => {
    if (mode !== "item" || !itemId) return null;
    const pa = itemsA.data?.[itemId]?.price ?? null;
    const pb = itemsB.data?.[itemId]?.price ?? null;
    if (pa == null && pb == null) return null;
    const diff = pa != null && pb != null ? pb - pa : null;
    return { key: "price", label: "Цена, золото", a: pa, b: pb, diff, verdict: !diff ? "same" : diff < 0 ? "better" : "worse" };
  }, [mode, itemId, itemsA.data, itemsB.data]);

  const focusEntry: ChangeEntry | undefined =
    mode === "champ" ? champEntries.find((e) => e.id === champId) : itemEntries.find((e) => e.id === itemId);
  const notInCalc = (focusEntry?.official ?? []).filter((o) => o.inCalc === false);

  const loading =
    patches.loading || changes.loading || champsB.loading || itemsB.loading || (mode === "champ" && champsA.loading) || (mode === "item" && itemsA.loading) || (!calc && !calcErr);
  const error = patches.error || changes.error || champsA.error || champsB.error || itemsA.error || itemsB.error || (calcErr && "calc");

  const champName = ruName(champId ? champsB.data?.[champId] : undefined);
  const itemName = ruName(itemId ? itemsB.data?.[itemId] : undefined);
  const leftLabel = mode === "champ" ? `${champName} · ${from ?? "A"}` : `${itemName} · ${from ?? "A"}`;
  const rightLabel = mode === "champ" ? `${champName} · ${to ?? "B"}` : `${itemName} · ${to ?? "B"}`;

  return (
    <section className="mx-auto flex w-full max-w-[860px] flex-col gap-3">
      <PageHeader title="Сравнение" />
      <p className="px-1 text-xs text-txt-3">
        {from && to ? `Патч ${from} → ${to}. ` : ""}В цифрах сравнить можно только эти два патча — для остальных смотри список изменений во вкладке «Патч».
      </p>

      <div className="flex gap-1.5">
        {(
          [
            { k: "item", l: "Предмет: до / после" },
            { k: "champ", l: "Чемпион: до / после" },
          ] as { k: Mode; l: string }[]
        ).map((m) => (
          <button
            key={m.k}
            type="button"
            onClick={() => setMode(m.k)}
            className={cn("press h-9 flex-1 rounded-md px-3 text-sm font-semibold", mode === m.k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            {m.l}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-bad">Не удалось загрузить данные для сравнения. Обнови страницу чуть позже.</p>}

      {/* Что изменилось — быстрый выбор */}
      {(mode === "champ" ? champEntries : itemEntries).length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="px-1 text-xs text-txt-3">Изменились в {to}:</p>
          <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {(mode === "champ" ? champEntries : itemEntries).map((e) => {
              const on = mode === "champ" ? champId === e.id : itemId === e.id;
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => (mode === "champ" ? setChampId(e.id) : setItemId(e.id))}
                  className={cn("press flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ring-1", TYPE_CLS[e.type], on ? "bg-txt/15" : "glass-ctl")}
                >
                  {e.names?.ru || e.nameEN}
                  <span className="font-normal opacity-70">{TYPE_LABEL[e.type]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Выбор */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Pick label="Чемпион" value={champId ?? ""} onChange={setChampId} options={champList.map((c) => [c.id, ruName(c)])} />
        {mode === "item" && <Pick label="Предмет" value={itemId ?? ""} onChange={setItemId} options={itemList.map((i) => [i.id, ruName(i)])} />}
        <div className="glass-ctl flex items-center rounded-md px-3 py-1.5 sm:col-span-2">
          <LevelSlider value={level} onChange={setLevel} className="w-full" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-1 text-xs text-txt-3">{mode === "item" ? "Остальные предметы (одинаковые у обоих):" : "Предметы (одинаковые у обоих):"}</span>
        {extra.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setExtra((v) => v.filter((x) => x !== id))}
            className="press flex h-8 items-center gap-1.5 rounded-md bg-txt/10 px-2 text-xs font-medium text-txt"
            title="Убрать"
          >
            <GameIcon kind="items" name="" size={20} fallbackSrc={itemsB.data?.[id]?.icon} />
            {ruName(itemsB.data?.[id])} ✕
          </button>
        ))}
        {extra.length < MAX_EXTRA && (
          <select
            value=""
            onChange={(e) => e.target.value && setExtra((v) => [...v, e.target.value])}
            className="glass-ctl h-8 rounded-md bg-transparent px-2 text-xs text-txt-2 outline-none"
          >
            <option value="" className="bg-pop">
              + добавить предмет
            </option>
            {itemList
              .filter((i) => !extra.includes(i.id) && !(mode === "item" && i.id === itemId))
              .map((i) => (
                <option key={i.id} value={i.id} className="bg-pop text-txt">
                  {ruName(i)}
                </option>
              ))}
          </select>
        )}
      </div>

      {loading && !result && <p className="py-6 text-center text-sm text-txt-3">Загружаю данные патчей и считаю…</p>}
      {sides?.note && <p className="px-1 text-xs text-gold">{sides.note}</p>}

      {notInCalc.length > 0 && (
        <div className="surface rounded-xl px-3 py-2.5">
          <p className="mb-1 text-xs font-semibold text-txt-2">Изменения Riot, которые счётчик не учитывает:</p>
          <ul className="flex flex-col gap-0.5">
            {notInCalc.map((o, i) => (
              <li key={i} className="text-[13px] leading-snug text-txt-2">
                {o.partRu || o.part ? <span className="font-semibold">{o.partRu || o.part}: </span> : null}
                {o.lineRu || o.line} <span className="text-txt-3">({o.patch})</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result && sides && (
        <>
          <div className="flex items-center gap-2 px-1">
            <ChampAvatar id={sides.b.champ.nameEN} size={32} />
            <span className="text-sm font-semibold">{champName}</span>
            <span className="text-xs text-txt-3">· уровень {level}</span>
          </div>
          <Board title="Показатели" left={leftLabel} right={rightLabel} rows={priceRow ? [priceRow, ...result.stats] : result.stats} />
          {result.notModeled.length > 0 && (
            <p className="px-1 text-xs text-gold">Пассивка не посчитана: {result.notModeled.join(", ")}.</p>
          )}
          <h2 className="px-1 pt-1 text-sm font-bold text-txt-2">Умения</h2>
          {result.spells.map((s) => (
            <SpellBoard key={s.slot} s={s} left={leftLabel} right={rightLabel} />
          ))}
        </>
      )}
      <p className="px-1 text-[11px] text-txt-3">Зелёный — стало лучше, красный — хуже, серый — без изменений. «Не посчитано» — счётчик не понял эту часть формулы.</p>
    </section>
  );
}

function Pick({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="glass-ctl flex min-w-0 items-center justify-between gap-2 rounded-md px-3 py-2 text-sm">
      <span className="shrink-0 text-txt-3">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 truncate bg-transparent text-right font-semibold text-txt outline-none">
        {options.map(([id, name]) => (
          <option key={id} value={id} className="bg-pop text-txt">
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

const GRID = "grid grid-cols-[minmax(0,1fr)_4.25rem_4.25rem_3.75rem] items-center gap-1 sm:grid-cols-[minmax(0,1fr)_6rem_6rem_5rem]";
const fmt = (v: number | null) => (v == null ? "" : Number.isInteger(v) ? String(v) : v.toFixed(1));

function Board({ title, left, right, rows }: { title?: string; left: string; right: string; rows: CmpRow[] }) {
  return (
    <div className="surface overflow-hidden rounded-xl">
      <div className={cn(GRID, "border-b border-line px-3 py-2 text-[11px] font-semibold text-txt-3")}>
        <span>{title ?? "Показатель"}</span>
        <span className="truncate text-right" title={left}>
          {left.split(" · ")[1] ?? "A"}
        </span>
        <span className="truncate text-right" title={right}>
          {right.split(" · ")[1] ?? "B"}
        </span>
        <span className="text-right">Разница</span>
      </div>
      {rows.map((r, i) => (
        <BoardRow key={`${r.key}-${i}`} r={r} />
      ))}
    </div>
  );
}

function BoardRow({ r }: { r: CmpRow }) {
  const none = r.a == null || r.b == null;
  return (
    <div className={cn(GRID, "border-b border-line/40 px-3 py-1.5 text-sm last:border-b-0")}>
      <span className="min-w-0 truncate text-txt-2" title={r.label}>
        {r.label}
      </span>
      {none ? (
        <span className="col-span-3 text-right text-xs text-txt-3" title={r.why ?? undefined}>
          не посчитано{r.why ? ` — ${r.why}` : ""}
        </span>
      ) : (
        <>
          <span className="tnum text-right">{fmt(r.a)}</span>
          <span className="tnum text-right font-semibold">{fmt(r.b)}</span>
          <span className={cn("tnum text-right text-xs font-bold", VERDICT_CLS[r.verdict])}>
            {r.diff == null || r.diff === 0 ? "—" : r.diff > 0 ? `+${fmt(r.diff)}` : fmt(r.diff)}
          </span>
        </>
      )}
    </div>
  );
}

function SpellBoard({ s, left, right }: { s: CmpResult["spells"][number]; left: string; right: string }) {
  const [ri, setRi] = useState(s.ranks.length - 1);
  const rank = s.ranks[Math.min(ri, s.ranks.length - 1)];
  const changed = s.ranks.some((k) => k.rows.some((r) => r.verdict !== "same"));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 px-1">
        {s.icon && <GameIcon kind="spells" name="" size={28} round={false} fallbackSrc={s.icon} />}
        <span className="text-sm font-semibold">{s.slotLabel}</span>
        {changed && <span className="rounded-sm bg-txt/10 px-1 text-[10px] font-bold text-txt-2">ИЗМЕНЕНО</span>}
        {s.ranks.length > 1 && (
          <span className="ml-auto flex gap-1">
            {s.ranks.map((k, i) => (
              <button
                key={k.rank}
                type="button"
                onClick={() => setRi(i)}
                className={cn("press h-7 w-7 rounded-md text-xs font-semibold", i === ri ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
                title={`Ранг ${k.rank}`}
              >
                {k.rank}
              </button>
            ))}
          </span>
        )}
      </div>
      {rank && rank.rows.length > 0 ? (
        <Board title={`Ранг ${rank.rank}`} left={left} right={right} rows={rank.rows} />
      ) : (
        <p className="px-1 text-xs text-txt-3">Цифр у умения нет.</p>
      )}
    </div>
  );
}
