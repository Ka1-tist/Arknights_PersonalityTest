/* eslint-disable */
/* 校验与统计：node tools/validate.js
 * 1. 数据合法性（维度 / 题库 / 干员 / 阵营）
 * 2. 维度覆盖度
 * 3. 用真实引擎模拟：理想画像自拟合、随机被试匹配分布、兜底比例 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const files = ['js/dimensions.js', 'data/questions.js', 'data/operators.js', 'js/engine.js'];
const sandbox = { window: {}, console };
sandbox.globalThis = sandbox.window;
vm.createContext(sandbox);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
const D = sandbox.window.RHODES_DATA;
const E = sandbox.window.RHODES;
const DIM_IDS = E.DIM_IDS;

let errors = 0;
const fail = (msg) => { errors++; console.error('  ✗ ' + msg); };

/* ---------- 1. 维度 ---------- */
console.log(`维度：${DIM_IDS.length} 个 → ${DIM_IDS.map((d) => D.dims[d].name).join(' ')}`);
if (DIM_IDS.length !== 12) fail('维度数量应为 12');
for (const g of D.dimGroups) {
  if (g.axes.length !== 2) fail(`分组 ${g.id} 的轴数不是 2`);
  for (const a of g.axes) if (!D.dims[a]) fail(`分组 ${g.id} 引用了未知维度 ${a}`);
}
for (const id of DIM_IDS) {
  const d = D.dims[id];
  if (!D.dims[d.opposite]) fail(`维度 ${id} 的对立维度 ${d.opposite} 不存在`);
  else {
    if (D.dims[d.opposite].opposite !== id) fail(`维度 ${id} 对立关系不对称`);
    if (D.dims[d.opposite].axis !== d.axis) fail(`维度 ${id} 与对立维度不在同一轴`);
  }
  for (const k of ['name', 'en', 'icon', 'desc', 'high', 'low', 'lowLabel']) {
    if (!d[k]) fail(`维度 ${id} 缺少字段 ${k}`);
  }
}

/* ---------- 2. 题库 ---------- */
console.log('\n题库：');
const qText = (q) => (typeof q === 'string' ? q : q && q.t);
for (const id of DIM_IDS) {
  const qs = D.questions[id] || [];
  if (qs.length < D.meta.deepPerDim) fail(`${id} 题量 ${qs.length} 少于完整测评所需 ${D.meta.deepPerDim}`);
  const texts = qs.map(qText);
  if (new Set(texts).size !== texts.length) fail(`${id} 存在重复题目`);
  qs.forEach((q, i) => {
    const t = qText(q);
    if (typeof t !== 'string' || t.trim().length < 6) fail(`${id} 第 ${i + 1} 题文本异常`);
    if (typeof q === 'object') {
      if (q.g && !['*', '男', '女'].includes(q.g)) fail(`${id} 第 ${i + 1} 题性别标签非法：${q.g}`);
      if (q.a && !['all', 'adult'].includes(q.a)) fail(`${id} 第 ${i + 1} 题年龄标签非法：${q.a}`);
      if (q.pol && !['A', 'D'].includes(q.pol)) fail(`${id} 第 ${i + 1} 题极性标签非法：${q.pol}`);
      if (q.theme === undefined) fail(`${id} 第 ${i + 1} 题缺少 theme`);
      if (i < D.meta.basePerDim && (q.g || q.a)) fail(`${id} 第 ${i + 1} 题是基础题，不应带性别/年龄标签`);
    }
  });
  // 同一主题内不允许出现“同极性重复”，否则会抽出意思重复的题
  const byTheme = {};
  qs.forEach((q, i) => {
    const th = q.theme || q.t;
    if (th === 'all') return;
    (byTheme[th] = byTheme[th] || []).push({ i, pol: q.pol || 'A', t: qText(q) });
  });
  for (const [th, list] of Object.entries(byTheme)) {
    const seen = {};
    for (const x of list) {
      if (seen[x.pol]) fail(`${id} 主题 ${th} 出现同极性重复：${x.t}`);
      seen[x.pol] = true;
    }
  }
  const crossPol = Object.entries(byTheme).filter(([, l]) => new Set(l.map((x) => x.pol)).size > 1).length;
  console.log(`  ${D.dims[id].name}(${id}) 共${qs.length} 题 · 进阶 ${qs.length - D.meta.basePerDim} 题 · 主题 ${Object.keys(byTheme).length} 组（互斥 ${crossPol} 组）`);
  const base = qs.filter((_, i) => i < D.meta.basePerDim).length;
  const male = qs.filter((q, i) => i >= D.meta.basePerDim && (!q.g || q.g === '*' || q.g === '男') && q.a !== 'adult').length;
  const female = qs.filter((q, i) => i >= D.meta.basePerDim && (!q.g || q.g === '*' || q.g === '女') && q.a !== 'adult').length;
  const teen = qs.filter((q, i) => i >= D.meta.basePerDim && q.g === '*' && q.a === 'adult').length;
  console.log(`  ${D.dims[id].name}(${id}) 共${qs.length} 题 · 基础${base} · 进阶池 男${male}/女${female}/青年${teen}`);
  if (male < 5 || female < 5) fail(`${id} 可抽取的进阶题不足 5 题（男 ${male} / 女 ${female}）`);
  if (teen < 4) fail(`${id} 青年专属题不足 4 题`);
}
console.log('');
for (const k of Object.keys(D.questions)) if (!D.dims[k]) fail(`题库中存在未知维度 ${k}`);
const allQ = DIM_IDS.flatMap((d) => D.questions[d]).map(qText);
if (new Set(allQ).size !== allQ.length) fail('存在跨维度重复题目');

