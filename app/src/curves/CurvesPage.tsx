// «Кривые» (#curves) — только для Эржана (в меню нет, открывается с ?edit=1). Он рисует от руки две кривые на чемпа
// в патче: «Сила» и «Вейв-клир» (минуты 0–25 × баллы 0–100), ИИ драфтера читает их как цифры.
// Рисуешь мышкой/пальцем; провёл по уже нарисованному куску — он перерисовывается. Можно скопировать с прошлого
// патча и положить рядом других чемпов для сравнения.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Copy, Eraser, Plus, Save, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { EntityPickerDialog } from "@/components/EntityPicker";
import { useIndex } from "@/live/hooks";
import { PATCHES } from "@/lib/patchHistory";
import { loadPatches, useLoad } from "@/live/patchLive";
import { PatchRow } from "@/look/parts";
import { emptySet, listDrawn, loadCurves, MINUTES, N, patchCmp, saveCurves, STEP, STORAGE_NOTE, type Curve, type CurveSet, type Kind } from "./curves";
import { loc } from "@/i18n";

const KINDS: { k: Kind; title: string; hint: string }[] = [
  { k: "power", title: "Сила", hint: "насколько чемп силён в эту минуту" },
  { k: "wave", title: "Вейв-клир", hint: "как быстро чистит волну" },
];
// Цвета сравнения: свой — белый, остальные по очереди
const CMP_COLORS = ["rgb(var(--gold))", "rgb(var(--team-blue))", "rgb(var(--team-red))", "rgb(var(--good))"];
const MAX_CMP = 4;

