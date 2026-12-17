// CC type → RU label. Used by AbilitiesTab (app-1715-1745 imports it as "./ccLabels").
// Source: index.html tool-line 1714 (right before `Yx`, whose head `{magic:"магический"` ends this line;
// Yx itself is recovered in app-1715-1745/src/champion/AbilitiesTab.tsx).
// min: Fx
export const CC_LABELS: Record<string, string> = {
  charm: "очарование",
  stun: "оглушение",
  slow: "замедление",
  root: "обездвиживание",
  knockup: "подброс",
  knockback: "отбрасывание",
  silence: "немота",
  fear: "страх",
  taunt: "насмешка",
  suppress: "подавление",
  pull: "притягивание",
  sleep: "сон",
  polymorph: "превращение",
  blind: "ослепление",
  ground: "приземление",
};
