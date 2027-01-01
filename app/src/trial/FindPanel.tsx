// Что показывает поиск: пусто — недавнее и все разделы; два чемпиона — их матчап; иначе строки с иконкой.
import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { RoleIcon } from "@/components/RoleIcon";
import { itemsById, runesById } from "@/data/catalog";
import { useIndex } from "@/live/hooks";
import { LANE_ROLE } from "@/live/resolve";
import { openQuick } from "@/lib/compareBus";
import { fix, wrTone } from "@/look/parts";
import { rankName } from "@/look/list";
import { NAV_ALL } from "@/nav/navConfig";
import { loc, t } from "@/i18n";
import { GROUPS, MINE, OWNER, openPages, pageName } from "./groups";
import { remind, seen, useDuel, useFind, type ChampHit, type Hit } from "./find";
import { soft } from "@/lib/soft";

const iconOf = (route: string) => NAV_ALL.find((i) => i[0] === route)?.[2];

/** open — открыть найденное; cursor — строка, выбранная стрелками (ПК). onCount сообщает полю, сколько строк. */
export function useFinder(q: string, go: (r: string) => void, close: () => void) {
  const { hits, pair } = useFind(q);
  const list: Hit[] = pair ? [...pair, ...hits] : hits;
  const open = (h: Hit) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (h.kind === "page") {
      close();
      return go(h.id);
    }
    remind({ k: h.kind, id: h.id });
    if (h.kind === "champ") {
      close();
      return go(`hero-${h.id}`);
    }
    openQuick({ kind: h.kind, id: h.id }); // окно поверх поиска: закрыл — список на месте
  };
  return { list, pair, open };
}

