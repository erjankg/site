// Champion page → «Умения» tab: ability formulas with level / rank / AP / bonus AD sliders.
// Source: index.html line 1715 (starts mid-line inside Yx; Fx and the head of Yx are at the end of line 1714).
import { memo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
// External (defined outside 1715–1745):
//   On  — champion base-stats list, Bt(champ, stat, level) — stat at level
//   q   — Card/Section ({title, subtitle, actions, inset, className, children})
//   eo  — LevelSlider ({value, onChange})
//   Xe  — Segmented/Select ({label, value, onChange, options, size, fullWidth})
//   Gi  — NumberSlider ({label, value, onChange, max, step})
//   Bg  — map `${champ}_${slot}` → bundled ability icon url
//   Fx  — CC labels (end of line 1714)
import { CHAMP_BASE_STATS as On, statAtLevel as Bt } from "@/data/champBaseStats";
import { Panel as Card } from "@/components/Panel"; // min: q
import { LevelSlider } from "@/components/LevelSlider"; // min: eo
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { LabeledSlider as NumberSlider } from "@/components/LabeledSlider"; // min: Gi
import { resolveImg } from "@/lib/resolveImg";
import { ABILITY_ICONS } from "@/data/abilityIcons"; // min: Bg
import { CC_LABELS } from "./ccLabels"; // min: Fx
import { EmptyCard, Footnote } from "./shared"; // min: Lr, E5

// min: Yx — damage type labels. Head `{magic:"магический"` is at the very end of line 1714.
export const DMG_TYPE_LABELS: Record<string, string> = {
  magic: "магический",
  physical: "физический",
  true: "чистый",
};

// min: Kx
export const KIND_LABELS: Record<string, string> = { damage: "урон", heal: "лечение", shield: "щит" };

// min: qx
export function AbilitiesTab({ id, abilities, lean }: { id: string; abilities: any[]; lean?: "ap" | "ad" }) {
  const [level, setLevel] = useState(9);
  const [rank, setRank] = useState(4);
  const champ = On.find((f) => f.id === id);
  const baseAd = champ ? Bt(champ, "ad", level) : 0;
  const [ap, setAp] = useState(lean === "ap" ? 200 : 0);
  const [bonusAd, setBonusAd] = useState(lean === "ad" ? 100 : 0);
  if (!abilities?.length) return <EmptyCard title="Умения" text="Нет данных умений." />;
  const hasAp = abilities.some((f) => f.components.some((v: any) => v.apRatio?.some((g: number) => g)));
  const hasAd = abilities.some((f) =>
    f.components.some((v: any) => v.adRatio?.some((k: number) => k) || v.bonusAdRatio?.some((k: number) => k)),
  );
  return (
    <>
      <Card
        title="Посчитать под себя"
        subtitle={`Двигай — цифры во всех умениях пересчитаются. Ульта ограничена 3 рангом. Сила атаки на ${level} ур.: ${Math.round(baseAd)} база + ${bonusAd} бонус.`}
      >
        <LevelSlider
          value={level}
          onChange={(f: number) => {
            setLevel(f);
            setRank(Math.min(4, Math.max(1, Math.ceil(f / 4))));
          }}
        />
        <div className="mt-2 grid gap-x-6 gap-y-2 md:grid-cols-2">
          <div className="flex h-11 items-center gap-3">
            <span className="shrink-0 text-sm text-txt-2">Ранг умений</span>
            <Segmented
              fullWidth
              size="sm"
              label="Ранг"
              value={String(rank)}
              onChange={(f: string) => setRank(Number(f))}
              options={["1", "2", "3", "4"].map((f) => ({ value: f, label: f }))}
            />
          </div>
          {hasAp && <NumberSlider label="Сила умений" value={ap} onChange={setAp} max={800} step={10} />}
          {hasAd && <NumberSlider label="Бонус. сила атаки" value={bonusAd} onChange={setBonusAd} max={400} step={5} />}
        </div>
      </Card>
      <div className="flex flex-col gap-3">
        {abilities.map((f) => (
          <AbilityCard key={f.slot} champ={id} a={f} rank={rank} ap={ap} bonusAd={bonusAd} baseAd={baseAd} />
        ))}
      </div>
      <Footnote>
        Формулы — из champion-abilities.json (сверены с числами из игры). Описания пока на английском: русских текстов умений в данных нет.
      </Footnote>
    </>
  );
}

// min: Zx
const AbilityCard = memo(function AbilityCard({
  champ,
  a,
  rank,
  ap,
  bonusAd,
  baseAd,
}: {
  champ: string;
  a: any;
  rank: number;
  ap: number;
  bonusAd: number;
  baseAd: number;
}) {
  const r = Math.min(rank, a.maxRank) - 1;
  const at = (m?: number[]) => (m && m.length ? m[Math.min(r, m.length - 1)] : undefined);
  const cd = at(a.cd);
  const cost = at(a.cost);
  return (
    <article className="surface rounded-xl p-4 shadow-raised sm:p-5">
      <header className="flex items-start gap-3">
        <AbilityIcon champ={champ} slot={a.slot} k={a.key} />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-md font-bold">{a.nameRu ?? a.nameEn}</h3>
          <p className="text-sm text-txt-3">
            {a.nameEn}
            {a.slot !== "passive" && a.maxRank > 1 ? ` · ранг ${r + 1}/${a.maxRank}` : a.slot === "passive" ? " · пассивка" : ""}
          </p>
        </div>
        <dl className="flex shrink-0 gap-3 text-right text-sm">
          {cd !== undefined && cd > 0 && (
            <div>
              <dt className="text-xs text-txt-3">перезарядка</dt>
              <dd className="tnum">{cd} с</dd>
            </div>
          )}
          {cost !== undefined && (
            <div>
              <dt className="text-xs text-txt-3">{a.costType === "MP" ? "мана" : "цена"}</dt>
              <dd className="tnum">{cost}</dd>
            </div>
          )}
        </dl>
      </header>
      {a.components.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {a.components.map((m: any, u: number) => (
            <AbilityComponent key={u} c={m} r={r} ap={ap} bonusAd={bonusAd} baseAd={baseAd} />
          ))}
        </ul>
      )}
      {a.cc && Object.keys(a.cc).length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {Object.entries(a.cc).map(([m, u]: [string, any]) => (
            <li key={m} className="glass-ctl rounded-sm px-2 py-0.5 text-xs">
              {CC_LABELS[m] ?? m}
              {u != null && u[0] ? ` · ${at(u)} с` : ""}
            </li>
          ))}
        </ul>
      )}
      {a.descEn && <p className="mt-3 text-sm text-txt-2">{a.descEn}</p>}
    </article>
  );
});

