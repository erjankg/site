// min: ux — "Свой" mode: build your own tier list per role, drag&drop, share link.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom"; // min: ra
import { Copy as Share2, RotateCcw as Trash2 } from "lucide-react"; // min: zg, Fp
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
import { loadMyTiers, MY_TIER_KEY, type MyTierBoard, type MyTierBoards } from "@/lib/myTierStorage"; // min: px, A5
import { useDragToTier } from "@/hooks/useDragToTier"; // min: cx
import { TierRows, TierRow } from "./TierRows"; // min: bc, wc
import { DraggableChamp } from "./DraggableChamp"; // min: Sm
import { TierPickerSheet } from "./TierPickerSheet"; // min: mx

export function MyTierList() {
  const [boards, setBoards] = useState<MyTierBoards>(loadMyTiers);
  const [role, setRole] = useState<string>(() => {
    try {
      const g = new URLSearchParams(location.hash.split("?")[1] ?? "").get("t");
      if (g) return JSON.parse(decodeURIComponent(atob(g))).r ?? "top";
    } catch {}
    return "top";
  });
  const board: MyTierBoard = boards[role] ?? {};
  const setBoard = (g: MyTierBoard | ((b: MyTierBoard) => MyTierBoard)) =>
    setBoards((k) => ({ ...k, [role]: typeof g == "function" ? g(k[role] ?? {}) : g }));
  const [picking, setPicking] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(MY_TIER_KEY + "-roles", JSON.stringify(boards));
    } catch {}
  }, [boards]);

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
  const onTap = useMemo(() => (g: string) => setPicking(g), []);
  const { drag, over, start } = useDragToTier(place, onTap);

  const pool = useMemo(() => {
    const g = normalizeSearch("");
    return champions.filter((k) => k.roles.includes(role) && !board[k.id] && (!g || k.search.includes(g)));
  }, [board, role]);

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
      <div className="sticky top-[var(--sticky-top)] z-[6]">
        <div className="surface rounded-lg p-1 shadow-raised">
          <Segmented
            fullWidth
            label="Роль"
            value={role}
            onChange={(g) => setRole(g)}
            options={ROLES.map((g) => ({ value: g.key, label: <RoleIcon role={g.key} />, ariaLabel: g.label }))}
          />
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Button variant="secondary" size="icon-sm" aria-label="Поделиться" title="Поделиться" onClick={share}>
          <Share2 />
        </Button>
        <Button variant="secondary" size="icon-sm" aria-label="Очистить" title="Очистить" onClick={() => setBoard({})}>
          <Trash2 />
        </Button>
        <span className="tnum text-xs text-txt-3">
          {Object.keys(board).length}/{champions.filter((g) => g.roles.includes(role)).length}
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
                    k.map((y) => <DraggableChamp key={y} id={y} start={start} ghost={drag?.id === y} />)
                  ) : (
                    <span className="py-4 text-sm text-txt-3">перетащи сюда</span>
                  )}
                </TierRow>
              </div>
            );
          })}
        </TierRows>
      </Card>
      <Card>
        <div
          data-drop="pool"
          className={cn(
            "grid grid-cols-6 gap-1.5 rounded-md sm:grid-cols-[repeat(auto-fill,minmax(56px,1fr))]",
            over === "pool" && "bg-surface-2",
          )}
        >
          {pool.map((g) => (
            <DraggableChamp key={g.id} id={g.id} start={start} ghost={drag?.id === g.id} />
          ))}
        </div>
      </Card>
      {drag &&
        createPortal(<RadialTiers cx={drag.ox} cy={drag.oy} over={over} board={board} />, document.body)}
      {drag &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[90] -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl"
            style={{ left: drag.x, top: drag.y }}
          >
            <span className="block scale-110 rounded-md ring-2 ring-txt">
              <ChampIcon id={drag.id} size={48} />
            </span>
          </div>,
          document.body,
        )}
      {picking && (
        <TierPickerSheet
          id={picking}
          current={board[picking]}
          onPick={(g) => {
            place(picking, g);
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </>
  );
}

// Круговое меню тиров вокруг зажатого чемпиона (как колесо в игре): тяни на сектор и отпусти.
function RadialTiers({ cx, cy, over, board }: { cx: number; cy: number; over: string | null; board: MyTierBoard }) {
  const items = [...TIERS, "pool"];
  const R = 92,
    half = 34;
  const x = Math.min(Math.max(cx, R + half), window.innerWidth - R - half);
  const y = Math.min(Math.max(cy, R + half), window.innerHeight - R - half);
  return (
    <div className="pointer-events-none fixed inset-0 z-[85]" aria-label="Тиры: отпусти на нужном">
      <span
        aria-hidden="true"
        className="absolute rounded-full border border-line-strong bg-[rgb(10_12_16/0.55)] backdrop-blur-sm"
        style={{ left: x - R - 6, top: y - R - 6, width: (R + 6) * 2, height: (R + 6) * 2 }}
      />
      {items.map((g, i) => {
        const ang = (-90 + (360 / items.length) * i) * (Math.PI / 180);
        const px = x + R * Math.cos(ang),
          py = y + R * Math.sin(ang);
        const n = g === "pool" ? null : Object.values(board).filter((v) => v === g).length;
        return (
          <div
            key={g}
            data-drop={g}
            className={cn(
              "pointer-events-auto absolute grid size-[60px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 shadow-pop transition-transform duration-100",
              over === g ? "scale-125 border-txt bg-[rgb(40_44_52/0.97)]" : "border-line-strong bg-[rgb(18_20_24/0.94)]",
            )}
            style={{ left: px, top: py }}
          >
            {g === "pool" ? (
              <span className="text-[11px] text-txt-2">убрать</span>
            ) : (
              <span className="flex flex-col items-center gap-0.5">
                <TierBadge tier={g} size="sm" />
                <span className="tnum text-[10px] text-txt-3">{n}</span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
