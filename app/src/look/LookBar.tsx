// Полоса выбора вида — ТОЛЬКО в макете: «Сейчас» · «Новый вид» · «Аудит». Стоит над сайтом и уезжает с прокруткой;
// прокрутил вниз — над нижним меню появляется маленький переключатель «Было / Стало» (страница и место не меняются).
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { setLookTab, useLookTab, type LookTab } from "./look";

const TABS: { k: LookTab; l: string }[] = [
  { k: "now", l: "Сейчас" },
  { k: "new", l: "Новый вид" },
  { k: "audit", l: "Аудит" },
];
const MIN = "wr-look-min";

export function LookBar() {
  const tab = useLookTab();
  const ref = useRef<HTMLDivElement>(null);
  const [min, setMin] = useState(() => {
    try {
      return localStorage.getItem(MIN) === "1";
    } catch {
      return false;
    }
  });
  const flip = () =>
    setMin((v) => {
      try {
        localStorage.setItem(MIN, v ? "0" : "1");
      } catch {}
      return !v;
    });
  const [away, setAway] = useState(false); // полоса уехала за край
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    // --wr-strip-h — уже есть на сайте: под полосу подстраивается высота бокового меню
    const set = () => ["--look-h", "--wr-strip-h"].forEach((k) => root.style.setProperty(k, `${el.offsetHeight}px`));
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      ["--look-h", "--wr-strip-h"].forEach((k) => root.style.removeProperty(k));
    };
  }, []);
  const pick = (k: LookTab) => {
    if (k === "audit") window.scrollTo(0, 0);
    setLookTab(k);
  };
  return (
    <>
      <div ref={ref} className="lookbar" data-min={min || undefined}>
        {min ? (
          <button type="button" onClick={flip} aria-expanded="false" className="lookbar-min">
            {TABS.find((t) => t.k === tab)!.l} <ChevronDown className="size-3.5" />
          </button>
        ) : (
          <>
            <div role="radiogroup" aria-label="Вид сайта в макете" className="lookbar-tabs">
              {TABS.map((t) => (
                <button key={t.k} type="button" role="radio" aria-checked={tab === t.k} onClick={() => pick(t.k)}>
                  {t.l}
                </button>
              ))}
            </div>
            <button type="button" onClick={flip} aria-expanded="true" aria-label="Свернуть полосу" title="Свернуть полосу" className="lookbar-x">
              <ChevronUp className="size-4" />
            </button>
          </>
        )}
      </div>
      {tab !== "audit" && (
        <button
          type="button"
          onClick={() => setLookTab(tab === "new" ? "now" : "new")}
          className="lookmini"
          data-on={away || undefined}
          tabIndex={away ? 0 : -1}
          aria-label={tab === "new" ? "Показать, как сейчас" : "Показать новый вид"}
        >
          <span className={cn(tab === "now" && "on")}>Было</span>
          <span className={cn(tab === "new" && "on")}>Стало</span>
        </button>
      )}
    </>
  );
}