// min: _x — ability icon with key badge; falls back to a letter tile on image error.
function AbilityIcon({ champ, slot, k }: { champ: string; slot: string; k: string }) {
  const [failed, setFailed] = useState(false);
  const key = `${champ}_${slot}`;
  const src = ABILITY_ICONS[key] ?? `./icons/abilities/${key}.png`;
  return (
    <span className="relative size-12 shrink-0">
      {failed ? (
        <span
          className={cn(
            "grid size-12 place-items-center rounded-md font-display text-lg font-bold",
            k === "R" ? "bg-gold/20 text-gold" : "glass-ctl",
          )}
        >
          {k}
        </span>
      ) : (
        <img
          src={resolveImg(src)}
          alt=""
          width={48}
          height={48}
          onError={() => setFailed(true)}
          className="size-12 rounded-md border border-line object-cover"
        />
      )}
      {!failed && (
        <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-sm bg-bg text-[10px] font-bold">
          {k}
        </span>
      )}
    </span>
  );
}

// min: $x — one damage/heal/shield line: total = base + AP part + AD part.
function AbilityComponent({ c, r, ap, bonusAd, baseAd }: { c: any; r: number; ap: number; bonusAd: number; baseAd: number }) {
  const at = (m?: number[]) => (m && m.length ? m[Math.min(r, m.length - 1)] : 0);
  const base = at(c.base);
  const apPart = at(c.apRatio) * ap;
  const adPart = c.bonusAdRatio ? at(c.bonusAdRatio) * bonusAd : at(c.adRatio) * (baseAd + bonusAd);
  const total = base + apPart + adPart;
  const color =
    c.kind === "heal"
      ? "text-good"
      : c.dmgType === "magic"
        ? "text-stat-ap"
        : c.dmgType === "physical"
          ? "text-stat-ad"
          : "text-txt";
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-md glass-inset px-3 py-2">
      <span className="text-xs text-txt-3">
        {KIND_LABELS[c.kind] ?? c.kind}
        {c.dmgType ? ` · ${DMG_TYPE_LABELS[c.dmgType] ?? c.dmgType}` : ""}
        {c.role ? ` · ${c.role}` : ""}
      </span>
      <span className="tnum ml-auto flex flex-wrap items-baseline gap-x-1.5">
        <b className={cn("font-display text-lg", color)}>{Math.round(total)}</b>
        <span className="text-sm text-txt-3">= {base}</span>
        {at(c.apRatio) >= 0.005 && (
          <span className="text-sm text-txt-3">
            + <span className="text-stat-ap">{Math.round(apPart)}</span> ({pct(at(c.apRatio))} силы ум.)
          </span>
        )}
        {(at(c.bonusAdRatio) || at(c.adRatio)) >= 0.005 && (
          <span className="text-sm text-txt-3">
            + <span className="text-stat-ad">{Math.round(adPart)}</span> ({pct(at(c.bonusAdRatio) || at(c.adRatio))}{" "}
            {c.bonusAdRatio ? "бонус. силы атаки" : "полной силы атаки"})
          </span>
        )}
      </span>
    </li>
  );
}

// min: Mm
const pct = (e: number) => `${Math.round(e * 100)}%`;
