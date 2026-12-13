// Сравнение «до / после» — любой чемпион, предмет, руна или системное изменение, любые два патча диапазона.
// Улучшение Claude №6. Данные: src/lib/patchHistory.ts (цепочки значений по патчам из лога 7.3–7.3f).
import { Fragment, useEffect, useMemo, useState } from "react";
import { ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { CHAMPIONS } from "@/data/champions";
import { items as ITEMS, runes as RUNES } from "@/data/catalog";
import { patchLog } from "@/data/patch73";
import { normalizeSearch } from "@/lib/normalizeSearch";
import {
  PATCHES,
  changedBetween,
  deltaPct,
  dirOf,
  historyOf,
  stateLabel,
  valueAt,
  type DiffKind,
} from "@/lib/patchHistory";
import { colorize, DirIcon } from "@/components/PatchLine";
import { PatchBadge } from "@/components/PatchBadge";
import { CHANGE_TYPE_LABEL } from "@/lib/patchLookup";
import { SectionHeader } from "@/components/SectionHeader";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SearchField } from "@/components/SearchField";
import { Panel } from "@/components/Panel";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { MineBadge } from "@/components/MineBadge";

interface Ent {
  id: string; // для ссылки на страницу
  key: string; // ключ для historyOf
  label: string; // русское имя
  en: string;
}

const KIND_OPTS: { value: DiffKind; label: string }[] = [
  { value: "champions", label: "Чемпионы" },
  { value: "items", label: "Предметы" },
  { value: "runes", label: "Руны" },
  { value: "system", label: "Система" },
];

const ENTS: Record<DiffKind, Ent[]> = {
  champions: CHAMPIONS.map((c) => ({ id: c.id, key: c.id, label: c.ru, en: c.name })),
  items: ITEMS.map((i) => ({ id: i.id, key: i.en, label: i.ru, en: i.en })),
  runes: RUNES.map((r) => ({ id: r.id, key: r.en, label: r.ru, en: r.en })),
  system: patchLog.system.map((x) => ({ id: x.title_ru, key: x.title_ru, label: x.title_ru, en: x.title_ru })),
};

const size = (kind: DiffKind, e: Ent) => {
  const h = historyOf(kind, e.key);
  return h.rows.length * 2 + h.notes.length;
};

const NN = PATCHES.length; // состояния −1 … NN−1

function readQuery(): { k?: string; e?: string } {
  const q = location.hash.split("?")[1];
  if (!q) return {};
  const p = new URLSearchParams(q);
  return { k: p.get("k") ?? undefined, e: p.get("e") ?? undefined };
}

function EntIcon({ kind, e, px }: { kind: DiffKind; e: Ent; px: number }) {
  if (kind === "champions") return <ChampAvatar id={e.id} size={px} />;
  if (kind === "system") return <ScrollText className="text-txt-3" style={{ width: px * 0.7, height: px * 0.7 }} />;
  return <GameIcon kind={kind} name={e.en} size={px} round={kind === "runes"} />;
}

function PatchPicker({
  label,
  from,
  to,
  value,
  marks,
  onPick,
}: {
  label: string;
  from: number;
  to: number;
  value: number;
  marks: Set<number>;
  onPick: (s: number) => void;
}) {
  const opts: number[] = [];
  for (let s = from; s <= to; s++) opts.push(s);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="caps w-14 shrink-0 text-txt-3">{label}</span>
      {opts.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={value === s}
          onClick={() => onPick(s)}
          className={cn(
            "press relative h-9 rounded-md px-2.5 text-sm tnum",
            value === s ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
          )}
        >
          {stateLabel(s)}
          {marks.has(s) && (
            <span
              aria-hidden="true"
              className={cn("absolute right-1 top-1 size-1.5 rounded-full", value === s ? "bg-txt-inv" : "bg-good")}
            />
          )}
        </button>
      ))}
    </div>
  );
}

