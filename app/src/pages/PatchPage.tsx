// min: f9 — route #patch: all changes of the patch range (champions / items / runes / system),
// type filter tiles (new/buff/nerf/adjust), "★ only my champs", expandable rows with colorized details,
// "Сравнить до и после" modal and deep links. Source: index.html line 1739.
// External (outside 1715–1745):
//   ma  — champions list ({id,...});  va — items list ({id,en,ru,...});  on — runes list ({id,en,...})
//   Ca  — patch-changes data {patch, range:[from,to], champions[], items[], runes[], system[]}
//         entry: {en, ru, type:"new"|"buff"|"nerf"|"adjust", patch, summary_ru, details[], source}
//   Ir  — ChangeTypeIcon ({type,size,className});  Ks — change type labels (RU)
//   R5  — PatchLine: one detail line with colorized numbers / «было → стало»
//   B5  — BeforeAfterModal ({title, details, onClose, onCalc})
//   wa PageHeader, Xe Segmented, q Card, Ie ChampAvatar, be GameIcon ({kind,name,size,round,patch}), D2 ChevronDown
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { ChevronDown } from "lucide-react"; // min: D2
import { CHAMPIONS as CHAMP_LIST } from "@/data/champions"; // min: ma
import { items as ITEMS } from "@/data/catalog"; // min: va
import { runes as RUNES } from "@/data/catalog"; // min: on
import { patchLog as PATCH_CHANGES } from "@/data/patch73"; // min: Ca
import { PatchBadge as ChangeTypeIcon } from "@/components/PatchBadge";
import { CHANGE_TYPE_LABEL as CHANGE_TYPE_LABELS } from "@/lib/patchLookup"; // min: Ir, Ks
import { PatchLine } from "@/components/PatchLine"; // min: R5
import { BeforeAfterModal } from "@/components/BeforeAfterModal"; // min: B5
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { Panel as Card } from "@/components/Panel"; // min: q
import { ChampAvatar } from "@/components/ChampAvatar"; // min: Ie
import { GameIcon } from "@/components/GameIcon"; // min: be

// min: bn
const norm = (e: string) => e.toLowerCase().replace(/[^a-z0-9]/g, "");
// min: Hm — patch-note names → champion ids that differ
const CHAMP_ALIASES: Record<string, string> = { nunuwillump: "nunu", wukong: "monkeyking" };
// min: jm, h9, g9
const champByNorm: Record<string, string> = Object.fromEntries(CHAMP_LIST.map((e: any) => [norm(e.id), e.id]));
const itemByNorm: Record<string, string> = Object.fromEntries(ITEMS.map((e: any) => [norm(e.en), e.id]));
const runeByNorm: Record<string, string> = Object.fromEntries(RUNES.map((e: any) => [norm(e.en), e.id]));
// min: A9
const SECTION_RU: Record<string, string> = { champions: "Чемпионы", items: "Предметы", runes: "Руны" };
// min: u0
const TYPES = ["new", "buff", "nerf", "adjust"] as const;

const champIdOf = (en: string) => champByNorm[CHAMP_ALIASES[norm(en)] ?? norm(en)];

