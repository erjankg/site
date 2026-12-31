// min: E9 — fullscreen item picker (portal, z-80): category rail, search, grouped grid
// (Активно / Улучшенные / Остальные), right aside with «Описание» / «Путь сборки», footer «Освободить слот».
// Plus shop categories P9, categorizer R9, prepared list B9.
// Source: index.html line 1739 → CUT: the build text stops at end of line 1744 chunk right after the footer:
//   `...children:"Освободить слот"})]})]` — the remaining closers `}),document.body)}` (presumably) are at the start of line 1745.
//   The portal target (2nd arg of createPortal) is NOT seen in this range — assumed document.body; next agent must confirm.
// External (outside 1715–1745):
//   va  — items list ({id,en,ru,cat,used[],usedN,act,price?})
//   Se  — champion meta by id ({roles[]})
//   Mn  — item catalog by id;  vt — stat-key → {stat, fmt};  mc — stat meta ({ru});  cn — StatIcon
//   b5  — rich text renderer for active descriptions (colored terms)
//   Jt  — SearchInput ({value,onValueChange,label,placeholder,className});  Z — Button;  be — GameIcon
//   Icons (min): In close (X), V2 «Описание» icon, Wg «Путь сборки» icon
import { useMemo, useState } from "react";
import { createPortal } from "react-dom"; // min: ra.createPortal
import { cn } from "@/lib/utils"; // min: E
import { X, ListTree as Info, Network as GitBranch } from "lucide-react"; // min: In, V2, Wg
import { items as ITEMS, itemsById as ITEM_BY_ID } from "@/data/catalog"; // min: va, Mn
import { CHAMPION_BY_ID as CHAMPS } from "@/data/champions"; // min: Se
import { STAT_FORMATTERS as STAT_KEYS } from "@/data/statFormatters";
import { STAT_BY_KEY as STAT_META } from "@/data/statCatalog"; // min: vt, mc
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { StatText as RichText } from "@/components/StatText"; // min: b5
import { SearchField as SearchInput } from "@/components/SearchField"; // min: Jt
import { Button } from "@/components/ui/button"; // min: Z
import { GameIcon } from "@/components/GameIcon"; // min: be
import { itemPrice, itemStats } from "./calcCatalog"; // min: Pc, S9
import { loc } from "@/i18n";

// min: P9
export const SHOP_CATEGORIES = [
  { key: "warrior", ru: "Воин" },
  { key: "assassin", ru: "Убийца" },
  { key: "marksman", ru: "Стрелок" },
  { key: "mage", ru: "Магический урон" },
  { key: "defense", ru: "Защита" },
  { key: "support", ru: "Поддержка" },
  { key: "boots", ru: "Ботинки" },
  { key: "other", ru: "Прочее" },
];

// min: R9 — shop category of an item; AD items split by roles of champions that use them
function shopCategory(e: any) {
  if (e.cat === "AP") return "mage";
  if (e.cat === "Защита") return "defense";
  if (e.cat === "Поддержка" || e.cat === "Чары") return "support";
  if (e.cat === "Ботинки") return "boots";
  if (e.cat === "AD") {
    const n = { adc: 0, as: 0, war: 0 };
    for (const t of e.used) {
      const s = CHAMPS[t]?.roles ?? [];
      s.includes("adc") ? n.adc++ : s.includes("jungle") || s.includes("mid") ? n.as++ : n.war++;
    }
    return n.adc >= n.as && n.adc >= n.war && n.adc > 0 ? "marksman" : n.as > n.war ? "assassin" : "warrior";
  }
  return "other";
}

// min: B9
export const SHOP_ITEMS = ITEMS.map((e: any) => ({ it: e, cat: shopCategory(e), price: itemPrice(e), active: !!e.act || e.cat === "Чары" }));

