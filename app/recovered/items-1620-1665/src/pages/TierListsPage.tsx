// min: sx — "Тир-листы" page (hash route #tiers). Modes: meta / mine / items / runes.
import { useState } from "react";
import { LayoutGrid, List } from "lucide-react"; // min: Q2 (grid icon), O2 (list icon) — exact lucide names unverified
import { PageHeader } from "@/components/PageHeader"; // min: wa
import { Segmented } from "@/components/Segmented"; // min: Xe
import { useLocalStorageState } from "@/hooks/useLocalStorageState"; // min: Rd
import { DATA_DATE } from "@/data/tierData"; // min: Dr
import { BUILDS_TOTAL } from "@/data/catalog"; // min: vm
import { MetaTierList } from "@/components/tiers/MetaTierList"; // min: ix
import { MyTierList } from "@/components/tiers/MyTierList"; // min: ux
import { CatalogTierList } from "@/components/tiers/CatalogTierList"; // min: Pm

type Mode = "meta" | "mine" | "items" | "runes";

export function TierListsPage({ go }: { go: (route: string) => void }) {
  const [mode, setMode] = useState<Mode>("meta");
  const [view, setView] = useLocalStorageState("wr-tier-view", "grid");

  const subtitles: Record<Mode, string> = {
    meta: `Тиры из данных источника · снимок ${DATA_DATE}. Клик по чемпу — его страница.`,
    mine: "Собери свой тир-лист: перетащи чемпов мышкой или тапни по чемпу и выбери тир. Сохраняется в браузере, ссылкой можно поделиться.",
    items: `Тир по тому, как часто предмет стоит в ${BUILDS_TOTAL} сборках. Это популярность, а не сила.`,
    runes: `Тир по тому, как часто руна стоит в ${BUILDS_TOTAL} сборках. Это популярность, а не сила.`,
  };

  return (
    <>
      <PageHeader
        title="Тир-листы"
        subtitle={subtitles[mode]}
        meta={`данные ${DATA_DATE}`}
        actions={
          <>
            <Segmented
              label="Режим"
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
            <span className="flex-1" />
            {mode === "meta" && (
              <Segmented
                label="Вид"
                size="sm"
                value={view}
                onChange={setView}
                options={[
                  { value: "grid", label: <LayoutGrid className="size-4" />, ariaLabel: "Сетка" },
                  { value: "list", label: <List className="size-4" />, ariaLabel: "Со сборкой" },
                ]}
              />
            )}
          </>
        }
      />
      {mode === "meta" && <MetaTierList view={view} />}
      {mode === "mine" && <MyTierList />}
      {mode === "items" && <CatalogTierList kind="items" go={go} />}
      {mode === "runes" && <CatalogTierList kind="runes" go={go} />}
    </>
  );
}
