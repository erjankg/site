// Варианты «Ещё» на телефоне: B — во весь экран, C — «Инструменты» (другая группировка + профиль сверху).
// Выбор варианта — плашка MoreVariantPicker (только телефон, пока не выбрано). Метка №5 (мои улучшения).
import { useEffect, useState } from "react";
import { X, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocalStorageString as useLS } from "@/hooks/useLocalStorageString";
import { MORE_GROUPS, type NavItem } from "./navConfig";
import { MineBadge } from "@/components/MineBadge";

export type MoreVariant = "sheet" | "full" | "tools";
export function useMoreVariant() {
  const [v, setV] = useLS<MoreVariant>("wr-more-variant", "sheet");
  const [done, setDone] = useLS<"0" | "1">("wr-more-decided", "0");
  return { v, setV, done, setDone };
}

const DESC: Record<string, string> = {
  runes: "Все руны и описания",
  calc: "Урон, комбо, сборки",
  patch: "Что изменилось в патче",
  map: "Тайминги и объекты",
  coach: "Лобби для разбора",
  draft: "Подбор пиков",
  users: "Игроки и лобби",
  tournaments: "Расписание и сетки",
  profile: "Избранное и настройки",
};

// вариант C: группы по новой структуре сайта
function groupsTools(): { title: string; items: NavItem[] }[] {
  const all = new Map(MORE_GROUPS.flatMap((g) => g.items).map((i) => [i[0], i] as const));
  const pick = (...ks: string[]) => ks.map((k) => all.get(k)).filter(Boolean) as NavItem[];
  return [
    { title: "Инструменты", items: pick("calc", "runes", "draft") },
    { title: "Карта", items: pick("map", "coach") },
    { title: "Патчи", items: pick("patch") },
    { title: "Сообщество", items: pick("tournaments", "users") },
  ];
}

export function MoreFull({ variant, active, go, close, pad }: { variant: "full" | "tools"; active: string; go: (r: string) => void; close: () => void; pad?: boolean }) {
  const [q, setQ] = useState("");
  const groups = variant === "tools" ? groupsTools() : MORE_GROUPS;
  const prof = MORE_GROUPS.flatMap((g) => g.items).find((i) => i[0] === "profile");
  const match = (l: string) => !q.trim() || l.toLowerCase().includes(q.trim().toLowerCase());
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  const card = ([r, l, I]: NavItem, i: number) => (
    <button
      key={r}
      type="button"
      onClick={() => {
        close();
        go(r);
      }}
      aria-current={active === r ? "page" : undefined}
      style={{ animationDelay: `${60 + i * 35}ms` }}
      className={cn(
        "press wr-more-card flex min-h-[72px] items-center gap-2.5 rounded-lg px-2.5 text-left",
        active === r ? "bg-txt text-txt-inv" : "glass-ctl text-txt",
      )}
    >
      <I className="size-5 shrink-0" strokeWidth={1.75} />
      <span className="min-w-0">
        <span className="block text-[14px] font-medium leading-tight">{l}</span>
        <span className={cn("block text-xs leading-snug", active === r ? "opacity-70" : "text-txt-3")}>{DESC[r]}</span>
      </span>
    </button>
  );
  let n = 0;
  return (
    <div role="dialog" aria-modal="true" aria-label="Разделы" className="wr-more-full fixed inset-0 z-[40] flex flex-col sm:hidden">
      <div className="flex items-center gap-2 px-3 pb-2 " style={{ paddingTop: pad ? "calc(max(8px, env(safe-area-inset-top)) + 52px)" : "max(12px, env(safe-area-inset-top))" }}>
        <label className="glass-ctl flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-3 text-txt-2">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <input
            id="wr-more-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Найти раздел"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-txt outline-none placeholder:text-txt-3"
          />
        </label>
        <button type="button" onClick={close} aria-label="Закрыть" className="press glass-ctl grid size-11 place-items-center rounded-lg">
          <X className="size-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
        {variant === "tools" && prof && !q && <div className="mb-4 grid">{card(prof, n++)}</div>}
        {groups.map((g) => {
          const items = g.items.filter((i) => match(i[1]) && !(variant === "tools" && i[0] === "profile"));
          if (!items.length) return null;
          return (
            <section key={g.title} className="mb-4">
              <div className="caps mb-2 text-txt-3">{g.title}</div>
              <div className="grid grid-cols-2 gap-2">{items.map((i) => card(i, n++))}</div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// плашка «ВЫБЕРИ вариант Ещё» — только телефон, пока не выбрано
export function MoreVariantPicker({ m }: { m: ReturnType<typeof useMoreVariant> }) {
  if (m.done === "1") return null;
  const opts: [MoreVariant, string][] = [
    ["sheet", "A Лист"],
    ["full", "B Экран"],
    ["tools", "C Инструменты"],
  ];
  return (
    <div className="wr-more-picker fixed right-2 top-[max(8px,env(safe-area-inset-top))] z-[60] flex items-center gap-1.5 rounded-xl p-1.5 sm:hidden">
      <span className="wr-choose-pill">ВЫБЕРИ</span>
      <span className="flex items-center gap-1 text-[11px] text-txt-2">
        «Ещё» <MineBadge n={5} />
      </span>
      {opts.map(([k, l]) => (
        <button
          key={k}
          type="button"
          onClick={() => m.setV(k)}
          aria-pressed={m.v === k}
          className={cn("press h-8 rounded-md px-2 text-xs", m.v === k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
        >
          {l}
        </button>
      ))}
      <button type="button" onClick={() => m.setDone("1")} className="press h-8 rounded-md bg-[rgb(34_197_94/.2)] px-2 text-xs text-[#4ade80]">
        ✓ беру
      </button>
    </div>
  );
}
