// min: sx — "Тир-листы" page (hash route #tiers). Modes: meta / mine / items / runes.
import { useState } from "react";
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { BUILDS_TOTAL } from "@/data/catalog"; // min: vm
import { MetaTierList } from "@/components/tiers/MetaTierList"; // min: ix
import { MyTierList } from "@/components/tiers/MyTierList"; // min: ux
import { CatalogTierList } from "@/components/tiers/CatalogTierList"; // min: Pm

type Mode = "meta" | "mine" | "items" | "runes";

export function TierListsPage({ go }: { go: (route: string) => void }) {
  const [mode, setMode] = useState<Mode>("meta");

  const subtitles: Record<Mode, string> = {
    meta: `Тиры из данных источника. Клик по чемпу — его страница.`,
    mine: "Собери свой тир-лист: перетащи чемпов мышкой или тапни по чемпу и выбери тир. Сохраняется в браузере, ссылкой можно поделиться.",
    items: `Тир по тому, как часто предмет стоит в ${BUILDS_TOTAL} сборках. Это популярность, а не сила.`,
    runes: `Тир по тому, как часто руна стоит в ${BUILDS_TOTAL} сборках. Это популярность, а не сила.`,
  };

  return (
    <>
      <PageHeader
        title="Тир-листы"
        subtitle={subtitles[mode]}
        actions={
          <>
            <Segmented
              label="Режим"
              tabs
              size="sm"
              value={mode}
              onChange={setMode}
              options={[
                { value: "meta", label: "Мета" },
                { value: "mine", label: "Свой" },
                { value: "items", label: "Предм." },
                { value: "runes", label: "Руны" },
              ]}
            />
          </>
        }
      />
      {mode === "meta" && <MetaTierList view="grid" />}
      {mode === "mine" && <MyTierList />}
      {mode === "items" && <CatalogTierList kind="items" go={go} />}
      {mode === "runes" && <CatalogTierList kind="runes" go={go} />}
    </>
  );
}
