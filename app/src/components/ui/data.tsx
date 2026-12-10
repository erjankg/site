import * as React from "react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import type { Role } from "@/data/champions";
import { ROLE_LABEL } from "@/data/champions";
import type { Tier } from "@/data/wrStats";
import { RoleIcon } from "../RoleIcon";
import { cn } from "@/lib/utils";

/* ============================================================
   Отображение ДАННЫХ. Цвет здесь — смысл, не украшение,
   и всегда продублирован знаком/стрелкой/буквой (для дальтоников).
   ============================================================ */

const TIER_CLS: Record<Tier, string> = {
  "S+": "bg-tier-splus/15 text-tier-splus",
  S: "bg-tier-s/15 text-tier-s",
  A: "bg-tier-a/15 text-tier-a",
  B: "bg-tier-b/15 text-tier-b",
  C: "bg-tier-c/15 text-tier-c",
  D: "bg-tier-d/15 text-tier-d",
};

/** Бейдж тира: мягкая заливка + цветная буква. Ширина фиксирована (S+ и D одной ширины). */
export function TierBadge({ tier, size = "md" }: { tier: Tier; size?: "sm" | "md" }) {
  return (
    <span
      aria-label={`Тир ${tier}`}
      className={cn(
        "inline-grid place-items-center rounded-sm font-display font-extrabold tnum",
        size === "sm" ? "h-6 w-8 text-sm" : "h-7 w-9 text-base",
        TIER_CLS[tier]
      )}
    >
      {tier}
    </span>
  );
}

const ROLE_CLS: Record<Role, string> = {
  top: "text-role-top", jungle: "text-role-jungle", mid: "text-role-mid", adc: "text-role-adc", support: "text-role-support",
};

/** Роль: цветная иконка + нейтральная подпись (цвет только у знака). */
export function RoleTag({ role, label = true, className }: { role: Role; label?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-txt-2", className)} title={ROLE_LABEL[role]}>
      <RoleIcon role={role} className={cn("size-4", ROLE_CLS[role])} />
      {label ? ROLE_LABEL[role] : <span className="sr-only">{ROLE_LABEL[role]}</span>}
    </span>
  );
}

/** Винрейт: зелёный выше 50.5, красный ниже 49.5, нейтральный около 50. */
export function WinRate({ value, className, digits = 1 }: { value: number; className?: string; digits?: number }) {
  const cls = value > 50.5 ? "text-good" : value < 49.5 ? "text-bad" : "text-txt";
  return <span className={cn("tnum font-semibold", cls, className)}>{value.toFixed(digits)}%</span>;
}

/** Изменение: стрелка + число. unit — только если единица известна (не выдумываем «%»). */
export function Delta({ value, unit = "", className, srLabel }: { value: number; unit?: string; className?: string; srLabel?: string }) {
  const Icon = value > 0 ? ArrowUp : value < 0 ? ArrowDown : Minus;
  const cls = value > 0 ? "text-good" : value < 0 ? "text-bad" : "text-txt-3";
  const txt = `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)}${unit}`;
  return (
    <span className={cn("tnum inline-flex items-center gap-0.5 text-sm font-medium", cls, className)} aria-label={srLabel ? `${srLabel}: ${txt}` : undefined}>
      <Icon aria-hidden="true" className="size-3.5" strokeWidth={2.4} />
      {txt}
    </span>
  );
}

/** Спарклайн: линия + мягкая заливка + выделенная последняя точка. Масштаб — по своим данным. */
export function Sparkline({
  values, width = 96, height = 28, className, label,
}: { values: number[]; width?: number; height?: number; className?: string; label: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pad = 3;
  const pts = values.map((v, i) => [pad + (i * (width - pad * 2)) / (values.length - 1), pad + (1 - (v - min) / span) * (height - pad * 2)]);
  const line = pts.map((p) => p.map((x) => x.toFixed(1)).join(",")).join(" ");
  const area = `M${pts[0][0]},${height} L${line.replace(/ /g, " L")} L${pts[pts.length - 1][0]},${height} Z`;
  const last = pts[pts.length - 1];
  const gid = React.useId();
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className={cn("overflow-visible text-accent", className)}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.18" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="2.6" fill="currentColor" />
    </svg>
  );
}

/** Полоска-сравнение под числом: доля от лучшего в колонке (лучший — акцент). */
export function MiniBar({ ratio, best, className }: { ratio: number; best?: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("block h-0.5 w-14 overflow-hidden rounded-pill bg-surface-3", className)}>
      <span className={cn("block h-full rounded-pill", best ? "bg-accent" : "bg-txt-3/60")} style={{ width: `${Math.max(4, Math.round(ratio * 100))}%` }} />
    </span>
  );
}

/** KPI: подпись, крупное число, изменение, необязательный спарклайн. Числа — главный герой. */
export function Kpi({
  label, value, unit, delta, spark, foot,
}: { label: string; value: React.ReactNode; unit?: string; delta?: React.ReactNode; spark?: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-lg bg-surface-2 p-4">
      <span className="text-sm text-txt-2">{label}</span>
      <div className="flex items-end justify-between gap-3">
        <span className="tnum font-display text-3xl font-bold leading-none tracking-tight">
          {value}
          {unit && <span className="ml-0.5 text-xl text-txt-3">{unit}</span>}
        </span>
        {spark}
      </div>
      <div className="flex min-h-5 items-center gap-2">{delta}{foot && <span className="truncate text-sm text-txt-3">{foot}</span>}</div>
    </div>
  );
}