/* 抽题规则：性别 / 年龄只影响抽到哪几题 */
console.log('\n抽题规则：');
const combos = [
  { mode: 'quick', gender: '男', adult: true },
  { mode: 'quick', gender: '女', adult: false },
  { mode: 'deep', gender: '男', adult: true },
  { mode: 'deep', gender: '女', adult: true },
  { mode: 'deep', gender: '男', adult: false },
  { mode: 'deep', gender: '女', adult: false }
];
const expected = { quick: DIM_IDS.length * D.meta.quickPerDim, deep: DIM_IDS.length * D.meta.deepPerDim };
for (const c of combos) {
  const r = E.buildSelection(c);
  const label = `${c.mode === 'deep' ? '完整' : '快速'} · ${c.gender} · ${c.adult ? '成年' : '未满18'}`;
  if (r.count !== expected[c.mode]) fail(`${label} 题数 ${r.count} ≠ ${expected[c.mode]}`);
  // 校验：基础题全在、没有出现不该出现的标签题
  for (const dim of DIM_IDS) {
    const bank = D.questions[dim];
    r.selection[dim].forEach((i) => {
      const q = bank[i];
      if (i < D.meta.basePerDim) return;
      if (q.g && q.g !== '*' && q.g !== c.gender) fail(`${label} 抽到了其他性别的题：${qText(q)}`);
      // a: 'adult' 表示“仅未满 18 岁可见”，成年者不应抽到
      if (q.a === 'adult' && c.adult === true) fail(`${label} 抽到了仅限未成年的题：${qText(q)}`);
    });
    for (let i = 0; i < D.meta.basePerDim; i++) {
      if (!r.selection[dim].includes(i)) fail(`${label} 缺少基础题 ${dim}#${i + 1}`);
    }
  }
  console.log(`  ✓ ${label}：${r.count} 题`);
}
// 性别确实改变了抽到的题目
const m = E.buildSelection({ mode: 'deep', gender: '男', adult: true });
const f = E.buildSelection({ mode: 'deep', gender: '女', adult: true });
const differs = DIM_IDS.some((d) => m.selection[d].join() !== f.selection[d].join());
console.log(`  男性与女性抽到的进阶题是否不同：${differs ? '是' : '否'}`);
if (!differs) fail('性别没有影响抽题');
const youngAdult = E.buildSelection({ mode: 'deep', gender: '男', adult: false });
const youngOnly = DIM_IDS.every((d) => youngAdult.selection[d].length === E.buildSelection({ mode: 'deep', gender: '男', adult: true }).selection[d].length);
console.log(`  成年 / 未满18 题量相同：${youngOnly ? '是' : '否'}`);
const quickN = DIM_IDS.length * D.meta.quickPerDim;
const deepN = DIM_IDS.length * D.meta.deepPerDim;
console.log(`  合计 ${allQ.length} 题；快速 ${quickN} 题（每维度 ${D.meta.quickPerDim} 题），完整 ${deepN} 题（每维度 ${D.meta.deepPerDim} 题）`);

