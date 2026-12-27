// Вкладка «Сравнение»: любые два патча с 7.0. Цифры старых патчей = сегодняшний слепок, отмотанный назад
// по патч-нотам Riot (history.json, data-pipeline/build-history.mjs), считает wr-calc.mjs.
//  Предмет / руна / чемпион против себя: слева патч A, справа патч B; сборка одинаковая и по желанию.
// better зелёный, worse красный. Что в цифры не вошло — показываем строками Riot.
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { SectionHeader as PageHeader } from "@/components/SectionHeader";
import { LevelSlider } from "@/components/LevelSlider";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { PatchBadge } from "@/components/PatchBadge";
import { EntityPicker } from "@/components/EntityPicker";
import { loadCalc } from "./baseStatsLive";
import { loadHistory, loadPatches, loadSnapChampions, loadSnapItems, loadSnapRunes, useLoad, type HistoryFile, type SnapChampion, type SnapItem, type SnapRune } from "./patchLive";
import { getLang } from "@/i18n";

type Verdict = "better" | "worse" | "same";
interface CmpRow {
  key: string;
  label: string;
  varKey?: string;
  a: number | null;
  b: number | null;
  diff: number | null;
  verdict: Verdict;
  why?: string | null;
}
interface CmpSpell {
  slot: string;
  slotLabel: string;
  icon?: string;
  ranks: { rank: number; rows: CmpRow[] }[];
}
interface CmpResult {
  stats: CmpRow[];
  spells: CmpSpell[];
  passives?: { id: string; name: string; rows: CmpRow[] }[];
  notModeled: string[];
}
type Side = { champ: SnapChampion; level: number; items: SnapItem[]; runes?: SnapRune[] };
interface Calc {
  compare: (a: Side, b: Side) => CmpResult;
  entityAt: <T>(h: HistoryFile, kind: Kind, entity: T, patch: string) => T;
  patchOrder: (p: string) => number;
}

type Kind = "champion" | "item" | "rune";
const MAX_EXTRA = 5;
const ruName = (x: { names?: Partial<Record<string, string>>; nameEN?: string; nameCN?: string } | undefined) =>
  (getLang() === "ru" ? x?.names?.ru || x?.names?.en : x?.names?.en || x?.names?.ru) || x?.nameEN || x?.nameCN || "—";

type Tag = "buff" | "nerf" | "adjust" | "new";
const TYPE_LABEL: Record<Tag, string> = { buff: "баф", nerf: "нерф", adjust: "правка", new: "новое" };
const VERDICT_CLS: Record<Verdict, string> = { better: "text-good", worse: "text-bad", same: "text-txt-3" };
const MODES: { k: Kind; l: string }[] = [
  { k: "item", l: "Предмет" },
  { k: "champion", l: "Чемпион" },
  { k: "rune", l: "Руна" },
];

