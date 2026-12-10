// min: lx — compact first-rune + 3 core items, shown in the meta tier "selected champ" bar
import { GameIcon } from "@/components/GameIcon"; // min: be
import { championDetails } from "@/data/championDetails"; // min: g5 (= fc, map {Aatrox: vy, ...} defined at line ~1628)

export function BuildPreview({ id: e }: { id: string }) {
  const guide = championDetails[e]?.guide;
  const core = (guide?.builds?.[0]?.items?.core ?? []).slice(0, 3);
  const rune = guide?.runes?.[0];
  return guide ? (
    <span className="flex shrink-0 items-center gap-0.5">
      {rune && <GameIcon kind="runes" name={rune.en} size={28} round />}
      {core.map((p, c) => (
        <GameIcon key={p.en + c} kind="items" name={p.en} size={28} />
      ))}
    </span>
  ) : null;
}
