// Сравнение: четыре режима. Главный — «Сборки» (один чемпион, 2–3 колонки, у каждой свой патч, предметы, руна).
// Умения разных чемпионов не сравниваем: между чемпионами только базовые статы.
import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DiffKind } from "@/lib/patchHistory";
import { SegmentedControl } from "@/components/SegmentedControl";
import { PatchCompare } from "./PatchCompare";
import { ItemOnChampion, PairCompare } from "./EntityCompare";
import { BuildDuel } from "./BuildDuel";
import { EntIcon, FullPicker, KIND_ONE, findEnt } from "./shared";
import { PATCHES } from "@/lib/patchHistory";

type Mode = "builds" | "champ" | "item" | "vs";

const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: "builds", label: "Сборки", hint: "Один чемпион, 2–3 сборки рядом: свой патч, предметы и руна у каждой." },
  { value: "champ", label: "Чемпион до/после", hint: "Один чемпион и одна сборка в двух патчах: что поменял баф или нерф." },
  { value: "item", label: "Предмет, руна до/после", hint: "Один предмет или руна в двух патчах и что это меняет на чемпионе." },
  { value: "vs", label: "Чемпион ↔ чемпион", hint: "Только базовые статы. Умения разных чемпионов не сравниваем." },
];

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
        "press glass-inset flex min-w-0 items-center gap-3 rounded-lg p-2.5 text-left",
        active && "ring-2 ring-txt",
      )}
    >
      {ent ? (
        <EntIcon kind={kind} e={ent} px={44} />
      ) : (
        <span className="grid size-11 shrink-0 place-items-center rounded-full border border-dashed border-line-strong text-xl text-txt-3">?</span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="caps text-txt-3">{tag}</span>
        <b className="truncate text-sm">{ent ? ent.label : placeholder}</b>
      </span>
      <span className="hidden shrink-0 items-center gap-1 text-xs text-txt-3 sm:inline-flex">
        {ent ? "сменить" : "выбрать"} <ChevronDown className={cn("size-3.5 transition-transform", active && "rotate-180")} />
      </span>
    </button>
  );
}

export function CompareWorkspace({
  kind: kind0 = "champions",
  presetA = null,
  presetB = null,
}: {
  kind?: DiffKind;
  presetA?: string | null;
  presetB?: string | null;
  lockKind?: boolean;
}) {
  const startMode: Mode =
    kind0 === "champions" ? (presetA && presetA === presetB ? "champ" : "builds") : kind0 === "system" ? "builds" : "item";
  const [mode, setMode] = useState<Mode>(startMode);
  const [itemKind, setItemKind] = useState<DiffKind>(kind0 === "runes" ? "runes" : "items");
  const [a, setA] = useState<string | null>(presetA);
  const [b, setB] = useState<string | null>(mode === "vs" ? presetB : null);
  const [picking, setPicking] = useState<"a" | "b" | null>(presetA ? null : "a");
  const [range, setRange] = useState({ from: -1, to: PATCHES.length - 1 });

  const kind: DiffKind = mode === "item" ? itemKind : "champions";
  const entA = a ? findEnt(kind, a) : null;
  const entB = b ? findEnt("champions", b) : null;
  const info = MODES.find((m) => m.value === mode)!;

  const changeMode = (m: Mode) => {
    const toChamp = m !== "item";
    const wasChamp = mode !== "item";
    setMode(m);
    if (toChamp !== wasChamp) {
      setA(null);
      setB(null);
      setPicking("a");
    } else if (m === "vs" && a && !b) setPicking("b");
  };
  const pick = (key: string) => {
    if (picking === "a") {
      setA(key);
      setPicking(mode === "vs" && !b ? "b" : null);
    } else {
      setB(key);
      setPicking(null);
    }
  };
  const ready = useMemo(() => !!entA && (mode !== "vs" || !!entB), [entA, entB, mode]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4" role="radiogroup" aria-label="Что сравнивать">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={mode === m.value}
            onClick={() => changeMode(m.value)}
            className={cn("press min-h-11 rounded-md px-2 py-1.5 text-sm font-semibold leading-tight", mode === m.value ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="-mt-2 text-xs text-txt-3">{info.hint}</p>

      {mode === "item" && (
        <SegmentedControl
          size="sm"
          label="Предмет или руна"
          value={itemKind}
          onChange={(v) => {
            setItemKind(v as DiffKind);
            setA(null);
            setPicking("a");
          }}
          options={[
            { value: "items", label: "Предмет" },
            { value: "runes", label: "Руна" },
          ]}
        />
      )}

      <div className={cn("grid items-stretch gap-2", mode === "vs" ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "grid-cols-1 sm:max-w-xs")}>
        <Slot kind={kind} keyName={a} tag={mode === "vs" ? "Первый" : kind === "champions" ? "Чемпион" : itemKind === "runes" ? "Руна" : "Предмет"} placeholder={`Выбери ${KIND_ONE[kind]}`} active={picking === "a"} onClick={() => setPicking(picking === "a" ? null : "a")} />
        {mode === "vs" && (
          <>
            <span className="grid place-items-center text-sm font-bold text-txt-3">VS</span>
            <Slot kind="champions" keyName={b} tag="Второй" placeholder="С кем сравнить" active={picking === "b"} onClick={() => setPicking(picking === "b" ? null : "b")} />
          </>
        )}
      </div>

      {picking && (
        <FullPicker
          key={`${mode}${kind}${picking}`}
          kind={picking === "b" ? "champions" : kind}
          title={picking === "a" ? `Выбери: ${KIND_ONE[kind]}` : "С кем сравниваем?"}
          onPick={pick}
        />
      )}

      {!picking && ready && entA && (
        <div className="flex flex-col gap-4">
          {mode === "builds" && <BuildDuel key={`b${entA.id}`} champId={entA.id} preset="builds" />}
          {mode === "champ" && (
            <>
              <PatchCompare key={`p${entA.key}`} kind="champions" ent={entA} onRange={(from, to) => setRange({ from, to })} />
              <BuildDuel key={`c${entA.id}`} champId={entA.id} preset="patch" fixedPatches={[range.from, range.to]} />
            </>
          )}
          {mode === "item" && (
            <>
              <PatchCompare key={`p${kind}${entA.key}`} kind={kind} ent={entA} onRange={(from, to) => setRange({ from, to })} />
              {kind === "items" && <ItemOnChampion itemKey={entA.key} from={range.from} to={range.to} />}
            </>
          )}
          {mode === "vs" && entB && <PairCompare key={`e${entA.key}${entB.key}`} kind="champions" a={entA} b={entB} />}
        </div>
      )}
    </div>
  );
}