export function PatchPage({ favs }: { favs: string[] }) {
  const [type, setType] = useState<string>("all");
  const [section, setSection] = useState("all");
  const [mine, setMine] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [compare, setCompare] = useState<any>(null);
  const count = (w: any[], f: string) => w.filter((v) => v.type === f).length;
  const all = [...PATCH_CHANGES.champions, ...PATCH_CHANGES.items, ...PATCH_CHANGES.runes];
  const groups = useMemo(
    () =>
      (["champions", "items", "runes"] as const)
        .map((w) => {
          let f = PATCH_CHANGES[w];
          type !== "all" && (f = f.filter((v: any) => v.type === type));
          mine && w === "champions" && (f = f.filter((v: any) => favs.includes(champIdOf(v.en) ?? "")));
          return {
            k: w,
            xs: [...f].sort(
              (v: any, A: any) => TYPES.indexOf(v.type) - TYPES.indexOf(A.type) || v.ru.localeCompare(A.ru, "ru"),
            ),
          };
        })
        .filter((w) => section === "all" || section === w.k),
    [type, section, mine, favs],
  );
  return (
    <>
      <PageHeader
        title={`Патч ${PATCH_CHANGES.patch}`}
        subtitle={`Все изменения ${PATCH_CHANGES.range[0]}–${PATCH_CHANGES.range[1]} из официальных патчноутов Riot. Значки — как в игре: N новое · ↑ усилено · ↓ ослаблено · ⟳ изменено.`}
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TYPES.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={type === w}
            onClick={() => setType(type === w ? "all" : w)}
            className={cn("press flex items-center gap-3 rounded-lg p-3 text-left", type === w ? "bg-txt text-txt-inv" : "glass-ctl")}
          >
            <ChangeTypeIcon type={w} size={24} />
            <span>
              <span className="block text-sm opacity-70">{CHANGE_TYPE_LABELS[w]}</span>
              <span className="tnum font-display text-2xl font-extrabold">{count(all, w)}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          size="sm"
          label="Что показать"
          value={section}
          onChange={setSection}
          options={[
            { value: "all", label: "Всё" },
            { value: "champions", label: "Чемпы" },
            { value: "items", label: "Предметы" },
            { value: "runes", label: "Руны" },
            { value: "system", label: "Система" },
          ]}
        />
        <button
          type="button"
          aria-pressed={mine}
          onClick={() => setMine(!mine)}
          className={cn("press h-9 rounded-md px-3 text-sm", mine ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
        >
          ★ Только мои чемпы
        </button>
      </div>
      {(section === "all" || section === "system") && type === "all" && !mine && (
        <Card title="Система" subtitle="Общие изменения игры">
          <ul className="flex flex-col gap-1.5">
            {PATCH_CHANGES.system.map((w: any) => (
              <li key={w.title_ru} className="glass-inset rounded-md px-3 py-2">
                <div className="flex items-baseline gap-2">
                  <b>{w.title_ru}</b>
                  <span className="text-xs text-txt-3">{w.patch}</span>
                </div>
                <p className="text-sm text-txt-2">{w.summary_ru}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {section !== "system" &&
        groups.map(({ k: w, xs: f }) => (
          <Card key={w} title={`${SECTION_RU[w]} · ${f.length}`}>
            {f.length ? (
              <ul className="grid gap-1.5 lg:grid-cols-2">
                {f.map((v: any) => {
                  const A = `${w}:${v.en}`;
                  const g = w === "champions" ? champIdOf(v.en) : w === "items" ? itemByNorm[norm(v.en)] : runeByNorm[norm(v.en)];
                  const k = open === A;
                  return (
                    <li key={A} className="glass-inset rounded-md">
                      <button
                        type="button"
                        aria-expanded={k}
                        onClick={() => setOpen(k ? null : A)}
                        className="press flex w-full items-center gap-3 rounded-md p-2 text-left"
                      >
                        <span className="relative shrink-0">
                          {w === "champions" && g ? (
                            <ChampAvatar id={g} size={40} />
                          ) : (
                            <GameIcon kind={w === "runes" ? "runes" : "items"} name={v.en} size={40} round={w === "runes"} />
                          )}
                          <ChangeTypeIcon type={v.type} size={14} className="absolute -bottom-1 left-1/2 -translate-x-1/2" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline gap-2">
                            <b className="truncate">{v.ru}</b>
                            <span className="shrink-0 text-xs text-txt-3">{v.patch}</span>
                          </span>
                          <span className="line-clamp-1 text-sm text-txt-2">{v.summary_ru.replace(/^[\d.a-z]+:\s*/, "")}</span>
                        </span>
                        <ChevronDown className={cn("size-4 shrink-0 text-txt-3 transition-transform", k && "rotate-180")} />
                      </button>
                      {k && (
                        <div className="border-t border-line px-3 py-2">
                          <ul className="flex flex-col gap-1.5 text-sm">
                            {v.details.map((y: string) => (
                              <li key={y}>
                                <PatchLine d={y} />
                              </li>
                            ))}
                          </ul>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                            {v.details.some((y: string) => y.includes("→")) && (
                              <button type="button" onClick={() => setCompare(v)} className="font-semibold underline underline-offset-4">
                                Сравнить до и после
                              </button>
                            )}
                            {w === "champions" && g && (
                              <a href={`#champion-${g}:patches`} className="underline underline-offset-4">
                                Страница чемпа
                              </a>
                            )}
                            {w === "items" && g && (
                              <a href={`#item-${g}`} className="underline underline-offset-4">
                                Страница предмета
                              </a>
                            )}
                            {w === "runes" && g && (
                              <a href={`#rune-${g}`} className="underline underline-offset-4">
                                Страница руны
                              </a>
                            )}
                            <a href={v.source} target="_blank" rel="noreferrer" className="text-txt-3 underline underline-offset-4">
                              Патчноут Riot
                            </a>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-txt-3">{mine ? "Твоих ★ чемпов в этих патчах не трогали." : "Ничего"}</p>
            )}
          </Card>
        ))}
      {compare && (
        <BeforeAfterModal
          title={compare.ru}
          details={compare.details}
          onClose={() => setCompare(null)}
          onCalc={() => {
            setCompare(null);
            location.hash = "calc";
          }}
        />
      )}
      <p className="text-sm text-txt-3">
        Тип (усилено/ослаблено) определён по цифрам: Riot его не пишет. Смешанные правки — «изменено». Русские названия части новинок сверим в клиенте.
      </p>
    </>
  );
}