export function ComparePage() {
  const patches = useLoad("patches", loadPatches);
  const current = patches.data?.current ?? null;
  const history = useLoad(current ? `history:${current}` : null, () => loadHistory(current!));
  const champs = useLoad(current ? `champs:${current}` : null, () => loadSnapChampions(current!));
  const items = useLoad(current ? `items:${current}` : null, () => loadSnapItems(current!));
  const runes = useLoad(current ? `runes:${current}` : null, () => loadSnapRunes(current!));
  const [calc, setCalc] = useState<Calc | null>(null);
  const [calcErr, setCalcErr] = useState(false);
  useEffect(() => {
    loadCalc().then(
      (c) => setCalc(c as unknown as Calc),
      () => setCalcErr(true),
    );
  }, []);

  const [mode, setMode] = useState<Kind>("item");
  const [pair, setPair] = useState<{ from: string; to: string } | null>(null);
  const [picked, setPicked] = useState<Partial<Record<Kind, string>>>({});
  const [extra, setExtra] = useState<string[]>([]);
  const [level, setLevel] = useState(15);
  const [allText, setAllText] = useState(false);

  const h = history.data;
  const list = useMemo(() => h?.patches.map((p) => p.patch) ?? [], [h]); // от нового к старому
  const to = pair?.to ?? list[0] ?? "";
  const from = pair?.from ?? (list.includes("7.3") && to !== "7.3" ? "7.3" : (list[1] ?? ""));
  const at = (p: string) => list.indexOf(p);
  const setFrom = (p: string) => setPair({ from: p, to: at(p) > at(to) ? to : list[Math.max(0, at(p) - 1)] });
  const setTo = (p: string) => setPair({ to: p, from: at(from) > at(p) ? from : list[Math.min(list.length - 1, at(p) + 1)] });

  const dict = { champion: champs.data, item: items.data, rune: runes.data } as Record<Kind, Record<string, SnapChampion | SnapItem | SnapRune> | null>;
  const ready = !!(calc && h && champs.data && items.data && runes.data && from && to);
  const inRange = (p: string) => at(p) >= at(to) && at(p) < at(from);

  const championId = picked.champion ?? Object.values(champs.data ?? {}).find((c) => c.nameEN === "Garen")?.id ?? "";

  // Что менялось между выбранными патчами (цифрами или текстом Riot).
  const changed = useMemo(() => {
    if (!ready) return [];
    const ids = new Set<string>();
    for (const [id, l] of Object.entries(h!.undo[mode])) if (l.some((u) => inRange(u.p))) ids.add(id);
    for (const [id, l] of Object.entries(h!.text[mode])) if (l.some((u) => inRange(u.p))) ids.add(id);
    const tester = champs.data![championId];
    const out: { id: string; name: string; tag: Tag }[] = [];
    for (const id of ids) {
      const e = dict[mode]![id];
      if (!e) continue;
      const born = mode === "item" ? h!.born.item[id] : undefined;
      if (born && inRange(born)) {
        out.push({ id, name: ruName(e), tag: "new" });
        continue;
      }
      const [a, b] = [from, to].map((p) => calc!.entityAt(h!, mode, e, p));
      const side = (x: typeof a): Side =>
        mode === "champion" ? { champ: x as SnapChampion, level: 15, items: [] } : mode === "item" ? { champ: tester, level: 15, items: [x as SnapItem] } : { champ: tester, level: 15, items: [], runes: [x as SnapRune] };
      const r = calc!.compare(side(a), side(b));
      const v = [...r.stats, ...(r.passives ?? []).flatMap((p) => p.rows), ...(mode === "champion" ? r.spells.flatMap((x) => x.ranks.flatMap((k) => k.rows)) : [])].map((x) => x.verdict);
      const price = mode === "item" ? ((b as SnapItem).price ?? 0) - ((a as SnapItem).price ?? 0) : 0;
      const up = v.includes("better") || price < 0;
      const down = v.includes("worse") || price > 0;
      out.push({ id, name: ruName(e), tag: up && !down ? "buff" : down && !up ? "nerf" : "adjust" });
    }
    return out.sort((x, y) => x.name.localeCompare(y.name, "ru"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, h, mode, from, to, mode === "champion" ? "" : championId]);

  const subjectId = (mode === "champion" ? picked.champion : picked[mode]) ?? changed[0]?.id ?? (mode === "champion" ? championId : Object.keys(dict[mode] ?? {})[0]);
  const champId = mode === "champion" ? subjectId : championId;

  const options = (k: Kind): [string, string][] =>
    Object.values(dict[k] ?? {})
      .filter((x) => (k === "item" ? (x as SnapItem).tier !== "basic" : k === "rune" ? (x as SnapRune).selectable !== false : true))
      .map((x) => [x.id, ruName(x)] as [string, string])
      .sort((a, b) => a[1].localeCompare(b[1], "ru"));

  const view = useMemo(() => {
    if (!ready || !subjectId || !champId) return null;
    const subject = dict[mode]![subjectId];
    if (!subject) return null;
    const A = calc!.entityAt(h!, mode, subject, from);
    const B = calc!.entityAt(h!, mode, subject, to);
    const champNow = calc!.entityAt(h!, "champion", champs.data![champId], to);
    const same = extra.filter((id) => !(mode === "item" && id === subjectId)).map((id) => calc!.entityAt(h!, "item", items.data![id], to));
    const born = mode === "item" ? h!.born.item[subjectId] : undefined;
    const isNew = !!born && at(born) < at(from);
    const a: Side = { champ: mode === "champion" ? (A as SnapChampion) : champNow, level, items: mode === "item" && !isNew ? [A as SnapItem, ...same] : same, runes: mode === "rune" ? [A as SnapRune] : [] };
    const b: Side = { champ: mode === "champion" ? (B as SnapChampion) : champNow, level, items: mode === "item" ? [B as SnapItem, ...same] : same, runes: mode === "rune" ? [B as SnapRune] : [] };
    const r = calc!.compare(a, b);
    const stats = [...r.stats];
    if (mode === "item") {
      const pa = isNew ? null : ((A as SnapItem).price ?? null);
      const pb = (B as SnapItem).price ?? null;
      const diff = pa != null && pb != null ? pb - pa : null;
      stats.unshift({ key: "price", label: "Цена, золото", a: pa, b: pb, diff, verdict: !diff ? "same" : diff < 0 ? "better" : "worse", why: pa == null ? `появился в ${born}` : null });
    }
    const text = (h!.text[mode][subjectId] ?? []).filter((t) => !t.inCalc && inRange(t.p));
    const unsure = from !== h!.from && (h!.undo[mode][subjectId] ?? []).some((u) => u.approx && at(u.p) <= at(from));
    return { r, stats, text, unsure, born: isNew ? born : undefined, name: ruName(subject), icon: (subject as SnapItem).icon };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, mode, subjectId, champId, from, to, extra, level]);

  const error = patches.error || history.error || champs.error || items.error || runes.error || (calcErr && "calc");
  const champ = champs.data?.[champId ?? ""];
  const passives = (view?.r.passives ?? []).filter((p) => p.id === subjectId);
  const pick = (id: string) => {
    setPicked((v) => ({ ...v, [mode]: id }));
    setAllText(false);
  };

  return (
    <section className="mx-auto flex w-full max-w-[860px] flex-col gap-3">
      <PageHeader title="Сравнение" />
      <p className="px-1 text-xs text-txt-3">Любые два патча с {h?.from ?? "7.0"}. Старые цифры восстановлены по официальным патч-нотам Riot.</p>

      <div className="flex gap-1.5">
        {MODES.map((m) => (
          <button
            key={m.k}
            type="button"
            onClick={() => {
              setMode(m.k);
              setAllText(false);
            }}
            className={cn("press h-9 flex-1 rounded-md px-3 text-sm font-semibold", mode === m.k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            {m.l}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-bad">Не удалось загрузить данные для сравнения. Обнови страницу чуть позже.</p>}

      {h && (
        <div className="grid grid-cols-2 gap-2">
          <Pick label="Было" value={from} onChange={setFrom} options={list.slice(1).map((p) => [p, p])} />
          <Pick label="Стало" value={to} onChange={setTo} options={list.slice(0, -1).map((p) => [p, p])} />
        </div>
      )}

      {changed.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="px-1 text-xs text-txt-3">
            Изменились с {from} до {to}: {changed.length}
          </p>
          {/* Только иконки с меткой баф/нерф/правка/новое; имя — в подсказке */}
          <div className="flex flex-wrap gap-1.5">
            {changed.map((e) => {
              const ent = dict[mode]?.[e.id];
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => pick(e.id)}
                  title={`${e.name} — ${TYPE_LABEL[e.tag]}`}
                  aria-label={`${e.name} — ${TYPE_LABEL[e.tag]}`}
                  className={cn("press relative grid size-12 shrink-0 place-items-center rounded-md", subjectId === e.id ? "bg-txt" : "glass-ctl")}
                >
                  {mode === "champion" ? (
                    <ChampAvatar id={(ent as SnapChampion | undefined)?.nameEN ?? ""} size={40} />
                  ) : (
                    <GameIcon kind={mode === "item" ? "items" : "runes"} name="" size={40} round={mode === "rune"} fallbackSrc={(ent as SnapItem | SnapRune | undefined)?.icon} />
                  )}
                  <PatchBadge type={e.tag} size={14} className="absolute right-1 top-1" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {/* Выбор — окно с иконками и фильтром (не выпадающий список) */}
        <EntityPicker kind="champion" label="Чемпион" value={champId ?? null} onChange={(id) => setPicked((v) => ({ ...v, champion: id }))} ids={options("champion").map(([id]) => id)} />
        {mode === "item" && <EntityPicker kind="item" label="Предмет" value={subjectId ?? null} onChange={pick} ids={options("item").map(([id]) => id)} />}
        {mode === "rune" && <EntityPicker kind="rune" label="Руна" value={subjectId ?? null} onChange={pick} ids={options("rune").map(([id]) => id)} />}
        <div className="glass-ctl flex items-center rounded-md px-3 py-1.5 sm:col-span-2">
          <LevelSlider value={level} onChange={setLevel} className="w-full" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-1 text-xs text-txt-3">{mode === "item" ? "Остальная сборка (по желанию):" : "Сборка (по желанию):"}</span>
        {extra.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setExtra((v) => v.filter((x) => x !== id))}
            className="press glass-ctl flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-txt"
            title="Убрать"
          >
            <GameIcon kind="items" name="" size={20} fallbackSrc={items.data?.[id]?.icon} />
            {ruName(items.data?.[id])} ✕
          </button>
        ))}
        {extra.length < MAX_EXTRA && (
          <EntityPicker kind="item" label="+ добавить предмет" value={null} ids={options("item").map(([id]) => id).filter((id) => !extra.includes(id) && !(mode === "item" && id === subjectId))} onChange={(id) => setExtra((v) => [...v, id])} />
        )}
      </div>

      {!view && !error && <p className="py-6 text-center text-sm text-txt-3">Загружаю данные патчей и считаю…</p>}
      {view && champ && (
        <>
          <div className="flex items-center gap-2 px-1">
            <ChampAvatar id={champ.nameEN} size={32} />
            <span className="text-sm font-semibold">{ruName(champ)}</span>
            <span className="text-xs text-txt-3">· уровень {level}</span>
          </div>
          {view.born && <p className="px-1 text-xs text-gold">Предмет появился в патче {view.born} — слева чемпион без него.</p>}
          {view.unsure && <p className="px-1 text-xs text-gold">Часть правок этого предмета Riot не описала цифрами — точный патч для них неизвестен.</p>}

          {passives.map((p) => (
            <Board key={p.id} title={p.name} left={from} right={to} rows={p.rows} icon={view.icon} />
          ))}
          {mode === "rune" && passives.length === 0 && <p className="px-1 text-sm text-txt-3">У этой руны нет чисел, которые можно посчитать.</p>}
          {mode !== "rune" && <Board title="Показатели" left={from} right={to} rows={view.stats} />}
          {view.r.notModeled.length > 0 && <p className="px-1 text-xs text-gold">Пассивка без чисел: {view.r.notModeled.join(", ")}.</p>}

          {view.text.length > 0 && (
            <div className="surface rounded-xl px-3 py-2.5">
              <p className="mb-1 text-xs font-semibold text-txt-2">Другие изменения Riot (текстом, в цифры не вошли):</p>
              <ul className="flex flex-col gap-0.5">
                {(allText ? view.text : view.text.slice(0, 6)).map((o, i) => (
                  <li key={i} className="text-[13px] leading-snug text-txt-2">
                    {o.partRu || o.part ? <span className="font-semibold">{getLang() === "ru" ? o.partRu || o.part : o.part || o.partRu}: </span> : null}
                    {getLang() === "ru" ? o.lineRu || o.line : o.line || o.lineRu} <span className="text-txt-3">({o.p})</span>
                  </li>
                ))}
              </ul>
              {view.text.length > 6 && (
                <button type="button" onClick={() => setAllText((v) => !v)} className="press mt-1.5 text-xs font-semibold text-txt-2">
                  {allText ? "Свернуть" : `Показать все (${view.text.length})`}
                </button>
              )}
            </div>
          )}

          {mode !== "rune" && (
            <>
              <h2 className="px-1 pt-1 text-sm font-bold text-txt-2">Умения</h2>
              {view.r.spells.map((s) => (
                <SpellBoard key={s.slot} s={s} left={from} right={to} labels={h!.varLabels} />
              ))}
            </>
          )}
        </>
      )}
      <p className="px-1 text-xs text-txt-3">Зелёный — стало лучше, красный — хуже. Если показано одно число или один ряд, патч его не менял.</p>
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
const fmt = (v: number | null) => (v == null ? "" : Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));

function Board({ title, left, right, rows, icon }: { title?: string; left: string; right: string; rows: CmpRow[]; icon?: string }) {
  return (
    <div className="surface overflow-hidden rounded-xl">
      <div className={cn(GRID, "border-b border-line px-3 py-2 text-xs font-semibold text-txt-3")}>
        <span className="flex min-w-0 items-center gap-1.5">
          {icon && <GameIcon kind="items" name="" size={20} fallbackSrc={icon} />}
          <span className="truncate">{title ?? "Показатель"}</span>
        </span>
        <span className="truncate text-right" title={left}>
          {left}
        </span>
        <span className="truncate text-right" title={right}>
          {right}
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
  const none = r.b == null;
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
          <span className="tnum text-right" title={r.why ?? undefined}>
            {r.a == null ? "нет" : fmt(r.a)}
          </span>
          <span className="tnum text-right font-semibold">{fmt(r.b)}</span>
          <span className={cn("tnum text-right text-xs font-bold", VERDICT_CLS[r.verdict])}>
            {r.diff == null || r.diff === 0 ? "—" : r.diff > 0 ? `+${fmt(r.diff)}` : fmt(r.diff)}
          </span>
        </>
      )}
    </div>
  );
}

// Умение: все ранги сразу. Изменилось — два ряда «было / стало» с цветной разницей под числом, нет — один ряд.
function SpellBoard({ s, left, right, labels }: { s: CmpSpell; left: string; right: string; labels: Record<string, string> }) {
  const n = s.ranks.length;
  const keys = [...new Map(s.ranks.flatMap((k) => k.rows.map((r) => [r.key, r] as const))).values()];
  const rows = keys
    .map((r) => ({ r, label: r.varKey ? r.label.replace(r.varKey, labels[r.varKey] ?? "") : r.label, cells: s.ranks.map((k) => k.rows.find((x) => x.key === r.key)) }))
    .filter((x) => !x.r.varKey || labels[x.r.varKey]);
  const isChanged = (cells: (CmpRow | undefined)[]) => cells.some((c) => c && c.verdict !== "same");
  const changed = rows.some((x) => isChanged(x.cells));
  const grid = { gridTemplateColumns: `minmax(0,1fr) repeat(${n}, minmax(0, 3.4rem))` };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 px-1">
        {s.icon && <GameIcon kind="spells" name="" size={28} round={false} fallbackSrc={s.icon} />}
        <span className="text-sm font-semibold">{s.slotLabel}</span>
        {changed && <span className="rounded-sm bg-txt/10 px-1 text-xs font-bold text-txt-2">ИЗМЕНЕНО</span>}
      </div>
      {rows.length === 0 ? (
        <p className="px-1 text-xs text-txt-3">Цифр у умения нет.</p>
      ) : (
        <div className="surface overflow-hidden rounded-xl">
          {n > 1 && (
            <div className="grid gap-1 border-b border-line px-3 py-2 text-xs font-semibold text-txt-3" style={grid}>
              <span>Ранг</span>
              {s.ranks.map((k) => (
                <span key={k.rank} className="text-right">
                  {k.rank}
                </span>
              ))}
            </div>
          )}
          {rows.map(({ r, label, cells }) => {
            const why = cells.find((c) => c && c.b == null)?.why;
            if (cells.every((c) => !c || c.b == null))
              return (
                <div key={r.key} className="flex justify-between gap-3 border-b border-line/40 px-3 py-1.5 text-sm last:border-b-0">
                  <span className="text-txt-2">{label}</span>
                  <span className="text-right text-xs text-txt-3">не посчитано{why ? ` — ${why}` : ""}</span>
                </div>
              );
            const diff = isChanged(cells);
            const old = diff && cells.some((c) => c?.a != null);
            return (
              <div key={r.key} className="border-b border-line/40 px-3 py-1.5 text-sm last:border-b-0">
                {diff && <p className="text-txt-2">{label}</p>}
                {old && (
                  <div className="grid gap-1 text-txt-3" style={grid}>
                    <span className="text-xs leading-5">было · {left}</span>
                    {cells.map((c, i) => (
                      <span key={i} className="tnum text-right">
                        {fmt(c?.a ?? null)}
                      </span>
                    ))}
                  </div>
                )}
                <div className="grid gap-1" style={grid}>
                  <span className={diff ? "text-xs leading-5 text-txt-3" : "min-w-0 text-txt-2"}>{diff ? `стало · ${right}` : label}</span>
                  {cells.map((c, i) => (
                    <span key={i} className={cn("tnum flex flex-col text-right", diff && "font-semibold")}>
                      {fmt(c?.b ?? null)}
                      {diff && c?.diff ? <span className={cn("text-xs font-bold leading-4", VERDICT_CLS[c.verdict])}>{`(${c.diff > 0 ? "+" : ""}${fmt(c.diff)})`}</span> : null}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
