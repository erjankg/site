// Общие кусочки «Профиля» и «Пользователей»: подписи рангов/ролей, значки, соцсети.
import { Instagram, Send, Twitch, Youtube, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { RoleIcon } from "@/components/RoleIcon";
import { t } from "@/i18n";
import { NETS, RANKS, type MainRole, type Net, type Rank } from "@/lobby/profile";

export const DEMO = import.meta.env.VITE_LOCAL_IMG === "1";

export const ROLE_KEYS: MainRole[] = ["top", "jungle", "mid", "adc", "support"];
export const roleRu = (r: MainRole) => t("role." + r);

export const RANK_RU: Record<Rank, string> = {
  iron: "Железо",
  bronze: "Бронза",
  silver: "Серебро",
  gold: "Золото",
  platinum: "Платина",
  emerald: "Изумруд",
  diamond: "Алмаз",
  master: "Мастер",
  grandmaster: "Грандмастер",
  challenger: "Претендент",
  sovereign: "Суверен",
};
// Эмблемы есть только у старших рангов — у остальных только подпись
const RANK_IMG: Partial<Record<Rank, string>> = {
  diamond: "Diamond",
  master: "Master",
  grandmaster: "Grandmaster",
  challenger: "Challenger",
  sovereign: "Sovereign",
};
export const RANK_LIST = RANKS;

export function RankMark({ rank, size = 18, className }: { rank: Rank; size?: number; className?: string }) {
  const img = RANK_IMG[rank];
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {img && <img src={`./icons/ranks/${img}.webp`} alt="" aria-hidden="true" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 object-contain" />}
      <span>{RANK_RU[rank]}</span>
    </span>
  );
}

export function RoleMark({ role, className }: { role: MainRole; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <RoleIcon role={role} className="size-4 shrink-0" />
      <span>{roleRu(role)}</span>
    </span>
  );
}

export const SOCIAL: Record<Net, { label: string; icon: LucideIcon; hint: string }> = {
  youtube: { label: "YouTube", icon: Youtube, hint: "@канал или ссылка" },
  twitch: { label: "Twitch", icon: Twitch, hint: "ник или ссылка" },
  telegram: { label: "Telegram", icon: Send, hint: "@ник или ссылка" },
  instagram: { label: "Instagram", icon: Instagram, hint: "ник или ссылка" },
};
export const NET_LIST = NETS;

// Кнопка-фишка: выбранная — белая, остальные — стекло (правило сайта)
export function Chip({ on, onClick, children, title, className }: { on: boolean; onClick: () => void; children: React.ReactNode; title?: string; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      title={title}
      className={cn("press flex h-10 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-semibold", on ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2 hover:text-txt", className)}
    >
      {children}
    </button>
  );
}

export function DemoTag() {
  return DEMO ? <span className="shrink-0 rounded-md bg-gold/15 px-2 py-1 text-[11px] font-bold text-gold">демо — без сервера</span> : null;
}
