/* Турнирный драфт (как в LoL/WR-киберспорте): 20 шагов, по 5 банов и 5 пиков на команду.
   Баны 1 → Пики 1 → Баны 2 → Пики 2. Поменять порядок = поменять этот массив. */

export type Team = "blue" | "red";
export type Action = "ban" | "pick";

export interface Step {
  team: Team;
  action: Action;
  /** индекс слота внутри команды: бан 0..4 или пик 0..4 */
  slot: number;
  phase: string;
}

const order: [Team, Action, string][] = [
  ["blue", "ban", "Баны 1"], ["red", "ban", "Баны 1"], ["blue", "ban", "Баны 1"],
  ["red", "ban", "Баны 1"], ["blue", "ban", "Баны 1"], ["red", "ban", "Баны 1"],
  ["blue", "pick", "Пики 1"], ["red", "pick", "Пики 1"], ["red", "pick", "Пики 1"],
  ["blue", "pick", "Пики 1"], ["blue", "pick", "Пики 1"], ["red", "pick", "Пики 1"],
  ["red", "ban", "Баны 2"], ["blue", "ban", "Баны 2"], ["red", "ban", "Баны 2"], ["blue", "ban", "Баны 2"],
  ["red", "pick", "Пики 2"], ["blue", "pick", "Пики 2"], ["blue", "pick", "Пики 2"], ["red", "pick", "Пики 2"],
];

const seen: Record<string, number> = {};
export const SEQUENCE: Step[] = order.map(([team, action, phase]) => {
  const k = team + action;
  const slot = seen[k] ?? 0;
  seen[k] = slot + 1;
  return { team, action, slot, phase };
});

export const TOTAL_STEPS = SEQUENCE.length; // 20
export const SLOTS_PER_TEAM = 5;

export const slotKey = (team: Team, action: Action, slot: number) => `${team}:${action}:${slot}`;

export const TEAM_LABEL: Record<Team, string> = { blue: "Синие", red: "Красные" };
export const TEAM_LABEL_UPPER: Record<Team, string> = { blue: "СИНИЕ", red: "КРАСНЫЕ" };
export const ACTION_VERB: Record<Action, string> = { ban: "банят", pick: "пикают" };
