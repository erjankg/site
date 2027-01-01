// Полоска выбора вариантов — только в макете. Сверху страницы, сворачивается.
import { ChevronDown, ChevronUp } from "lucide-react";
import { Cells } from "@/look/list";
import { useLocalStorageString } from "@/hooks/useLocalStorageString";
import { setTrial, TRIAL, useTrial, type HeroTrial, type MenuTrial } from "./trial";

const cell = <T extends string>(key: T, title: string) => ({ key, title, node: <span>{title}</span> });

export function TrialBar() {
  const s = useTrial();
  const [min, setMin] = useLocalStorageString<"0" | "1">("wr-trial-min", "0");
  if (!TRIAL) return null;
  if (min === "1")
    return (
      <button type="button" data-trial="" onClick={() => setMin("0")} className="press tr-pill">
        Варианты <ChevronDown className="size-4" />
      </button>
    );
  return (
    <div data-trial="" className="tr-bar">
      <div className="tr-row">
        <b>Меню</b>
        <Cells<MenuTrial> label="Меню" value={s.menu} onPick={(menu) => setTrial({ menu })} list={[cell("now", "Сейчас"), cell("low", "Лупа внизу"), cell("top", "Лупа сверху")]} />
      </div>
      <div className="tr-row">
        <b>Чемпион</b>
        <Cells<HeroTrial> label="Страница чемпиона" value={s.hero} onPick={(hero) => setTrial({ hero })} list={[cell("now", "Сейчас"), cell("new", "Новая")]} />
        <button type="button" onClick={() => setMin("1")} aria-label="Свернуть выбор" title="Свернуть" className="press tr-min">
          <ChevronUp className="size-5" />
        </button>
      </div>
    </div>
  );
}
