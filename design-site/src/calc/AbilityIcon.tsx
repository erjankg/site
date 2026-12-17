// min: U9 — иконка умения (img; при ошибке/для АА/руны — плашка с буквой или иконкой)
import { useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { resolveImg } from "@/lib/resolveImg";
import { Swords as SwordsIcon, Sparkles as SparkIcon } from "lucide-react"; // min: Ka, Dt
import { ABILITY_ICONS } from "@/data/abilityIcons"; // min: Bg

export function AbilityIcon({ champ, k }: { champ: string; k: string }) {
  const [failed, setFailed] = useState(false);
  const slot = k === "P" ? "passive" : k.toLowerCase();
  const key = `${champ}_${slot}`;
  const src = ABILITY_ICONS[key] ?? `./icons/abilities/${key}.png`;
  return k === "AA" || k === "KS" || failed ? (
    <span
      className={cn(
        "grid size-10 place-items-center rounded-md font-display font-bold",
        k === "R" ? "bg-gold/20 text-gold" : "glass-ctl",
      )}
    >
      {k === "AA" ? <SwordsIcon className="size-4" /> : k === "KS" ? <SparkIcon className="size-4" /> : k}
    </span>
  ) : (
    <img
      src={resolveImg(src)}
      alt=""
      width={40}
      height={40}
      onError={() => setFailed(true)}
      className="size-10 rounded-md border border-line object-cover"
    />
  );
}