export function CurvesPage() {
  const index = useIndex();
  const champs = index.data?.champions ?? [];
  const byId = useMemo(() => Object.fromEntries(champs.map((c) => [c.heroId, c])), [champs]);
  const nameOf = (id: string) => loc({ ru: byId[id]?.nameRU, en: byId[id]?.nameEN }) || id;

  const [patch, setPatch] = useState(PATCHES[PATCHES.length - 1]);
  const [hero, setHero] = useState<string | null>(null);
  const [saved, setSaved] = useState<CurveSet | null>(null);
  const [cur, setCur] = useState<CurveSet>(emptySet);
  const [drawn, setDrawn] = useState<string[]>([]);
  const [cmp, setCmp] = useState<{ id: string; set: CurveSet }[]>([]);
  const [picker, setPicker] = useState<"hero" | "cmp" | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const dirty = JSON.stringify(cur) !== JSON.stringify(saved ?? emptySet());
  // Патчи — живой список робота (от 7.3 и новее); пока не загрузился — из кода. Открывается на текущем патче игры.
  const live = useLoad("patches", loadPatches).data;
  const patches = useMemo(() => {
    const l = (Array.isArray(live?.notes) ? live!.notes : []).filter((p) => patchCmp(p.patch, PATCHES[0]) >= 0).map((p) => ({ patch: p.patch, date: p.date as string | undefined }));
    return (l.length ? l : PATCHES.map((p) => ({ patch: p, date: undefined }))).reverse(); // новые первыми
  }, [live]);
  const newest = live?.current;
  useEffect(() => {
    if (newest) setPatch(newest);
  }, [newest]);
  const prevPatch = patches[patches.findIndex((p) => p.patch === patch) + 1]?.patch ?? null;

  const refreshDrawn = useCallback(() => listDrawn(patch).then(setDrawn), [patch]);
  useEffect(() => {
    void refreshDrawn();
  }, [refreshDrawn]);

  // Чемп или патч поменялся — грузим его кривые (и кривые сравнения для этого патча)
  useEffect(() => {
    let dead = false;
    if (!hero) return;
    loadCurves(patch, hero).then((s) => {
      if (dead) return;
      setSaved(s);
      setCur(s ?? emptySet());
      setNote(null);
    });
    return () => {
      dead = true;
    };
  }, [patch, hero]);
  useEffect(() => {
    let dead = false;
    Promise.all(cmp.map(async (c) => ({ id: c.id, set: (await loadCurves(patch, c.id)) ?? emptySet() }))).then((x) => !dead && setCmp(x));
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patch]);

  const leave = () => !dirty || confirm("Есть несохранённые изменения. Выйти без сохранения?");
  const save = async () => {
    if (!hero) return;
    setBusy(true);
    try {
      await saveCurves(patch, hero, cur);
      setSaved(cur);
      setNote("Сохранено");
      void refreshDrawn();
    } catch {
      setNote("Не сохранилось — попробуй ещё раз");
    } finally {
      setBusy(false);
    }
  };
  const copyPrev = async () => {
    if (!hero || !prevPatch) return;
    const s = await loadCurves(prevPatch, hero);
    if (!s) return setNote(`В ${prevPatch} у этого чемпа кривых нет`);
    setCur(s);
    setNote(`Скопировано из ${prevPatch} — не забудь сохранить`);
  };

  return (
    <section className="mx-auto flex w-full max-w-[1180px] flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Кривые чемпионов</h1>
          <p className="mt-1.5 text-sm leading-snug text-txt-2">Рисуй от руки: по горизонтали минуты, по вертикали баллы 0–100. ИИ драфтера читает это как цифры. Видишь только ты.</p>
        </div>
      </div>

      {/* Чемп + патч + действия */}
      <div className="surface flex flex-wrap items-center gap-2 rounded-xl p-3">
        <button
          type="button"
          onClick={() => leave() && setPicker("hero")}
          className="press glass-ctl flex h-12 min-w-0 items-center gap-2.5 rounded-md pl-1.5 pr-3"
          title="Выбрать чемпиона"
        >
          {hero ? <ChampAvatar id={byId[hero]?.nameEN ?? ""} size={38} /> : <span className="grid size-[38px] place-items-center rounded-md bg-surface-3 text-txt-3"><Plus className="size-5" /></span>}
          <span className="truncate font-display text-lg font-extrabold">{hero ? nameOf(hero) : "Выбери чемпиона"}</span>
          <ChevronDown className="size-4 shrink-0 text-txt-3" />
        </button>
        <div className="min-w-0 basis-full md:flex-1 md:basis-0">
          <PatchRow list={patches} value={patch} current={newest} title="Все патчи" button="Все" onPick={(p) => p !== patch && leave() && setPatch(p)} />
        </div>
        {hero && prevPatch && (
          <button type="button" onClick={copyPrev} className="press glass-ctl flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-txt-2" title={`Взять кривые этого чемпа из ${prevPatch}`}>
            <Copy className="size-4" />
            Из {prevPatch}
          </button>
        )}
        <button type="button" disabled={!hero || !dirty || busy} onClick={save} className="press flex h-10 items-center gap-1.5 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv disabled:opacity-40">
          <Save className="size-4" />
          {busy ? "Сохраняем…" : "Сохранить"}
        </button>
      </div>

      {/* Сравнение: кто ещё нарисован на полях */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-txt-3">Сравнить с:</span>
        {cmp.map((c, i) => (
          <span key={c.id} className="glass-ctl flex h-9 items-center gap-1.5 rounded-md pl-1 pr-1 text-sm">
            <span className="h-1 w-4 rounded-full" style={{ background: CMP_COLORS[i] }} />
            <ChampAvatar id={byId[c.id]?.nameEN ?? ""} size={24} />
            <span className="font-semibold">{nameOf(c.id)}</span>
            <button type="button" onClick={() => setCmp((x) => x.filter((y) => y.id !== c.id))} aria-label={`Убрать ${nameOf(c.id)}`} className="press grid size-7 place-items-center rounded-sm text-txt-3 hover:text-txt">
              <X className="size-4" />
            </button>
          </span>
        ))}
        {cmp.length < MAX_CMP && (
          <button type="button" onClick={() => setPicker("cmp")} className="press glass-ctl flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-txt-2">
            <Plus className="size-4" />
            Чемпион
          </button>
        )}
        {note && <span className={cn("ml-auto text-sm", note === "Сохранено" ? "text-good" : "text-gold")}>{note}</span>}
        {dirty && !note && <span className="ml-auto text-sm text-gold">Не сохранено</span>}
      </div>

      {hero ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {KINDS.map(({ k, title, hint }) => (
            <Field
              key={k}
              title={title}
              hint={hint}
              value={cur[k]}
              onChange={(v) => {
                setNote(null);
                setCur((s) => ({ ...s, [k]: v }));
              }}
              others={cmp.map((c, i) => ({ curve: c.set[k], color: CMP_COLORS[i], name: nameOf(c.id) }))}
            />
          ))}
        </div>
      ) : (
        <p className="surface rounded-xl px-6 py-14 text-center text-sm text-txt-2">Выбери чемпиона — появятся два поля: «Сила» и «Вейв-клир».</p>
      )}
      <p className="text-xs text-txt-3">{STORAGE_NOTE}</p>

      {picker && (
        <EntityPickerDialog
          kind="champion"
          title={picker === "hero" ? "Чью кривую рисуем?" : "С кем сравнить (только нарисованные в этом патче)"}
          value={picker === "hero" ? hero : null}
          ids={picker === "cmp" ? drawn.filter((d) => d !== hero && !cmp.some((c) => c.id === d)) : undefined}
          onPick={async (id) => {
            setPicker(null);
            if (picker === "hero") setHero(id);
            else setCmp((x) => [...x, { id, set: emptySet() }]);
            if (picker === "cmp") {
              const s = (await loadCurves(patch, id)) ?? emptySet();
              setCmp((x) => x.map((c) => (c.id === id ? { id, set: s } : c)));
            }
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </section>
  );
}

// ── Поле рисования ──
const W = 520;
const H = 260;
const PAD = { l: 34, r: 10, t: 10, b: 26 };
const IW = W - PAD.l - PAD.r;
const IH = H - PAD.t - PAD.b;
const xOf = (i: number) => PAD.l + (i / (N - 1)) * IW;
const yOf = (v: number) => PAD.t + (1 - v / 100) * IH;

function pathOf(c: Curve) {
  let d = "";
  let open = false;
  c.forEach((v, i) => {
    if (v == null) return void (open = false);
    d += `${open ? "L" : "M"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`;
    open = true;
  });
  return d;
}

function Field({ title, hint, value, onChange, others }: { title: string; hint: string; value: Curve; onChange: (v: Curve) => void; others: { curve: Curve; color: string; name: string }[] }) {
  const svg = useRef<SVGSVGElement>(null);
  const last = useRef<{ i: number; v: number } | null>(null);
  const work = useRef<Curve>(value);
  work.current = value;
  const [hover, setHover] = useState<{ m: number; v: number } | null>(null);

  // Точка указателя → (индекс минуты дробный, балл)
  const at = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    const fi = Math.min(N - 1, Math.max(0, ((x - PAD.l) / IW) * (N - 1)));
    const v = Math.min(100, Math.max(0, (1 - (y - PAD.t) / IH) * 100));
    return { fi, v };
  };
  // Проводим линию от прошлой точки до новой — всё под ней перезаписывается (так и «перерисовать кусок»)
  const paint = (fi: number, v: number) => {
    const c = [...work.current];
    const i = Math.round(fi);
    const p = last.current;
    if (p && p.i !== i) {
      const [a, b] = p.i < i ? [p, { i, v }] : [{ i, v }, p];
      for (let k = a.i; k <= b.i; k++) c[k] = Math.round(a.v + ((b.v - a.v) * (k - a.i)) / (b.i - a.i));
    } else c[i] = Math.round(v);
    last.current = { i, v };
    work.current = c;
    onChange(c);
  };

  const ticksX = Array.from({ length: MINUTES / 5 + 1 }, (_, k) => k * 5);
  const ticksY = [0, 25, 50, 75, 100];
  const any = value.some((v) => v != null);
  return (
    <div className="surface flex min-w-0 flex-col gap-2 rounded-xl p-3">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <p className="text-xs text-txt-3">{hint}</p>
        </div>
        <span className="tnum w-28 text-right text-xs text-txt-2">{hover ? `${hover.m} мин · ${hover.v}` : ""}</span>
        <button type="button" disabled={!any} onClick={() => onChange(Array(N).fill(null))} title="Стереть всю кривую" className="press glass-ctl flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold text-txt-2 disabled:opacity-40">
          <Eraser className="size-4" />
          <span className="hidden sm:inline">Очистить</span>
        </button>
      </div>
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full cursor-crosshair touch-none select-none rounded-lg bg-black/25"
        role="img"
        aria-label={`${title}: поле для рисования, минуты 0–${MINUTES}, баллы 0–100`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = null;
          const { fi, v } = at(e);
          paint(fi, v);
        }}
        onPointerMove={(e) => {
          const { fi, v } = at(e);
          setHover({ m: Math.round(fi) * STEP, v: Math.round(v) });
          if (e.buttons & 1 || e.pointerType === "touch") {
            if (last.current) paint(fi, v);
          }
        }}
        onPointerUp={() => (last.current = null)}
        onPointerCancel={() => (last.current = null)}
        onPointerLeave={() => setHover(null)}
      >
        {/* сетка */}
        {ticksY.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={yOf(v)} y2={yOf(v)} stroke="rgb(var(--line-strong))" strokeWidth={v % 50 === 0 ? 1 : 0.5} />
            <text x={PAD.l - 6} y={yOf(v) + 4} textAnchor="end" fontSize="11" fill="rgb(var(--txt-3))">{v}</text>
          </g>
        ))}
        {Array.from({ length: MINUTES + 1 }, (_, m) => (
          <line key={m} x1={xOf(m / STEP)} x2={xOf(m / STEP)} y1={PAD.t} y2={H - PAD.b} stroke="rgb(var(--line-strong))" strokeWidth={m % 5 === 0 ? 1 : 0.35} />
        ))}
        {ticksX.map((m) => (
          <text key={m} x={xOf(m / STEP)} y={H - 8} textAnchor="middle" fontSize="11" fill="rgb(var(--txt-3))">{m}</text>
        ))}
        {/* сравнение */}
        {others.map((o) => (
          <path key={o.name} d={pathOf(o.curve)} fill="none" stroke={o.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
        ))}
        {/* своя кривая */}
        <path d={pathOf(value)} fill="none" stroke="rgb(var(--txt))" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {!any && !others.some((o) => o.curve.some((v) => v != null)) && (
          <text x={PAD.l + IW / 2} y={PAD.t + IH / 2} textAnchor="middle" fontSize="13" fill="rgb(var(--txt-3))">
            Веди мышкой или пальцем
          </text>
        )}
      </svg>
      <div className="flex justify-between px-1 text-xs text-txt-3">
        <span>минуты →</span>
        <span>0–{MINUTES} мин · 0–100 баллов</span>
      </div>
    </div>
  );
}
