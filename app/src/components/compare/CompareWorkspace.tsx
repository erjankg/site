// Рабочее место сравнения: слева A, справа B, ниже результат. Выбор — на весь экран, с фильтрами.
// Выбрал одного и того же в обеих ячейках → сравнение его версий по патчам.
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DiffKind } from "@/lib/patchHistory";
import { SegmentedControl } from "@/components/SegmentedControl";
import { PatchCompare } from "./PatchCompare";
import { ItemOnChampion, PairCompare } from "./EntityCompare";
import { BuildDuel } from "./BuildDuel";
import { EntIcon, FullPicker, KIND_OPTS, KIND_ONE, findEnt } from "./shared";
import { PATCHES } from "@/lib/patchHistory";
import { useMemo } from "react";

function Slot({
  kind,
  keyName,
  placeholder,
  active,
  onClick,
  tag,
}: {
  kind: DiffKind;
  keyName: string | null;
  placeholder: string;
  active: boolean;
  onClick: () => void;
  tag: string;
}) {
  const ent = keyName ? findEnt(kind, keyName) : null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "press glass-inset flex min-h-[116px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-lg p-2.5 text-center",
        active && "ring-2 ring-txt",
      )}
    >
      <span className="caps text-txt-3">{tag}</span>
      {ent ? (
        <>
          <EntIcon kind={kind} e={ent} px={48} />
          <b className="w-full truncate text-sm">{ent.label}</b>
        </>
      ) : (
        <>
          <span className="grid size-12 place-items-center rounded-full border border-dashed border-line-strong text-xl text-txt-3">?</span>
          <b className="text-sm">{placeholder}</b>
        </>
      )}
      <span className="inline-flex items-center gap-1 text-xs text-txt-3">
        {ent ? "сменить" : "выбрать"} <ChevronDown className={cn("size-3.5 transition-transform", active && "rotate-180")} />
      </span>
    </button>
  );
}

export function CompareWorkspace({
  kind: kind0 = "champions",
  presetA = null,
  presetB = null,
  lockKind,
}: {
  kind?: DiffKind;
  presetA?: string | null;
  presetB?: string | null;
  lockKind?: boolean;
}) {
  const [kind, setKind] = useState<DiffKind>(kind0);
  const [a, setA] = useState<string | null>(presetA);
  const [b, setB] = useState<string | null>(presetB);
  const [picking, setPicking] = useState<"a" | "b" | null>(presetA ? (presetB ? null : "b") : "a");
  const [range, setRange] = useState({ from: -1, to: PATCHES.length - 1 });

  const entA = a ? findEnt(kind, a) : null;
  const entB = b ? findEnt(kind, b) : null;
  const single = kind === "system";
  const same = !!a && a === b;

  const pickKind = (k: DiffKind) => {
    setKind(k);
    setA(null);
    setB(null);
    setPicking("a");
  };
  const pick = (key: string) => {
    if (picking === "a") {
      setA(key);
      setPicking(single || b ? null : "b");
    } else {
      setB(key);
      setPicking(null);
    }
  };

  const ready = useMemo(() => !!entA && (single || !!entB), [entA, entB, single]);

  return (
    <div className="flex flex-col gap-4">
      {!lockKind && (
        <SegmentedControl size="sm" fullWidth label="Что сравнивать" value={kind} onChange={(v) => pickKind(v as DiffKind)} options={KIND_OPTS} />
      )}

      <div className={cn("grid items-stretch gap-2", single ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]")}>
        <Slot kind={kind} keyName={a} tag="Первый" placeholder={`Выбери ${KIND_ONE[kind]}`} active={picking === "a"} onClick={() => setPicking(picking === "a" ? null : "a")} />
        {!single && (
          <>
            <span className="grid place-items-center text-sm font-bold text-txt-3">VS</span>
            <Slot kind={kind} keyName={b} tag="Второй" placeholder="С кем сравнить" active={picking === "b"} onClick={() => setPicking(picking === "b" ? null : "b")} />
          </>
        )}
      </div>
      {!single && !b && picking !== "b" && entA && (
        <p className="-mt-2 text-xs text-txt-3">Выбери второго справа. Можно выбрать того же: сравню его версии по патчам.</p>
      )}

      {picking && (
        <FullPicker
          key={`${kind}${picking}`}
          kind={kind}
          title={picking === "a" ? `Выбери: ${KIND_ONE[kind]}` : "С кем сравниваем?"}
          hint={picking === "b" && a ? "Подсказка: выбери того же, чтобы сравнить его старую и новую версию." : undefined}
          onPick={pick}
        />
      )}

      {!picking && ready && entA && (
        <div className="flex flex-col gap-4">
          {single || same ? (
            <>
              <PatchCompare key={`p${kind}${entA.key}`} kind={kind} ent={entA} onRange={(from, to) => setRange({ from, to })} />
              {kind === "champions" && <BuildDuel key={`bd${entA.id}`} champId={entA.id} />}
              {kind === "items" && <ItemOnChampion itemKey={entA.key} from={range.from} to={range.to} />}
            </>
          ) : (
            entB && <PairCompare key={`e${kind}${entA.key}${entB.key}`} kind={kind} a={entA} b={entB} />
          )}
        </div>
      )}
    </div>
  );
}

