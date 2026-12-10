import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Lock, Search, X } from "lucide-react";
import { CHAMPIONS, CHAMP_BY_ID, ROLES, ROLE_LABEL, norm, type Champion, type Role } from "@/data/champions";
import { useDraft, selTileStatus, selDone, selIsSelected, isAvailable, type TileStatus } from "@/draft/store";
import { Portrait } from "./Portrait";
import { RoleIcon } from "./RoleIcon";
import { Input } from "./ui/input";
import { cn, countRender } from "@/lib/utils";

/* ============================================================
   Сетка чемпионов.
   • Плитка = React.memo с одним пропом id → при клике перерисовываются
     только плитки, чей статус реально поменялся (обычно одна).
   • Поиск через useDeferredValue — ввод не тормозит.
   • Клик ВЫДЕЛЯЕТ (рамка-кольцо = box-shadow, размеров не меняет),
     в слот чемпион встаёт только по «Подтвердить» / Enter.
   • 142 плитки: виртуализация не нужна (это меньше 1 экрана DOM),
     вместо неё content-visibility:auto + lazy-картинки.
   ============================================================ */

const STATUS_TEXT: Record<Exclude<TileStatus, "free">, string> = {
  ban: "забанен",
  blue: "у синих",
  red: "у красных",
  fearless: "сыгран в серии",
};

const Tile = memo(function Tile({ id }: { id: string }) {
  countRender("tile");
  const status = useDraft(selTileStatus(id));
  const playedIn = useDraft((s) => (status === "fearless" ? s.played[id] : 0));
  const done = useDraft(selDone);
  const selected = useDraft(selIsSelected(id));
  const select = useDraft((s) => s.select);
  const champ = CHAMP_BY_ID[id];
  const free = status === "free";
  const disabled = !free || done;

  const reason =
    status === "fearless" ? `сыгран в игре ${playedIn}, недоступен (фирлес)` : status !== "free" ? STATUS_TEXT[status] : "";

  return (
    <li className="cv-auto">
      <button
        type="button"
        disabled={disabled}
        onClick={() => select(id)}
        // плитка в фокусе: Enter №1 — выделить (обычный клик), Enter №2 — подтвердить
        onKeyDown={(e) => {
          if (e.key === "Enter" && selected) { e.preventDefault(); useDraft.getState().confirm(); }
        }}
        aria-pressed={free ? selected : undefined}
        aria-label={`${champ.name} (${champ.alt}), ${champ.roles.map((r) => ROLE_LABEL[r]).join(", ")}${reason ? ` — ${reason}` : ""}`}
        title={reason ? `${champ.name} · ${champ.alt} — ${reason}` : `${champ.name} · ${champ.alt}`}
        className={cn(
          "group relative flex w-full flex-col items-center gap-1.5 rounded-2xl p-1.5 text-center outline-none transition-colors",
          "focus-visible:ring-2 focus-visible:ring-ring",
          free && !done && !selected && "hover:bg-secondary active:bg-secondary/70",
          selected && "bg-accent/10",
          disabled && "cursor-not-allowed"
        )}
      >
        <span className="relative block w-full">
          <Portrait
            id={id}
            rounded="xl"
            className={cn(
              "transition-[opacity,filter,transform,box-shadow] duration-200",
              free && !done && !selected && "group-hover:scale-[1.03]",
              selected && "ring-2 ring-accent ring-offset-2 ring-offset-card",
              status === "ban" && "opacity-30 grayscale",
              (status === "blue" || status === "red") && "opacity-35",
              status === "fearless" && "opacity-25 grayscale"
            )}
          />
          {status === "ban" && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
              <span className="absolute left-1/2 top-1/2 h-px w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-foreground/50" />
            </span>
          )}
          {(status === "blue" || status === "red") && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute bottom-1 left-1/2 h-1 w-6 -translate-x-1/2 rounded-full",
                status === "blue" ? "bg-blue" : "bg-red"
              )}
            />
          )}
          {status === "fearless" && (
            <span aria-hidden="true" className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-background/85">
              <Lock className="size-3 text-muted-foreground" strokeWidth={2} />
            </span>
          )}
        </span>
        <span className={cn("w-full truncate text-[11px] leading-tight", selected ? "font-semibold text-accent" : free ? "text-foreground/90" : "text-muted-foreground")}>
          {champ.name}
        </span>
      </button>
    </li>
  );
});

