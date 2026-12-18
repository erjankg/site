// min: sx — "Тир-листы" (hash route #tiers). Два ВИДА: Мета (готовое, ИИ+модеры) и Свой (пусто, строишь сам).
// Внутри каждого — Чемпы / Предметы / Руны. Чемпы разбиты по ролям, предметы — фильтр роли, руны — мейн+доп.
import { useState } from "react";
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { BUILDS_TOTAL } from "@/data/catalog"; // min: vm
import { MetaTierList } from "@/components/tiers/MetaTierList"; // min: ix
import { MyTierList } from "@/components/tiers/MyTierList"; // min: ux
import { CatalogTierList } from "@/components/tiers/CatalogTierList"; // min: Pm

type View = "meta" | "mine";
type Sub = "champs" | "items" | "runes";

export function TierListsPage({ go }: { go: (route: string) => void }) {
  const [view, setView] = useState<View>("meta");
  const [sub, setSub] = useState<Sub>("champs");

  const subtitle =
    view === "meta"
      ? sub === "champs"
        ? "Готовый мета-тир чемпов (ИИ + правки модеров), по ролям. Клик по чемпу — его страница."
        : sub === "items"
          ? `Мета-тир предметов по тому, как часто предмет стоит в ${BUILDS_TOTAL} сборках. Фильтр по роли.`
          : `Мета-тир рун (мейн + доп) по тому, как часто руна стоит в ${BUILDS_TOTAL} сборках.`
      : "Твой тир-лист: пусто, строишь сам перетаскиванием. Сохраняется в браузере, ссылкой можно поделиться.";

  return (
    <>
      <PageHeader
        title="Тир-листы"
        subtitle={subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<View>
              label="Вид"
              tabs
              size="sm"
              value={view}
              onChange={setView}
              options={[
                { value: "meta", label: "Мета" },
                { value: "mine", label: "Свой" },
              ]}
            />
            <Segmented<Sub>
              label="Раздел"
              tabs
              size="sm"
              value={sub}
              onChange={setSub}
              options={[
                { value: "champs", label: "Чемпы" },
                { value: "items", label: "Предметы" },
                { value: "runes", label: "Руны" },
              ]}
            />
          </div>
        }
      />

      {view === "meta" && sub === "champs" && <MetaTierList view="grid" />}
      {view === "meta" && sub === "items" && <CatalogTierList kind="items" go={go} />}
      {view === "meta" && sub === "runes" && <CatalogTierList kind="runes" go={go} />}

      {view === "mine" && sub === "champs" && <MyTierList />}
      {view === "mine" && (sub === "items" || sub === "runes") && (
        <div className="surface rounded-xl px-4 py-10 text-center text-sm text-txt-3">
          Пустой редактор {sub === "items" ? "предметов" : "рун (мейн + доп)"} — соберём следующим шагом.
          Пока свой тир можно строить по чемпам (вкладка «Чемпы»).
        </div>
      )}
    </>
  );
}
