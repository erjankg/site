// min: ux — "Свой" mode: build your own tier list per role, drag&drop, share link.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom"; // min: ra
import { Copy as Share2, RotateCcw as Trash2, Trash } from "lucide-react"; // min: zg, Fp
import { cn } from "@/lib/utils"; // min: E
import { toast } from "sonner"; // min: ya (ya.success)
import { Panel as Card } from "@/components/Panel"; // min: q
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { TierBadge } from "@/components/TierBadge"; // min: Qt
import { CHAMPIONS as champions } from "@/data/champions"; // min: ma
import { normalizeSearch } from "@/lib/normalizeSearch"; // min: ca
import { TIERS } from "@/data/tiers"; // min: Ht
import { useTierSync } from "@/lobby/profile";
import { loadMyTiers, MY_TIER_KEY, sharedTier, tierKind, type MyTierBoard, type MyTierBoards } from "@/lib/myTierStorage"; // min: px, A5
import { ConfirmSheet } from "@/look/parts";
import { useDragToTier } from "@/hooks/useDragToTier"; // min: cx
import { TierRows, TierRow } from "./TierRows"; // min: bc, wc
import { DraggableChamp } from "./DraggableChamp"; // min: Sm
import { GameIcon } from "@/components/GameIcon";
import { itemsById, runesById } from "@/data/catalog";
import { entriesOf, filtersOf } from "@/data/tierFilters";
import { FilterPills } from "./FilterPills";
import { RoleFilter, type RoleFilterValue } from "@/tables/RoleFilter";
import { ListTop } from "@/look/list";
import { remember, savedLane } from "@/look/filters";
import { LANE_ROLE, LANES } from "@/live/resolve";

