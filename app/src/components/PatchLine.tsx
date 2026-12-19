// Patch-change line: "7.3a: Урон 60 → 70" → patch / label / before / arrow / after, with stat-word colouring.
// Source: index.html tool-line 1709.
import { Fragment } from "react";
import { ArrowUp, ArrowDown, ArrowRight } from "lucide-react"; // min: dl, ll, Hg
import { cn } from "@/lib/utils"; // min: E

// min: Tx — stat word → colour class
const STAT_COLORS: Array<[RegExp, string]> = [
  [/^b?AD$/i, "text-stat-ad"],
  [/^AP$/i, "text-stat-ap"],
  [/^HP$/i, "text-stat-hp"],
  [/^Armor$/i, "text-stat-armor"],
  [/^MR$/i, "text-stat-mr"],
  [/^AS$/i, "text-stat-as"],
  [/^MS$/i, "text-stat-ms"],
  [/^Mana$/i, "text-stat-mana"],
];

// min: Ix — optional number(s)/% followed by a stat word
const STAT_RE = /(\d+(?:[.,]\d+)?(?:[–\-/]\d+(?:[.,]\d+)?)*\s*%?\s*)?\b(bAD|AD|AP|HP|Armor|MR|AS|MS|Mana)\b/g;

// min: Ui — colorize "40% AP" etc.
export function colorize(text: string) {
  const a: React.ReactNode[] = [];
  let n = 0;
  for (const s of text.matchAll(STAT_RE)) {
    const o = s.index ?? 0;
    o > n && a.push(text.slice(n, o));
    const i = STAT_COLORS.find(([l]) => l.test(s[2]))?.[1] ?? "";
    a.push(
      <span key={o} className={cn("font-semibold", i)}>
        {s[0]}
      </span>,
    );
    n = o + s[0].length;
  }
  n < text.length && a.push(text.slice(n));
  return a.map((s, o) => <Fragment key={o}>{s}</Fragment>);
}

// min: Cx — for these labels "less is better" (cooldown/cost/cast time) → invert direction
const INVERTED_RE = /(КД|CD|cooldown|перезаряд|стоимост|цена|price|cost|mana cost|время каста|cast time)/i;

// min: Ji — first number in a string
export const firstNumber = (e: string) => {
  const a = e.match(/\d+(?:[.,]\d+)?/);
  return a ? parseFloat(a[0].replace(",", ".")) : null;
};

export type ChangeDir = "up" | "down" | "flat";
export interface SplitChange { patch: string; label: string; before: string | null; after: string; dir: ChangeDir }

// min: S5
export function splitChange(e: string): SplitChange {
  const a = e.replace(/^[\d.a-z]+:\s*/i, ""),
    n = e.match(/^([\d.a-z]+):/i)?.[1] ?? "",
    t = a.indexOf("→");
  if (t < 0) return { patch: n, label: "", before: null, after: a, dir: "flat" };
  const s = a.slice(0, t).trim(),
    o = a.slice(t + 1).trim(),
    i = s.match(/^(.*?)(?=[(\d])/),
    l = i ? i[1].trim() : "",
    d = i ? s.slice(i[0].length).trim() : s,
    p = firstNumber(d),
    c = firstNumber(o);
  let m: ChangeDir = p == null || c == null || p === c ? "flat" : c > p ? "up" : "down";
  return m !== "flat" && INVERTED_RE.test(l) && (m = m === "up" ? "down" : "up"), { patch: n, label: l, before: d, after: o, dir: m };
}

// min: P5
export function DirIcon({ dir: e, className: a }: { dir: ChangeDir; className?: string }) {
  const Icon = e === "up" ? ArrowUp : e === "down" ? ArrowDown : ArrowRight;
  return (
    <Icon
      aria-label={e === "up" ? "лучше" : e === "down" ? "хуже" : "изменено"}
      className={cn(
        "inline size-3.5 shrink-0 align-[-2px]",
        e === "up" ? "text-good" : e === "down" ? "text-bad" : "text-txt-3",
        a,
      )}
      strokeWidth={2.6}
    />
  );
}

// Цвет строки изменения: бафф — зелёный, нерф — красный, смена/реворк — синий (улучшение Claude №6)
export const LINE_TINT: Record<ChangeDir, string> = {
  up: "border-good bg-good/10",
  down: "border-bad bg-bad/10",
  flat: "border-[rgb(60_130_220)] bg-[rgb(60_130_220/0.13)]",
};

// min: R5
export function PatchLine({ d: e }: { d: string }) {
  const a = splitChange(e);
  return (
    <span className={cn("block rounded-sm border-l-[3px] py-0.5 pl-2", LINE_TINT[a.dir])}>
      {a.patch && <span className="mr-1.5 text-xs text-txt-3">{a.patch}</span>}
      {a.label && <b className="mr-1">{a.label}</b>}
      {a.before != null && (
        <>
          <span className="text-txt-3">{colorize(a.before)}</span> <DirIcon dir={a.dir} className="mx-0.5" />{" "}
        </>
      )}
      <span className="text-txt">{colorize(a.after)}</span>
    </span>
  );
}
