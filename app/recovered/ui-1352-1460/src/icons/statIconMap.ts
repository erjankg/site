// Stat key -> icon component. min: $u. Bundle line 1354.
// Lucide icons (mapping from span-956-1352/lucide-used.txt): Wu=Sword, Dt=Sparkles, aw=Shield, U2=Hourglass.
import { withStroke2 } from "./SvgBase"; // min: Zt
import {
  AttackSpeedIcon, // ww
  CritDamageIcon, // vw
  CritIcon, // yw
  EnergyIcon, // Rw
  GoldIcon, // Iw
  HealShieldPowerIcon, // fw
  HealthRegenIcon, // Gw
  MagicResistIcon, // bw
  ManaIcon, // xw
  ManaRegenIcon, // Sw
  RangeIcon, // kw
  TenacityIcon, // Pw
} from "./statIcons";
import { variantIcon } from "./statIconVariants"; // min: No
import { Sword as Wu, Sparkles as Dt, Shield as aw, Hourglass as U2 } from "lucide-react";

// min: $u
export const STAT_ICONS = {
  ad: withStroke2(Wu),
  ap: withStroke2(Dt),
  hp: variantIcon("hp"),
  armor: withStroke2(aw),
  mr: MagicResistIcon,
  as: AttackSpeedIcon,
  ah: withStroke2(U2),
  crit: CritIcon,
  critdmg: CritDamageIcon,
  mpen: withStroke2(Dt),
  arpen: withStroke2(Wu),
  hsp: HealShieldPowerIcon,
  mana: ManaIcon,
  ms: variantIcon("ms"),
  ls: variantIcon("ls"),
  omni: variantIcon("omni"),
  tenacity: TenacityIcon,
  hpregen: HealthRegenIcon,
  manaregen: ManaRegenIcon,
  energy: EnergyIcon,
  range: RangeIcon,
  gold: GoldIcon,
} as const;

export type StatIconKey = keyof typeof STAT_ICONS;
