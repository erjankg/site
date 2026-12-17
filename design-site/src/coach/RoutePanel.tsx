// Side panel of the "Маршрут" tool: play/stop all routes, speed, selected token's boots/bonus, legs with waits.
// min: uS. Bundle line ~1754.
// Lucide names are guesses from usage (min names in comments).
import { Pause as Square, Play, RotateCcw, Footprints as RouteIcon, Minus, Plus, Trash2 } from "lucide-react"; // min: Ci, Di, Fp, Xg, Op, qs, ud
import { Panel as Card } from "@/components/Panel"; // min: q
import { Button } from "@/components/ui/button"; // min: Z
import { LabeledSlider as NumberSlider } from "@/components/LabeledSlider"; // min: Gi
import { CHAMPION_BY_ID } from "@/data/champions"; // min: Se
import { CAMP_RU as CAMP_NAMES } from "@/map/economyModel"; // min: Nd
import { TEAM_COLORS } from "@/map/MapBase"; // min: jt
import { cn } from "@/lib/utils"; // min: E
import { fmtTime, MAP_GAME_UNITS, type Route, type RouteCalc } from "./routeSim"; // min: oi, W5

type Props = {
  tokLabel: string;
  champ: string | null;
  team: "blue" | "red";
  route: Route | null;
  comp: RouteCalc | null;
  onChange: (r: Route) => void;
  onClear: () => void;
  play: boolean;
  onPlay: () => void;
  onReset: () => void;
  t: number;
  speed: number;
  setSpeed: (n: number) => void;
  hasRoutes: boolean;
};

// min: uS
export function RoutePanel({ tokLabel, champ, team, route, comp, onChange, onClear, play, onPlay, onReset, t, speed, setSpeed, hasRoutes }: Props) {
  return (
    <Card
      title="Маршрут"
      subtitle="Нажми фишку, затем точки на карте по порядку. На кэмпе фишка стоит, пока его чистит. Путь сам обходит стены."
    >
      <div className="flex items-center gap-2">
        <Button size="sm" variant={play ? "secondary" : "primary"} onClick={onPlay} disabled={!hasRoutes}>
          {play ? (
            <>
              <Square /> Стоп
            </>
          ) : (
            <>
              <Play /> Пуск всех
            </>
          )}
        </Button>
        <Button size="sm" variant="ghost" onClick={onReset} aria-label="В начало">
          <RotateCcw />
        </Button>
        <span className="tnum ml-auto font-display text-xl font-bold">{fmtTime(t)}</span>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1" role="radiogroup" aria-label="Скорость проигрывания">
        {[1, 2, 5, 10].map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={speed === f}
            onClick={() => setSpeed(f)}
            className={cn("press h-9 rounded-sm text-sm", speed === f ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            ×{f}
          </button>
        ))}
      </div>
      {!route && <p className="mt-3 text-sm text-txt-3">{tokLabel ? `Ставь точки для: ${tokLabel}` : "Выбери фишку на карте."}</p>}
      {route && comp && (
        <div className="mt-3">
          <div className="flex items-center gap-2">
            <RouteIcon className="size-4" style={{ color: TEAM_COLORS[team] }} />
            <span className="min-w-0 flex-1 truncate font-semibold">
              {tokLabel}
              {champ ? ` · ${CHAMPION_BY_ID[champ]?.ru ?? champ}` : ""}
            </span>
            <span className="tnum text-sm text-txt-2">{Math.round(comp.ms)} ск.</span>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1" role="radiogroup" aria-label="Ботинки">
            {(
              [
                [0, "Без"],
                [25, "+25"],
                [45, "+45"],
                [60, "+60"],
              ] as const
            ).map(([f, v]) => (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={route.boots === f}
                onClick={() => onChange({ ...route, boots: f })}
                className={cn("press h-9 rounded-sm text-sm", route.boots === f ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                {v}
              </button>
            ))}
          </div>
          <NumberSlider
            className="mt-2"
            label="Бонус к скорости, %"
            min={0}
            max={60}
            step={5}
            value={route.bonusPct}
            onChange={(f: number) => onChange({ ...route, bonusPct: f })}
          />
          <ol className="mt-3 flex flex-col gap-1">
            {comp.legs.map((f, v) => (
              <li key={v} className="glass-inset flex items-center gap-2 rounded-md px-2 py-1.5 text-sm">
                <span className="tnum w-5 text-txt-3">{v + 1}</span>
                <span className="min-w-0 flex-1 truncate">
                  {f.camp ? CAMP_NAMES[f.camp] : "точка"} · <b className="tnum">{fmtTime(f.arrive)}</b>
                </span>
                <button
                  type="button"
                  aria-label="Меньше ждать"
                  onClick={() => onChange({ ...route, waits: route.waits.map((A, g) => (g === v ? Math.max(0, A - 2) : A)) })}
                  className="press glass-ctl grid size-8 place-items-center rounded-sm"
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="tnum w-8 text-center">{route.waits[v]}с</span>
                <button
                  type="button"
                  aria-label="Больше ждать"
                  onClick={() => onChange({ ...route, waits: route.waits.map((A, g) => (g === v ? A + 2 : A)) })}
                  className="press glass-ctl grid size-8 place-items-center rounded-sm"
                >
                  <Plus className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Убрать точку"
                  onClick={() =>
                    onChange({ ...route, pts: route.pts.filter((_, g) => g !== v), waits: route.waits.filter((_, g) => g !== v) })
                  }
                  className="press glass-ctl grid size-8 place-items-center rounded-sm"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-txt-2">
              Весь путь: <b className="tnum">{fmtTime(comp.total)}</b>
            </span>
            <Button size="sm" variant="ghost" onClick={onClear}>
              Стереть маршрут
            </Button>
          </div>
        </div>
      )}
      <p className="mt-3 text-xs text-txt-3">
        Масштаб карты ({MAP_GAME_UNITS} ед.) и время зачистки кэмпов — ориентир (демо). Уточним одним замером секундомером в игре.
      </p>
    </Card>
  );
}