/* 大规模模拟：同一份试卷里不能出现“同一主题”的两道题（正向/反向题也互斥） */
const SIM = 3000;
let themeDup = 0;
let crossPolPair = 0;
let segTries = 0;
const simStats = {};
for (const c of combos) {
  for (let k = 0; k < SIM; k++) {
    segTries++;
    const r = E.buildSelection(c);
    for (const dim of DIM_IDS) {
      const seen = {};
      for (const i of r.selection[dim]) {
        const q = D.questions[dim][i];
        const th = q.theme || 'all';
        if (th === 'all') continue; // 基础题人人必答，不参与互斥
        if (seen[th] !== undefined) {
          themeDup++;
          if (seen[th] !== (q.pol || 'A')) crossPolPair++;
        }
        seen[th] = q.pol || 'A';
      }
    }
  }
  simStats[c.mode] = (simStats[c.mode] || 0) + SIM;
}
console.log(`  模拟组卷 ${segTries} 次：同主题重复 ${themeDup} 次，正反对撞 ${crossPolPair} 次`);
if (themeDup) fail(`存在同主题重复抽题 ${themeDup} 次`);
if (crossPolPair) fail(`存在互相矛盾的正/反题同时出现 ${crossPolPair} 次`);
// 示例：反向题确实会在正常的随机抽题中出现（说明题库真的用上了）
let polSeen = { A: 0, D: 0 };
for (let k = 0; k < 200; k++) {
  const r = E.buildSelection({ mode: 'deep', gender: '男', adult: true });
  for (const dim of DIM_IDS) r.selection[dim].forEach((i) => { const q = D.questions[dim][i]; if (q.theme !== 'all') polSeen[q.pol || 'A']++; });
}
console.log(`  200 份完整试卷中抽到的进阶题极性：正向 ${polSeen.A} / 反向 ${polSeen.D}`);

