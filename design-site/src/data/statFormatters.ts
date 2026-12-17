// min: vt — item stat key -> { stat icon id, value formatter }
export const STAT_FORMATTERS: Record<string, { stat: string; fmt: (e: number) => string }> = {
  ad: { stat: "ad", fmt: (e) => `+${e}` },
  ap: { stat: "ap", fmt: (e) => `+${e}` },
  hp: { stat: "hp", fmt: (e) => `+${e}` },
  mp: { stat: "mana", fmt: (e) => `+${e}` },
  armor: { stat: "armor", fmt: (e) => `+${e}` },
  mr: { stat: "mr", fmt: (e) => `+${e}` },
  crit: { stat: "crit", fmt: (e) => `+${e}%` },
  critDmg: { stat: "critdmg", fmt: (e) => `+${Math.round(e * 100)}%` },
  as: { stat: "as", fmt: (e) => `+${e}%` },
  ah: { stat: "ah", fmt: (e) => `+${e}` },
  ms: { stat: "ms", fmt: (e) => `+${e}` },
  ls: { stat: "ls", fmt: (e) => `+${e}%` },
  omni: { stat: "omni", fmt: (e) => `+${e}%` },
  hsp: { stat: "hsp", fmt: (e) => `+${e}%` },
  ten: { stat: "tenacity", fmt: (e) => `+${Math.round(e * 100)}%` },
  arPenFlat: { stat: "arpen", fmt: (e) => `+${e}` },
  arPenPct: { stat: "arpen", fmt: (e) => `+${Math.round(e * 100)}%` },
  mrPenFlat: { stat: "mpen", fmt: (e) => `+${e}` },
  mrPenPct: { stat: "mpen", fmt: (e) => `+${Math.round(e * 100)}%` },
};
// NB: "sv" (Gluttonous Greaves) has no formatter -> skipped in UI (`vt[l] && ...`).
