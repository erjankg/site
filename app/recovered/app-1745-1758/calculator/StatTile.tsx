// min: St — плитка показателя (иконка + подпись + большое число)
import type { ReactNode } from "react";
import { cn } from "@/lib/utils"; // min: E

export function StatTile({ icon, l, v, good }: { icon: ReactNode; l: string; v: ReactNode; good?: boolean }) {
  return (
    <div className="glass-inset rounded-md p-2.5">
      <div className="flex items-center gap-1.5 text-xs text-txt-3">
        {icon}
        {l}
      </div>
      <div className={cn("tnum mt-0.5 font-display text-2xl font-extrabold", good && "text-good")}>{v}</div>
    </div>
  );
}
