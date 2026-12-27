// min: H9 — страница «Калькулятор урона» (вкладки: Урон / Авто-атаки / Сборка / Сравнение / Предметы(скоро) / Арена)
import { useMemo, useState } from "react";
import { createPortal } from "react-dom"; // min: ra.createPortal
import { cn } from "@/lib/utils"; // min: E
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { TabBar as PageTabs } from "@/components/TabBar"; // min: b9
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { LabeledSlider as RangeSlider } from "@/components/LabeledSlider"; // min: Gi
import { LevelSlider } from "@/components/LevelSlider"; // min: eo
import { FullStats } from "@/components/FullStats"; // min: Cd
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { GameIcon } from "@/components/GameIcon"; // min: be
import { ItemPickerModal as ItemShopModal } from "@/calc/ItemPickerModal"; // min: E9
import { X as XIcon } from "lucide-react"; // min: In
import { CHAMPION_BY_ID as CHAMP_META } from "@/data/champions"; // min: Se
import { runesById as RUNES_BY_ID } from "@/data/catalog"; // min: Bd
import { calcData as winrateData } from "@/data/calcChampions"; // min: wl
import { sumItemStats, computeStats, statAtLevel } from "@/lib/calcFormulas"; // min: Xi, kl, na
import { recommendedBuild } from "./buildPresets"; // min: Hd
import { recommendedRunes } from "./runePresets"; // min: Xm
import { BuildEditor } from "./BuildEditor"; // min: zm
import { RunePicker } from "./RunePicker"; // min: Um
import { CALC, CALC_BY_ID, CALC_ITEM_BY_IMG, KEYSTONE_KEY_BY_EN, fmt } from "./calcData"; // min: Oa, Qi, L9, re
import { TargetStat } from "./TargetStat"; // min: m0
import { TargetItemSlot } from "./TargetItemSlot"; // min: j9
import { ShortStats } from "./ShortStats"; // min: z9
import { ComboPanel } from "./ComboPanel"; // min: X9
import { AutoAttacksPanel } from "./AutoAttacksPanel"; // min: J9
import { BuildCompare } from "./BuildCompare"; // min: V9
import { ArenaDuel } from "./ArenaDuel"; // min: O9
import { SoonTab } from "./SoonTab"; // min: W9
import { CalcPicker, type PickState } from "./CalcPicker"; // min: F9
import { loc } from "@/i18n";