export function ChampionGrid({ className, scroll = true }: { className?: string; scroll?: boolean }) {
  countRender("grid");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  const q = useDeferredValue(query);

  const list = useMemo(() => filterChamps(q, role), [q, role]);
  const inputRef = useRef<HTMLInputElement>(null);

  /* Enter: берём ПЕРВОГО ДОСТУПНОГО в текущем списке (по свежему query, не отложенному).
     Первый Enter — выделяет (появляется превью в слоте), второй — подтверждает.
     Так подтверждение не обходится, а драфт с клавиатуры = «kai ⏎ ⏎». */
  const latest = useRef({ query, role });
  latest.current = { query, role };
  const enterAction = (fromSearch: boolean) => {
    const s = useDraft.getState();
    const first = filterChamps(latest.current.query, latest.current.role).find((c) => isAvailable(s, c.id));
    if (!fromSearch && s.selected) return s.confirm();
    if (first && s.selected === first.id) return s.confirm();
    if (first) s.select(first.id);
  };

  // «/» — фокус в поиск; Enter вне полей ввода и кнопок — то же, что в поиске; Esc — снять выделение
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      const onControl = !!el && el !== document.body && !typing;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (e.key === "Enter" && !typing && !onControl) {
        e.preventDefault();
        enterAction(false);
      } else if (e.key === "Escape" && !typing) {
        useDraft.getState().clearSelection();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section aria-label="Чемпионы" className={cn("@container flex min-h-0 flex-col gap-3", className)}>
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor="champ-search" className="sr-only">Поиск чемпиона</label>
          <Input
            ref={inputRef}
            id="champ-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); enterAction(true); }
              else if (e.key === "Escape") { if (query) setQuery(""); else inputRef.current?.blur(); }
            }}
            placeholder="Поиск: kaisa, кайса, ли син"
            autoComplete="off"
            enterKeyHint="go"
            aria-keyshortcuts="/"
            className="pl-10 pr-12"
          />
          {/* подсказка «/» — абсолютная, места в раскладке не занимает; при вводе её сменяет крестик */}
          {!query && (
            <kbd aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border px-1.5 text-[11px] text-muted-foreground lg:block">/</kbd>
          )}
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Очистить поиск"
              className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        {/* Подписи ролей видны, только если влезают в ширину сетки (container query, 36rem).
            Уже — остаются иконки; подпись уходит в sr-only и в title. Никакого свайпа. */}
        <div role="group" aria-label="Фильтр по роли" className="flex flex-wrap gap-1.5">
          <RoleChip active={role === "all"} onClick={() => setRole("all")} title="Все роли">Все</RoleChip>
          {ROLES.map((r) => (
            <RoleChip key={r.key} icon active={role === r.key} onClick={() => setRole(role === r.key ? "all" : r.key)} title={r.label}>
              <RoleIcon role={r.key} />
              <span className="sr-only @[36rem]:not-sr-only">{r.label}</span>
            </RoleChip>
          ))}
        </div>
      </div>

      <div className={cn("relative min-h-0 flex-1", scroll && "scroll-thin -mr-2 overflow-y-auto pr-2")}>
        <ul
          role="list"
          className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1 sm:grid-cols-[repeat(auto-fill,minmax(72px,1fr))]"
        >
          {list.map((c) => (
            <Tile key={c.id} id={c.id} />
          ))}
        </ul>
        {list.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">Никого не нашли. Ищет по англ. и рус. имени: «kaisa», «кайса», «ли син».</p>
        )}
        <p className="sr-only" aria-live="polite">{`Показано чемпионов: ${list.length}`}</p>
      </div>
    </section>
  );
}

function RoleChip({
  active, onClick, children, title, icon,
}: { active: boolean; onClick: () => void; children: React.ReactNode; title: string; icon?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      title={title}
      className={cn(
        "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        icon ? "w-10 px-0 @[36rem]:w-auto @[36rem]:px-3" : "px-3",
        active
          ? "border-transparent bg-foreground text-background"
          : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

/** фильтр: роль + поиск по склеенному индексу name|ru|key */
function filterChamps(query: string, role: Role | "all"): Champion[] {
  const nq = norm(query);
  return CHAMPIONS.filter((c) => (role === "all" || c.roles.includes(role)) && (!nq || c.search.includes(nq)));
}
