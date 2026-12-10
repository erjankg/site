// Per-champion ability/guide data objects (one const per champion). Bundle line 1458 → continues past 1460.
// Starts right after useLocalStorageString (Rd): "vy={lean:\"ad\",abilities:[...]...}" = Aatrox,
// then xy = Ahri, Sy = Akali, ... (alphabetical; continues beyond this range).
// DATA: not transcribed — record shape below.

export interface AbilityComponent {
  kind: "damage" | "heal" | (string & {});
  base: number[];
  dmgType?: "phys" | "magic" | "true";
  adRatio?: number[];
  bonusAdRatio?: number[];
  apRatio?: number[];
  flags?: string[]; // e.g. "hpClause", "ratioAssumed", "scalesWithLevel"
}

export interface Ability {
  slot: "passive" | "q" | "w" | "e" | "r";
  key: "P" | "Q" | "W" | "E" | "R";
  nameRu: string;
  nameEn: string;
  maxRank: number;
  cd: number[];
  cost: number[];
  costType: "MP" | "Resource" | null | (string & {});
  cc: Record<string, number[]>; // e.g. { charm: [1.4] }
  effects: Record<string, number[]>; // e.g. msSlow, msBonus, dmgRatio, vampOmni, adBonusFlat, heal
  onHit: boolean;
  components: AbilityComponent[];
  descEn: string;
}

export interface ItemRef {
  en: string;
  ru: string;
}

export interface ChampionDetail {
  lean: "ad" | "ap" | (string & {});
  abilities: Ability[];
  qual: { damage: number; difficult: number; survive: number; utility: number };
  tags: string[]; // RU tags, e.g. "антихил", "жёсткий контроль"
  counters: Record<string, { by: string[]; vs: string[] }>; // lane ("Top"/"Mid"/…) -> champ ids
  countersDate: string; // "YYYY-MM-DD"
  guide: {
    patch: string; // "7.3b"
    date: string;
    role: string; // RU lane label, e.g. "Барон", "Мид"
    builds: {
      title: string;
      items: { starting: ItemRef[]; core: ItemRef[]; boots: ItemRef[]; finalBuild: ItemRef[] };
    }[];
    runes: ItemRef[];
    spells: { combo: string; wr: number; pr: number }[];
    skillOrder: { ability: string; levels: number[] }[];
    matchups: { lane: string; best: { id: string; wr: number }[]; worst: { id: string; wr: number }[] }[];
  };
}

// DATA: Aatrox detail, line 1458. min: vy
export declare const AATROX: ChampionDetail;
// DATA: Ahri detail, line 1458–1459. min: xy
export declare const AHRI: ChampionDetail;
// DATA: Akali detail, starts line 1460, continues beyond range. min: Sy
export declare const AKALI: ChampionDetail;
