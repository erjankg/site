// Окно «Всё» (телефон): поиск по разделам и сетка всех разделов. Звёздочка на карточке — раздел в «таблетку» (до 3).
// Открывается кнопкой «Всё» в таблетке; таблетка остаётся видимой под окном.
import { useEffect, useMemo, useState } from "react";
import { Search, Star, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FAV_MAX, NAV_DESC, NAV_GROUPS, type NavItem } from "./navConfig";
import { useNew } from "@/look/look";

export function MoreFull({ active, go, close, fav, toggleFav }: { active: string; go: (r: string) => void; close: () => void; fav: string[]; toggleFav: (r: string) => void }) {
  const [q, setQ] = useState("");
  const nw = useNew(); // «Новый вид» — только в макете
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return NAV_GROUPS;
    const hit = ([r, l]: NavItem) => l.toLowerCase().includes(s) || (NAV_DESC[r] ?? "").toLowerCase().includes(s) || r.includes(s);
    return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter(hit) })).filter((g) => g.items.length);
  }, [q]);
  const full = fav.length >= FAV_MAX;

  let n = 0;
  const card = ([r, l, I]: NavItem) => {
    const on = active === r;
    const starred = fav.includes(r);
    return (
      <div key={r} className="relative" style={{ animationDelay: `${40 + n++ * 25}ms` }}>
        <button
          type="button"
          onClick={() => {
            close();
            go(r);
          }}
          aria-current={on ? "page" : undefined}
          className={cn("press wr-more-card flex min-h-[68px] w-full items-center gap-2.5 rounded-lg py-2 pl-2.5 pr-9 text-left", on ? "bg-txt text-txt-inv" : "glass-ctl text-txt")}
        >
          <I className="size-5 shrink-0" strokeWidth={1.75} />
          <span className="min-w-0">
            <span className="block text-[14px] font-medium leading-tight">{l}</span>
            <span className={cn("block text-xs leading-snug", on ? "opacity-70" : "text-txt-3")}>{NAV_DESC[r]}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => toggleFav(r)}
          disabled={!starred && full}
          aria-pressed={starred}
          aria-label={starred ? `Убрать «${l}» из панели` : `Добавить «${l}» в панель`}
          title={starred ? "Убрать из панели" : full ? (nw ? `В панели уже ${FAV_MAX} — сначала убери один` : "В панели уже 3 — сначала убери один") : "В панель снизу"}
          className={cn("press absolute right-1 top-1 grid size-8 place-items-center rounded-md disabled:opacity-25", on ? "text-txt-inv" : starred ? "text-gold" : "text-txt-3")}
        >
          <Star className="size-4" fill={starred ? "currentColor" : "none"} strokeWidth={1.75} />
        </button>
      </div>
    );
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Все разделы" className="wr-more-full fixed inset-x-0 top-0 z-[28] flex flex-col sm:hidden" style={{ bottom: 0 }}>
      <div className="flex items-center gap-2 px-3 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
        <label className="glass-ctl flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-3">
          <Search className="size-4 shrink-0 text-txt-3" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Найти раздел…"
            aria-label="Найти раздел"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-txt-3"
          />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Стереть" className="press grid size-7 place-items-center rounded-sm text-txt-3">
              <X className="size-4" />
            </button>
          )}
        </label>
        <button type="button" onClick={close} aria-label="Закрыть" className="press glass-ctl grid size-11 shrink-0 place-items-center rounded-lg text-txt-2">
          <X className="size-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-28">
        <p className="mb-3 flex items-center gap-1.5 text-xs text-txt-3">
          <Star className="size-3.5 text-gold" fill="currentColor" /> — разделы в панели снизу, можно выбрать {FAV_MAX}
        </p>
        {groups.length === 0 && <p className="py-12 text-center text-sm text-txt-3">Ничего не нашлось</p>}
        {groups.map((g) => (
          <section key={g.title} className="mb-4">
            <div className="caps mb-2 text-txt-3">{g.title}</div>
            <div className="grid grid-cols-2 gap-2">{g.items.map(card)}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
