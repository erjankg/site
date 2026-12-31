// Вкладка «Патч» на живых данных.
//  «Изменения» — перемотка по всем патчам (patches.json → notes), список изменений патча (notes.json):
//    обычная игра по разделам, другие режимы отдельно, причина от Riot под объектом.
//  «История карты» — по патчам: кнопки патчей + «Ранее», внутри — изменения карты этого патча по темам (mechanics.json).
// Направление (баф/нерф) в патчноутах не размечено — показываем нейтрально «было → стало», без выдуманных цветов.
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { isHidden } from "@/nav/hidden";
import { SectionHeader as PageHeader } from "@/components/SectionHeader";
import { ChampAvatar } from "@/components/ChampAvatar";
import { fmtDateISO, getLang, loc } from "@/i18n";
import { useMap } from "@/live/hooks";
import { IdIcon } from "@/live/IdIcon";
import type { TencentMap } from "@/live/types";
import {
  KIND_LABEL,
  KIND_ORDER,
  MODE_LABEL,
  TAG_LABEL,
  TAG_ORDER,
  loadMechanics,
  loadNotes,
  loadPatches,
  splitLine,
  useLoad,
  type NoteKind,
  type NoteMode,
  type NoteRow,
  type NoteTag,
  type NotesFile,
} from "@/live/patchLive";
import { useNew } from "@/look/look";
import { Chev, patchTiles, PickSheet } from "@/look/parts";
import { useMediaQuery } from "@/app/useRailMode";

// Патчи, для которых есть сравнение в цифрах (слепки 7.3 и 7.3h).
const COMPARABLE = new Set(["7.3h"]);
// Больше стольких строк — объекты свёрнуты, раскрываются нажатием.
const COLLAPSE_OVER = 150;

type Tab = "notes" | "history";

export function PatchPage({ go }: { go?: (r: string) => void }) {
  const [tab, setTab] = useState<Tab>("notes");
  const patches = useLoad("patches", loadPatches);
  const current = patches.data?.current ?? "";
  // Старая копия patches.json из кэша может прийти без notes — не падаем.
  const notesList = Array.isArray(patches.data?.notes) ? patches.data!.notes : [];

  return (
    <section className="mx-auto flex w-full max-w-[860px] flex-col gap-3">
      <PageHeader title="Патч" />
      <div data-tray="" className="flex gap-1.5">
        {(
          [
            { k: "notes", l: "Изменения патча" },
            { k: "history", l: "История карты" },
          ] as { k: Tab; l: string }[]
        ).map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setTab(t.k)}
            className={cn("press h-9 flex-1 rounded-md px-3 text-sm font-semibold", tab === t.k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            {t.l}
          </button>
        ))}
      </div>
      {patches.error && <p className="text-sm text-bad">Не удалось загрузить список патчей. Обнови страницу чуть позже.</p>}
      {patches.loading && !patches.data && <p className="text-sm text-txt-3">Загружаю патчи…</p>}
      {patches.data &&
        (tab === "history" ? (
          <HistoryTab current={current} />
        ) : notesList.length ? (
          <NotesTab list={notesList} current={current} go={go} />
        ) : (
          <p className="py-10 text-center text-sm text-txt-3">Список патчей обновляется, зайди через несколько минут.</p>
        ))}
    </section>
  );
}

// ───────────── Изменения патча ─────────────

