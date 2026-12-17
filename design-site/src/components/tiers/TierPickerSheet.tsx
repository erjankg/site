// min: mx — bottom sheet (mobile) / centered dialog to pick a tier for a tapped champ
import { useEffect } from "react";
import { createPortal } from "react-dom"; // min: ra
import { X } from "lucide-react"; // min: In
import { Button } from "@/components/ui/button"; // min: Z
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { TierBadge } from "@/components/TierBadge"; // min: Qt
import { CHAMPION_BY_ID as championsById } from "@/data/champions"; // min: Se
import { TIERS } from "@/data/tiers"; // min: Ht

export function TierPickerSheet({
  id: e,
  current: a,
  onPick: n,
  onClose: t,
}: {
  id: string;
  current?: string;
  onPick: (tier: string) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const o = (i: KeyboardEvent) => i.key === "Escape" && t();
    document.addEventListener("keydown", o);
    return () => document.removeEventListener("keydown", o);
  }, [t]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={t}>
      <div
        role="dialog"
        aria-label="Выбрать тир"
        onClick={(o) => o.stopPropagation()}
        className="surface pb-safe w-full max-w-md rounded-t-xl border border-line-strong p-4 shadow-pop sm:rounded-xl"
      >
        <div className="flex items-center gap-3">
          <ChampIcon id={e} size={48} />
          <div className="min-w-0 flex-1">
            <div className="font-display text-lg font-bold">{championsById[e]?.ru}</div>
            <div className="text-sm text-txt-3">{a ? `сейчас в ${a}` : "в пуле"}</div>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Закрыть" onClick={t}>
            <X />
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {TIERS.map((o) => (
            <Button key={o} variant={a === o ? "primary" : "secondary"} className="h-12" onClick={() => n(o)}>
              <TierBadge tier={o} size="sm" />
            </Button>
          ))}
        </div>
        {a && (
          <Button variant="ghost" className="mt-2 w-full" onClick={() => n("pool")}>
            Убрать из тир-листа
          </Button>
        )}
      </div>
    </div>,
    document.body,
  );
}
