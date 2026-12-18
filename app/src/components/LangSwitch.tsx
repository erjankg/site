// Переключатель языка: в рельсе и в Настройках. Пишет выбор в localStorage, обновляет <html lang>.
import { LANGS, getLang, setLang, useLang, type Lang } from "@/i18n";
import { cn } from "@/lib/utils";

export function LangSwitch({ className }: { className?: string }) {
  const lang = useLang();
  return (
    <label className={cn("glass-ctl flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-txt-2", className)}>
      <span className="uppercase">{lang}</span>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        aria-label="Язык / Language"
        className="bg-transparent text-xs text-txt outline-none"
      >
        {LANGS.map((l) => (
          <option key={l.key} value={l.key} className="bg-pop text-txt">
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}

// Компактные кнопки-флаги кода языка (для узких мест).
export function LangChips({ className }: { className?: string }) {
  const lang = getLang();
  useLang(); // подписка на смену
  return (
    <div className={cn("flex gap-1", className)}>
      {LANGS.map((l) => (
        <button
          key={l.key}
          type="button"
          onClick={() => setLang(l.key)}
          className={cn(
            "press h-7 rounded-md px-2 text-xs font-semibold uppercase",
            lang === l.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
          )}
        >
          {l.key}
        </button>
      ))}
    </div>
  );
}
