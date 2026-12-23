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
  // Ссылка «поделиться» (#tiers?t=…) открывает «Свой» на нужном разделе.
  const shared = (() => {
    try {
      const g = new URLSearchParams(location.hash.split("?")[1] ?? "").get("t");
      if (!g) return null;
      const r: string = JSON.parse(decodeURIComponent(atob(g))).r ?? "";
      return (r.startsWith("items:") ? "items" : r.startsWith("runes:") ? "runes" : "champs") as Sub;
    } catch {
      return null;
    }
  })();
  // #tiers?mine=1 — сразу «Свой» (кнопка «Открыть» в «Профиле → Мои тир-листы»)
  const mine = new URLSearchParams(location.hash.split("?")[1] ?? "").get("mine") === "1";
  const [view, setView] = useState<View>(shared || mine ? "mine" : "meta");
  const [sub, setSub] = useState<Sub>(shared ?? "champs");

  const subtitle =
    view === "meta"
      ? sub === "champs"
        ? "Тир-лист от Tencent (официальное приложение Wild Rift), по ролям и рангам."
        : sub === "items"
          ? `Мета-тир предметов по тому, как часто предмет стоит в ${BUILDS_TOTAL} сборках. Фильтр по виду предметов.`
          : `Мета-тир рун по тому, как часто руна стоит в ${BUILDS_TOTAL} сборках. Фильтр: мейн или доп.`
      : "Твой тир-лист: пусто, строишь сам перетаскиванием. Сохраняется в браузере, ссылкой можно поделиться.";

  return (
    <>
      <PageHeader
        title="Тир-листы"
        subtitle={subtitle}
        actions={
          // «Чемпы / Предметы / Руны» — справа от «Мета / Свой» в один ряд на любой ширине (без переноса и прокрутки)
          <div className="flex w-full min-w-0 flex-nowrap items-center gap-2 sm:w-auto">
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
              className="min-w-0 flex-1 sm:w-max sm:flex-none"
              fullWidth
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

      {view === "mine" && <MyTierList key={sub} kind={sub} />}
    </>
  );
}