/* ---------- 3. 干员 ---------- */
console.log('\n干员：');
const ids = new Set();
const names = new Set();
const byRarity = {};
const CLASSES = ['先锋', '近卫', '重装', '狙击', '术师', '医疗', '辅助', '特种'];
for (const op of D.operators) {
  byRarity[op.rarity] = (byRarity[op.rarity] || 0) + 1;
  const tag = `${op.name}(${op.id})`;
  if (ids.has(op.id)) fail(`重复 id：${op.id}`);
  ids.add(op.id);
  if (names.has(op.name)) fail(`重复名字：${op.name}`);
  names.add(op.name);
  if (![2, 4, 5, 6].includes(op.rarity)) fail(`${tag} 星级 ${op.rarity} 不在 2/4/5/6 范围内`);
  if (op.hidden) fail(`${tag} 仍带有 hidden 占位标记`);
  if (!CLASSES.includes(op.className)) fail(`${tag} 职业异常：${op.className}`);
  if (!D.factions[op.faction]) fail(`${tag} 阵营 ${op.faction} 未在 factions 中定义`);
  for (const [k, val] of Object.entries(op.v)) {
    if (!D.dims[k]) fail(`${tag} 含有无效维度键 "${k}"`);
    if (![1, 2].includes(val)) fail(`${tag} 维度 ${k} 权重应为 1 或 2`);
  }
  if (op.rarity >= 4) {
    if (Object.keys(op.v).length < 3) fail(`${tag} 四星以上至少需要 3 个维度`);
    if (!op.quote || op.quote === '——') fail(`${tag} 缺少语音台词`);
    if (!op.bio || op.bio.length < 12) fail(`${tag} 简介过短`);
    if (!op.type) fail(`${tag} 缺少风格类型`);
    if (!(op.cv > 0)) fail(`${tag} 缺少 cv`);
  }
  if (op.rarity === 2 && !op.role) fail(`${tag} 二星干员需要 role 以用于兜底`);
}
console.log('  ' + Object.entries(byRarity).map(([r, n]) => `${r}★×${n}`).join('  '));
const regular = D.operators.filter((o) => o.rarity >= 4);
const falls = D.operators.filter((o) => o.rarity === 2);
if (falls.length !== 3) fail('兜底机械干员应为 Lancet-2 / Castle-3 / THRM-EX 共 3 位');
for (const r of ['fallback-warm', 'fallback-guard', 'fallback-dynamic']) {
  if (!falls.some((o) => o.role === r)) fail(`缺少兜底角色 ${r}`);
}

/* ---------- 4. 维度覆盖 ---------- */
console.log('\n维度覆盖（四星以上，+2 主属性）：');
for (const id of DIM_IDS) {
  const mains = regular.filter((o) => o.v[id] === 2).map((o) => o.name);
  const secs = regular.filter((o) => o.v[id] === 1).length;
  console.log(`  ${D.dims[id].name}(${id})  主 ${String(mains.length).padStart(2)} / 次 ${String(secs).padStart(2)}   ${mains.slice(0, 7).join('、')}`);
  if (mains.length === 0) fail(`维度 ${id} 没有任何 +2 主属性干员`);
  if (mains.length < 2) console.log(`    提示：维度 ${id} 主属性干员偏少`);
}

/* ---------- 5. 用真实引擎模拟 ---------- */
function answersFromProfile(scores, paper) {
  // scores: {dim: 0..10} 期望分；每题随机扰动，选择最接近的选项
  const ans = {};
  for (const it of paper) {
    const target = scores[it.dim] + (Math.random() - 0.5) * 3;
    let best = D.options[0];
    for (const o of D.options) if (Math.abs(o.score - target) < Math.abs(best.score - target)) best = o;
    ans[it.dim + '#' + it.index] = best.key;
  }
  return ans;
}

// 5a 理想画像自拟合
let selfHit = 0, selfBestSum = 0;
for (const op of regular) {
  const scores = {};
  for (const d of DIM_IDS) scores[d] = op.v[d] === 2 ? 9 : op.v[d] === 1 ? 6.5 : 1;
  const paper = E.buildPaper({ perDim: D.meta.deepPerDim });
  const r = E.analyze(paper, answersFromProfile(scores, paper));
  selfBestSum += r.ms.bestScore;
  if (r.ms.primary.id === op.id) selfHit++;
}
console.log(`\n理想画像（按干员自身档案作答）：自拟合命中 ${selfHit}/${regular.length}，平均匹配度 ${(selfBestSum / regular.length).toFixed(1)}`);

