// min: ux — "Свой" mode: build your own tier list per role, drag&drop, share link.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom"; // min: ra
import { Copy as Share2, RotateCcw as Trash2, Trash } from "lucide-react"; // min: zg, Fp
import { cn } from "@/lib/utils"; // min: E
import { toast } from "sonner"; // min: ya (ya.success)
import { Panel as Card } from "@/components/Panel"; // min: q
import { Button } from "@/components/ui/button"; // min: Z
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { RoleIcon } from "@/components/RoleIcon"; // min: qa
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { TierBadge } from "@/components/TierBadge"; // min: Qt
import { ROLES } from "@/data/roles"; // min: dt
import { CHAMPIONS as champions } from "@/data/champions"; // min: ma
import { normalizeSearch } from "@/lib/normalizeSearch"; // min: ca
import { TIERS } from "@/data/tiers"; // min: Ht
import { useTierSync } from "@/lobby/profile";
import { loadMyTiers, MY_TIER_KEY, type MyTierBoard, type MyTierBoards } from "@/lib/myTierStorage"; // min: px, A5
import { useDragToTier } from "@/hooks/useDragToTier"; // min: cx
import { TierRows, TierRow } from "./TierRows"; // min: bc, wc
import { DraggableChamp } from "./DraggableChamp"; // min: Sm
import { GameIcon } from "@/components/GameIcon";
import { itemsById, runesById } from "@/data/catalog";
import { entriesOf, filtersOf } from "@/data/tierFilters";
import { FilterPills } from "./FilterPills";
import { useNew } from "@/look/look";

// kind: champs — доски по ролям; items/runes — доски по фильтру (вид предметов / мейн-доп рун).
// Ключ доски: роль для чемпов ("top"), "items:AD", "runes:main" и т.п. для остальных.
export function MyTierList({ kind = "champs" }: { kind?: "champs" | "items" | "runes" }) {
  const nw = useNew(); // «Новый вид» — только в макете
  const [boards, setBoards] = useState<MyTierBoards>(loadMyTiers);
  const [role, setRole] = useState<string>(() => {
    try {
      const g = new URLSearchParams(location.hash.split("?")[1] ?? "").get("t");
      if (g) {
        const r: string = JSON.parse(decodeURIComponent(atob(g))).r ?? "";
        const pre = kind === "champs" ? "" : kind + ":";
        if (kind === "champs" ? !r.includes(":") : r.startsWith(pre)) return r;
      }
    } catch {}
    return kind === "champs" ? "top" : kind + ":all";
  });
  const filter = kind === "champs" ? "" : role.slice(kind.length + 1);
  const board: MyTierBoard = boards[role] ?? {};
  const setBoard = (g: MyTierBoard | ((b: MyTierBoard) => MyTierBoard)) =>
    setBoards((k) => ({ ...k, [role]: typeof g == "function" ? g(k[role] ?? {}) : g }));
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

  // stable callbacks for the drag hook
  const place = useMemo(
    () => (g: string, k: string) =>
      setBoards((y) => {
        const S = roleRef.current,
          x = { ...(y[S] ?? {}) };
        k === "pool" ? delete x[g] : (x[g] = k);
        return { ...y, [S]: x };
      }),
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

  return (
    <>
      {kind === "champs" ? (
        <div data-tray-wrap="" className="surface rounded-lg p-1 shadow-raised">
          <Segmented
            fullWidth
            className={nw ? "md:max-w-[440px]" : undefined}
            label="Роль"
            value={role}
            onChange={(g) => setRole(g)}
            options={ROLES.map((g) => ({ value: g.key, label: <RoleIcon role={g.key} />, ariaLabel: g.label }))}
          />
        </div>
      ) : (
        <FilterPills
          label={kind === "items" ? "Вид предметов" : "Тип рун"}
          options={filtersOf(kind)}
          value={filter}
          onChange={(f) => setRole(`${kind}:${f}`)}
        />
      )}
      <div className="flex items-center gap-1.5">
        <Button variant="secondary" size="icon-sm" aria-label="Поделиться" title="Поделиться" onClick={share}>
          <Share2 />
        </Button>
        <Button variant="secondary" size="icon-sm" aria-label="Очистить" title="Очистить" onClick={() => setBoard({})}>
          <Trash2 />
        </Button>
        <span className="tnum text-xs text-txt-3">
          {Object.keys(board).length}/{all.length}
        </span>
      </div>
      <Card>
        <TierRows>
          {TIERS.map((g) => {
            const k = Object.keys(board).filter((y) => board[y] === g);
            return (
              <div key={g} data-drop={g}>
                <TierRow tier={g} count={k.length} dropOn={over === g}>
                  {k.length ? (
                    k.map((y) => <DraggableChamp key={y} id={y} kind={kind} start={start} ghost={drag?.id === y} />)
                  ) : (
                    <span className="py-4 text-sm text-txt-3">{nw ? "пусто" : "перетащи сюда"}</span>
                  )}
                </TierRow>
              </div>
            );
          })}
        </TierRows>
      </Card>
      {nw && (
        // Подсказка, как расставлять: раньше на телефоне было не понять, что иконку надо зажать
        <p className="nw-hint">
          <span className="sm:hidden">Зажми иконку пальцем и потяни на букву тира.</span>
          <span className="hidden sm:inline">Перетащи иконку в ряд или зажми её и потяни на букву тира.</span>
        </p>
      )}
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
        className="absolute rounded-full border border-line-strong bg-[rgb(10_12_16/0.82)]"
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
            className={cn(
              "pointer-events-auto absolute grid size-[76px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 shadow-pop transition-transform duration-100",
              trash
                ? over === g
                  ? "scale-125 border-bad bg-[rgb(70_20_20/0.97)]"
                  : "border-bad/70 bg-[rgb(40_16_16/0.94)]"
                : over === g
                  ? "scale-125 border-txt bg-[rgb(40_44_52/0.97)]"
                  : "border-line-strong bg-[rgb(18_20_24/0.94)]",
            )}
            style={{ left: px, top: py }}
          >
            {trash ? (
              <Trash className="size-6 text-bad" />
            ) : (
              <span className="flex flex-col items-center gap-0.5">
                <TierBadge tier={g} size="sm" />
                <span className="tnum text-xs text-txt-3">{n}</span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
