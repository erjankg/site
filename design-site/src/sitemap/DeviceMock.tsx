// Wireframe of the app shell for phone / tablet / pc. min: yy. Bundle lines 1457–1458.
import { cn } from "@/lib/utils"; // min: E

export type Device = "phone" | "tablet" | "pc";

// min: yy
export function DeviceMock({ dev }: { dev: Device }) {
  const block = "rounded-sm bg-surface-3";
  if (dev === "phone")
    return (
      <div className="mx-auto flex h-[380px] w-[190px] flex-col gap-1.5 rounded-[22px] border-2 border-line-strong p-2">
        <div className={cn(block, "h-6")} title="поиск" />
        <div className={cn(block, "h-16 opacity-80")} />
        <div className={cn(block, "flex-1 opacity-60")} />
        <div className="grid h-9 grid-cols-5 gap-1">
          {[0, 1, 2, 3, 4].map((n) => (
            <div key={n} className={cn(block, n === 1 && "bg-txt/70")} />
          ))}
        </div>
      </div>
    );
  if (dev === "tablet")
    return (
      <div className="mx-auto flex h-[300px] w-[230px] gap-1.5 rounded-[16px] border-2 border-line-strong p-2">
        <div className="flex w-7 flex-col gap-1">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className={cn(block, "h-4", i === 1 && "bg-txt/70")} />
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <div className={cn(block, "h-5")} />
          <div className={cn(block, "h-14 opacity-80")} />
          <div className={cn(block, "flex-1 opacity-60")} />
        </div>
      </div>
    );
  return (
    <div className="mx-auto flex h-[220px] w-full max-w-[380px] gap-1.5 rounded-[10px] border-2 border-line-strong p-2">
      <div className="flex w-16 flex-col gap-1">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className={cn(block, "h-3", i === 1 && "bg-txt/70")} />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        <div className={cn(block, "h-4")} />
        <div className="flex flex-1 gap-1.5">
          <div className="flex flex-1 flex-col gap-1.5">
            <div className={cn(block, "h-12 opacity-80")} />
            <div className={cn(block, "flex-1 opacity-60")} />
          </div>
          <div className={cn(block, "w-16 opacity-50")} />
        </div>
      </div>
    </div>
  );
}
