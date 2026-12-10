import { memo } from "react";
import type { Role } from "@/data/champions";
import { cn } from "@/lib/utils";

/* Тонкие линейные иконки ролей в одном стиле (без эмодзи, без чужих ассетов).
   Линии: контур карты + подсвеченная линия. Лес и саппорт — свои знаки. */
const PATHS: Record<Role, JSX.Element> = {
  top: (
    <>
      <rect x="3.5" y="3.5" width="13" height="13" rx="2.5" opacity=".35" />
      <path d="M3.5 12V6a2.5 2.5 0 0 1 2.5-2.5h6" strokeWidth="2.2" />
    </>
  ),
  mid: (
    <>
      <rect x="3.5" y="3.5" width="13" height="13" rx="2.5" opacity=".35" />
      <path d="M6 14 14 6" strokeWidth="2.2" />
    </>
  ),
  adc: (
    <>
      <rect x="3.5" y="3.5" width="13" height="13" rx="2.5" opacity=".35" />
      <path d="M16.5 8v6a2.5 2.5 0 0 1-2.5 2.5H8" strokeWidth="2.2" />
    </>
  ),
  jungle: <path d="M10 3.5 15.5 12h-11L10 3.5ZM10 12v4.5M7 16.5h6" />,
  support: <path d="M10 3.5 15.5 5.6V10c0 3.2-2.3 5.6-5.5 6.5C6.8 15.6 4.5 13.2 4.5 10V5.6L10 3.5Z" />,
};

export const RoleIcon = memo(function RoleIcon({ role, className }: { role: Role; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[role]}
    </svg>
  );
});
