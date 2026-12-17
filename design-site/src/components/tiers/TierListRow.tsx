// min: dx — "Со сборкой" (list) view row of the meta tier list
import { cn } from "@/lib/utils"; // min: E
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { WinRateValue as WinRate } from "@/components/WinRateValue"; // min: Lt
import { GameIcon } from "@/components/GameIcon"; // min: be
import { championDetails } from "@/data/championDetails"; // min: g5
import { LOW_SAMPLE_PR as LOW_PICK_RATE } from "@/data/winrates"; // min: yr
import { TierDeltaBadge } from "./TierDeltaBadge"; // min: Ed

// min: ox
const SPELL_RU: Record<string, string> = {
  flash: "Скачок",
  ignite: "Воспламенение",
  smite: "Кара",
  teleport: "Телепорт",
  heal: "Исцеление",
  exhaust: "Изнурение",
  barrier: "Барьер",
  cleanse: "Очищение",
  ghost: "Призрак",
};

export function TierListRow({
  r: e,
  sel: a,
  onSel: n,
}: {
  r: { id: string; ru: string; wr: number; pr: number; tier: string; prevTier?: string | null };
  sel: boolean;
  onSel: () => void;
}) {
  const t = championDetails[e.id]?.guide;
  const s = [
    ...(t?.builds?.[0]?.items?.core ?? []).slice(0, 3),
    ...(t?.builds?.[0]?.items?.boots ?? []).slice(0, 1),
  ];
  const o = t?.runes?.[0];
  const spells = (t?.spells?.[0]?.combo ?? "")
    .split("+")
    .map((A) => A.trim())
    .filter(Boolean);

  return (
    <button
      type="button"
      aria-pressed={a}
      onClick={n}
      className={cn(
        "press flex min-w-0 items-center gap-2 rounded-md border-t border-line py-1.5 text-left first:border-t-0 first:pt-0",
        e.pr < LOW_PICK_RATE && !a && "opacity-40",
        a && "bg-[rgb(255_255_255/0.08)]",
      )}
    >
      <ChampIcon id={e.id} size={40} />
      <span className="w-[72px] min-w-0 shrink-0 sm:w-28">
        <span className="block truncate text-sm font-semibold">{e.ru}</span>
        <span className="flex items-center gap-1">
          <WinRate value={e.wr} className="text-[11px]" />
          <TierDeltaBadge r={e} />
        </span>
      </span>
      {t ? (
        <span className="flex min-w-0 flex-1 items-center justify-end gap-1">
          {o && (
            <span title={o.ru ?? o.en}>
              <GameIcon kind="runes" name={o.en} size={28} round />
            </span>
          )}
          {s.map((A, g) => (
            <span key={A.en + g} title={A.ru ?? A.en}>
              <GameIcon kind="items" name={A.en} size={28} />
            </span>
          ))}
          <span className="hidden gap-0.5 text-[10px] text-txt-3 sm:flex sm:flex-col">
            {spells.map((A) => (
              <span key={A}>{SPELL_RU[A] ?? A}</span>
            ))}
          </span>
        </span>
      ) : (
        <span className="flex-1 text-right text-xs text-txt-3">сборки нет</span>
      )}
    </button>
  );
}
