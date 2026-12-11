// min: a1 — страницы «Винрейт» (#winrate) и «Статы» (#stats): шапка с переключателем «★ Мои» + таблица.
import { useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { SNAPSHOT_DATE_LABEL as DATA_DATE } from "@/data/winrates"; // min: Dr
import { Panel as Card } from "@/components/Panel"; // min: q
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { WinrateTable } from "@/tables/WinrateTable"; // min: cy
import { StatsTable } from "@/tables/StatsTable"; // min: Ay
import { FeedAd } from "./AdSlot";

export function StatsPage({ kind, favs }: { kind: "winrate" | "stats"; favs: string[] }) {
  const [onlyMine, setOnlyMine] = useState(false);
  const only = onlyMine ? favs : null;
  return (
    <>
      <PageHeader
        title={kind === "winrate" ? "Винрейт" : "Статы"}
        subtitle={
          kind === "winrate"
            ? "Тир, винрейт, пикрейт и банрейт по рангам и ролям. Серым — мало игр, цифры неточные."
            : "ХП, урон, броня, сопротивление магии, скорость атаки, дальность и скорость бега — на любом уровне."
        }
        meta={`данные ${DATA_DATE}`}
        actions={
          <button
            type="button"
            aria-pressed={onlyMine}
            onClick={() => setOnlyMine(!onlyMine)}
            className={cn("press h-9 rounded-md px-3 text-sm", onlyMine ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            ★ Мои{favs.length ? ` · ${favs.length}` : ""}
          </button>
        }
      />
      {onlyMine && !favs.length && (
        <p className="-mt-3 text-sm text-txt-3">Пока пусто: открой чемпа и нажми ★ рядом с именем.</p>
      )}
      <Card>
        {kind === "winrate" ? (
          <WinrateTable stickyTop="var(--sticky-top)" only={only} />
        ) : (
          <StatsTable stickyTop="var(--sticky-top)" only={only} />
        )}
      </Card>
      <FeedAd />
    </>
  );
}