// kind: champs — доски по ролям; items/runes — доски по фильтру (вид предметов / мейн-доп рун).
// Ключ доски: роль для чемпов ("top"), "items:AD", "runes:main" и т.п. для остальных.
export function MyTierList({ kind = "champs" }: { kind?: "champs" | "items" | "runes" }) {
  const [boards, setBoards] = useState<MyTierBoards>(loadMyTiers);
  // Открыли чужую ссылку — показываем тот список, а свои лежат нетронутыми, пока человек сам не нажмёт «Забрать себе»
  const [guest, setGuest] = useState<MyTierBoard | null>(() => {
    const s = sharedTier();
    return s && tierKind(s.role) === kind ? s.board : null;
  });
  const [role, setRoleRaw] = useState<string>(() => {
    const s = sharedTier();
    if (s && tierKind(s.role) === kind) return s.role;
    return kind === "champs" ? LANE_ROLE[savedLane() ?? "Baron"] : kind + ":all";
  });
  const toMine = () => {
    setGuest(null);
    history.replaceState(history.state, "", "#tiers?mine=1"); // обновит страницу — останется на своём
  };
  const setRole = (r: string) => {
    if (guest) toMine(); // по ссылке пришёл один список; другая линия — уже свои
    setRoleRaw(r);
  };
  const [ask, setAsk] = useState<"clear" | "take" | null>(null);
  const filter = kind === "champs" ? "" : role.slice(kind.length + 1);
  const own: MyTierBoard = boards[role] ?? {};
  const board: MyTierBoard = guest ?? own;
  const take = () => {
    setBoards((k) => ({ ...k, [role]: board }));
    toMine();
    toast.success("Теперь это твой список");
  };
  // Тир-листы в аккаунте (только у вошедших через Google): после входа — слитые списки, дальше каждое изменение уходит в аккаунт
  const boardsRef = useRef(boards);
  boardsRef.current = boards;
  const syncTiers = useTierSync(() => boardsRef.current, setBoards);
  useEffect(() => {
    try {
      localStorage.setItem(MY_TIER_KEY + "-roles", JSON.stringify(boards));
    } catch {}
    syncTiers(boards);
  }, [boards, syncTiers]);

  const roleRef = useRef(role);
  roleRef.current = role;
  const guestRef = useRef(guest);
  guestRef.current = guest;

  // stable callbacks for the drag hook
  const place = useMemo(
    () => (g: string, k: string) => {
      const put = (b: MyTierBoard) => {
        const x = { ...b };
        k === "pool" ? delete x[g] : (x[g] = k);
        return x;
      };
      if (guestRef.current) return setGuest((b) => b && put(b));
      const S = roleRef.current;
      setBoards((y) => ({ ...y, [S]: put(y[S] ?? {}) }));
    },
    [],
  );
  // Тап ничего не открывает — работаем только перетаскиванием (так проще).
  const onTap = useMemo(() => () => {}, []);
  const { drag, over, start } = useDragToTier(place, onTap);

  const all = useMemo(
    () =>
      kind === "champs"
        ? champions.filter((k) => k.roles.includes(role)).map((k) => k.id)
        : entriesOf(kind, filter).map((k) => k.id),
    [kind, role, filter],
  );
  const pool = useMemo(() => {
    void normalizeSearch;
    return all.filter((id) => !board[id]);
  }, [all, board]);

  const share = async () => {
    const g = btoa(encodeURIComponent(JSON.stringify({ r: role, b: board }))),
      k = `${location.href.split("#")[0]}#tiers?t=${g}`;
    try {
      navigator.share
        ? await navigator.share({ title: "Мой тир-лист Wild Rift", url: k })
        : (await navigator.clipboard.writeText(k), toast.success("Ссылка скопирована"));
    } catch {}
  };

  const placed = Object.keys(board).length;
  return (
    <>
      {guest && (
        <div className="surface flex flex-wrap items-center gap-2 rounded-xl px-3.5 py-3">
          <p className="min-w-[180px] flex-1 text-sm text-txt-2">
            <b className="text-txt">Тир-лист по ссылке.</b> Твой список не тронут.
          </p>
          <span className="flex flex-1 gap-2 sm:flex-none">
            <button type="button" onClick={() => (Object.keys(own).length ? setAsk("take") : take())} className="press h-11 flex-1 whitespace-nowrap rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
              Забрать себе
            </button>
            <button type="button" onClick={toMine} className="press glass-ctl h-11 flex-1 whitespace-nowrap rounded-md px-4 text-sm font-semibold text-txt-2">
              Мой список
            </button>
          </span>
        </div>
      )}
      <div>
      <ListTop>
        {kind === "champs" ? (
          <RoleFilter
            role={role as RoleFilterValue}
            setRole={(r) => {
              setRole(r);
              const l = LANES.find((x) => x.role === r);
              if (l) remember({ lane: l.key });
            }}
            counts={{}}
          />
        ) : (
          <FilterPills label={kind === "items" ? "Вид предметов" : "Тип рун"} options={filtersOf(kind)} value={filter} onChange={(f) => setRole(`${kind}:${f}`)} />
        )}
      </ListTop>
      <Card className="nw-body">
        <TierRows>
          {TIERS.map((g) => {
            const k = Object.keys(board).filter((y) => board[y] === g);
            return (
              <div key={g} data-drop={g}>
                <TierRow tier={g} count={k.length} dropOn={over === g}>
                  {k.length ? (
                    k.map((y) => <DraggableChamp key={y} id={y} kind={kind} start={start} ghost={drag?.id === y} />)
                  ) : (
                    <span className="py-4 text-sm text-txt-3">пусто</span>
                  )}
                </TierRow>
              </div>
            );
          })}
        </TierRows>
      </Card>
      </div>
      {/* Подсказка, как расставлять (на телефоне иначе не понять, что иконку надо зажать), и действия со списком */}
      <div className="flex items-center gap-2">
        <p className="nw-hint min-w-0 flex-1">
          <span className="sm:hidden">Зажми иконку пальцем и потяни на букву тира.</span>
          <span className="hidden sm:inline">Перетащи иконку в ряд или зажми её и потяни на букву тира.</span>{" "}
          <span className="whitespace-nowrap">Расставлено {placed} из {all.length}.</span>
        </p>
        <button type="button" aria-label="Поделиться" title="Поделиться" disabled={!placed} onClick={share} className="press glass-ctl grid size-11 shrink-0 place-items-center rounded-md text-txt-2 disabled:opacity-40 sm:size-10">
          <Share2 className="size-[17px]" />
        </button>
        <button type="button" aria-label="Очистить" title="Очистить" disabled={!placed} onClick={() => setAsk("clear")} className="press glass-ctl grid size-11 shrink-0 place-items-center rounded-md text-txt-2 disabled:opacity-40 sm:size-10">
          <Trash2 className="size-[17px]" />
        </button>
      </div>
      <Card>
        <div
          data-drop="pool"
          data-pool=""
          className={cn(
            "grid grid-cols-6 gap-1.5 rounded-md sm:grid-cols-[repeat(auto-fill,minmax(56px,1fr))]",
            over === "pool" && "bg-surface-2",
          )}
        >
          {pool.map((g) => (
            <DraggableChamp key={g} id={g} kind={kind} start={start} ghost={drag?.id === g} />
          ))}
        </div>
      </Card>
      {ask === "clear" && (
        <ConfirmSheet
          title="Очистить тир-лист?"
          text={`Всё расставленное (${placed}) вернётся вниз. Отменить будет нельзя.`}
          yes="Очистить"
          no="Оставить"
          onYes={() => (guest ? setGuest({}) : setBoards((k) => ({ ...k, [role]: {} })))}
          onClose={() => setAsk(null)}
        />
      )}
      {ask === "take" && (
        <ConfirmSheet
          title="Заменить свой список?"
          text={`Здесь у тебя уже расставлено ${Object.keys(own).length}. Вместо этого встанет список по ссылке, вернуть старый будет нельзя.`}
          yes="Заменить"
          no="Оставить свой"
          onYes={take}
          onClose={() => setAsk(null)}
        />
      )}
      {drag &&
        createPortal(<RadialTiers cx={drag.ox} cy={drag.oy} over={over} board={board} placed={board[drag.id] != null} />, document.body)}
      {drag &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[90] -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl"
            style={{ left: drag.x, top: drag.y }}
          >
            <span className="block rounded-md ring-2 ring-txt">
              {kind === "champs" ? (
                <ChampIcon id={drag.id} size={56} />
              ) : (
                <GameIcon
                  kind={kind}
                  name={(kind === "items" ? itemsById[drag.id] : runesById[drag.id])?.en ?? ""}
                  size={56}
                  round={kind === "runes"}
                />
              )}
            </span>
          </div>,
          document.body,
        )}
    </>
  );
}

