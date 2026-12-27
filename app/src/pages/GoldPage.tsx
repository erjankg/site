// Золото: рейтинг предметов по золотоэффективности на выбранном патче, фильтр по категории и бюджету.
import { useMemo, useState } from "react";
import { SectionHeader } from "@/components/SectionHeader";
import { Panel } from "@/components/Panel";
import { GameIcon } from "@/components/GameIcon";
import { items } from "@/data/catalog";
import { ITEM_CATEGORY_LABEL } from "@/data/itemCategories";
import { calc } from "@/components/items/GoldEfficiency";
import { PATCHES, stateLabel } from "@/lib/patchHistory";
import { loc } from "@/i18n";

const STATES = [-1, ...PATCHES.map((_, i) => i)];
const CATS = ["all", "AD", "AP", "Защита", "Поддержка", "Ботинки"] as const;

export function GoldPage({ go }: { go: (r: string) => void }) {
  const [state, setState] = useState(PATCHES.length - 1);
  const [cat, setCat] = useState<(typeof CATS)[number]>("all");
  const [budget, setBudget] = useState("");
  const rows = useMemo(() => {
    const max = Number(budget) || Infinity;
    return items
      .filter((i) => i.price && i.stats && (cat === "all" || i.cat === cat))
      .map((i) => {
        const now = calc(i.stats as any, i.price!, i.en, state);
        const old = calc(i.stats as any, i.price!, i.en, -1);
        return { i, now, d: now.eff - old.eff };
      })
      .filter((r) => r.now.total > 0 && r.now.price <= max)
      .sort((a, b) => b.now.eff - a.now.eff);
  }, [state, cat, budget]);
  return (
    <>
      <SectionHeader
        title="Золото"
        subtitle="Сколько золота стоят статы предмета относительно его цены. Цены статов — ориентир (демо), смотри разницу между предметами и патчами."
      />
      <Panel>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-txt-3" htmlFor="gp-patch">
            Патч
            <select
              id="gp-patch"
              value={state}
              onChange={(e) => setState(Number(e.target.value))}
              className="glass-ctl h-10 rounded-sm px-2 text-sm"
            >
              {STATES.map((s) => (
                <option key={s} value={s}>
                  {stateLabel(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-txt-3" htmlFor="gp-budget">
            Бюджет, до
            <input
              id="gp-budget"
              inputMode="numeric"
              value={budget}
              onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))}
              placeholder="например 800"
              className="glass-ctl h-10 w-36 rounded-sm px-2 text-sm"
            />
          </label>
        </div>
        <div className="scroll-thin mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`press h-9 shrink-0 rounded-sm border px-3 text-sm ${cat === c ? "border-gold bg-gold/15 text-gold" : "border-line text-txt-2"}`}
            >
              {c === "all" ? "Все" : ITEM_CATEGORY_LABEL[c as keyof typeof ITEM_CATEGORY_LABEL]}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-col">
          {rows.map(({ i, now, d }) => (
            <button
              key={i.id}
              type="button"
              onClick={() => go(`item-${i.id}`)}
              className="press flex items-center gap-3 border-t border-line py-2 text-left first:border-t-0"
            >
              <GameIcon kind="items" name={i.en} size={36} />
              <span className="min-w-0 flex-1 truncate text-sm">{loc(i)}</span>
              <span className="tnum w-12 text-right text-xs text-txt-3">{now.price}</span>
              <span className="tnum w-14 text-right text-sm font-semibold">{now.eff.toFixed(0)}%</span>
              <span
                className={`tnum w-12 text-right text-xs ${d > 0.5 ? "text-good" : d < -0.5 ? "text-bad" : "text-txt-3"}`}
              >
                {Math.abs(d) < 0.5 ? "—" : `${d > 0 ? "▲" : "▼"}${Math.abs(d).toFixed(0)}`}
              </span>
            </button>
          ))}
          {!rows.length && <p className="py-6 text-center text-sm text-txt-3">Ничего не подошло под бюджет.</p>}
        </div>
        <p className="mt-3 text-xs text-txt-3">
          Колонки: цена · эффективность · изменение с «до 7.3». Демо: пассивки и активки не оцениваются.
        </p>
      </Panel>
    </>
  );
}
