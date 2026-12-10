// Small shared pieces of the champion page tabs. Source: index.html line 1715.
import type { ReactNode } from "react";
import { Info as NoticeIcon } from "lucide-react"; // min: Vp (exact lucide icon unknown)
import { Card } from "@/components/Card"; // min: q

// min: E5 — muted footnote with icon
export function Footnote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-txt-3">
      <NoticeIcon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

// min: Lr — card with a single paragraph (empty state)
export function EmptyCard({ title, text }: { title: string; text: string }) {
  return (
    <Card title={title}>
      <p className="max-w-prose text-base text-txt-2">{text}</p>
    </Card>
  );
}

// min: M5 — "YYYY-MM-DD..." → "DD.MM.YYYY" (falls back to input)
export function formatIsoDate(e?: string) {
  if (!e) return "";
  const a = e.match(/(\d{4})-(\d{2})-(\d{2})/);
  return a ? `${a[3]}.${a[2]}.${a[1]}` : e;
}
