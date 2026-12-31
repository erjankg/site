// min: b5 (+ f5, hx, gx) — highlights stat phrases ("физ. урон", "скорость бега", "+40 ...") in free text
// with a colored stat icon. Used for item active descriptions.
import { Fragment } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils"; // min: E
import { StatIcon } from "@/components/StatIcon"; // min: cn

// min: f5
const STAT_PATTERNS_RAW: { re: RegExp; stat: string; color: string }[] = [
  { re: /физ(?:\.|ическ\w*)\s*урон\w*/i, stat: "ad", color: "text-stat-ad" },
  { re: /маг(?:\.|ическ\w*)\s*урон\w*/i, stat: "ap", color: "text-stat-ap" },
  { re: /чист\w*\s*урон\w*/i, stat: "critdmg", color: "text-txt" },
  { re: /сил\w*\s*атаки/i, stat: "ad", color: "text-stat-ad" },
  { re: /сил\w*\s*умений/i, stat: "ap", color: "text-stat-ap" },
  { re: /скор(?:\.|ост\w*)\s*(?:бега|передвижения)/i, stat: "ms", color: "text-stat-ms" },
  { re: /скор(?:\.|ост\w*)\s*атаки/i, stat: "as", color: "text-stat-as" },
  { re: /здоровь\w*/i, stat: "hp", color: "text-stat-hp" },
  { re: /брон\w*/i, stat: "armor", color: "text-stat-armor" },
  { re: /сопр(?:\.|отивлен\w*)\s*маги\w*/i, stat: "mr", color: "text-stat-mr" },
  { re: /щит\w*/i, stat: "hsp", color: "text-stat-hp" },
  { re: /неуязвим\w*/i, stat: "tenacity", color: "text-txt" },
];
// \w в JS не ловит кириллицу — без этого «здоровья» рвалось на «здоровь» + «я»
const STAT_PATTERNS = STAT_PATTERNS_RAW.map((e) => ({ ...e, re: new RegExp(e.re.source.replace(/\\w/g, "[\\wа-яё]"), e.re.flags) }));

// min: hx — optional leading number like "+40", "−12,5 %"
// и промежуток «+3–5»: иначе значок вставал посреди чисел
const NUM = String.raw`[+−-]?\d+(?:[.,]\d+)?(?:\s*[–—]\s*\d+(?:[.,]\d+)?)?\s*%?`;

// min: gx
const STAT_RE = new RegExp(`(${NUM}\\s*)?(${STAT_PATTERNS.map((e) => e.re.source).join("|")})`, "gi");

export function StatText({ text: e, className: a }: { text: string; className?: string }) {
  const n: ReactNode[] = [];
  let t = 0;
  for (const s of e.matchAll(STAT_RE)) {
    const o = s.index ?? 0;
    // скобка и знак препинания держатся за слово: строка не кончается на «(» и не начинается с «)»
    const before = e.slice(t, o);
    const open = /[(«]$/.exec(before)?.[0] ?? "";
    const end = o + s[0].length;
    const close = /^[)».,;:!?]+/.exec(e.slice(end))?.[0] ?? "";
    before.length > open.length && n.push(before.slice(0, before.length - open.length));
    const i = STAT_PATTERNS.find((l) => l.re.test(s[2]))!;
    n.push(
      <span key={o} className="whitespace-nowrap">
        {open}
        <span className={cn("inline-flex items-baseline gap-1 font-semibold", i.color)}>
          <StatIcon stat={i.stat} size={14} className="self-center" />
          {s[1] ?? ""}
          {s[2]}
        </span>
        {close}
      </span>,
    );
    t = end + close.length;
  }
  t < e.length && n.push(e.slice(t));
  return (
    <span className={a}>
      {n.map((s, o) => (
        <Fragment key={o}>{s}</Fragment>
      ))}
    </span>
  );
}
