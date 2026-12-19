// Описание предмета/руны на языке сайта (пока ru/en; остальные языки видят английский).
import { useLang } from "@/i18n";
import { StatText } from "@/components/StatText";
import { cn } from "@/lib/utils";
import type { Desc } from "@/data/catalog";

export function pickDesc(d: Desc | undefined, lang: string): string[] {
  if (!d) return [];
  return lang === "ru" ? d.ru : d.en.length ? d.en : d.ru;
}

export function pickShort(s: { ru: string; en: string } | null | undefined, lang: string): string {
  if (!s) return "";
  return lang === "ru" ? s.ru : s.en || s.ru;
}

export function DescText({ desc, className, small }: { desc: Desc | undefined; className?: string; small?: boolean }) {
  const lang = useLang();
  const paras = pickDesc(desc, lang);
  if (!paras.length) return null;
  return (
    <div className={cn("flex flex-col gap-2", small ? "text-sm" : "text-base", className)}>
      {paras.map((p, i) => {
        const m = p.match(/^([^:：]{2,40})[:：]\s*(.+)$/s); // «Название эффекта: текст» — название жирным
        return (
          <p key={i} className="leading-relaxed text-txt-2">
            {m ? (
              <>
                <b className="font-semibold text-txt">{m[1]}:</b> <StatText text={m[2]} />
              </>
            ) : (
              <StatText text={p} />
            )}
          </p>
        );
      })}
    </div>
  );
}
