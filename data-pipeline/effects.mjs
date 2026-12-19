// ───────────────────────────────────────────────────────────────────────────
// ЭФФЕКТЫ: 1) fixFormulas — дочинка формул умений, которые Tencent обрывает;
//          2) parseEffects — числа из пассивок предметов и из рун;
//          3) parseRiot — выражение из патч-нота Riot в тот же вид (для отмотки назад).
// Правило прежнее: слово не опознано ОДНОЗНАЧНО → числа нет, а не догадка.
// ───────────────────────────────────────────────────────────────────────────
const near = (a, b) => Math.abs(a - b) <= Math.max(1.01, Math.abs(b) * 0.03);

// Скобка, которая не величина эффекта, а предел или пояснение: «最低降至50%», «上限为45%»
const NOT_VALUE = /上限|最低降|最多|攻击英雄时|对应\d|每道|可窃取|消耗\d|获得\d+%移动速度和|^\(?（?0%\s*~\s*100%|较低值/;

// Что за «N%»: процент от чего — читаем вокруг скобки
function percentOf(text, c) {
  const i = text.indexOf(c.text);
  const around = i < 0 ? c.text : text.slice(Math.max(0, i - 26), i + c.text.length + 16);
  const m = around.match(/(最大|已损失|当前)生命值/);
  if (m) {
    const self = /(自身|自己|自我)[^，。]{0,8}(最大|已损失|当前)生命值/.test(around);
    return { 最大: 'max', 已损失: 'missing', 当前: 'current' }[m[1]] + (self ? 'Self' : 'Target');
  }
  if (/减速|移动速度降低|降低[^，。]{0,12}移动速度|移速降低/.test(around)) return 'slow';
  if (/移动速度|移速/.test(around)) return 'ms';
  if (/攻击速度/.test(around)) return 'as';
  if (/所受伤害|伤害减免/.test(around)) return 'dr';
  return null;
}

function fixOne(c, text, st, champ) {
  if (NOT_VALUE.test(c.text)) return null;
  // «每100额外+1.5%，每100法术强度+1%», «8%每100法术强度»: проценты за каждые 100 единиц стата
  const per100 = [...c.text.matchAll(/每100(额外|法术强度)(?:提升|\+)([\d.]+)%|([\d.]+)%每100(额外|法术强度)/g)];
  if (per100.length) {
    const { unknown, basePct, ...rest } = c;
    return { ...rest, base: 0, unit: '%', ratios: per100.map((m) => ({ stat: (m[1] || m[4]) === '额外' ? 'bonusHp' : 'ap', pct: +(m[2] || m[3]) })) };
  }
  if (c.shown == null && c.base) { const a = text.match(/可吸收(\d+)伤害/); if (a && +a[1] >= c.base) c.shown = +a[1]; }
  const left = [];
  for (const raw of c.unknown || []) {
    const t = raw.replace(/\s+/g, '').replace(/&Smolder&/, '层数');
    let m;
    const ratio = (stat, pct) => c.ratios.push({ stat, pct: +pct });
    if ((m = t.match(/^([\d.]+)%(?:自身)?额外$/))) ratio('bonusHp', m[1]); // Tencent теряет слово «生命值»
    else if ((m = t.match(/^([\d.]+)%最大$/))) {
      const self = c.shown != null && near(c.shown - (c.base || 0), (st.HP_Base || 0) * m[1] / 100);
      const toTarget = c.shown != null && near(c.shown, c.base || 0);
      if (self || (!toTarget && /护盾/.test(c.text))) ratio('maxHp', m[1]);
      else if (toTarget) ratio('targetMaxHp', m[1]);
      else left.push(raw);
    } else if ((m = t.match(/^额外([\d.]+)%攻击力$/))) ratio('bonusAd', m[1]);
    else if ((m = t.match(/^([\d.]+)%法力加成$/))) ratio('maxMana', m[1]);
    else if ((m = t.match(/^([\d.]+)%损失生命值$/))) ratio('missingHp', m[1]);
    else if ((m = t.match(/^([\d.]+)%\*?(?:星尘|印记|盛宴)?层数$/))) (c.perStack ||= []).push({ v: +m[1], pct: true });
    else if ((m = t.match(/^每层黑雾可提供([\d.]+)$/))) (c.perStack ||= []).push({ v: +m[1] });
    else if ((m = t.match(/^-([\d.]+)$/))) c.base = -m[1];
    else if ((m = t.match(/^([\d.]+)%自身造成的伤害$/))) { c.base = +m[1]; c.unit = '%'; c.of = 'dealt'; }
    else if ((m = t.match(/^([\d.]+)%每100%额外攻击速度$/))) ratio('bonusAsPct', m[1]);
    else if ((m = t.match(/^每1%额外攻击速度提供([\d.]+)%攻击速度$/))) { c.base = c.basePct || 0; delete c.basePct; c.unit = '%'; c.of = 'as'; ratio('bonusAsPct', m[1] * 100); }
    else if ((m = t.match(/^灵魂\*([\d.]+)$/))) (c.perStack ||= []).push({ v: +m[1] });
    else if ((m = t.match(/^([\d.]+)\*随等级成长$/)) || (c.base && (m = t.match(/^([\d.]+)随等级成长$/)))) c.perLevel = { v: +m[1], from: c.shown != null && near(c.shown, c.base) && c.shown === c.base ? 1 : 0 };
    else if ((m = t.match(/^([\d.]+)%?-([\d.]+)(%?)随等级成长$/))) { c.range = [+m[1], +m[2]]; if (m[3]) c.unit = '%'; }
    else if ((m = t.match(/^([\d.]+)随等级成长$/))) { c.base = +m[1]; c.lvl1 = true; }
    else if ((m = t.match(/^([\d.]+)%随等级成长$/))) { c.base = +m[1]; c.unit = '%'; c.lvl1 = true; }
    else left.push(raw);
  }
  if (left.length) c.unknown = left; else delete c.unknown;

  if (c.basePct != null) {
    const p = c.basePct, d = c.shown != null ? c.shown - (c.base || 0) : null;
    if (champ === 'Pyke') { c.ratios.push({ stat: 'armorPen', pct: p }); delete c.basePct; }
    else if (c.base || (d != null && !c.ratios.length)) {
      // «145+45%» — слово после процента потеряно. Число перед скобкой посчитано на 1 уровне без предметов:
      // прибавка 0 → сила умений; прибавка = N% здоровья → своё макс. здоровье; иначе не знаем.
      if (d != null && near(d, (st.HP_Base || 0) * p / 100)) { c.ratios.push({ stat: 'maxHp', pct: p }); delete c.basePct; }
      else if (d != null && c.shown === c.base && (c.dtype === 'magic' || c.dtype === 'true' || c.kind === 'shield' || c.kind === 'value')) { c.ratios.push({ stat: 'ap', pct: p }); delete c.basePct; }
    } else {
      c.base = p; c.unit = '%'; delete c.basePct;
    }
  }
  if (c.unit === '%') {
    // «25%+0.12%额外攻击力» = 25 + 0,12 за единицу; «15%+5%法术强度» = 15 + 0,05 за единицу
    for (const r of c.ratios) if (r.pct < 0.5) r.pct = +(r.pct * 100).toFixed(4);
    const of = percentOf(text, c);
    if (of) c.of = of;
  }
  return c;
}

export function fixFormulas(champ) {
  for (const sp of champ.spells || []) {
    const rows = (sp.formulas || []).map((comps, i) => comps.map((c) => (c.unknown || c.basePct != null || NOT_VALUE.test(c.text || '') ? fixOne(c, sp.textCN?.[i] || '', champ.stats || {}, champ.nameEN) : c)));
    // выкидываем пояснение только целым столбцом, чтобы ранги не разъехались
    const width = Math.max(0, ...rows.map((r) => r.length));
    const drop = new Set(Array.from({ length: width }, (_, j) => j).filter((j) => rows.every((r) => r[j] == null)));
    sp.formulas = rows.map((r, i) => r.map((c, j) => c ?? (drop.has(j) ? null : { ...sp.formulas[i][j], unknown: ['—'] })).filter(Boolean));
    sp.formulas.forEach((comps, i) => critOf(comps, sp.textCN?.[i] || ''));
  }
  return champ;
}

// Урон растёт от крита: × (1 + эфф. × шанс крита × (крит. урон − 1)) — формула Riot из нотов 7.3.
// «该伤害受益于暴击几率和暴击伤害，效能为50%» относится к ближайшему урону ПЕРЕД фразой; про число пуль (Люциан) — не урон.
function critOf(comps, text) {
  const dmg = comps.filter((c) => c.kind === 'damage' && c.text && text.includes(c.text));
  for (const m of text.matchAll(/([^。]*?)受益于暴击几率和暴击伤害率?，效能为(\d+(?:\.\d+)?)%/g)) {
    if (/子弹数量/.test(m[1])) continue;
    const before = dmg.filter((c) => text.indexOf(c.text) < m.index).sort((a, b) => text.indexOf(b.text) - text.indexOf(a.text));
    if (before[0]) before[0].crit = +m[2];
  }
  // Кейтлин R: «…650物理伤害（650+100%额外攻击力），并附加目标20%已损失生命值的物理伤害» — доля недостающего здоровья к тому же урону
  for (const m of text.matchAll(/并附加目标(\d+(?:\.\d+)?)%已损失生命值的/g)) {
    const c = dmg.filter((x) => text.indexOf(x.text) < m.index).sort((a, b) => text.indexOf(b.text) - text.indexOf(a.text))[0];
    if (c && !c.ratios.some((x) => x.stat === 'targetMissingHp')) c.ratios = [...c.ratios, { stat: 'targetMissingHp', pct: +m[1] }];
  }
  // Акшан R: «每次射击都可以获得相当于当前暴击率的30%的伤害加成» — все выстрелы
  const per = text.match(/每次射击都可以获得相当于当前暴击率的(\d+)%的伤害加成/);
  if (per) for (const c of dmg) c.crit = +per[1];
}

// ── пассивки предметов и руны ───────────────────────────────────────────────
const N = '\\d+(?:\\.\\d+)?';
const LVL = '(?:\\s*（(?:随等级成长|基于等级|基于友方等级)）)?';
const STAT = '(?:(?:目标|敌人|自身|自己|你)(?:的)?)?\\s*(?:基础|额外|最大|当前|已损失)?\\s*(?:攻击力|法术强度|生命值|护甲(?!穿透|击碎)|魔法抗性|法力值(?!消耗)|暴击系数)';
const TERM = `(?:${N}%\\s*${STAT}|${N}%?\\s*[-~]\\s*${N}%?${LVL}|${N}%?${LVL})`;
const EXPR = new RegExp(`（?${TERM}(?:\\s*(?:\\+|加上)\\s*${TERM})*）?`, 'g');
const STAT_KEY = [
  [/(目标|敌人).*最大生命值/, 'targetMaxHp'], [/(目标|敌人).*当前生命值|当前生命值/, 'targetCurrentHp'], [/(目标|敌人).*已损失生命值/, 'targetMissingHp'],
  [/已损失生命值/, 'missingHp'], [/额外生命值/, 'bonusHp'], [/基础生命值/, 'baseHp'], [/生命值/, 'maxHp'],
  [/基础攻击力/, 'baseAd'], [/额外攻击力/, 'bonusAd'], [/攻击力/, 'ad'], [/法术强度/, 'ap'],
  [/暴击系数/, 'critPct'],
  [/额外护甲/, 'bonusArmor'], [/护甲/, 'armor'], [/额外魔法抗性/, 'bonusMr'], [/魔法抗性/, 'mr'], [/法力值/, 'maxMana'],
];
const normalize = (t) => String(t || '')
  .replace(/armour_ratio/g, '护甲').replace(/法术强度法术强度/g, '法术强度').replace(/\(/g, '（').replace(/\)/g, '）').replace(/～/g, '~')
  .replace(/(基础|额外|最大|当前)\s+(?=攻击力|护甲|魔法抗性|法术强度|生命值)/g, '$1').replace(/额外法术强度/g, '法术强度')
  .replace(/(\d%\s*(?:符文佩戴者的)?额外)(?=\s*[）+的加，。：]|的?物理|的?魔法(?!抗性)|加成|\s*$)/g, '$1生命值')
  .replace(/(\d%\s*(?:符文佩戴者的|自身)?最大)(?=\s*[）+的，。\/]|的|\s*$)/g, '$1生命值').replace(/已损失(?!生命值)/g, '已损失生命值')
  .replace(/符文佩戴者的/g, '').replace(/目标(\d[\d.]*%)最大生命值/g, '$1目标最大生命值').replace(/敌方英雄们造成(\d[\d.]*%)最大生命值/g, '敌方英雄们造成$1目标最大生命值')
  .replace(/目标当前生命值(\d[\d.]*%)/g, '$1目标当前生命值').replace(/(\d[\d.]*%)敌人最大生命值/g, '$1目标最大生命值')
  .replace(/攻击力攻击力/g, '攻击力').replace(/法力值消耗/g, '法力消耗').replace(/码/g, '')
  .replace(/0~80（每1%暴击率提高0\.8）/, '80%暴击系数').replace(/[+]\s*[\d.]+×[^+，。]+(?=\+)/g, '').replace(/（你已损失生命值的([\d.]+)%）/g, '$1%已损失生命值')
  .replace(/([\d.]+)点/g, '$1').replace(/(额外生命值|额外护甲|额外魔法抗性)加成/g, '$1');
// «近战X/远程Y», «X（远程为Y）», «X（近战）/Y（远程）» → текст для ближнего или дальнего боя
function forRange(t, ranged) {
  const V = `${N}%?(?:\\s*[-~]\\s*${N}%?)?(?:\\+${N}%${STAT})?`;
  return t
    .replace(new RegExp(`近战：?\\s*(${V})(${LVL})\\s*[/|]\\s*远程：?\\s*(${V})`, 'g'), (_, a, l, b) => (ranged ? b : a + l))
    .replace(new RegExp(`近战(${V})[，,]\\s*远程(${V})`, 'g'), (_, a, b) => (ranged ? b : a))
    .replace(new RegExp(`(${V})（近战）\\s*/\\s*(${V})（远程）`, 'g'), (_, a, b) => (ranged ? b : a))
    .replace(new RegExp(`(${V})([^（）\\d，。]{0,12})（近战攻击则为(${N}%)）`, 'g'), (_, a, mid, b) => (ranged ? a : b) + mid)
    .replace(new RegExp(`(${N}%)(目标当前生命值[^（）]{0,10})（近战攻击则为(${N}%)）`, 'g'), (_, a, mid, b) => (ranged ? a : b) + mid)
    .replace(new RegExp(`(${V})([^（）\\d，。]{0,12})（(?:远程|若为远程攻击)[^\\d（）]{0,8}(${V})）`, 'g'), (_, a, mid, b) => (ranged ? b : a) + mid);
}

// Куда отнести число: смотрим сразу после него и сразу перед ним
const DTYPE_OF = { 物理: 'physical', 魔法: 'magic', 真实: 'true', 自适应: 'adaptive' };
const GAIN = [[/^终极技能急速/, 'ultHaste'], [/^(基础)?技能急速/, 'haste'], [/^(额外)?攻击速度|^攻速/, 'as'], [/^(额外|脱战|脱战状态下的)*(移动速度|移速)/, 'ms'],
  [/^(额外)?全能吸血/, 'omni'], [/^韧性/, 'tenacity'], [/^护甲穿透/, 'armorPenPct'], [/^(增加)?法术穿透/, 'magicPenPct'], [/^护甲(和|与)(魔|30)?/, 'resists'], [/^(额外)?护甲/, 'armor'],
  [/^(额外)?(魔法抗性|魔抗)/, 'mr'], [/^(额外)?法术强度/, 'ap'], [/^(额外)?攻击力/, 'ad'], [/^(额外|最大)*生命值/, 'hp'], [/^最大法力值/, 'mana'], [/^暴击率/, 'crit']];
function classify(before, after, expr, last) {
  const a = after.split(/[。；]/)[0].replace(/^[\s）的点]+/, ''), b = before, pct = /%/.test(expr.replace(/%[^+\-~]*(力|强度|值|护甲|抗性)/g, ''));
  let m;
  if (/拥有$|侦查守卫伤害增加$|回复量减少$|攻击速度增加$/.test(b) || /^已造成/.test(a)) return null;
  if (/返还(相当于)?$/.test(b) && /^(总)?法力|^伤害值的法力/.test(a)) return /法力消耗的生命值/.test(a) ? null : { cat: 'manaBack' };
  if (/伤害增加$/.test(b) && !pct) return { cat: 'damage', dtype: null };
  if (/(野怪|小兵|建筑|防御塔)[^，。]{0,8}$/.test(b) || /(远程英雄|最少|在|远程)(造成)?$/.test(b) || /^(上述|该伤害|.{0,6}伤害时|伤害转移|会储存|法力消耗)/.test(a)) return null;
  // «伤害值：60-210», «冷却时间：20-13秒» — род числа назван меткой
  if ((m = b.match(/([^\s：。，]{1,10})[：]\s*$/))) {
    const l = m[1];
    if (/冷却/.test(l)) return { cat: 'cd' };
    if (/伤害/.test(l)) return { cat: 'damage', dtype: DTYPE_OF[l.match(/物理|魔法|真实|自适应/)?.[0]] || 'adaptive' };
    if (/护盾/.test(l)) return { cat: 'shield' };
    if (/治疗|回复/.test(l)) return { cat: 'heal' };
    if (/攻速/.test(l)) return { cat: 'as' };
    if (/移速|移动速度加成/.test(l)) return { cat: 'ms' };
    if (/技能急速/.test(l)) return { cat: 'haste' };
    if (/持续|阈值|金/.test(l)) return null;
  }
  if (!pct && (/^秒\s*冷却|^秒?（随等级成长）?\s*（?冷却/.test(a) || /冷却(时间|秒)?\s*（?$/.test(b)) && !/提升至$/.test(b)) return { cat: 'cd' };
  if (/召唤师技能冷却时间减少$/.test(b)) return { cat: 'sumCd' };
  if (/低于最大生命值的?（?$/.test(b)) return { cat: 'execute' };
  if (/^(秒|层|次|个|名|级|金币|范围|距离|盈能)/.test(a)) return null;
  const max = /(最多|最高|至多|最大)[^，。；\d]{0,6}$/.test(b);
  const R = (x) => (max ? { ...x, max: true } : x);
  // «至多至6%», «最高可增至6%» — потолок предыдущего числа
  if (max && pct && /^([。，；]|$)/.test(a)) return last && last.cat !== 'cd' ? { cat: last.cat, dtype: last.dtype, max: true } : { cat: 'amp', max: true };
  if (/护盾值?，?(最高)?$|数额至多$/.test(b)) return { cat: /数额/.test(b) ? 'heal' : 'shield', ...(max ? { max: true } : {}) };
  if (/(每|第|前|持续|内|低于|高于|达到|至少拥有|超过|上限为)[^，。；秒]{0,4}$/.test(b) && !/(造成|造成的?额外|获得|回复|恢复|提供|增加|提升|提高|返还)(额外)?$/.test(b)) return null;
  if (/吸收\s*$/.test(b)) return R({ cat: 'shield' });
  if (/(降低|减少)(目标)?$/.test(b) && /^%?的?护盾/.test(a)) return { cat: 'shieldDown', pct: true };
  if (/治疗和护盾效果提升$|提供治疗和护盾时获得$/.test(b)) return { cat: 'healPower' };
  if (/(伤害增幅|伤害提高|伤害提升|伤害增加)$/.test(b) || /终极技能的伤害、治疗和护盾提升$/.test(b)) return { cat: 'amp' };
  if (/(减免|降低|减少)$/.test(b) && /^(来自英雄)?的?(普攻)?伤害/.test(a) || /(暴击)?伤害(降低|将?减少)$/.test(b)) return { cat: 'reduce' };
  if (/^(额外|相当于|你的|以上)*(物理|魔法|真实|自适应)?(物理|魔法)?伤害(?!降低|减少|减免|值)/.test(a) || /造成(额外)?的?(物理|魔法|真实|自适应)伤害[（]?\s*$/.test(b)) {
    const tw = a.slice(0, 12).match(/物理|魔法|真实|自适应/) || b.slice(-14).match(/物理|魔法|真实|自适应/);
    if (!tw && /%$/.test(expr)) return R({ cat: 'amp' });
    return R({ cat: 'damage', dtype: tw ? DTYPE_OF[tw[0]] : null });
  }
  if (/^(物理|魔法)?护盾(?!强度|和治疗)/.test(a) || /护盾(值|数值)?(为|，)?[（]?\s*$/.test(b)) return R({ cat: 'shield' });
  if (/^重伤/.test(a)) return { cat: 'wounds' };
  if (/(降低|减速|减少)[^，。]{0,14}$/.test(b) && /^(移动速度|移速)/.test(a) || /移动速度降低\s*$|敌方减速$/.test(b) || /^(减速(?!抗)|移动速度降低)/.test(a)) return { cat: 'slow' };
  if (/(降低|减少)[^，。]{0,8}$/.test(b) && /^攻击速度/.test(a) || /攻击速度降低\s*$/.test(b)) return { cat: 'asDown' };
  if (/削减其$/.test(b) && /^魔法抗性/.test(a)) return { cat: 'mrDown' };
  if (/(治疗|回复|恢复|返还)((?!获得|会让|提供|护盾|增加|提升)[^，。0-9]){0,12}[（]?\s*$/.test(b) && !/^(最大)?法力/.test(a) && !/^.{0,4}(效果|强度|提升)/.test(a)) return R({ cat: 'heal' });
  if (/^(生命值|最大生命值)?[^，。0-9]{0,4}的?治疗(?!提升|护盾|量)/.test(a)) return R({ cat: 'heal' });
  if (/暴击伤害从[\d.]+%提升到$/.test(b)) return { cat: 'critDmg' };
  if (/暴击伤害从$/.test(b)) return null;
  if (/法术强度增加$/.test(b)) return { cat: 'apAmp' };
  for (const [re, cat] of GAIN) if (re.test(a)) return R({ cat });
  // «提升自身20%护甲», «减少其6%护甲»: доля стата, слово уже вошло в выражение
  if ((m = expr.match(/%\s*[^%\d+]*?(攻击力|法术强度|生命值|护甲|魔法抗性)）?$/))) {
    const cat = { 攻击力: 'ad', 法术强度: 'ap', 生命值: 'hp', 护甲: 'armor', 魔法抗性: 'mr' }[m[1]];
    if (/(减少|降低)其$/.test(b) || /^削减/.test(a)) return { cat: cat + 'Down', pct: true, bare: true };
    if (/(提升|提高|获得|提供|增加|和)(自身|你)?$/.test(b)) return R({ cat });
  }
  return null;
}

function parseExpr(s) {
  const out = { base: null, ratios: [] };
  let pct = false;
  for (const term of s.replace(/^（|）$/g, '').split(/\+|加上/)) {
    const t = term.trim();
    let m;
    if ((m = t.match(new RegExp(`^(${N})%\\s*(${STAT})$`)))) {
      const key = STAT_KEY.find(([re]) => re.test(m[2].replace(/\s/g, '')))?.[1];
      if (!key) return null;
      out.ratios.push({ stat: key, pct: +m[1] });
    } else if ((m = t.match(new RegExp(`^(${N})(%?)\\s*(?:[-~]\\s*(${N})(%?))?`)))) {
      if (out.base) return null;
      out.base = [+m[1], +(m[3] ?? m[1])];
      pct = !!(m[2] || m[4]);
    } else return null;
  }
  if (pct) out.unit = '%';
  return out;
}

function effectsOf(text) {
  const out = [];
  // «Имя：» — начало новой пассивки; строки рун вида «伤害值：» именем не считаем
  const NAME = /(^|[。）\s])([^\s，。：（）%\d]{2,9})(?:（(?:主动|被动)）)?：/g;
  const marks = [...text.matchAll(NAME)].filter((m) => !/值$|时间$|加成$|急速$|治疗$|伤害$|回复$|每层$|效果$|近战|远程|降低$/.test(m[2])).map((m) => ({ at: m.index, name: m[2] }));
  for (const m of text.matchAll(EXPR)) {
    const expr = m[0].trim();
    const before = text.slice(Math.max(0, m.index - 24), m.index), after = text.slice(m.index + m[0].length, m.index + m[0].length + 22);
    // «6%攻击速度»: «攻击力/法术强度» могли прилипнуть к процентам — тогда это доля стата, так и считаем
    const k = classify(before.split(/[。；]/).at(-1), after, expr, out.at(-1));
    const p = k && parseExpr(expr);
    if (!p) continue;
    if (k.bare) { p.base = [p.ratios[0].pct, p.ratios[0].pct]; p.ratios = []; }
    if (k.pct || /^\s*[）]?%/.test(after)) p.unit = '%';
    delete k.pct; delete k.bare;
    const idx = marks.filter((x) => x.at <= m.index).length - 1;
    out.push({ p: idx, ...k, base: p.base || [0, 0], ...(p.unit ? { unit: '%' } : {}), ratios: p.ratios });
  }
  return { names: marks.map((x) => x.name), list: out };
}

// Постоянная прибавка к стату: «增加相当于2%最大法力值的攻击力», «获得相当于你2.5%额外生命值的攻击力»
function gainsOf(text) {
  const out = [];
  for (const m of text.matchAll(new RegExp(`(?:增加|获得)(?:相当于)(?:你|自身)?(${N})%(基础攻击力|额外生命值|最大法力值)的(额外攻击力|攻击力|法术强度|额外生命值)`, 'g'))) {
    out.push({ to: { 额外攻击力: 'ad', 攻击力: 'ad', 法术强度: 'ap', 额外生命值: 'hp' }[m[3]], stat: { 基础攻击力: 'baseAd', 额外生命值: 'bonusHp', 最大法力值: 'maxMana' }[m[2]], pct: +m[1] });
  }
  const crit = text.match(/暴击伤害从([\d.]+)%提升到([\d.]+)%/);
  if (crit) out.push({ to: 'critDmg', flat: +(crit[2] - crit[1]).toFixed(2) });
  const amp = text.match(/法术强度增加([\d.]+)%/);
  if (amp) out.push({ to: 'apAmp', flat: +amp[1] });
  const pen = text.match(/护甲穿透[：+]?\+?(\d+)护甲穿透|\+(\d+)护甲穿透/);
  if (pen) out.push({ to: 'armorPen', flat: +(pen[1] || pen[2]) });
  return out;
}

// Tencent не написал, процент от чего (сверено с описанием в игре)
const OVERRIDE = { 572111001: [[/额外魔法伤害：([\d.]+)%/, '额外魔法伤害：$1%自身最大生命值'], [/回复：([\d.]+)%/, '回复：$1%自身最大生命值']] };

// Текст Tencent (без блока статов) → { names, m: [...], r: [...] | нет, gains }
export function parseEffects(textCN, id) {
  let t = normalize(textCN);
  for (const [re, to] of OVERRIDE[id] || []) t = t.replace(re, to);
  const m = effectsOf(forRange(t, false)), r = effectsOf(forRange(t, true));
  const gains = gainsOf(t);
  return { names: m.names, m: m.list, ...(JSON.stringify(m.list) !== JSON.stringify(r.list) ? { r: r.list } : {}), ...(gains.length ? { gains } : {}) };
}
export const passiveText = (textCN) => String(textCN || '').split(/\n\s*\n/).slice(1).join(' ').replace(/\s+/g, ' ');

// ── выражение Riot: «50 ~ 150 (Based on level) + 14% Max Health» ─────────────
const EN_STAT = [
  [/target.*(max|maximum) health/i, 'targetMaxHp'], [/current health/i, 'targetCurrentHp'], [/missing health/i, 'missingHp'],
  [/bonus health/i, 'bonusHp'], [/health/i, 'maxHp'], [/base (attack damage|ad)\b/i, 'baseAd'], [/bonus (attack damage|ad)\b/i, 'bonusAd'], [/attack damage|\bad\b/i, 'ad'],
  [/ability power|\bap\b/i, 'ap'], [/bonus armor/i, 'bonusArmor'], [/armor/i, 'armor'], [/bonus magic resist/i, 'bonusMr'], [/magic resist/i, 'mr'], [/mana/i, 'maxMana'],
];
export function parseRiot(text) {
  const s = String(text || '').replace(/[–—]/g, '-').replace(/\((?:based on|scales? with)[^)]*\)/gi, '').replace(/[×*]/g, ' ').replace(/(\d)\s*s(ec(onds)?)?\b\.?/gi, '$1').trim();
  const out = { base: null, ratios: [], unit: null };
  for (const term of s.split('+')) {
    const m = term.trim().match(/^(\d+(?:\.\d+)?)\s*(%?)\s*(?:[-~]\s*(\d+(?:\.\d+)?)\s*(%?))?\s*(?:of\s+)?(.*)$/i);
    if (!m) return null;
    const word = m[5].replace(/[().]/g, '').trim(), pct = !!(m[2] || m[4]);
    const stat = word && EN_STAT.find(([re]) => re.test(word))?.[1];
    if (stat && pct && !m[3]) out.ratios.push({ stat, pct: +m[1] });
    else if (!out.base && (!word || stat)) { out.base = [+m[1], +(m[3] ?? m[1])]; if (pct) out.unit = '%'; }
    else return null;
  }
  return out.base || out.ratios.length ? out : null;
}