// Круговое меню тиров вокруг зажатого чемпиона (как колесо в игре): тяни на сектор и отпусти.
// placed=true — чемп уже в тир-листе: добавляем красную корзину (убрать). Если берём из пула — корзины нет.
function RadialTiers({ cx, cy, over, board, placed }: { cx: number; cy: number; over: string | null; board: MyTierBoard; placed: boolean }) {
  const items = placed ? [...TIERS, "pool"] : [...TIERS];
  const R = 116,
    half = 40;
  const x = Math.min(Math.max(cx, R + half), window.innerWidth - R - half);
  const y = Math.min(Math.max(cy, R + half), window.innerHeight - R - half);
  return (
    <div className="pointer-events-none fixed inset-0 z-[85]" aria-label="Тиры: отпусти на нужном">
      <span
        aria-hidden="true"
        className="nw-wheel absolute rounded-full"
        style={{ left: x - R - 6, top: y - R - 6, width: (R + 6) * 2, height: (R + 6) * 2 }}
      />
      {items.map((g, i) => {
        const ang = (-90 + (360 / items.length) * i) * (Math.PI / 180);
        const px = x + R * Math.cos(ang),
          py = y + R * Math.sin(ang);
        const n = g === "pool" ? null : Object.values(board).filter((v) => v === g).length;
        const trash = g === "pool";
        return (
          <div
            key={g}
            data-drop={g}
            data-on={over === g ? "" : undefined}
            data-trash={trash ? "" : undefined}
            className={cn("nw-wheel-item pointer-events-auto absolute grid size-[76px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition-transform duration-100", over === g && "scale-125")}
            style={{ left: px, top: py }}
          >
            {trash ? (
              <Trash className="size-6 text-bad" />
            ) : (
              <span className="flex flex-col items-center gap-0.5">
                <TierBadge tier={g} size="sm" />
                <span className="tnum text-xs text-txt-2">{n}</span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
