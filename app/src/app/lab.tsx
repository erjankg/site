// Дизайн-полоса (лаб) для ПК: подбор навигации, вида вкладок и ширины контента. Только ≥600px (не телефон).
// Видна при ?lab в хэше или если localStorage "wr-lab" != "0" (по умолчанию включена, пока подбираем дизайн).
// На боевой переносится только выбранный вариант (см. src/lib/mine.ts, номер 4).
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { useLocalStorageString as useLS } from "@/hooks/useLocalStorageString"; // min: Rd
import { MineBadge } from "@/components/MineBadge";
import { useMediaQuery } from "./useRailMode";

export type NavVariant = "top" | "rail" | "two";
export type TabsVariant = "underline" | "segments";
export type WidthVariant = "1200" | "1440" | "full";
export type ZoomVariant = "a" | "b" | "c" | "d" | "e" | "f";

// ≥600px и не «короткий» ландшафт телефона (там остаётся старая раскладка)
export function useDesktop() {
  const wide = useMediaQuery("(min-width: 600px)");
  const shortLandscape = useMediaQuery("(max-height: 480px) and (orientation: landscape)");
  return wide && !shortLandscape;
}

function hashHasLab() {
  return /[?&]lab(=1|&|$)/.test(location.hash);
}

export function useLab() {
  const [nav, setNav] = useLS<NavVariant>("wr-lab-nav2", "rail");
  const [tabs, setTabs] = useLS<TabsVariant>("wr-lab-tabs2", "segments");
  const [width, setWidth] = useLS<WidthVariant>("wr-lab-width", "1440");
  const [zoom, setZoom] = useLS<ZoomVariant>("wr-lab-zoom3", "c");
  const [railX, setRailX] = useLS<string>("wr-lab-railx", "0");
  const [railW, setRailW] = useLS<string>("wr-lab-railw", "240");
  const [mine, setMine] = useLS<"show" | "hide">("wr-lab-mine", "show");
  const [railOpen, setRailOpen] = useLS<"open" | "closed">("wr-lab-rail", "open");
  const [min, setMin] = useLS<"0" | "1">("wr-lab-min", "0");
  const [flag] = useLS<string>("wr-lab3", "1");
  // какие из настроек Эржан уже выбрал сам (жёлтое «ВЫБЕРИ» → зелёное «выбрано»)
  const [decidedRaw, setDecidedRaw] = useLS<string>("wr-lab-decided3", "nav,tabs,width");
  const decided = decidedRaw ? decidedRaw.split(",") : [];
  const decide = (k: string) => {
    if (!decided.includes(k)) setDecidedRaw([...decided, k].join(","));
  };
  const [forced, setForced] = useState(hashHasLab);
  useEffect(() => {
    const on = () => setForced(hashHasLab());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const visible = forced || flag !== "0";
  const desktop = useDesktop();
  useEffect(() => {
    const r = document.documentElement;
    r.setAttribute("data-wr-nav", desktop ? nav : "phone");
    r.setAttribute("data-wr-tabs", tabs);
    r.setAttribute("data-wr-width", width);
    r.setAttribute("data-wr-mine", mine);
    r.setAttribute("data-wr-zoom", zoom);
    r.style.setProperty("--wr-rail-x", `${Number(railX) || 0}px`);
    r.style.setProperty("--wr-rail-w", `${Number(railW) || 240}px`);
    r.setAttribute("data-wr-rail", railOpen);
  }, [desktop, nav, tabs, width, mine, railOpen, zoom, railX, railW]);
  return { zoom, setZoom, railX, setRailX, railW, setRailW, nav, setNav, tabs, setTabs, width, setWidth, mine, setMine, railOpen, setRailOpen, min, setMin, visible, desktop, decided, decide };
}
export type Lab = ReturnType<typeof useLab>;

export { MineBadge };

export function DesignStrip({ lab }: { lab: Lab }) {
  const collapsed = lab.min === "1";
  // Выбранные настройки прячем (место не жрут). Можно вернуть кнопкой «изменить выбранные».
  const [showDecided, setShowDecided] = useState(false);
  const decidedCount = ["nav", "width", "zoom"].filter((k) => lab.decided.includes(k)).length;
  const ref = useRef<HTMLDivElement>(null);
  // высота полосы нужна, чтобы липкий рельс помещался в экран, пока полоса не уехала вверх
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--wr-strip-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.removeProperty("--wr-strip-h");
    };
  }, []);
  const row = (title: string, n: number | null, node: React.ReactNode, key?: string) => {
    const pending = key ? !lab.decided.includes(key) : false;
    const done = key ? !pending : false;
    if (done && !showDecided) return null; // выбранное скрыто, пока не нажали «изменить выбранные»
    return (
      <div className="wr-choose flex items-center gap-2" data-pending={pending ? "" : undefined}>
        <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-txt-3">
          {title}
          {n && <MineBadge n={n} />}
        </span>
        {node}
        {pending && <span className="wr-choose-pill">ВЫБЕРИ</span>}
        {done && <span className="wr-chosen-pill">✓ выбрано</span>}
      </div>
    );
  };
  const left = ["nav", "width", "zoom"].filter((k) => !lab.decided.includes(k)).length;
  const goStrip = () => {
    lab.setMin("0");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <>
    {left > 0 && (
      <button type="button" onClick={goStrip} className="wr-choose-fab hidden sm:inline-flex short:hidden">
        <span className="wr-choose-pill">ВЫБЕРИ</span> дизайн: осталось {left} — нажми, покажу где
      </button>
    )}
    <div ref={ref} data-wr-strip="" className="wr-strip hidden sm:block short:hidden">
      <div className="wr-strip-in mx-auto flex max-w-[1840px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-1.5">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-txt-2">
          Дизайн-полоса <MineBadge n={4} />
        </span>
        <span className="wr-choose-legend">
          {left ? <><span className="wr-choose-pill">ВЫБЕРИ</span> осталось выбрать: {left}</> : <span className="wr-chosen-pill">✓ всё выбрано</span>}
        </span>
        {!collapsed && decidedCount > 0 && (
          <button
            type="button"
            onClick={() => setShowDecided((v) => !v)}
            className="glass-ctl press rounded-md px-2 py-0.5 text-xs text-txt-2"
          >
            {showDecided ? "скрыть выбранные" : `изменить выбранные (${decidedCount})`}
          </button>
        )}
        {!collapsed && (
          <>
            {row(
              "Навигация ПК",
              1,
              <Segmented<NavVariant>
                size="sm"
                label="Навигация ПК"
                value={lab.nav}
                onChange={(v) => { lab.decide("nav"); lab.setNav(v); }}
                options={[
                  { value: "top", label: "Верхняя полоса" },
                  { value: "rail", label: "Рельс с подписями" },
                  { value: "two", label: "Две строки" },
                ]}
              />,
              "nav",
            )}
            {row(
              "Ширина контента",
              3,
              <Segmented<WidthVariant>
                size="sm"
                label="Ширина контента"
                value={lab.width}
                onChange={(v) => { lab.decide("width"); lab.setWidth(v); }}
                options={[
                  { value: "1200", label: "Узко 1200" },
                  { value: "1440", label: "Обычно 1440" },
                  { value: "full", label: "Во всю ширину" },
                ]}
              />,
              "width",
            )}
            {row(
              "Наведение на иконки",
              null,
              <Segmented<ZoomVariant>
                size="sm"
                label="Наведение на иконки"
                value={lab.zoom}
                onChange={(v) => { lab.decide("zoom"); lab.setZoom(v); }}
                options={[
                  { value: "a", label: "Лёгкий ×1.1" },
                  { value: "b", label: "Средний ×1.2" },
                  { value: "c", label: "Сильный ×1.35" },
                  { value: "d", label: "Очень сильный ×1.55" },
                  { value: "e", label: "Огромный ×1.8" },
                  { value: "f", label: "Без зума" },
                ]}
              />,
              "zoom",
            )}
            {row(
              "Рельс: сдвиг и ширина",
              null,
              <span className="flex items-center gap-2 text-xs text-txt-3">
                сдвиг
                <input type="range" min={0} max={200} value={Number(lab.railX) || 0} onChange={(e) => lab.setRailX(e.target.value)} aria-label="Сдвиг рельса" className="w-28" />
                ширина
                <input type="range" min={180} max={280} value={Number(lab.railW) || 240} onChange={(e) => lab.setRailW(e.target.value)} aria-label="Ширина рельса" className="w-28" />
              </span>,
            )}
            {row(
              "Значки Claude",
              null,
              <Segmented<"show" | "hide">
                size="sm"
                label="Значки Claude"
                value={lab.mine}
                onChange={lab.setMine}
                options={[
                  { value: "show", label: "показать" },
                  { value: "hide", label: "скрыть" },
                ]}
              />,
            )}
          </>
        )}
        <button
          type="button"
          aria-expanded={!collapsed}
          onClick={() => lab.setMin(collapsed ? "0" : "1")}
          className="press glass-ctl ml-auto inline-flex h-8 items-center gap-1 rounded-md px-3 text-sm text-txt-2 hover:text-txt"
        >
          {collapsed ? "Развернуть настройки" : "Свернуть настройки"}
          {collapsed ? <ChevronDown aria-hidden="true" className="size-4" /> : <ChevronUp aria-hidden="true" className="size-4" />}
        </button>
      </div>
    </div>
    </>
  );
}