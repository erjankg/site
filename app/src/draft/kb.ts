// Знания о чемпионах и связках, которые не зависят от патча: что умеет, чем опасен, с кем и против кого работает.
// Файл kb.json собирает scripts/build-draft-kb.mjs из docs/draft-research/*.json — руками его не правим.
import type { Lane } from "./rules";

/** Свойства чемпиона, шкала 0–3. */
export type Tag =
  | "front" | "engage" | "peel" | "cc" | "knockup" | "poke" | "burst" | "dps" | "aoe" | "pick"
  | "split" | "mobility" | "heal" | "shield" | "waveclear" | "objective" | "invade";

export type VTag = "tank" | "bruiser" | "diver" | "ganker" | "farmer" | "anti_engage" | "anti_dash" | "unstoppable_engage" | "zone_control" | "disengage" | "follow_up";
export interface ChampKb {
  roles: Lane[];
  dmg: "AP" | "AD" | "mix";
  t: Partial<Record<Tag, number>>;
  /** Сила в начале, середине и конце игры, 0–3. Если Эржан нарисовал кривую — считается из неё (curves.ts). */
  curve: [number, number, number];
  /** Кривые Эржана по минутам 0..20. power — доля своего пика (100 = чемп на максимуме), wave — вейв-клир 0–100 как нарисован. Нет — не нарисованы. */
  power?: number[];
  wave?: number[];
  /** Сложность исполнения, 0–3. */
  skill: number;
  /** Лес: скорость зачистки 0–3 (если играется в лесу). */
  clear?: number;
  /** Сам начинает бой первым (Малфит, Рэлл). Те, кто хорош в уже начатом бою, сюда не входят. */
  init?: 1;
  /** Вход в бой прицельным умением в одну цель (Камилла R, Вай R): неуязвимость (Xayah R, Владимир W) отправляет его в никуда. */
  pointEngage?: 1;
  /** Ульт с любой точки карты (Шен, Твистед Фейт): отвечает на сплит. */
  global?: 1;
  /** Механики из официальных описаний: число умений с замедлением, жёстким контролем, отталкиванием, рывком, % от здоровья, чистым уроном, неуязвимостью, снятием контроля. */
  m?: Partial<Record<"slow" | "hardcc" | "knockback" | "dash" | "pctHp" | "trueDmg" | "untarget" | "cleanse", number>>;
  /** 2 — не держится контролем всю драку (Олаф), 1 — гасит одно умение контроля. */
  ccImmune?: 1 | 2;
  /** Метки из разборов видео (docs/draft-research/video-setups.json): 1 — WR, 0.6 — ПК-лига. */
  v?: Partial<Record<VTag, number>>;
  /** Лес: насколько легко наказать вторжением в начале игры, 0–3. */
  invadeRisk?: number;
  /** Как чемпион выигрывает игру, одной фразой. */
  win?: string;
  winEn?: string;
  /** Убивает танков (урон от здоровья, чистый урон). */
  shred?: boolean;
  /** Антищит ложится в его сборку: easy — без потерь, hard — жертвует уроном, no — не может. */
  shieldBreak?: "easy" | "hard" | "no";
}

export interface Setup {
  champs: string[];
  why: string;
  whyEn?: string;
  /** Чем ломается. */
  by: string[];
  /** Сила связки 1–3. */
  w: number;
}
export interface MatchRule {
  a: string;
  b: string;
  lane: Lane;
  why: string;
  whyEn?: string;
  /** Насколько a лучше b, 1–3. */
  w: number;
}
/** Против кого чемпион работает в драке, независимо от линии: a лучше b. */
export interface Counter {
  a: string;
  b: string;
  why: string;
  whyEn?: string;
  w: number;
}
export interface DraftKb {
  champs: Record<string, ChampKb>;
  setups: Setup[];
  matchups: MatchRule[];
  counters: Counter[];
  /** Доля про-игр, где чемпиона взяли или забанили (0..1), и число игр в выборке. */
  pro: {
    /** Свежие игры (по ним частота) и все игры с 2024 года. */
    games: number;
    total: number;
    presence: Record<string, number>;
    /** На каких линиях чемпиона берут на турнирах (доли). */
    roles: Record<string, Partial<Record<Lane, number>>>;
    /** [a, b, игр вместе, во сколько раз чаще случайного, перевес в п.п.] */
    duos: [string, string, number, number, number][];
    /** [линия, a, b, игр, WR a, перевес a в п.п.] */
    lanes: [Lane, string, string, number, number, number][];
  };
}
