// min: Um — выбор страницы рун: ключевая, основная ветка (по одной в ряду), дополнительная (1 руна)
import { useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { GameIcon } from "@/components/GameIcon"; // min: be
import { RUNE_TREES } from "@/data/runeTrees"; // min: at
import { KEYSTONES, treeRows, type RunePage } from "./runePresets"; // min: X5, U5
import { runesById } from "@/data/catalog";
import { pickShort } from "@/components/DescText";
import { getLang, loc } from "@/i18n";

type Rune = { id: string; en: string; ru: string; tree?: string | null };

export function RunePicker({ value, onChange }: { value: RunePage; onChange: (v: RunePage) => void }) {
  const [info, setInfo] = useState<Rune | null>(null);
  const s = value;

  // min: o (внутренний компонент)
  const RuneBtn = ({ r, on, onClick, big }: { r: Rune; on: boolean; onClick: () => void; big?: boolean }) => (
    <button
      type="button"
      aria-pressed={on}
      title={loc(r)}
      onClick={() => {
        onClick();
        setInfo(r);
      }}
      className={cn(
        "press grid place-items-center rounded-pill transition-[filter,opacity]",
        big ? "size-12" : "size-11",
        on ? "ring-2 ring-txt" : "opacity-45 grayscale",
      )}
    >
      <GameIcon kind="runes" name={r.en} size={big ? 48 : 44} round patch />
    </button>
  );

  // min: i (внутренний компонент)
  const Tree = ({ which }: { which: "primary" | "secondary" }) => {
    const tree = which === "primary" ? s.primary : s.secondary;
    return (
      <div className="flex flex-col gap-3">
        <div
          className="grid grid-cols-4 gap-1"
          role="radiogroup"
          aria-label={which === "primary" ? "Основная ветка" : "Дополнительная ветка"}
        >
          {RUNE_TREES.map((c) => {
            const blocked = which === "secondary" && c.key === s.primary;
            return (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={tree === c.key}
                disabled={blocked}
                title={blocked ? "Нельзя: это основная ветка" : loc(c)}
                onClick={() => {
                  onChange(
                    which === "primary"
                      ? {
                          ...s,
                          primary: c.key,
                          rows: [null, null, null],
                          ...(s.secondary === c.key
                            ? { secondary: RUNE_TREES.find((u) => u.key !== c.key)!.key, extra: null }
                            : {}),
                        }
                      : { ...s, secondary: c.key, extra: null },
                  );
                }}
                className={cn(
                  "press h-9 rounded-sm text-xs font-semibold disabled:opacity-25",
                  tree === c.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                )}
              >
                {loc(c)}
              </button>
            );
          })}
        </div>
        {treeRows(tree).map((row, m) => (
          <div key={m} className="flex justify-center gap-3 border-b border-line pb-3 last:border-0">
            {row.map((u) =>
              which === "primary" ? (
                <RuneBtn
                  key={u.id}
                  r={u}
                  on={s.rows[m] === u.id}
                  onClick={() =>
                    onChange({ ...s, rows: s.rows.map((h, w) => (w === m ? (h === u.id ? null : u.id) : h)) })
                  }
                />
              ) : (
                <RuneBtn
                  key={u.id}
                  r={u}
                  on={s.extra === u.id}
                  onClick={() => onChange({ ...s, extra: s.extra === u.id ? null : u.id })}
                />
              ),
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="caps mb-2 text-txt-3">Ключевая руна</div>
        <div className="grid grid-cols-7 gap-2 sm:flex sm:flex-wrap sm:justify-center">
          {KEYSTONES.map((d) => (
            <RuneBtn
              key={d.id}
              big
              r={d}
              on={s.key === d.id}
              onClick={() => onChange({ ...s, key: s.key === d.id ? null : d.id })}
            />
          ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="caps mb-2 text-txt-3">Основная ветка · по одной в ряду</div>
          <Tree which="primary" />
        </div>
        <div>
          <div className="caps mb-2 text-txt-3">Дополнительная · 1 руна из другой ветки</div>
          <Tree which="secondary" />
        </div>
      </div>
      <div className="glass-inset min-h-[64px] rounded-md p-3 text-sm">
        {info ? (
          <>
            <b>{loc(info)}</b>{" "}
            <span className="text-txt-3">· {loc(RUNE_TREES.find((d) => d.key === info.tree)) || "ключевая"}</span>
            <p className="mt-1 text-txt-3">{pickShort(runesById[info.id]?.short, getLang())}</p>
          </>
        ) : (
          <span className="text-txt-3">
            Нажми руну — описание здесь.
          </span>
        )}
      </div>
    </div>
  );
}
