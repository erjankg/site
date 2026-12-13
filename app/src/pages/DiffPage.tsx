// Сравнение: любой чемпион, предмет или руна. Первый → второй (можно того же = его версии по патчам). Улучшение Claude №6.
import { useMemo } from "react";
import { SectionHeader } from "@/components/SectionHeader";
import { Panel } from "@/components/Panel";
import { MineBadge } from "@/components/MineBadge";
import { CompareWorkspace } from "@/components/compare/CompareWorkspace";
import { KIND_OPTS } from "@/components/compare/shared";
import { PATCHES } from "@/lib/patchHistory";
import type { DiffKind } from "@/lib/patchHistory";

export function DiffPage() {
  const k = useMemo(() => {
    const q = new URLSearchParams(location.hash.split("?")[1] ?? "").get("k");
    return (KIND_OPTS.find((o) => o.value === q)?.value ?? "champions") as DiffKind;
  }, []);
  return (
    <>
      <SectionHeader
        title={
          <span className="inline-flex items-center gap-2">
            Сравнение <MineBadge n={6} />
          </span>
        }
        subtitle={`Выбери первого, потом второго. Выберешь того же: сравню его версии по патчам ${PATCHES[0]}–${PATCHES[PATCHES.length - 1]}.`}
      />
      <Panel>
        <CompareWorkspace kind={k} />
      </Panel>
    </>
  );
}