export function FindPanel({ q, setQ, go, close, finder, cursor }: { q: string; setQ: (v: string) => void; go: (r: string) => void; close: () => void; finder: ReturnType<typeof useFinder>; cursor: number }) {
  const box = useRef<HTMLDivElement>(null);
  // скобки обязательны: в новых браузерах scrollTo и scrollIntoView возвращают Promise, а React ждёт здесь функцию или ничего
  useEffect(() => {
    box.current?.scrollTo({ top: 0 });
  }, [q]);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("[data-on]")?.scrollIntoView({ block: "nearest" });
  }, [cursor]);
  const { list, pair, open } = finder;
  return (
    <div ref={box} className="fd-list scroll-thin">
      {!q.trim() ? (
        <Start go={go} close={close} setQ={setQ} open={open} />
      ) : (
        <>
          {pair && <Duel a={pair[0]} b={pair[1]} />}
          {list.map((h, i) => (
            <Row key={h.kind + h.id} h={h} on={i === cursor} onOpen={() => open(h)} />
          ))}
          {!list.length && (
            <p className="px-4 py-8 text-center text-sm text-txt-2">
              Ничего не нашлось.
              <br />
              Попробуй имя чемпиона, предмет, руну или раздел.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Row({ h, on, onOpen }: { h: Hit; on: boolean; onOpen: () => void }) {
  const Icon = h.kind === "page" ? iconOf(h.id) : null;
  return (
    <button type="button" data-on={on ? "" : undefined} onClick={onOpen} className="press fd-row">
      {h.kind === "champ" ? <ChampAvatar id={h.key} size={40} /> : h.kind === "page" ? <span className="fd-ic">{Icon && <Icon className="size-5" strokeWidth={1.75} />}</span> : <GameIcon kind={h.kind} name={h.en} size={40} round={h.kind === "runes"} />}
      <span className="min-w-0 flex-1">
        <b>{h.name}</b>
        <small>{h.kind === "champ" ? h.roles.map((r) => t("role." + LANE_ROLE[r])).join(", ") : h.kind === "items" ? "предмет" : h.kind === "runes" ? "руна" : h.sub}</small>
      </span>
      {h.kind === "champ" && h.wr != null && (
        <span className="fd-num">
          <b className={cn("tnum", wrTone(h.wr))}>{fix(h.wr)}%</b>
          <small>винрейт</small>
        </span>
      )}
      {h.kind === "items" && h.sub && <span className="tnum text-sm font-semibold text-gold">{h.sub}</span>}
    </button>
  );
}

/** «Шен дариус»: винрейт первого против второго на общих линиях. */
function Duel({ a, b }: { a: ChampHit; b: ChampHit }) {
  const { list, rank } = useDuel(a.id, b.id);
  return (
    <section className="fd-duel" aria-label={`${a.name} против ${b.name}`}>
      <div className="fd-duel-top">
        <ChampAvatar id={a.key} size={52} />
        <span className="min-w-0 flex-1 text-center">
          <b className="block text-[15px] leading-tight">{a.name}</b>
          <small className="text-xs text-txt-2">против</small>
          <b className="block text-[15px] leading-tight">{b.name}</b>
        </span>
        <ChampAvatar id={b.key} size={52} />
      </div>
      {list === null ? (
        <p className="py-2 text-center text-sm text-txt-3">{t("common.loading")}</p>
      ) : !list.length ? (
        <p className="py-2 text-center text-sm text-txt-2">Мало игр друг против друга: Tencent не даёт эту цифру.</p>
      ) : (
        list.map((d) => (
          <div key={d.lane} className="fd-duel-row">
            <b className={cn("tnum", wrTone(d.wr))}>{fix(d.wr)}%</b>
            <span className="fd-duel-mid">
              <i style={{ width: `${d.wr}%` }} />
            </span>
            <b className={cn("tnum text-right", wrTone(100 - d.wr))}>{fix(100 - d.wr)}%</b>
            <small>
              <RoleIcon role={LANE_ROLE[d.lane]} className="size-3.5" />
              {t("role." + LANE_ROLE[d.lane])}, {rankName(rank)}
            </small>
          </div>
        ))
      )}
    </section>
  );
}

/** Ещё ничего не набрано: недавнее и все разделы сайта — это и есть бывшее «Всё». */
function Start({ go, close, setQ, open }: { go: (r: string) => void; close: () => void; setQ: (v: string) => void; open: (h: Hit) => void }) {
  const index = useIndex();
  const last = useMemo(() => seen(), []);
  const routes = [...GROUPS.flatMap(openPages), ...MINE.map((m) => m.key), ...OWNER.map((o) => o[0])];
  const faces = last.flatMap((s) => {
    if (s.k === "champ") {
      const c = index.data?.champions.find((x) => x.heroId === s.id);
      return c ? [{ h: { kind: "champ", id: s.id, key: c.nameEN, name: loc({ ru: c.nameRU, en: c.nameEN }), roles: c.roles, wr: null } as Hit, icon: <ChampAvatar id={c.nameEN} size={48} /> }] : [];
    }
    const e = s.k === "items" ? itemsById[s.id] : runesById[s.id];
    return [{ h: { kind: s.k, id: s.id, en: e.en, name: loc(e), sub: "" } as Hit, icon: <GameIcon kind={s.k} name={e.en} size={48} round={s.k === "runes"} /> }];
  });
  return (
    <>
      <p className="fd-tip">
        Имя чемпиона, предмет, руна или раздел. Два чемпиона сразу — покажу их матчап:{" "}
        <button type="button" onClick={() => setQ("шен дариус")}>
          шен дариус
        </button>
      </p>
      {faces.length > 0 && (
        <>
          <h3 className="fd-h">Недавнее</h3>
          <div className="fd-seen">
            {faces.map(({ h, icon }) => (
              <button key={h.kind + h.id} type="button" onClick={() => open(h)} className="press">
                {icon}
                <span>{soft(h.name)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <h3 className="fd-h">Разделы</h3>
      <div className="fd-tiles">
        {routes.map((r) => {
          const I = iconOf(r);
          return (
            <button
              key={r}
              type="button"
              onClick={() => {
                close();
                go(r);
              }}
              className="press"
            >
              {I && <I className="size-[22px]" strokeWidth={1.75} />}
              <span>{pageName(r)}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