function NotesTab({ list, current, go }: { list: { patch: string; date: string; url?: string; count?: number }[]; current: string; go?: (r: string) => void }) {
  const newestFirst = useMemo(() => [...list].reverse(), [list]);
  const [sel, setSel] = useState(current || newestFirst[0]?.patch || "");
  const ref = newestFirst.find((p) => p.patch === sel);
  const notes = useLoad(sel ? `notes:${sel}` : null, () => loadNotes(sel));
  const map = useMap();
  const nw = useNew(); // «Новый вид» — только в макете
  const [all, setAll] = useState(false); // окно «Все патчи»

  return (
    <>
      {/* Без горизонтальной прокрутки: последние патчи кнопками (телефон — 3, планшет — 5, ПК — 8),
          остальные — в списке «Все патчи». Выбранный старый патч тоже показывается кнопкой. */}
      <div data-tray="patches" className="flex items-stretch gap-1.5">
        {newestFirst.map((p, i) => (
          <button
            key={p.patch}
            type="button"
            onClick={() => setSel(p.patch)}
            className={cn(
              "press min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1.5 leading-tight sm:flex-none sm:px-3.5",
              p.patch === sel ? "flex" : i < 3 ? "flex" : i < 5 ? "hidden sm:flex" : i < 8 ? "hidden lg:flex" : "hidden",
              sel === p.patch ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
              "h-11",
            )}
          >
            <span className="flex items-center gap-1 text-sm font-semibold">
              {p.patch}
              {p.patch === current && (
                <>
                  {!nw && <span className="hidden rounded-sm bg-good/20 px-1 text-xs font-bold text-good sm:inline">ТЕКУЩИЙ</span>}
                  <span title="Текущий" className={cn("size-1.5 rounded-full bg-good", !nw && "sm:hidden")} />
                </>
              )}
            </span>
            <span className="text-xs opacity-70">{fmtDateISO(p.date)}</span>
          </button>
        ))}
        {nw && (
          <button type="button" onClick={() => setAll(true)} aria-haspopup="dialog" className="press glass-ctl flex shrink-0 items-center justify-center gap-0.5 rounded-lg px-2.5 text-[13px] font-semibold text-txt-2">
            <span className="sm:hidden">Все</span>
            <span className="hidden sm:inline">Все патчи</span>
            <Chev />
          </button>
        )}
        {all && <PickSheet title="Все патчи" list={patchTiles(newestFirst)} value={sel} onPick={setSel} onClose={() => setAll(false)} />}
        {!nw && <label className="glass-ctl relative flex h-11 shrink-0 items-center rounded-lg px-2.5 text-xs font-semibold text-txt-2">
          <span className="pointer-events-none">Все патчи ▾</span>
          <select
            aria-label="Все патчи"
            value={sel}
            onChange={(e) => setSel(e.target.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {newestFirst.map((p) => (
              <option key={p.patch} value={p.patch}>
                {p.patch} · {fmtDateISO(p.date)}
              </option>
            ))}
          </select>
        </label>}
      </div>

      {ref && (
        <div data-onart="" className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-txt-3">
          <span>
            Патч <b className="text-txt-2">{ref.patch}</b> · {fmtDateISO(ref.date)}
            {ref.count ? ` · изменений: ${ref.count}` : ""}
          </span>
          {ref.url && (
            <a data-hit="" href={ref.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:text-txt">
              Патчноут Riot
            </a>
          )}
          {COMPARABLE.has(ref.patch) && go && !isHidden("diff") && (
            <button type="button" onClick={() => go("diff")} className="press rounded-md bg-txt/10 px-2 py-1 font-semibold text-txt">
              Сравнить в цифрах →
            </button>
          )}
        </div>
      )}

      {notes.error && <p className="text-sm text-bad">Не удалось загрузить изменения патча {sel}.</p>}
      {notes.loading && !notes.data && <p className="py-6 text-center text-sm text-txt-3">Загружаю изменения…</p>}
      {notes.data && notes.data.patch === sel && <NotesList file={notes.data} map={map.data} />}
    </>
  );
}

interface Group {
  key: string;
  kind: NoteKind;
  id?: string;
  name: string;
  title: string;
  rows: NoteRow[];
}

const groupRows = (rows: NoteRow[]): Group[] => {
  const out = new Map<string, Group>();
  for (const r of rows) {
    const key = `${r.kind}|${r.id ?? r.name}`;
    let g = out.get(key);
    if (!g) {
      g = { key, kind: r.kind, id: r.id, name: r.name, title: (getLang() === "ru" && r.nameRu) || r.name, rows: [] };
      out.set(key, g);
    }
    g.rows.push(r);
  }
  return [...out.values()];
};

function NotesList({ file, map }: { file: NotesFile; map: TencentMap | null }) {
  const [kind, setKind] = useState<NoteKind | "all">("all");
  const [q, setQ] = useState("");
  const all = useMemo(() => (Array.isArray(file.rows) ? file.rows : []), [file]);
  const main = useMemo(() => all.filter((r) => !r.mode), [all]);
  const modes = useMemo(() => all.filter((r) => r.mode), [all]);
  const counts = useMemo(() => {
    const c: Partial<Record<NoteKind, number>> = {};
    for (const g of groupRows(main)) c[g.kind] = (c[g.kind] ?? 0) + 1;
    return c;
  }, [main]);
  const big = all.length > COLLAPSE_OVER;

  const query = q.trim().toLowerCase();
  const match = (g: Group) => !query || g.title.toLowerCase().includes(query) || g.name.toLowerCase().includes(query);
  const sections = KIND_ORDER.filter((k) => counts[k] && (kind === "all" || kind === k)).map((k) => ({
    k,
    groups: groupRows(main.filter((r) => r.kind === k)).filter(match),
  }));
  const modeSections = (Object.keys(MODE_LABEL) as NoteMode[])
    .map((m) => ({ m, groups: groupRows(modes.filter((r) => r.mode === m)).filter(match) }))
    .filter((s) => s.groups.length && kind === "all");

  if (all.length === 0) return <p className="py-10 text-center text-sm text-txt-3">В этом патче изменений нет.</p>;

  return (
    <>
      <div data-tray="wrap" className="flex flex-wrap items-center gap-1.5">
        <Chip on={kind === "all"} onClick={() => setKind("all")} label="Все" />
        {KIND_ORDER.filter((k) => counts[k]).map((k) => (
          <Chip key={k} on={kind === k} onClick={() => setKind(k)} label={KIND_LABEL[k]} n={counts[k]} />
        ))}
        {big && (
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Найти чемпа или предмет"
            className="glass-ctl h-8 min-w-0 flex-1 basis-40 rounded-md px-2.5 text-sm text-txt outline-none placeholder:text-txt-3"
          />
        )}
      </div>

      {sections.map(({ k, groups }) =>
        groups.length ? (
          <Section key={k} title={KIND_LABEL[k]} groups={groups} why={file.why} map={map} collapsed={big} />
        ) : null,
      )}
      {modeSections.map(({ m, groups }) => (
        <Section key={m} title={`Режим: ${MODE_LABEL[m]}`} hint="не влияет на обычную игру" groups={groups} why={file.why} map={map} collapsed={big} />
      ))}
      {query && sections.every((s) => !s.groups.length) && !modeSections.length && (
        <p className="py-6 text-center text-sm text-txt-3">Ничего не нашлось.</p>
      )}
    </>
  );
}

function Chip({ on, onClick, label, n }: { on: boolean; onClick: () => void; label: string; n?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("press h-8 shrink-0 rounded-md px-2.5 text-xs font-semibold", on ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
    >
      {label}
      {n !== undefined && <span className="ml-1 opacity-60">{n}</span>}
    </button>
  );
}

function Section({
  title,
  hint,
  groups,
  why,
  map,
  collapsed,
}: {
  title: string;
  hint?: string;
  groups: Group[];
  why?: NotesFile["why"];
  map: TencentMap | null;
  collapsed: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="px-1 pt-1 text-sm font-bold text-txt-2">
        {title} <span className="font-normal text-txt-3">{groups.length}</span>
        {hint && <span className="ml-2 text-xs font-normal text-txt-3">· {hint}</span>}
      </h2>
      <div className="surface flex flex-col divide-y divide-line/60 rounded-xl">
        {groups.map((g) => (
          <GroupBlock key={g.key} g={g} why={why} map={map} startOpen={!collapsed} />
        ))}
      </div>
    </div>
  );
}

function ObjIcon({ g, map }: { g: { kind: NoteKind; id?: string; name: string }; map: TencentMap | null }) {
  if (g.kind === "champion") return <ChampAvatar id={g.name} size={32} />;
  if (!g.id || !map) return null;
  if (g.kind === "item" && map.items[g.id]) return <IdIcon kind="items" id={g.id} map={map} size={32} />;
  if (g.kind === "rune" && map.runes[g.id]) return <IdIcon kind="runes" id={g.id} map={map} size={32} />;
  return null;
}

function GroupBlock({ g, why, map, startOpen }: { g: Group; why?: NotesFile["why"]; map: TencentMap | null; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const nw = useNew();
  // Подразделы (умение / раздел предмета) в порядке появления.
  const parts = useMemo(() => {
    const m = new Map<string, NoteRow[]>();
    for (const r of g.rows) {
      const k = (getLang() === "ru" ? r.partRu || r.part : r.part || r.partRu) || "";
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    return [...m.entries()];
  }, [g.rows]);
  const reasons = useMemo(
    () => [...new Set(g.rows.map((r) => r.why).filter((w): w is number => w !== undefined))].map((i) => why?.[i]).filter(Boolean),
    [g.rows, why],
  );

  return (
    <div className="px-3 py-2.5">
      <button type="button" onClick={() => setOpen((v) => !v)} className={cn("flex w-full items-center gap-2.5 text-left", nw && "-my-1 min-h-11")} aria-expanded={open}>
        <ObjIcon g={g} map={map} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{g.title}</span>
        {nw ? (
          <span className="flex shrink-0 items-center gap-1 text-[13px] text-txt-3">
            {g.rows.length}
            <Chev open={open} />
          </span>
        ) : (
          <span className="shrink-0 text-xs text-txt-3">
            {g.rows.length} {open ? "▴" : "▾"}
          </span>
        )}
      </button>
      {open && (
        <div className="mt-1.5 flex flex-col gap-1.5">
          {parts.map(([part, rows]) => (
            <div key={part}>
              {part && <p className="text-xs font-semibold text-txt-2">{part}</p>}
              <ul className="flex flex-col gap-0.5">
                {rows.map((r, i) => (
                  <Line key={i} r={r} />
                ))}
              </ul>
            </div>
          ))}
          {reasons.map((w, i) => (
            <p key={i} className="border-l-2 border-line pl-2 text-xs italic text-txt-3">
              {loc(w)}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

// Внутри патча: «Объект · раздел» один раз, строки под ним (порядок файла).
const subGroups = (rows: NoteRow[]): [string, NoteRow[]][] => {
  const m = new Map<string, NoteRow[]>();
  for (const r of rows) {
    const ru = getLang() === "ru";
    const part = ru ? r.partRu || r.part : r.part || r.partRu;
    const k = `${(ru && r.nameRu) || r.name}${part ? ` · ${part}` : ""}`;
    m.set(k, [...(m.get(k) ?? []), r]);
  }
  return [...m.entries()];
};

function Line({ r }: { r: NoteRow }) {
  const s = splitLine(r);
  return (
    <li className={cn("text-[13px] leading-snug", r.parent && "ml-3")}>
      {s.label !== undefined ? (
        <>
          <span className="text-txt-2">{s.label}: </span>
          <span className="tnum text-txt-3">{s.before}</span>
          <span className="text-txt-3"> → </span>
          <span className="tnum font-semibold text-txt">{s.after}</span>
        </>
      ) : (
        <span className="text-txt-2">{s.text}</span>
      )}
    </li>
  );
}

// ───────────── История карты ─────────────

function HistoryTab({ current }: { current: string }) {
  // По патчам: сверху кнопки патчей, где карту меняли (последние — кнопками, старые — в «Ранее»),
  // ниже — все изменения карты этого патча, по темам (Барон, драконы, лес…). Фильтр темы — по желанию.
  const [tag, setTag] = useState<NoteTag | "all">("all");
  const [sel, setSel] = useState<string | null>(null);
  const nw = useNew();
  const [all, setAll] = useState(false); // окно «Все патчи»
  const phone = useMediaQuery("(max-width: 599px)");
  const [topics, setTopics] = useState(false); // окно «Темы»
  const mech = useLoad(current ? `mech:${current}` : null, () => loadMechanics(current));
  const rowsAll = Array.isArray(mech.data?.rows) ? mech.data!.rows : [];
  const patchesList = useMemo(() => {
    const m = new Map<string, { patch: string; date?: string; rows: NoteRow[] }>();
    for (const r of rowsAll) {
      if (tag !== "all" && !r.tags?.includes(tag)) continue;
      const k = r.patch ?? "?";
      if (!m.has(k)) m.set(k, { patch: k, date: r.date, rows: [] });
      m.get(k)!.rows.push(r);
    }
    return [...m.values()].reverse(); // новые сверху
  }, [rowsAll, tag]);
  const cur = patchesList.find((p) => p.patch === sel) ?? patchesList[0];
  const counts = useMemo(() => {
    const c: Partial<Record<NoteTag, number>> = {};
    for (const r of rowsAll) for (const t of r.tags ?? []) c[t] = (c[t] ?? 0) + 1;
    return c;
  }, [rowsAll]);
  const byTag = useMemo(() => {
    const m = new Map<string, NoteRow[]>();
    for (const r of cur?.rows ?? []) {
      const t = (tag !== "all" ? tag : r.tags?.[0]) ?? "other";
      m.set(t, [...(m.get(t) ?? []), r]);
    }
    return [...m.entries()].sort((a, b) => TAG_ORDER.indexOf(a[0] as NoteTag) - TAG_ORDER.indexOf(b[0] as NoteTag));
  }, [cur, tag]);

  return (
    <>
      {mech.error && <p className="text-sm text-bad">Не удалось загрузить историю карты.</p>}
      {mech.loading && !mech.data && <p className="py-6 text-center text-sm text-txt-3">Загружаю историю…</p>}
      {mech.data && (
        <>
          <div data-tray="patches" className="flex items-stretch gap-1.5">
            {patchesList.map((p, i) => (
              <button
                key={p.patch}
                type="button"
                onClick={() => setSel(p.patch)}
                className={cn(
                  "press h-11 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1.5 leading-tight sm:flex-none sm:px-3.5",
                  p === cur ? "flex" : i < 3 ? "flex" : i < 5 ? "hidden sm:flex" : i < 8 ? "hidden lg:flex" : "hidden",
                  p === cur ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                )}
              >
                <span className="text-sm font-semibold">{p.patch}</span>
                {p.date && <span className="text-xs opacity-70">{fmtDateISO(p.date)}</span>}
              </button>
            ))}
            {nw && patchesList.length > 3 && (
              <button type="button" onClick={() => setAll(true)} aria-haspopup="dialog" className="press glass-ctl flex shrink-0 items-center justify-center gap-0.5 rounded-lg px-2.5 text-[13px] font-semibold text-txt-2">
                <span className="sm:hidden">Все</span>
                <span className="hidden sm:inline">Все патчи</span>
                <Chev />
              </button>
            )}
            {all && <PickSheet title="Все патчи" list={patchTiles(patchesList)} value={cur?.patch ?? ""} onPick={setSel} onClose={() => setAll(false)} />}
            {!nw && patchesList.length > 3 && (
              <label className="glass-ctl relative flex h-11 shrink-0 items-center rounded-lg px-2.5 text-xs font-semibold text-txt-2">
                <span className="pointer-events-none">Ранее ▾</span>
                <select aria-label="Ранние патчи" value={cur?.patch ?? ""} onChange={(e) => setSel(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
                  {patchesList.map((p) => (
                    <option key={p.patch} value={p.patch}>
                      {p.patch}
                      {p.date ? ` · ${fmtDateISO(p.date)}` : ""} · {p.rows.length}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {/* Новый вид, телефон: 13 тем занимали 5 рядов — теперь один ряд: первые темы и «Темы», остальные в окне плиткой */}
          {nw && phone && (
            <div data-tray="fit" role="group" aria-label="Тема">
              {(["all", ...TAG_ORDER.filter((t) => counts[t])] as (NoteTag | "all")[])
                .filter((t, i) => (tag === "all" || TAG_ORDER.indexOf(tag as NoteTag) < 2 ? i < 3 : t === "all" || t === tag))
                .map((t) => (
                  <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={cn("press text-[13px] font-semibold", tag === t ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}>
                    {t === "all" ? "Всё" : TAG_LABEL[t]} <span className="opacity-60">{t === "all" ? rowsAll.length : counts[t]}</span>
                  </button>
                ))}
              <button type="button" aria-haspopup="dialog" onClick={() => setTopics(true)} className="press glass-ctl flex items-center justify-center gap-0.5 text-[13px] font-semibold text-txt-2">
                Темы
                <Chev />
              </button>
            </div>
          )}
          {topics && (
            <PickSheet
              title="Темы"
              cols="grid-cols-2 sm:grid-cols-3"
              value={tag}
              list={[{ key: "all", label: "Всё", sub: `${rowsAll.length} изменений` }, ...TAG_ORDER.filter((t) => counts[t]).map((t) => ({ key: t, label: TAG_LABEL[t], sub: String(counts[t]) }))]}
              onPick={(k) => setTag(k as NoteTag | "all")}
              onClose={() => setTopics(false)}
            />
          )}
          {!(nw && phone) && <div data-tray="wrap" className="flex flex-wrap gap-1.5">
            <Chip on={tag === "all"} onClick={() => setTag("all")} label="Всё" n={rowsAll.length} />
            {TAG_ORDER.filter((t) => counts[t]).map((t) => (
              <Chip key={t} on={tag === t} onClick={() => setTag(t)} label={TAG_LABEL[t]} n={counts[t] ?? 0} />
            ))}
          </div>}
          {!cur ? (
            <p className="surface rounded-xl py-8 text-center text-sm text-txt-3">Изменений нет.</p>
          ) : (
            <div className="surface flex flex-col divide-y divide-line/60 rounded-xl">
              <p className="px-3 py-2 text-xs font-bold text-txt-2">
                Патч {cur.patch}
                {cur.date && <span className="ml-1.5 font-normal text-txt-3">{fmtDateISO(cur.date)}</span>}
                <span className="ml-1.5 font-normal text-txt-3">· изменений карты: {cur.rows.length}</span>
              </p>
              {byTag.map(([t, rows]) => (
                <div key={t} className="px-3 py-2.5">
                  <p className="caps mb-1 text-txt-3">{TAG_LABEL[t as NoteTag] ?? "Прочее"}</p>
                  {subGroups(rows).map(([head, rs]) => (
                    <div key={head} className="mb-1 last:mb-0">
                      <p className="text-xs font-semibold text-txt-2">{head}</p>
                      <ul className="flex flex-col gap-0.5">
                        {rs.map((r, i) => (
                          <Line key={i} r={r} />
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