// 5b 随机被试（每维独立随机倾向）
const dist = {};
const buckets = [0, 0, 0, 0, 0]; // <40 / 40-60 / 60-70 / 70-85 / >=85
let fallbackN = 0;
const N = 4000;
const samples = [];
let consistSum = 0;
for (let k = 0; k < N; k++) {
  const scores = {};
  for (const d of DIM_IDS) scores[d] = Math.random() * 10;
  const paper = E.buildPaper({ perDim: D.meta.quickPerDim });
  const r = E.analyze(paper, answersFromProfile(scores, paper));
  samples.push({ profile: scores, r });
  consistSum += r.sc.consistency;
  const s = r.ms.bestScore;
  buckets[s < 40 ? 0 : s < 60 ? 1 : s < 70 ? 2 : s < 85 ? 3 : 4]++;
  if (r.ms.isFallback) fallbackN++;
  else dist[r.ms.primary.name] = (dist[r.ms.primary.name] || 0) + 1;
}
const sorted = Object.entries(dist).sort((a, b) => b[1] - a[1]);
console.log(`随机被试 ${N} 次：兜底 ${fallbackN} 次（${(fallbackN / N * 100).toFixed(1)}%），被匹配到的常规干员 ${sorted.length} 位`);
console.log(`  匹配度分布：<40 ${(buckets[0] / N * 100).toFixed(0)}% | 40-59 ${(buckets[1] / N * 100).toFixed(0)}% | 60-69 ${(buckets[2] / N * 100).toFixed(0)}% | 70-84 ${(buckets[3] / N * 100).toFixed(0)}% | ≥85 ${(buckets[4] / N * 100).toFixed(1)}%`);
console.log(`  平均一致性 ${Math.round(consistSum / N)}`);
console.log('  分布 Top10：' + sorted.slice(0, 10).map(([n, c]) => `${n}×${c}`).join('  '));

// 5b2 “同一类人”：贴近某位干员画像 + 小幅扰动
const selfScores = [];
for (let k = 0; k < 2000; k++) {
  const op = regular[Math.floor(Math.random() * regular.length)];
  const scores = {};
  for (const d of DIM_IDS) {
    const base = op.v[d] === 2 ? 8.5 : op.v[d] === 1 ? 6 : 2;
    scores[d] = Math.max(0, Math.min(10, base + (Math.random() - 0.5) * 4));
  }
  const paper = E.buildPaper({ perDim: D.meta.deepPerDim });
  const r = E.analyze(paper, answersFromProfile(scores, paper));
  selfScores.push(r.ms.bestScore);
}
selfScores.sort((a, b) => a - b);
const q = (p) => selfScores[Math.floor(p * (selfScores.length - 1))];
console.log(`同类被试 2000 次：匹配度 中位 ${q(0.5)}，P10 ${q(0.1)}，P90 ${q(0.9)}`);

// 5c 反义维度作答（自律型被试）：每轴取一端
let axisFallback = 0;
for (let k = 0; k < 1000; k++) {
  const scores = {};
  for (const g of D.dimGroups) {
    const take = Math.random() < 0.5 ? g.axes[0] : g.axes[1];
    for (const a of g.axes) scores[a] = a === take ? 9 : 1.5;
  }
  const paper = E.buildPaper({ perDim: D.meta.quickPerDim });
  const r = E.analyze(paper, answersFromProfile(scores, paper));
  if (r.ms.isFallback) axisFallback++;
}
console.log(`高度极化被试 1000 次：兜底 ${axisFallback} 次（${(axisFallback / 10).toFixed(1)}%）`);

// 5d 随机作答（不认真答题）应大量兜底
let gibberishFallback = 0;
for (let k = 0; k < 1000; k++) {
  const paper = E.buildPaper({ perDim: D.meta.quickPerDim });
  const ans = {};
  const keys = D.options.map((o) => o.key);
  for (const it of paper) ans[it.dim + '#' + it.index] = keys[Math.floor(Math.random() * keys.length)];
  const r = E.analyze(paper, ans);
  if (r.ms.isFallback) gibberishFallback++;
}
console.log(`随机点选 1000 次：兜底 ${gibberishFallback} 次（${(gibberishFallback / 10).toFixed(1)}%）`);

console.log(errors ? `\n✗ 共 ${errors} 个问题` : '\n✓ 全部检查通过');
process.exit(errors ? 1 : 0);
