// min: Z9 — содержимое листа «Ещё» (группы разделов сеткой 4 + служебные ссылки)
import { cn } from "@/lib/utils"; // min: E
import type { LucideIcon } from "lucide-react";
import { MORE_GROUPS, MORE_FOOTER } from "./navConfig"; // min: K9, q9

export function MoreSheet({ active, go, close }: { active: string; go: (r: string) => void; close: () => void }) {
  const tile = (route: string, label: string, Icon: LucideIcon) => (
    <button
      key={route}
      type="button"
      onClick={() => {
        close();
        go(route);
      }}
      aria-current={active === route ? "page" : undefined}
      className={cn(
        "press flex h-[60px] flex-col items-center justify-center gap-1 rounded-md px-0.5 text-center text-[11px] leading-tight",
        active === route ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={1.75} />
      <span className="line-clamp-2">{label}</span>
    </button>
  );
  return (
    <div className="flex flex-col gap-3">
      {MORE_GROUPS.map((g) => (
        <div key={g.title}>
          <div className="caps mb-1.5 text-txt-3">{g.title}</div>
          <div className="grid grid-cols-4 gap-1.5">{g.items.map(([r, l, I]) => tile(r, l, I))}</div>
        </div>
      ))}
      <div className="flex gap-4 border-t border-line pt-2 text-sm text-txt-3">
        {MORE_FOOTER.map(([r, l]) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              close();
              go(r);
            }}
            className="press py-1 underline underline-offset-4"
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
