// Макет вкладки «Сравнение» (ДЕМО), 2 режима по спеке Claude Code:
//  А) Чемпион vs он же — тот же чемп в патче A и патче B, предметы ОДИНАКОВЫЕ (разница от изменений чемпа).
//  Б) Предмет vs он же — тот же чемп и патч, предмет «до бафа» / «после» (можно добавить ещё предметы, одинаковые обоим).
// Внизу — табло: каждая цифра слева/справа + разница. Зелёный = лучше, красный = хуже, серый = без изменений.
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SectionHeader as PageHeader } from "@/components/SectionHeader";
import { DemoBanner } from "@/components/DemoBanner";
import { PATCHES, GAREN_BY_PATCH, ITEM_BEFORE_AFTER, DEMO_ITEMS } from "@/demo/patchDemo";

type Mode = "champ" | "item";

export function CompareMockPage() {
  const [mode, setMode] = useState<Mode>("champ");
  const [pa, setPa] = useState("7.2");
  const [pb, setPb] = useState("7.3");
  const [items, setItems] = useState<string[]>([DEMO_ITEMS[0]]);

  const left = mode === "champ" ? GAREN_BY_PATCH[pa] : ITEM_BEFORE_AFTER.before;
  const right = mode === "champ" ? GAREN_BY_PATCH[pb] : ITEM_BEFORE_AFTER.after;
  const keys = Object.keys(right);
  const leftLabel = mode === "champ" ? `Гарен · патч ${pa}` : `${ITEM_BEFORE_AFTER.item} · до бафа`;
  const rightLabel = mode === "champ" ? `Гарен · патч ${pb}` : `${ITEM_BEFORE_AFTER.item} · после`;

  return (
    <section className="mx-auto flex w-full max-w-[860px] flex-col gap-3">
      <PageHeader title="Сравнение" subtitle="Сравнить одного чемпа в двух патчах, либо предмет до и после изменения. Разница считается на одинаковой базе." />
      <DemoBanner />

      {/* Режим */}
      <div className="flex gap-1.5">
        {(
          [
            { k: "champ", l: "Чемпион vs он же" },
            { k: "item", l: "Предмет: до / после" },
          ] as { k: Mode; l: string }[]
        ).map((m) => (
          <button
            key={m.k}
            type="button"
            onClick={() => setMode(m.k)}
            className={cn("press h-9 flex-1 rounded-md px-3 text-sm font-semibold", mode === m.k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            {m.l}
          </button>
        ))}
      </div>

      {mode === "champ" ? (
        <div className="grid grid-cols-2 gap-3">
          <PatchPick label="Патч A" value={pa} onChange={setPa} />
          <PatchPick label="Патч B" value={pb} onChange={setPb} />
          <p className="col-span-2 text-xs text-txt-3">Предметы у обоих одинаковые — разница только из-за изменений самого чемпа.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-txt-3">Два одинаковых Гарена (патч {ITEM_BEFORE_AFTER.patch}): у обоих {ITEM_BEFORE_AFTER.item}, но слева «до бафа», справа «после». Остальные предметы одинаковые у обоих.</p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ITEMS.map((it) => {
              const on = items.includes(it);
              return (
                <button
                  key={it}
                  type="button"
                  onClick={() => setItems((v) => (on ? v.filter((x) => x !== it) : [...v, it]))}
                  className={cn("press h-8 rounded-md px-2.5 text-xs font-medium", on ? "bg-txt/15 text-txt ring-1 ring-txt" : "glass-ctl text-txt-2")}
                >
                  {on ? "✓ " : "+ "}
                  {it}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Табло */}
      <div className="surface overflow-hidden rounded-xl">
        <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_4rem] items-center gap-1 border-b border-line px-3 py-2 text-[11px] font-semibold text-txt-3">
          <span>Показатель</span>
          <span className="truncate text-right" title={leftLabel}>{leftLabel.split(" · ")[1] ?? "A"}</span>
          <span className="truncate text-right" title={rightLabel}>{rightLabel.split(" · ")[1] ?? "B"}</span>
          <span className="text-right">Δ</span>
        </div>
        {keys.map((k) => {
          const l = left[k] ?? 0;
          const r = right[k] ?? 0;
          const d = r - l;
          const cls = d > 0 ? "text-good" : d < 0 ? "text-bad" : "text-txt-3";
          return (
            <div key={k} className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_4rem] items-center gap-1 border-b border-line/40 px-3 py-1.5 text-sm">
              <span className="truncate text-txt-2">{k}</span>
              <span className="tnum text-right">{l}</span>
              <span className="tnum text-right font-semibold">{r}</span>
              <span className={cn("tnum text-right text-xs font-bold", cls)}>{d > 0 ? `+${d}` : d < 0 ? d : "—"}</span>
            </div>
          );
        })}
      </div>
      <p className="px-1 text-[11px] text-txt-3">Зелёный — стало лучше, красный — хуже, серый — без изменений. Реальные числа и формулы урона подключит Claude Code (модуль-счётчик).</p>
    </section>
  );
}

function PatchPick({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="glass-ctl flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm">
      <span className="text-txt-3">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent font-semibold text-txt outline-none">
        {PATCHES.map((p) => (
          <option key={p.id} value={p.id} className="bg-pop text-txt">
            {p.id}
          </option>
        ))}
      </select>
    </label>
  );
}
