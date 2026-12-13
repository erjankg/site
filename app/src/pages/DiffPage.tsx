// Сравнение: любой чемпион, предмет, руна или системное изменение.
// Режимы: «Он же: до и после» (два патча) и «С другим» (бок о бок). Улучшение Claude №6.
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { PATCHES, historyOf, type DiffKind } from "@/lib/patchHistory";
import { CHANGE_TYPE_LABEL } from "@/lib/patchLookup";
import { PatchBadge } from "@/components/PatchBadge";
import { SectionHeader } from "@/components/SectionHeader";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Panel } from "@/components/Panel";
import { MineBadge } from "@/components/MineBadge";
import { PatchCompare } from "@/components/compare/PatchCompare";
import { EntityCompare } from "@/components/compare/EntityCompare";
import { EntIcon, EntPicker, ENTS, KIND_ONE, KIND_OPTS, findEnt, firstEnt } from "@/components/compare/shared";

function readQuery(): { k?: string; e?: string } {
  const q = location.hash.split("?")[1];
  if (!q) return {};
  const p = new URLSearchParams(q);
  return { k: p.get("k") ?? undefined, e: p.get("e") ?? undefined };
}

export function DiffPage() {
  const q0 = useMemo(readQuery, []);
  const k0 = (KIND_OPTS.find((o) => o.value === q0.k)?.value ?? "champions") as DiffKind;
  const [kind, setKind] = useState<DiffKind>(k0);
  const [sel, setSel] = useState<string>(() => (q0.e && ENTS[k0].find((x) => x.key === q0.e)?.key) || firstEnt(k0).key);
  const [mode, setMode] = useState<"patch" | "other">("patch");

  const ent = findEnt(kind, sel) ?? firstEnt(kind);
  const hist = historyOf(kind, ent.key);

  useEffect(() => {
    const h = `#diff?k=${kind}&e=${encodeURIComponent(ent.key)}`;
    if (location.hash !== h) history.replaceState(history.state, "", h);
  }, [kind, ent.key]);

  const pickKind = (k: DiffKind) => {
    setKind(k);
    setSel(firstEnt(k).key);
  };
  const effMode = kind === "system" ? "patch" : mode;

  return (
    <>
      <SectionHeader
        title={
          <span className="inline-flex items-center gap-2">
            Сравнение <MineBadge n={6} />
          </span>
        }
        subtitle={`Выбери, что сравнить, и как: два патча одной сущности (из ${PATCHES[0]}–${PATCHES[PATCHES.length - 1]}) или две разные рядом. То же окно открывается кнопкой «Сравнить» на страницах чемпиона, предмета и руны.`}
      />

      <Panel title="1. Что берём">
        <div className="flex flex-col gap-3">
          <SegmentedControl
            size="sm"
            label="Что сравнивать"
            value={kind}
            onChange={(v) => pickKind(v as DiffKind)}
            options={KIND_OPTS}
          />
          <EntPicker key={kind} kind={kind} value={ent.key} onPick={setSel} changedToggle />
        </div>
      </Panel>

      <Panel
        title={
          <span className="flex items-center gap-2.5">
            <EntIcon kind={kind} e={ent} px={36} />
            <span className="min-w-0 truncate">{ent.label}</span>
            {hist.type && (
              <span className="inline-flex items-center gap-1 text-sm font-normal text-txt-2">
                <PatchBadge type={hist.type} size={16} /> {CHANGE_TYPE_LABEL[hist.type]}
              </span>
            )}
          </span>
        }
        subtitle="2. С чем сравнить"
      >
        <div className="flex flex-col gap-3">
          {kind !== "system" && (
            <SegmentedControl
              size="sm"
              fullWidth
              label="Режим"
              value={effMode}
              onChange={(m) => setMode(m as "patch" | "other")}
              options={[
                { value: "patch", label: "Он же: до и после" },
                { value: "other", label: `С другим: ${KIND_ONE[kind]}` },
              ]}
            />
          )}
          {effMode === "patch" ? (
            <PatchCompare key={`p${kind}${ent.key}`} kind={kind} ent={ent} />
          ) : (
            <EntityCompare key={`e${kind}${ent.key}`} kind={kind} ent={ent} />
          )}
          <div className={cn("flex flex-wrap gap-x-4 gap-y-1 text-sm")}>
            {kind === "champions" && (
              <a href={`#champion-${ent.id}:patches`} className="underline underline-offset-4">
                Страница чемпиона
              </a>
            )}
            {kind === "items" && (
              <a href={`#item-${ent.id}`} className="underline underline-offset-4">
                Страница предмета
              </a>
            )}
            {kind === "runes" && (
              <a href={`#rune-${ent.id}`} className="underline underline-offset-4">
                Страница руны
              </a>
            )}
            {hist.source && (
              <a href={hist.source} target="_blank" rel="noreferrer" className="text-txt-3 underline underline-offset-4">
                Патчноут Riot
              </a>
            )}
          </div>
        </div>
      </Panel>

      <p className="text-sm text-txt-3">
        История собрана из патчноутов {PATCHES[0]}–{PATCHES[PATCHES.length - 1]}; промежуточные значения восстановлены цепочкой «было → стало». Старые
        патчи и тестовый 8.0 добавим отдельно.
      </p>
    </>
  );
}