export function DiffPage() {
  const q0 = useMemo(readQuery, []);
  const [kind, setKind] = useState<DiffKind>((KIND_OPTS.find((o) => o.value === q0.k)?.value ?? "champions") as DiffKind);
  const list = useMemo(
    () =>
      [...ENTS[kind]].sort((a, b) => size(kind, b) - size(kind, a) || a.label.localeCompare(b.label, "ru")),
    [kind],
  );
  const [sel, setSel] = useState<string>(() => {
    const k0 = (KIND_OPTS.find((o) => o.value === q0.k)?.value ?? "champions") as DiffKind;
    const found = q0.e && ENTS[k0].find((x) => x.key === q0.e);
    if (found) return found.key;
    return [...ENTS[k0]].sort((a, b) => size(k0, b) - size(k0, a))[0].key;
  });
  const [query, setQuery] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(true);
  const [from, setFrom] = useState(-1);
  const [to, setTo] = useState(NN - 1);
  const [view, setView] = useState<"net" | "chain">("net");

  const ent = list.find((x) => x.key === sel) ?? list[0];
  const hist = historyOf(kind, ent.key);

  useEffect(() => {
    const h = `#diff?k=${kind}&e=${encodeURIComponent(ent.key)}`;
    if (location.hash !== h) history.replaceState(history.state, "", h);
  }, [kind, ent.key]);

  const shown = useMemo(() => {
    const nq = normalizeSearch(query);
    return list.filter(
      (x) =>
        (!onlyChanged || size(kind, x) > 0) &&
        (!nq || normalizeSearch(x.label).includes(nq) || normalizeSearch(x.en).includes(nq)),
    );
  }, [list, kind, onlyChanged, query]);

  const changedStates = useMemo(() => {
    const s = new Set<number>();
    hist.rows.forEach((r) => r.steps.forEach((st) => s.add(st.s)));
    hist.notes.forEach((n) => s.add(n.s));
    return s;
  }, [hist]);
  // отметки: на «До» точка, если СЛЕДУЮЩИЙ патч менял сущность; на «После» — если сам менял
  const fromMarks = useMemo(() => new Set([...changedStates].map((s) => s - 1)), [changedStates]);

  const rows = hist.rows.filter((r) => changedBetween(r, from, to));
  const notes = hist.notes.filter((n) => n.s > from && n.s <= to);
  const dirs = rows.map((r) => dirOf(r.label, valueAt(r, from), valueAt(r, to)));
  const up = dirs.filter((d) => d === "up").length;
  const down = dirs.filter((d) => d === "down").length;

  const pickKind = (k: DiffKind) => {
    setKind(k);
    setQuery("");
    const first = [...ENTS[k]].sort((a, b) => size(k, b) - size(k, a))[0];
    setSel(first.key);
  };
  const pickFrom = (s: number) => {
    setFrom(s);
    if (to <= s) setTo(s + 1);
  };
  const pickTo = (s: number) => {
    setTo(s);
    if (from >= s) setFrom(s - 1);
  };

  const link =
    kind === "champions"
      ? `#champion-${ent.id}:patches`
      : kind === "items"
        ? `#item-${ent.id}`
        : kind === "runes"
          ? `#rune-${ent.id}`
          : null;

  return (
    <>
      <SectionHeader
        title={
          <span className="inline-flex items-center gap-2">
            Сравнение до / после <MineBadge n={6} />
          </span>
        }
        subtitle={`Любой чемпион, предмет, руна или системное изменение. Выбери два патча из ${PATCHES[0]}–${PATCHES[NN - 1]}: увидишь, что стало лучше, что хуже и какие числа были на каждом шаге.`}
      />

      <Panel>
        <div className="flex flex-col gap-3">
          <SegmentedControl
            size="sm"
            label="Что сравнивать"
            value={kind}
            onChange={(v) => pickKind(v as DiffKind)}
            options={KIND_OPTS}
          />
          <div className="flex flex-wrap items-center gap-2">
            <SearchField
              className="min-w-0 flex-1 basis-56"
              label="Найти в списке"
              placeholder="Найти…"
              value={query}
              onValueChange={setQuery}
              shortcut=""
            />
            <button
              type="button"
              aria-pressed={onlyChanged}
              onClick={() => setOnlyChanged(!onlyChanged)}
              className={cn("press h-10 rounded-md px-3 text-sm", onlyChanged ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
            >
              Только менявшиеся
            </button>
          </div>
          <div className="scroll-thin h-[188px] overflow-y-auto rounded-lg">
            {shown.length ? (
              <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
                {shown.map((x) => {
                  const n = size(kind, x);
                  return (
                    <li key={x.key}>
                      <button
                        type="button"
                        aria-pressed={x.key === ent.key}
                        onClick={() => setSel(x.key)}
                        className={cn(
                          "press flex h-11 w-full items-center gap-2 rounded-md px-2 text-left text-sm",
                          x.key === ent.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt",
                        )}
                      >
                        <span className="grid size-7 shrink-0 place-items-center">
                          <EntIcon kind={kind} e={x} px={28} />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{x.label}</span>
                        {n > 0 && <span aria-label="менялся" className="size-1.5 shrink-0 rounded-full bg-good" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="p-3 text-sm text-txt-3">Ничего не нашлось.</p>
            )}
          </div>
        </div>
      </Panel>

      <Panel
        title={
          <span className="flex items-center gap-2.5">
            <EntIcon kind={kind} e={ent} px={36} />
            <span className="min-w-0 truncate">{ent.label}</span>
            {hist.type && (
              <span className="inline-flex items-center gap-1 text-sm font-normal text-txt-2">
                <PatchBadge type={hist.type} size={16} /> {CHANGE_TYPE_LABEL[hist.type]}
              </span>
            )}
          </span>
        }
      >
        <div className="flex flex-col gap-3">
          <PatchPicker label="До" from={-1} to={NN - 2} value={from} marks={fromMarks} onPick={pickFrom} />
          <PatchPicker label="После" from={0} to={NN - 1} value={to} marks={changedStates} onPick={pickTo} />
          <p className="text-xs text-txt-3">Зелёная точка: в этом патче сущность меняли.</p>

          {hist.rows.length === 0 && hist.notes.length === 0 ? (
            <p className="glass-inset rounded-md px-3 py-3 text-sm text-txt-2">
              В патчах {PATCHES[0]}–{PATCHES[NN - 1]} {ent.label} не менялся. Более старые патчи в историю ещё не загружены.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-txt-2">
                  <b className="text-txt">
                    {stateLabel(from)} → {stateLabel(to)}
                  </b>
                  {": "}
                  <span className="text-good">{up} лучше</span> · <span className="text-bad">{down} хуже</span> ·{" "}
                  {rows.length - up - down} изменено
                </p>
                <SegmentedControl
                  size="sm"
                  label="Вид"
                  value={view}
                  onChange={(v) => setView(v as "net" | "chain")}
                  options={[
                    { value: "net", label: "До / после" },
                    { value: "chain", label: "По патчам" },
                  ]}
                />
              </div>

              {rows.length === 0 ? (
                <p className="text-sm text-txt-3">Между этими патчами числа не менялись.</p>
              ) : view === "net" ? (
                <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-3 gap-y-2 text-sm">
                  <span className="caps text-txt-3">Параметр</span>
                  <span className="caps text-txt-3">{stateLabel(from)}</span>
                  <span className="caps text-txt-3">{stateLabel(to)}</span>
                  <span className="caps text-right text-txt-3">Δ</span>
                  {rows.map((r, i) => {
                    const b = valueAt(r, from);
                    const a = valueAt(r, to);
                    const p = deltaPct(b, a);
                    return (
                      <Fragment key={r.key}>
                        <b className="mt-1 break-words border-t border-line pt-2">{r.label}</b>
                        <span className="mt-1 break-words border-t border-line pt-2 text-txt-2">{colorize(b)}</span>
                        <span className="mt-1 flex gap-1 break-words border-t border-line pt-2">
                          <DirIcon dir={dirs[i]} className="mt-0.5" />
                          <span className="min-w-0">{colorize(a)}</span>
                        </span>
                        <span
                          className={cn(
                            "tnum mt-1 border-t border-line pt-2 text-right",
                            dirs[i] === "up" ? "text-good" : dirs[i] === "down" ? "text-bad" : "text-txt-3",
                          )}
                        >
                          {p != null && p !== 0 ? `${p > 0 ? "+" : ""}${p}%` : "—"}
                        </span>
                      </Fragment>
                    );
                  })}
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {hist.rows.map((r) => (
                    <li key={r.key} className="glass-inset rounded-md px-3 py-2">
                      <b className="text-sm">{r.label}</b>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm">
                        <span className="rounded-sm bg-black/10 px-1.5 py-0.5 text-txt-3">
                          <span className="mr-1 text-xs">{stateLabel(-1)}</span>
                          {colorize(r.steps[0].before)}
                        </span>
                        {r.steps.map((st, i) => {
                          const inRange = st.s > from && st.s <= to;
                          const dir = dirOf(r.label, st.before, st.after);
                          return (
                            <Fragment key={i}>
                              <DirIcon dir={dir} />
                              <span
                                className={cn(
                                  "rounded-sm px-1.5 py-0.5",
                                  inRange ? "bg-black/20 text-txt" : "bg-black/10 text-txt-3",
                                )}
                              >
                                <span className="mr-1 text-xs text-txt-3">{PATCHES[st.s]}</span>
                                {colorize(st.after)}
                              </span>
                            </Fragment>
                          );
                        })}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {notes.length > 0 && (
                <div>
                  <p className="caps mb-1 text-txt-3">Прочие правки без «было → стало»</p>
                  <ul className="flex flex-col gap-1 text-sm text-txt-2">
                    {notes.map((n, i) => (
                      <li key={i}>
                        <span className="mr-1.5 text-xs text-txt-3">{PATCHES[n.s]}</span>
                        {colorize(n.text)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {link && (
              <a href={link} className="underline underline-offset-4">
                Страница {kind === "champions" ? "чемпиона" : kind === "items" ? "предмета" : "руны"}
              </a>
            )}
            {hist.source && (
              <a href={hist.source} target="_blank" rel="noreferrer" className="text-txt-3 underline underline-offset-4">
                Патчноут Riot
              </a>
            )}
          </div>
        </div>
      </Panel>

      <p className="text-sm text-txt-3">
        История собрана из патчноутов {PATCHES[0]}–{PATCHES[NN - 1]}: промежуточные значения восстановлены цепочкой «было → стало». Старые патчи и
        тестовый 8.0 добавим отдельно. Δ считается по первому числовому набору в строке; для КД и цены «меньше» значит «лучше».
      </p>
    </>
  );
}
