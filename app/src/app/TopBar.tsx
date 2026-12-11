// min: XS — верхняя панель (≥sm): глобальный поиск (Ctrl K или "/"), дата данных, ссылки «карта сайта», «черновики».
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { normalizeSearch } from "@/lib/normalizeSearch"; // min: ca
import { CHAMPIONS } from "@/data/champions"; // min: ma
import { items as ITEMS } from "@/data/catalog"; // min: va
import { runes as RUNES } from "@/data/catalog"; // min: on
import { SNAPSHOT_DATE_LABEL as DATA_DATE } from "@/data/winrates"; // min: Dr
import { SearchField as SearchInput } from "@/components/SearchField"; // min: Jt
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { GameIcon } from "@/components/GameIcon"; // min: be

type Hit = { key: string; href: string; name: string; kind: string; icon: ReactNode };

export function TopBar({ go }: { go: (route: string) => void }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const clear = () => setQuery("");
    window.addEventListener("hashchange", clear);
    return () => window.removeEventListener("hashchange", clear);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inInput = document.activeElement?.tagName === "INPUT";
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !inInput)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const q = normalizeSearch(query);
    if (!q) return [];
    const champs = CHAMPIONS.filter((c) => c.search.includes(q))
      .slice(0, 5)
      .map((c) => ({ key: `c-${c.id}`, href: `champion-${c.id}`, name: c.ru, kind: "Чемпион", icon: <ChampIcon id={c.id} size={32} /> }));
    const items = ITEMS.filter((i) => normalizeSearch(i.ru).includes(q) || normalizeSearch(i.en).includes(q))
      .slice(0, 4)
      .map((i) => ({ key: `i-${i.id}`, href: `item-${i.id}`, name: i.ru, kind: "Предмет", icon: <GameIcon kind="items" name={i.en} size={32} /> }));
    const runes = RUNES.filter((r) => normalizeSearch(r.ru).includes(q) || normalizeSearch(r.en).includes(q))
      .slice(0, 3)
      .map((r) => ({ key: `r-${r.id}`, href: `rune-${r.id}`, name: r.ru, kind: "Руна", icon: <GameIcon kind="runes" name={r.en} size={32} round /> }));
    return [...champs, ...items, ...runes];
  }, [query]);

  return (
    <div data-topbar="" className="sticky top-0 z-20 hidden px-4 pb-2 pt-3 sm:block sm:pl-3 sm:pr-6 short:static short:block">
      <div className="surface relative flex h-14 items-center gap-3 rounded-lg shadow-raised">
        <SearchInput
          ref={inputRef}
          label="Поиск по сайту"
          placeholder="Чемпион, предмет, руна…"
          value={query}
          onValueChange={setQuery}
          className="flex-1 self-stretch [&_input]:h-full [&_input]:border-0 [&_input]:bg-transparent [&_input]:shadow-none"
          shortcut="Ctrl K"
        />
        <a href="#sitemap" className="hidden whitespace-nowrap pr-4 text-sm text-txt-3 hover:text-txt md:block">
          Патч 7.3f · данные {DATA_DATE} · <span className="underline underline-offset-4">карта сайта</span>
        </a>
        <a
          href="#drafts"
          className="hidden whitespace-nowrap pr-4 text-sm text-txt-3 underline underline-offset-4 hover:text-txt md:block"
        >
          черновики
        </a>
        {hits.length > 0 && (
          <ul className="absolute inset-x-2 top-full z-30 mt-2 flex flex-col gap-0.5 rounded-lg bg-pop p-2 shadow-pop">
            {hits.map((h) => (
              <li key={h.key}>
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => {
                    inputRef.current?.blur();
                    setQuery("");
                    go(h.href);
                  }}
                  className="press flex h-12 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-surface-2"
                >
                  {h.icon}
                  <span className="min-w-0 truncate font-medium">{h.name}</span>
                  <span className="ml-auto shrink-0 text-sm text-txt-3">{h.kind}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
