// min: Pm — мета-тир предметов/рун по популярности (usedN — в скольких сборках стоит), с фильтром:
// предметы — по виду (AD, AP, Защита…), руны — мейн (ключевые) или доп.
import { useState } from "react";
import { Panel as Card } from "@/components/Panel"; // min: q
import { GameIcon } from "@/components/GameIcon"; // min: be
import { TIERS } from "@/data/tiers"; // min: Ht
import { entriesOf, filtersOf } from "@/data/tierFilters";
import { TierRows, TierRow } from "./TierRows"; // min: bc, wc
import { FilterPills } from "./FilterPills";
import { ListTop } from "@/look/list";
import { loc } from "@/i18n";

export function CatalogTierList({ kind: e, go: a }: { kind: "items" | "runes"; go: (route: string) => void }) {
  const [filter, setFilter] = useState("all");
  const n = entriesOf(e, filter).filter((s) => s.usedN > 0);
  const tierOf = (s: number) => (s >= 25 ? "S+" : s >= 15 ? "S" : s >= 8 ? "A" : s >= 4 ? "B" : s >= 2 ? "C" : "D");
  return (
    <>
      <div>
      <ListTop>
        <FilterPills label={e === "items" ? "Вид предметов" : "Тип рун"} options={filtersOf(e)} value={filter} onChange={setFilter} />
      </ListTop>
      <Card className="nw-body">
        <TierRows>
          {TIERS.map((s) => {
            const o = n.filter((i) => tierOf(i.usedN) === s).sort((i, l) => l.usedN - i.usedN);
            return (
              <TierRow key={s} tier={s} count={o.length}>
                {o.length ? (
                  o.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      title={`${loc(i)} · в ${i.usedN} сборках`}
                      onClick={() => a(`${e === "items" ? "item" : "rune"}-${i.id}`)}
                      className="flex w-14 flex-col items-center gap-1"
                    >
                      <span className="block overflow-hidden rounded-md" data-zoom="">
                        <GameIcon kind={e} name={i.en} size={44} round={e === "runes"} />
                      </span>
                      <span className="tnum text-xs text-txt-3">{i.usedN}</span>
                    </button>
                  ))
                ) : (
                  <span className="py-3 text-sm text-txt-3">—</span>
                )}
              </TierRow>
            );
          })}
        </TierRows>
        <p className="mt-3 text-xs text-txt-3">
          S+ — в 25+ сборках · S — 15+ · A — 8+ · B — 4+ · C — 2+ · D — в одной. Цифра под иконкой — число сборок.
        </p>
      </Card>
      </div>
    </>
  );
}
