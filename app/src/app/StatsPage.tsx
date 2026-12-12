// min: a1 — страницы «Винрейт» (#winrate) и «Статы» (#stats): шапка с переключателем «★ Мои» + таблица.
import { SNAPSHOT_DATE_LABEL as DATA_DATE } from "@/data/winrates"; // min: Dr
import { Panel as Card } from "@/components/Panel"; // min: q
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { WinrateTable } from "@/tables/WinrateTable"; // min: cy
import { StatsTable } from "@/tables/StatsTable"; // min: Ay
import { FeedAd } from "./AdSlot";

export function StatsPage({ kind }: { kind: "winrate" | "stats"; favs?: string[] }) {
  const only = null; // «★ Мои» убрана по решению Эржана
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
      />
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
