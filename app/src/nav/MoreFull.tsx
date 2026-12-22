import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { MORE_GROUPS, MORE_FOOTER, type NavItem } from "./navConfig";
import { MineBadge } from "@/components/MineBadge";

const DESC: Record<string, string> = {
  runes: "Все руны и описания",
  calc: "Урон, комбо, сборки",
  patch: "Что изменилось в патче",
  diff: "Два патча или две сущности",
  gold: "Рейтинг предметов по золоту",
  map: "Тайминги и объекты",
  coach: "Лобби для разбора",
  draft: "Подбор пиков",
  users: "Игроки и лобби",
  tournaments: "Расписание и сетки",
  profile: "Ник, роль, ранг, история",
  settings: "Фон, язык, вид",
  drafts: "Сохранённые драфты",
  sitemap: "Все разделы сайта",
};

// «Ещё» на весь экран НАД таб-баром (таб-бар остаётся видимым). Метка №5 — мои улучшения.
export function MoreFull({ active, go, close }: { active: string; go: (r: string) => void; close: () => void }) {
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Разделы"
      className="wr-more-full fixed inset-x-0 top-0 z-[28] flex flex-col sm:hidden"
      style={{ bottom: "var(--wr-nav-h, 76px)" }}
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 pt-[max(14px,env(safe-area-inset-top))]">
        <div className="mb-2 flex justify-end">
          <MineBadge n={5} />
        </div>
        {MORE_GROUPS.map((g) => (
          <section key={g.title} className="mb-4">
            <div className="caps mb-2 text-txt-3">{g.title}</div>
            <div className="grid grid-cols-2 gap-2">{g.items.map((i) => card(i, n++))}</div>
          </section>
        ))}
        {MORE_FOOTER.length > 0 && (
          <section className="mb-4">
            <div className="caps mb-2 text-txt-3">Сайт</div>
            <div className="grid grid-cols-2 gap-2">{MORE_FOOTER.map((i) => card(i, n++))}</div>
          </section>
        )}
      </div>
    </div>
  );
}
