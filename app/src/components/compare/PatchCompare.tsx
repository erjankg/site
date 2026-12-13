// Одна сущность в двух патчах: слева «ДО», справа «ПОСЛЕ», у каждого свой выбор патча (выпадающий список).
import { Fragment, useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { PATCHES, changedBetween, deltaPct, dirOf, historyOf, stateLabel, valueAt, type DiffKind } from "@/lib/patchHistory";
import { colorize, DirIcon, LINE_TINT } from "@/components/PatchLine";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EntIcon, type Ent } from "./shared";

const NN = PATCHES.length;

function PatchSelect({
  label,
  value,
  min,
  max,
  marks,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  marks: Set<number>;
  onChange: (s: number) => void;
}) {
  const opts: number[] = [];
  for (let s = min; s <= max; s++) opts.push(s);
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="caps text-txt-3">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="glass-ctl h-10 w-full min-w-0 rounded-md border border-line-strong bg-transparent px-2 text-base text-txt"
      >
        {opts.map((s) => (
          <option key={s} value={s} className="bg-[#14171c] text-white">
            {stateLabel(s)}
            {marks.has(s) ? "  •" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PatchCompare({ kind, ent, onRange }: { kind: DiffKind; ent: Ent; onRange?: (from: number, to: number) => void }) {
  const hist = useMemo(() => historyOf(kind, ent.key), [kind, ent.key]);
  const [from, setFrom] = useState(-1);
  const [to, setTo] = useState(NN - 1);
  const [view, setView] = useState<"net" | "chain">("net");
  useEffect(() => onRange?.(from, to), [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const changed = useMemo(() => {
    const s = new Set<number>();
    hist.rows.forEach((r) => r.steps.forEach((st) => s.add(st.s)));
    hist.notes.forEach((n) => s.add(n.s));
    return s;
  }, [hist]);
  const fromMarks = useMemo(() => new Set([...changed].map((s) => s - 1)), [changed]);

  const pickFrom = (s: number) => {
    setFrom(s);
    if (to <= s) setTo(s + 1);
  };
  const pickTo = (s: number) => {
    setTo(s);
    if (from >= s) setFrom(s - 1);
  };

  const rows = hist.rows.filter((r) => changedBetween(r, from, to));
  const notes = hist.notes.filter((n) => n.s > from && n.s <= to);
  const dirs = rows.map((r) => dirOf(r.label, valueAt(r, from), valueAt(r, to)));
  const up = dirs.filter((d) => d === "up").length;
  const down = dirs.filter((d) => d === "down").length;

  if (!hist.rows.length && !hist.notes.length)
    return (
      <p className="glass-inset rounded-md px-3 py-3 text-sm text-txt-2">
        В патчах {PATCHES[0]}–{PATCHES[NN - 1]} {ent.label} не менялся. Более старые патчи в историю ещё не загружены.
      </p>
    );

  return (
    <div className="flex flex-col gap-3">
      {/* Что сравниваем: две карточки — слева «до», справа «после» */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
        <div className="glass-inset flex flex-col gap-2 rounded-lg p-2.5">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <EntIcon kind={kind} e={ent} px={24} />
            <span className="min-w-0 truncate">{ent.label}</span>
          </span>
          <PatchSelect label="Патч «до»" value={from} min={-1} max={NN - 2} marks={fromMarks} onChange={pickFrom} />
        </div>
        <ArrowRight className="mb-3 size-5 shrink-0 text-txt-3" aria-hidden="true" />
        <div className="glass-inset flex flex-col gap-2 rounded-lg p-2.5">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <EntIcon kind={kind} e={ent} px={24} />
            <span className="min-w-0 truncate">{ent.label}</span>
          </span>
          <PatchSelect label="Патч «после»" value={to} min={0} max={NN - 1} marks={changed} onChange={pickTo} />
        </div>
      </div>
      <p className="-mt-1 text-xs text-txt-3">Точка • в списке: в этом патче {ent.label} меняли.</p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-txt-2">
          <span className="text-good">{up} лучше</span> · <span className="text-bad">{down} хуже</span> ·{" "}
          {rows.length - up - down} изменено
        </p>
        <SegmentedControl
          size="sm"
          label="Вид"
          value={view}
          onChange={(v) => setView(v as "net" | "chain")}
          options={[
            { value: "net", label: "Итог" },
            { value: "chain", label: "По шагам" },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-txt-3">Между этими патчами числа не менялись.</p>
      ) : view === "net" ? (
        <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-3 gap-y-2 text-sm">
          <span className="caps text-txt-3">Параметр</span>
          <span className="caps text-txt-3">{stateLabel(from)}</span>
          <span className="caps text-txt-3">{stateLabel(to)}</span>
          <span className="caps text-right text-txt-3">Δ</span>
          {rows.map((r, i) => {
            const b = valueAt(r, from);
            const a = valueAt(r, to);
            const p = deltaPct(b, a);
            return (
              <Fragment key={r.key}>
                <b className={cn("mt-1 break-words border-l-[3px] border-t border-t-line py-1.5 pl-2", LINE_TINT[dirs[i]])}>{r.label}</b>
                <span className="mt-1 break-words border-t border-line pt-2 text-txt-2">{colorize(b)}</span>
                <span className="mt-1 flex gap-1 break-words border-t border-line pt-2">
                  <DirIcon dir={dirs[i]} className="mt-0.5" />
                  <span className="min-w-0">{colorize(a)}</span>
                </span>
                <span
                  className={cn(
                    "tnum mt-1 border-t border-line pt-2 text-right",
                    dirs[i] === "up" ? "text-good" : dirs[i] === "down" ? "text-bad" : "text-txt-3",
                  )}
                >
                  {p != null && p !== 0 ? `${p > 0 ? "+" : ""}${p}%` : "—"}
                </span>
              </Fragment>
            );
          })}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.key} className={cn("glass-inset rounded-md border-l-[3px] px-3 py-2", LINE_TINT[dirOf(r.label, r.steps[0].before, r.steps[r.steps.length - 1].after)])}>
              <b className="text-sm">{r.label}</b>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm">
                <span className="rounded-sm bg-black/10 px-1.5 py-0.5 text-txt-3">
                  <span className="mr-1 text-xs">{stateLabel(-1)}</span>
                  {colorize(r.steps[0].before)}
                </span>
                {r.steps.map((st, i) => (
                  <Fragment key={i}>
                    <DirIcon dir={dirOf(r.label, st.before, st.after)} />
                    <span
                      className={cn(
                        "rounded-sm px-1.5 py-0.5",
                        st.s > from && st.s <= to ? "bg-black/20 text-txt" : "bg-black/10 text-txt-3",
                      )}
                    >
                      <span className="mr-1 text-xs text-txt-3">{PATCHES[st.s]}</span>
                      {colorize(st.after)}
                    </span>
                  </Fragment>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      {notes.length > 0 && (
        <div>
          <p className="caps mb-1 text-txt-3">Прочие правки без «было → стало»</p>
          <ul className="flex flex-col gap-1 text-sm text-txt-2">
            {notes.map((n, i) => (
              <li key={i} className={cn("rounded-sm border-l-[3px] py-0.5 pl-2", LINE_TINT.flat)}>
                <span className="mr-1.5 text-xs text-txt-3">{PATCHES[n.s]}</span>
                {colorize(n.text)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