export function DamageCalculator() {
  const [tab, setTab] = useState("dmg");
  const [champ, setChamp] = useState("Ahri");
  const [lvl, setLvl] = useState(11);
  const [builds, setBuilds] = useState(() => [
    { name: "Лучшее в ранговых", items: recommendedBuild("Ahri") },
    { name: "Сборка 2", items: Array(7).fill(null) },
    { name: "Сборка 3", items: Array(7).fill(null) },
  ]);
  const [cur, setCur] = useState(0);
  const [runes, setRunes] = useState(() => recommendedRunes("Ahri"));
  const [shopSlot, setShopSlot] = useState<number | null>(null);
  const [runesOpen, setRunesOpen] = useState(false);
  const [allStats, setAllStats] = useState(false);
  const items = builds[cur].items;
  const ksKey = runes.key ? KEYSTONE_KEY_BY_EN[(RUNES_BY_ID[runes.key]?.en ?? "").toLowerCase()] ?? null : null;
  const [crit, setCrit] = useState(false);
  const [tMode, setTMode] = useState("dummy");
  const [dummy, setDummy] = useState("fighter");
  const [tChamp, setTChamp] = useState("Garen");
  const [tLvl, setTLvl] = useState(11);
  const [tItems, setTItems] = useState<(string | null)[]>(["thornmail", null, null]);
  const [hpPct, setHpPct] = useState(100);
  const [pick, setPick] = useState<PickState | null>(null);

  const C = CALC_BY_ID[champ];
  const kst = ksKey ? CALC.KEYSTONES[ksKey] : null;

  const bonus = useMemo(() => {
    const list: any[] = items
      .map((id) => {
        const it = id ? CALC_ITEM_BY_IMG[id] : null;
        return it ? { ...it, key: id } : null;
      })
      .filter(Boolean);
    if (kst?.type === "amp" && kst.amp) list.push({ n: kst.n, amp: { label: kst.n, v: kst.amp } });
    if (kst?.type === "stat") list.push({ n: kst.n, s: kst.s ?? (kst.adaptive ? { ad: kst.adaptive.ad } : {}) });
    return sumItemStats(list);
  }, [items, kst]);

  const A = useMemo(() => computeStats(C, lvl, bonus), [C, lvl, bonus]);

  const T = useMemo(() => {
    if (tMode === "dummy") {
      const d = CALC.DUMMY[dummy];
      return {
        lvl: d.lvl,
        hp: d.hp,
        hpCur: (d.hp * hpPct) / 100,
        armor: d.armor,
        mr: d.mr,
        name: `Манекен · ${d.n}`,
        demo: true,
      };
    }
    const tc = CALC_BY_ID[tChamp];
    const st = sumItemStats(tItems.map((id) => (id ? CALC.ITEMS[id] : null)));
    const hp = statAtLevel(tc.hp_b, tc.hp_g, tLvl) + (st.hp || 0);
    return {
      lvl: tLvl,
      hp,
      hpCur: (hp * hpPct) / 100,
      armor: statAtLevel(tc.ar_b, tc.ar_g, tLvl) + (st.armor || 0),
      mr: statAtLevel(tc.mr_b, tc.mr_g, tLvl) + (st.mr || 0),
      name: loc(CHAMP_META[tChamp] ?? tc),
      demo: !!st.demo,
    };
  }, [tMode, dummy, tChamp, tLvl, tItems, hpPct]);

  return (
    <>
      <PageHeader
        title="Калькулятор урона"
        subtitle={`Реальные формулы умений и статы чемпов (Tencent, снимок ${winrateData.wrDate.replace(/(\d{4})(\d\d)(\d\d)/, "$3.$2.$1")}). Порядок расчёта как в игре: крит → он-хит → усиления → броня/сопр. → чистый.`}
      />
      <PageTabs
        label="Вкладки калькулятора"
        cols="grid-cols-3 sm:grid-cols-6"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "dmg", label: "Урон" },
          { value: "auto", label: "Авто-атаки" },
          { value: "build", label: "Сборка" },
          { value: "cmp", label: "Сравнение" },
          { value: "items", label: "Предметы", soon: true },
          { value: "arena", label: "Арена" },
        ]}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Кто бьёт">
            <button
              type="button"
              onClick={() => setPick({ kind: "champ" })}
              className="press glass-ctl flex w-full items-center gap-3 rounded-md border border-line-strong p-2 text-left"
            >
              <ChampIcon id={champ} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-lg font-bold">{loc(CHAMP_META[champ] ?? C)}</span>
                <span className="text-sm text-txt-3">сменить чемпиона</span>
              </span>
            </button>
            <LevelSlider className="mt-4" value={lvl} onChange={setLvl} />
            <div className="caps mb-1.5 mt-4 text-txt-3">Сборка</div>
            <BuildEditor champ={champ} builds={builds} cur={cur} setCur={setCur} setBuilds={setBuilds} onSlot={setShopSlot} />
            {items.some((id) => id && !CALC_ITEM_BY_IMG[id]) && (
              <p className="mt-1 text-sm text-txt-3">
                У части предметов пока нет чисел — в расчёт не идут (подключит Claude Code).
              </p>
            )}
            <div className="caps mb-1.5 mt-4 text-txt-3">Руны</div>
            <button
              type="button"
              onClick={() => setRunesOpen(true)}
              className="press glass-ctl flex w-full items-center gap-2 rounded-md border border-line-strong p-2"
            >
              {[runes.key, ...runes.rows, runes.extra].map((id, i) =>
                id ? (
                  <GameIcon key={i} kind="runes" name={RUNES_BY_ID[id]?.en ?? ""} size={i === 0 ? 40 : 30} round />
                ) : (
                  <span
                    key={i}
                    className={cn(
                      "rounded-pill border border-dashed border-line-strong",
                      i === 0 ? "size-10" : "size-[30px]",
                    )}
                  />
                ),
              )}
              <span className="ml-auto text-sm text-txt-3">изменить</span>
            </button>
            {kst && (
              <p className="mt-1 text-sm text-txt-3">
                {kst.n}: {kst.note}
                {kst.demo ? " · числа демо" : ""}
              </p>
            )}
            {!kst && runes.key && (
              <p className="mt-1 text-sm text-txt-3">Урон этой ключевой руны в калькулятор ещё не заведён.</p>
            )}
            <div className="mt-4 flex items-center justify-between">
              <span className="caps text-txt-3">Статы на уровне {lvl}</span>
              <Button size="sm" variant="ghost" onClick={() => setAllStats(!allStats)}>
                {allStats ? "Коротко" : "Все 21 стат"}
              </Button>
            </div>
            {allStats ? (
              <FullStats
                A={A}
                cols=""
                hpr={statAtLevel(C.hpr_b, C.hpr_g, lvl)}
                mpr={statAtLevel(C.mpr_b, C.mpr_g, lvl)}
                ls={A.ls}
                physVamp={null}
                magicVamp={null}
                hsp={null}
                champ={C}
              />
            ) : (
              <ShortStats A={A} demo={!!bonus.demo} />
            )}
          </Card>

          <Card title="По кому">
            <Segmented
              fullWidth
              size="sm"
              label="Цель"
              value={tMode}
              onChange={setTMode}
              options={[
                { value: "dummy", label: "Манекен" },
                { value: "champ", label: "Чемпион" },
              ]}
            />
            {tMode === "dummy" ? (
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {Object.entries(CALC.DUMMY).map(([key, d]: [string, any]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={dummy === key}
                    onClick={() => setDummy(key)}
                    className={cn(
                      "press flex flex-col items-center rounded-md p-2",
                      dummy === key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                    )}
                  >
                    <span className="font-semibold">{d.n}</span>
                    <span className="tnum text-xs opacity-70">{d.hp} ХП</span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setPick({ kind: "tchamp" })}
                  className="press glass-ctl mt-3 flex w-full items-center gap-3 rounded-md border border-line-strong p-2 text-left"
                >
                  <ChampIcon id={tChamp} size={40} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{CHAMP_META[tChamp] ? loc(CHAMP_META[tChamp]) : tChamp}</span>
                </button>
                <LevelSlider className="mt-3" value={tLvl} onChange={setTLvl} />
                <div className="mt-3 grid grid-cols-6 gap-1.5">
                  {tItems.map((id, i) => (
                    <TargetItemSlot
                      key={i}
                      id={id}
                      onClick={() => setPick({ kind: "item", side: "t", i })}
                      onClear={() => setTItems(tItems.map((x, j) => (j === i ? null : x)))}
                    />
                  ))}
                </div>
              </>
            )}
            <RangeSlider className="mt-4" label="ХП цели, %" min={5} max={100} step={5} value={hpPct} onChange={setHpPct} />
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <TargetStat l="Здоровье" v={fmt(T.hp)} />
              <TargetStat l="Броня" v={fmt(T.armor)} />
              <TargetStat l="Сопр. магии" v={fmt(T.mr)} />
            </div>
            {T.demo && <p className="mt-2 text-sm text-txt-3">Цифры манекена и части предметов — ориентир (демо).</p>}
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {tab === "dmg" && <ComboPanel C={C} A={A} T={T} lvl={lvl} crit={crit} setCrit={setCrit} kst={kst} />}
          {tab === "auto" && <AutoAttacksPanel A={A} T={T} />}
          {tab === "build" && (
            <>
              <Card title="Сборка" subtitle="Как в игре: 3 сборки, ботинки, 5 предметов и активка. Нажми слот — магазин.">
                <BuildEditor champ={champ} builds={builds} cur={cur} setCur={setCur} setBuilds={setBuilds} onSlot={setShopSlot} />
              </Card>
              <Card title="Руны">
                <RunePicker value={runes} onChange={setRunes} />
              </Card>
              <Card
                title={`Все статы · ${loc(CHAMP_META[champ] ?? C)}, уровень ${lvl}`}
                subtitle="Меняются от уровня (ползунок слева) и сборки. «—» — данных пока нет."
              >
                <FullStats
                  A={A}
                  hpr={statAtLevel(C.hpr_b, C.hpr_g, lvl)}
                  mpr={statAtLevel(C.mpr_b, C.mpr_g, lvl)}
                  ls={A.ls}
                  physVamp={null}
                  magicVamp={null}
                  hsp={null}
                  champ={C}
                />
              </Card>
            </>
          )}
          {tab === "cmp" && <BuildCompare C={C} lvl={lvl} builds={builds} kst={kst} T={T} />}
          {tab === "arena" && (
            <ArenaDuel C={C} lvl={lvl} A={A} me={champ} tMode={tMode} tChamp={tChamp} tLvl={tLvl} tItems={tItems} />
          )}
          {tab === "items" && <SoonTab tab={tab} />}
        </div>
      </div>

      {shopSlot != null && (
        <ItemShopModal
          value={items[shopSlot]}
          slotHint={shopSlot === 0 ? "boots" : "item"}
          title="Предметы"
          onClose={() => setShopSlot(null)}
          onPick={(id: any) => {
            setBuilds(
              builds.map((b, bi) =>
                bi === cur ? { ...b, items: b.items.map((x, xi) => (xi === shopSlot ? id : x)) } : b,
              ),
            );
            setShopSlot(null);
          }}
        />
      )}

      {runesOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
            onClick={() => setRunesOpen(false)}
          >
            <div
              role="dialog"
              aria-label="Руны"
              onClick={(e) => e.stopPropagation()}
              className="surface pb-safe w-full max-w-4xl rounded-t-xl border border-line-strong p-4 sm:rounded-xl"
            >
              <div className="mb-3 flex items-center">
                <span className="flex-1 font-display text-xl font-extrabold">Руны</span>
                <Button variant="ghost" size="icon-sm" aria-label="Закрыть" onClick={() => setRunesOpen(false)}>
                  <XIcon />
                </Button>
              </div>
              <RunePicker value={runes} onChange={setRunes} />
            </div>
          </div>,
          document.body,
        )}

      {pick &&
        createPortal(
          <CalcPicker
            pick={pick}
            onClose={() => setPick(null)}
            onChamp={(id) => {
              if (pick.kind === "champ") {
                setChamp(id);
                setBuilds(builds.map((b, bi) => (bi === 0 ? { ...b, items: recommendedBuild(id) } : b)));
                setRunes(recommendedRunes(id));
              } else setTChamp(id);
              setPick(null);
            }}
            onItem={(id) => {
              if (pick.kind === "item") setTItems((arr) => arr.map((x, xi) => (xi === pick.i ? id : x)));
              setPick(null);
            }}
          />,
          document.body,
        )}
    </>
  );
}
