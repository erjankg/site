// Пометка «фан-проект» по правилу Riot «Legal Jibber Jabber» (п. 6, riotgames.com/en/legal).
// Английский текст Riot — дословно, как требует правило; рядом перевод на язык сайта (только для русского).
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useLang } from "@/i18n";

export const RIOT_NOTICE =
  "PRO-WILDRIFT was created under Riot Games' \"Legal Jibber Jabber\" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.";
const RU =
  "Фан-проект: PRO-WILDRIFT сделан по правилам Riot Games «Legal Jibber Jabber» с использованием материалов Riot Games. Riot Games не одобряет и не спонсирует этот проект.";

// Подпись ссылки на /privacy/ на языке сайта (страница политики — на тех же 5 языках)
const PRIVACY: Record<string, string> = {
  ru: "Политика конфиденциальности",
  en: "Privacy Policy",
  es: "Política de privacidad",
  tr: "Gizlilik Politikası",
  pt: "Política de Privacidade",
};

// Строка мелкая, а попасть пальцем должно быть легко: область нажатия шире самих букв
const LINK = "relative underline decoration-dotted underline-offset-2 before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[''] hover:text-txt-2";

/** newTab — для пульта: у его окна нет кнопки «Назад» */
export function RiotNotice({ className, newTab }: { className?: string; newTab?: boolean }) {
  const lang = useLang();
  const [ru, setRu] = useState(false);
  // Короче, чем было: английский текст Riot — дословно и виден всегда (так требует правило Riot), ссылка на политику — в той же строке
  // (правило Google: видимая ссылка). Русский перевод — по кнопке «Перевод».
  return (
    <footer className={cn("text-xs leading-relaxed text-txt-3", className)}>
      <p>
        {RIOT_NOTICE}{" "}
        <a href="https://www.riotgames.com/en/legal" target="_blank" rel="noopener noreferrer" className={LINK}>
          riotgames.com/en/legal
        </a>
        {" · "}
        <a href={`/privacy/#${lang}`} target={newTab ? "_blank" : undefined} className={LINK}>
          {PRIVACY[lang] ?? PRIVACY.en}
        </a>
        {lang === "ru" && (
          <>
            {" · "}
            <button type="button" onClick={() => setRu((v) => !v)} aria-expanded={ru} className={LINK}>
              {ru ? "Скрыть перевод" : "Перевод"}
            </button>
          </>
        )}
      </p>
      {lang === "ru" && ru && <p className="mt-1">{RU}</p>}
    </footer>
  );
}