export function ItemPickerModal({
  value,
  onPick,
  onClose,
  title = "Предметы",
  slotHint,
}: {
  value?: string | null;
  onPick: (id: string | null) => void;
  onClose: () => void;
  title?: string;
  slotHint?: "boots" | string;
}) {
  const [cat, setCat] = useState(slotHint === "boots" ? "boots" : "mage");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(value ?? null);
  const [tab, setTab] = useState<"info" | "tree">("info");
  const list = useMemo(() => {
    const A = query.trim().toLowerCase();
    return SHOP_ITEMS.filter((g: any) =>
      A ? g.it.ru.toLowerCase().includes(A) || g.it.en.toLowerCase().includes(A) : g.cat === cat,
    );
  }, [cat, query]);
  const groups = [
    { k: "Активно", xs: list.filter((A: any) => A.active) },
    { k: "Улучшенные", xs: list.filter((A: any) => !A.active && ((A.price ?? 0) >= 2000 || A.it.usedN > 0)) },
    { k: "Остальные", xs: list.filter((A: any) => !A.active && !((A.price ?? 0) >= 2000 || A.it.usedN > 0)) },
  ].filter((A) => A.xs.length);
  const item = picked ? ITEM_BY_ID[picked] : null;
  const stats = itemStats(picked);
  return createPortal(
    <div className="fixed inset-0 z-[80] flex bg-black/60 p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        onClick={(A) => A.stopPropagation()}
        className="surface relative mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden border border-line-strong sm:rounded-xl"
      >
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <span className="font-display text-xl font-extrabold">{title}</span>
          <SearchInput className="ml-auto max-w-xs" value={query} onValueChange={setQuery} label="Поиск предмета" placeholder="Поиск…" />
          <Button variant="ghost" size="icon-sm" aria-label="Закрыть" onClick={onClose}>
            <X />
          </Button>
        </header>
        <div className="grid min-h-0 flex-1 grid-cols-[96px_minmax(0,1fr)] md:grid-cols-[150px_minmax(0,1fr)_300px]">
          <nav className="flex flex-col gap-1 border-r border-line p-2" aria-label="Категории">
            {SHOP_CATEGORIES.map((A) => (
              <button
                key={A.key}
                type="button"
                aria-pressed={!query && cat === A.key}
                onClick={() => {
                  setCat(A.key);
                  setQuery("");
                }}
                className={cn(
                  "press min-h-11 rounded-md px-2 text-left text-sm font-semibold leading-tight",
                  !query && cat === A.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                )}
              >
                {A.ru}
              </button>
            ))}
          </nav>
          <div className="min-h-0 overflow-y-auto p-3">
            {groups.map((A) => (
              <section key={A.k} className="mb-4">
                <h3 className="caps mb-2 rounded-sm bg-[rgb(255_255_255/0.06)] px-2 py-1 text-txt-2">{A.k}</h3>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
                  {A.xs.map(({ it: g, price: k }: any) => (
                    <button
                      key={g.id}
                      type="button"
                      title={loc(g)}
                      aria-pressed={picked === g.id}
                      onClick={() => {
                        setPicked(g.id);
                        setTab("info");
                      }}
                      className={cn("press relative flex flex-col items-center gap-1 rounded-md p-1", picked === g.id ? "ring-2 ring-txt" : "")}
                    >
                      <span className="relative" data-zoom="">
                        <GameIcon kind="items" name={g.en} size={56} patch />
                      </span>
                      <span className={cn("tnum text-xs", k ? "text-gold" : "text-txt-3")}>{k ?? "—"}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
            {!groups.length && <p className="p-6 text-center text-txt-3">Ничего не нашли</p>}
          </div>
          <aside
            className={cn(
              "border-line p-4 md:border-l",
              item
                ? "absolute inset-x-0 bottom-0 z-10 max-h-[55%] border-t bg-[rgb(12_14_18/0.97)] md:static md:max-h-none md:border-t-0 md:bg-transparent"
                : "hidden md:block",
            )}
          >
            <div className="mb-3 grid grid-cols-2 gap-1">
              <button
                type="button"
                aria-pressed={tab === "info"}
                onClick={() => setTab("info")}
                className={cn(
                  "press flex h-9 items-center justify-center gap-1.5 rounded-sm text-sm",
                  tab === "info" ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                )}
              >
                <Info className="size-4" />
                Описание
              </button>
              <button
                type="button"
                aria-pressed={tab === "tree"}
                onClick={() => setTab("tree")}
                className={cn(
                  "press flex h-9 items-center justify-center gap-1.5 rounded-sm text-sm",
                  tab === "tree" ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                )}
              >
                <GitBranch className="size-4" />
                Путь сборки
              </button>
            </div>
            {item ? (
              tab === "info" ? (
                <div>
                  <div className="flex items-center gap-3">
                    <GameIcon kind="items" name={item.en} size={56} />
                    <div className="min-w-0">
                      <div className="font-display text-lg font-bold leading-tight">{loc(item)}</div>
                      <div className="tnum text-sm text-gold">{itemPrice(item) ?? "цена —"}</div>
                    </div>
                  </div>
                  <ul className="mt-3 flex flex-col gap-1">
                    {stats ? (
                      Object.entries(stats).map(
                        ([A, g]) =>
                          STAT_KEYS[A] && (
                            <li key={A} className="flex items-center gap-2">
                              <StatIcon stat={STAT_KEYS[A].stat} size={16} />
                              <span className="tnum text-good">{STAT_KEYS[A].fmt(g as number)}</span>
                              <span className="text-txt-2">{loc(STAT_META[STAT_KEYS[A].stat])}</span>
                            </li>
                          ),
                      )
                    ) : (
                      <li className="text-sm text-txt-3">Статы этого предмета подключит Claude Code (данные есть).</li>
                    )}
                  </ul>
                  {item.act && (
                    <div className="mt-3 text-sm leading-relaxed text-txt-2">
                      <RichText text={typeof item.act == "string" ? item.act : item.act.d ?? ""} />
                    </div>
                  )}
                  <Button variant="primary" className="mt-4 w-full" onClick={() => onPick(item.id)}>
                    Взять в сборку
                  </Button>
                </div>
              ) : (
                <div className="text-sm text-txt-2">
                  <p>Схемы развития и из чего собирается — как в игре:</p>
                  <div className="mt-3 flex flex-col items-center gap-2" aria-hidden="true">
                    <GameIcon kind="items" name={item.en} size={48} />
                    <span className="h-4 w-px bg-line-strong" />
                    <div className="flex gap-6">
                      <span className="glass-inset grid size-11 place-items-center rounded-md text-txt-3">?</span>
                      <span className="glass-inset grid size-11 place-items-center rounded-md text-txt-3">?</span>
                    </div>
                  </div>
                  <p className="mt-3 text-txt-3">Дерево компонентов подставит Claude Code — в каталоге его пока нет.</p>
                </div>
              )
            ) : (
              <p className="pt-10 text-center text-txt-3">Выбери предмет слева</p>
            )}
          </aside>
        </div>
        <footer className="flex items-center gap-2 border-t border-line px-4 py-2 text-sm text-txt-3">
          <span className="min-w-0 flex-1 truncate">
            {slotHint === "boots" ? "Слот ботинок" : "Слот предмета"} · нажми предмет → «Взять в сборку»
          </span>
          {value && (
            <Button size="sm" variant="ghost" onClick={() => onPick(null)}>
              Освободить слот
            </Button>
          )}
        </footer>
      </div>
    </div>,
    document.body, // ASSUMED — beyond the cut at 1745
  );
}
