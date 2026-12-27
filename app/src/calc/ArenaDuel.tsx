// min: O9 — вкладка «Арена»: дуэль 1 на 1 (упрощённая модель)
import { Panel as Card } from "@/components/Panel"; // min: q
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { CHAMPION_BY_ID as CHAMP_META } from "@/data/champions"; // min: Se
import { sumItemStats, computeStats } from "@/lib/calcFormulas"; // min: Xi, kl
import { CALC, CALC_BY_ID, fmt } from "./calcData"; // min: Oa, Qi, re
import { dpsSummary } from "./dpsSummary"; // min: Xd
import { loc } from "@/i18n";

type Summary = ReturnType<typeof dpsSummary>;

export function ArenaDuel({
  C,
  lvl,
  A,
  me,
  tMode,
  tChamp,
  tLvl,
  tItems,
}: {
  C: any;
  lvl: number;
  A: any;
  me: string;
  tMode: string;
  tChamp: string;
  tLvl: number;
  tItems: (string | null)[];
}) {
  if (tMode !== "champ")
    return (
      <Card title="Арена 1 на 1" subtitle="Выбери цель «Чемпион» в блоке «По кому» — манекен не отвечает.">
        <p className="text-txt-2">Арена считает, кто кого убьёт, когда оба бьют друг друга.</p>
      </Card>
    );

  const d = CALC_BY_ID[tChamp];
  const tBonus = sumItemStats(tItems.map((D) => (D ? CALC.ITEMS[D] : null)));
  const tA = computeStats(d, tLvl, tBonus);
  const asTargetThem = { hp: tA.hp, hpCur: tA.hp, armor: tA.armor, mr: tA.mr };
  const asTargetMe = { hp: A.hp, hpCur: A.hp, armor: A.armor, mr: A.mr };
  const mine = dpsSummary(C, lvl, A, asTargetThem);
  const theirs = dpsSummary(d, tLvl, tA, asTargetMe);
  const ttk = (D: Summary, hp: number) => (D.burst >= hp ? 0 : (hp - D.burst) / Math.max(1, D.perSec + D.aa));
  const myTtk = ttk(mine, tA.hp);
  const theirTtk = ttk(theirs, A.hp);
  const winner = myTtk === theirTtk ? null : myTtk < theirTtk ? "me" : "them";
  const hpLeftAfter = (D: Summary, hp: number, t: number) => Math.max(0, hp - (D.burst + (D.perSec + D.aa) * t));
  const end = Math.min(myTtk, theirTtk);

  // min: S (внутренний компонент)
  const Side = ({ id, name, r, k, hpLeft, hp }: { id: string; name: string; r: Summary; k: number; hpLeft: number; hp: number }) => (
    <div className="glass-inset flex flex-col gap-2 rounded-md p-3">
      <div className="flex items-center gap-2">
        <ChampIcon id={id} size={40} />
        <b className="truncate">{name}</b>
      </div>
      <div className="text-sm text-txt-2">
        Разом: <b className="tnum text-txt">{fmt(r.burst)}</b> · в сек.: <b className="tnum text-txt">{fmt(r.perSec + r.aa)}</b>
      </div>
      <div className="text-sm text-txt-2">
        Убьёт соперника за: <b className="tnum text-txt">{k === 0 ? "сразу" : `${k.toFixed(1)} с`}</b>
      </div>
      <div className="h-2 overflow-hidden rounded-pill bg-[rgb(255_255_255/0.08)]">
        <div className="h-full rounded-pill bg-good" style={{ width: `${(hpLeft / hp) * 100}%` }} />
      </div>
      <div className="tnum text-xs text-txt-3">
        Останется ХП: {fmt(hpLeft)} из {fmt(hp)}
      </div>
    </div>
  );

  return (
    <Card
      title="Арена 1 на 1"
      subtitle={`Ты (ур. ${lvl}) против ${loc(CHAMP_META[tChamp] ?? d)} (ур. ${tLvl}). Модель упрощённая: без контроля, щитов, лечения и рывков.`}
    >
      <div className="mb-3 rounded-md p-3 text-center font-display text-xl font-extrabold">
        {winner === null
          ? "Ничья"
          : winner === "me"
            ? `Побеждает ${loc(CHAMP_META[me] ?? C)}`
            : `Побеждает ${loc(CHAMP_META[tChamp] ?? d)}`}{" "}
        <span className="tnum text-base font-semibold text-txt-2">· {end === 0 ? "сразу" : `${end.toFixed(1)} с`}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Side id={me} name={loc(CHAMP_META[me] ?? C)} r={mine} k={myTtk} hpLeft={hpLeftAfter(theirs, A.hp, end)} hp={A.hp} />
        <Side id={tChamp} name={loc(CHAMP_META[tChamp] ?? d)} r={theirs} k={theirTtk} hpLeft={hpLeftAfter(mine, tA.hp, end)} hp={tA.hp} />
      </div>
    </Card>
  );
}
