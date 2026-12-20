// «Карта»: справочник Ущелья. Карта на максимум экрана, рядом (на телефоне под ней) — минута, события и карточка.
import { useMemo, useRef, useState } from "react";
import { Castle, Flame, Trees, X, type LucideIcon } from "lucide-react";
import { Camp, Structure } from "@/map/MapBase";
import { MAP, type Pt } from "@/map/mapModel";
import { MapStage, Pin, type StageHandle } from "@/map/MapStage";
import { EVENTS, MAX_T, OBJECTS, PATCH, SPAWN, factsAt, mmss } from "@/map/mapFacts";
import { IconCtl, STAGE_PAGE, TextCtl, TimeSlider } from "@/map/controls";

type Layer = "camps" | "epics" | "towers";
const LAYERS: { k: Layer; label: string; icon: LucideIcon }[] = [
  { k: "camps", label: "Лагеря", icon: Trees },
  { k: "epics", label: "Драконы и Барон", icon: Flame },
  { k: "towers", label: "Башни", icon: Castle },
];
type Spot = { key: string; obj: string; c: Pt; layer: Layer };

const pit = (id: string): Pt => MAP.pits.find((p: any) => p.id === id).c;
const towerObj = (s: any) => (s.type === "nexus" ? "nexus" : s.type === "inhibitor" ? "base" : s.tier);

export function MapPage() {
  const stage = useRef<StageHandle>(null);
  const [t, setT] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [on, setOn] = useState<Record<Layer, boolean>>({ camps: true, epics: true, towers: true });

  // В одном логове сменяются двое: Герольд → Барон, дракон → Старший
  const epics = { dragon: t >= SPAWN.elder ? "elder" : "dragon", baron: t >= SPAWN.baron ? "baron" : "herald" };
  const spots = useMemo<Spot[]>(
    () => [
      ...MAP.camps.map((c: any) => ({ key: c.id, obj: c.type, c: c.c, layer: "camps" })),
      ...MAP.structures.map((s: any) => ({ key: s.id, obj: towerObj(s), c: s.c, layer: "towers" })),
      { key: "pit-dragon", obj: epics.dragon, c: pit("dragon"), layer: "epics" },
      { key: "pit-baron", obj: epics.baron, c: pit("baron"), layer: "epics" },
    ],
    [epics.dragon, epics.baron],
  );
  const cur = spots.find((s) => s.key === sel);

  const tap = (p: Pt) => {
    const near = spots
      .filter((s) => on[s.layer])
      .map((s) => ({ s, d: Math.hypot(s.c[0] - p[0], s.c[1] - p[1]) }))
      .sort((a, b) => a.d - b.d)[0];
    setSel(near && near.d < stage.current!.units(24) ? near.s.key : null);
  };
  const openEvent = (e: (typeof EVENTS)[number]) => {
    setT(e.t);
    setSel(e.id === "scuttle" ? MAP.camps.find((c: any) => c.type === "scuttle").id : e.id === "dragon" || e.id === "elder" ? "pit-dragon" : "pit-baron");
    setOn((o) => ({ ...o, [e.id === "scuttle" ? "camps" : "epics"]: true }));
  };

  const card = cur ? OBJECTS[cur.obj] : null;
  const facts = card ? card.facts : factsAt(t);

  return (
    <div className="@container">
    <div className={`${STAGE_PAGE} portrait:grid-rows-[minmax(0,100cqw)_minmax(0,1fr)] landscape:grid-cols-[minmax(0,1fr)_320px]`}>
      <h1 className="sr-only">Карта Wild Rift</h1>
      <MapStage ref={stage} label="Карта Ущелья: нажми на лагерь, башню или логово" structures={false} camps={false} onTap={tap}>
        {on.towers && MAP.structures.map((s: any) => <Structure key={s.id} s={s} />)}
        {on.camps && MAP.camps.map((c: any) => <Camp key={c.id} type={c.type} c={c.c} dim={c.type === "scuttle" && t < SPAWN.scuttle} />)}
        {on.epics &&
          (["dragon", "baron"] as const).map((p) => {
            const id = epics[p];
            const live = t >= SPAWN[id];
            return (
              <Pin key={p} at={pit(p)}>
                <g fontSize="12" fontWeight="700" textAnchor="middle" fill="white" stroke="rgb(0 0 0 / 0.8)" strokeWidth="3" paintOrder="stroke" strokeLinejoin="round">
                  <text y={live ? 4 : -2}>{OBJECTS[id].name.split(" ")[0]}</text>
                  {!live && <text y="12">{mmss(SPAWN[id])}</text>}
                </g>
              </Pin>
            );
          })}
        {cur && on[cur.layer] && (
          <Pin at={cur.c}>
            <circle r={cur.layer === "epics" ? 27 : 15} fill="none" stroke="white" strokeWidth="2.5" />
          </Pin>
        )}
      </MapStage>

      <section aria-label="Минута и объект" className="surface scroll-thin flex min-h-0 flex-col gap-1 overflow-y-auto px-2 py-1.5 landscape:gap-3 landscape:px-4 landscape:py-4 short:gap-1 short:px-3 short:py-2">
        <div className="flex items-center gap-1">
          <span className="tnum w-[4.2ch] shrink-0 font-display text-xl font-bold">{mmss(t)}</span>
          <TimeSlider value={t} max={MAX_T} step={30} onChange={setT} text={mmss(t)} />
          <div className="ml-2 flex shrink-0">
            {LAYERS.map((l) => (
              <IconCtl key={l.k} icon={l.icon} label={l.label} on={on[l.k]} onClick={() => setOn((o) => ({ ...o, [l.k]: !o[l.k] }))} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {EVENTS.map((e) => (
            <TextCtl key={e.id} on={cur?.obj === e.id} onClick={() => openEvent(e)} top={mmss(e.t)} label={e.label} />
          ))}
        </div>
        {/* Место под шесть строк всегда: карточка не меняет высоту */}
        <div className="px-1">
          <div className="flex h-9 items-center gap-2">
            <h2 className="min-w-0 flex-1 truncate font-display text-base font-bold">{card ? card.name : `Что на ${mmss(t)}`}</h2>
            {card ? (
              <IconCtl icon={X} label="Закрыть карточку" onClick={() => setSel(null)} />
            ) : (
              <span className="text-xs text-txt-3">Патч {PATCH}</span>
            )}
          </div>
          <dl className="h-[180px] text-sm">
            {facts.map((x) => (
              <div key={x.k} className="flex h-[30px] items-center gap-2 border-t border-line">
                <dt className="shrink-0 text-txt-3">{x.k}</dt>
                <dd className="tnum ml-auto min-w-0 truncate font-semibold" title={x.v}>{x.v}</dd>
                <span className="w-9 shrink-0 text-right text-[11px] text-txt-3" title={x.src === "вики" ? "Вики и замеры игроков" : `Патч Riot ${x.src}`}>{x.src}</span>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
    </div>
  );
}
