// Данные не пришли или такой страницы нет: одно и то же окошко везде — что случилось и одна кнопка.
// Загрузчики (live/hooks.ts, patchLive.ts, baseStatsLive.ts, spellTexts.ts, useDraft.ts) сами пробуют снова по событию online:
// вернулась сеть — страница догрузится без нажатий; «Повторить» посылает то же событие.
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { getLang } from "@/i18n";

const watch = (f: () => void) => {
  window.addEventListener("online", f);
  window.addEventListener("offline", f);
  return () => {
    window.removeEventListener("online", f);
    window.removeEventListener("offline", f);
  };
};
const say = (ru: string, en: string) => (getLang() === "ru" ? ru : en);
const retry = () => window.dispatchEvent(new Event("online"));

export function Notice({ title, hint, action, onAction, className }: { title: string; hint: string; action: string; onAction: () => void; className?: string }) {
  return (
    <section role="alert" className={cn("surface mx-auto flex w-full max-w-[560px] flex-col items-center gap-3 rounded-xl px-6 py-10 text-center", className)}>
      <h2 className="font-display text-2xl font-extrabold tracking-tight">{title}</h2>
      <p className="text-sm text-txt-2">{hint}</p>
      <button type="button" onClick={onAction} className="press mt-1 h-11 rounded-md bg-txt px-5 text-sm font-bold text-txt-inv">
        {action}
      </button>
    </section>
  );
}

/** Чемпиона с таким номером или именем нет: ссылка набрана с ошибкой. */
export const NoChamp = ({ go }: { go: (r: string) => void }) => (
  <Notice title={say("Такого чемпиона нет", "No such champion")} hint={say("Ссылка устарела или набрана с ошибкой.", "The link is old or has a typo.")} action={say("Все чемпионы", "All champions")} onAction={() => go("champions")} className="mt-4" />
);

/** inline — внутри уже открытой плиты или окна: строка и ссылка «Повторить», без своей рамки. */
export function LoadFail({ inline, className }: { inline?: boolean; className?: string }) {
  const online = useSyncExternalStore(watch, () => navigator.onLine !== false);
  const hint = online ? say("Сервер не ответил. Попробуй ещё раз.", "The server didn’t answer. Try again.") : say("Нет интернета. Связь вернётся — всё загрузится само.", "You’re offline. It will load once you’re back online.");
  const again = say("Повторить", "Try again");
  if (inline)
    return (
      <p role="alert" className={cn("flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-4 text-center text-sm text-txt-2", className)}>
        {hint}
        <button type="button" onClick={retry} className="press h-11 rounded-md px-2 text-sm font-bold text-txt underline underline-offset-4">
          {again}
        </button>
      </p>
    );
  return <Notice title={say("Не загрузилось", "Couldn’t load")} hint={hint} action={again} onAction={retry} className={className} />;
}
