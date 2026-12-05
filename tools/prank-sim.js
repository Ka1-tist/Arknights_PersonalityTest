/* 隐藏机制离线模拟：node tools/prank-sim.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const sb = { window: {}, console };
vm.createContext(sb);
for (const f of ['js/dimensions.js', 'data/questions.js', 'data/operators.js', 'js/engine.js', 'js/compose.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sb, { filename: f });
}
const D = sb.window.RHODES_DATA, E = sb.window.RHODES, C = sb.window.RHODES.Compose;

/* 与 page-test.js 中 findOppositeQuestion 相同的查找逻辑 */
function findOpposite(it) {
  const src = D.questions[it.dim][it.index];
  const theme = src.theme || 'all';
  const want = (src.pol || 'A') === 'A' ? 'D' : 'A';
  const scan = (dim) => (D.questions[dim] || []).map((q, i) => ({ dim, i, q })).find((x) => (x.q.theme || 'all') !== 'all' && x.q.theme === theme && (x.q.pol || 'A') === want);
  const oppDim = D.dims[it.dim].opposite;
  return scan(it.dim) || scan(oppDim) || (D.questions[oppDim] || []).map((q, i) => ({ dim: oppDim, i, q })).find((x) => (x.q.pol || 'A') === 'A') || null;
}

let fail = 0;
const ok = (name, cond, extra) => { console.log(`${cond ? '  ✓' : '  ✗'} ${name}${extra ? '  ' + extra : ''}`); if (!cond) fail++; };

/* 1. 随机组卷后，最近 5 题里总能找到至少一道“矛盾题”（近似全选时逐题抽查） */
let noOpp = 0, trials = 0;
for (let k = 0; k < 30; k++) {
  const built = E.buildSelection({ mode: k % 2 ? 'quick' : 'deep', gender: k % 3 ? '男' : '女', adult: k % 4 !== 0 });
  const items = E.buildPaper({ plan: built.selection, depth: k % 2 ? 'quick' : 'deep' });
  for (let i = 0; i + 5 < items.length; i += 13) {
    trials++;
    if (!items.slice(i, i + 5).some((it) => findOpposite(it))) noOpp++;
  }
}
ok('最近 5 题中总能找到矛盾题', noOpp === 0, `${trials} 次抽查，${noOpp} 次找不到`);

/* 2. 模拟：从某题开始全部选同一选项，陷阱题触发且判为乱选 */
for (const letter of ['A', 'B', 'C', 'D']) {
  for (const mode of ['quick', 'deep']) {
    const built = E.buildSelection({ mode, gender: '男', adult: true });
    const items = E.buildPaper({ plan: built.selection, depth: mode });
    const answers = {};
    let trap = null;
    for (let i = 0; i < items.length; i++) {
      if (!trap && i > 0) {
        const answered = Object.keys(answers).length;
        const letters = items.map((it) => answers[it.dim + '#' + it.index]).filter(Boolean);
        if (answered >= 2 && answered / items.length >= 0.5 && letters.every((x) => x === letters[0])) {
          for (const it of items.slice(Math.max(0, i - 5), i)) {
            const opp = findOpposite(it);
            if (opp) { trap = { slot: i, letter: letters[0], index: opp.i }; items[i] = { dim: opp.dim, index: opp.i, text: opp.q.t }; break; }
          }
        }
      }
      answers[items[i].dim + '#' + items[i].index] = letter;
    }
    const an = E.analyze(items, answers);
    const isMachine = an.ms.primary.rarity === 2;
    const comment = C.operatorComment(an)[0];
    if (mode === 'quick' && letter === 'A') {
      ok(`全选 ${letter}（${mode}）触发陷阱并判为乱选`, !!trap && an.ms.pranked && isMachine && comment === '你其实是在乱选对吧？', `${trap ? '第 ' + (trap.slot + 1) + ' 题' : '未触发'} / ${an.ms.primary.name} / 「${comment}」`);
    } else {
      ok(`全选 ${letter}（${mode}）`, an.ms.pranked === true && isMachine === true, `${an.ms.primary.name}`);
    }
  }
}

/* 3. 陷阱题改选别的选项 → 不判为乱选 */
{
  const built = E.buildSelection({ mode: 'quick', gender: '男', adult: true });
  const items = E.buildPaper({ plan: built.selection, depth: 'quick' });
  const answers = {};
  for (let i = 0; i < items.length; i++) answers[items[i].dim + '#' + items[i].index] = i === 40 ? 'C' : 'A';
  const an = E.analyze(items, answers);
  ok('中间换了选项 → 不触发乱选', an.ms.pranked === false && an.ms.primary.rarity >= 4, an.ms.primary.name);
}

/* 4. 认真作答（随机但多样）不触发 */
{
  let counted = 0;
  for (let k = 0; k < 200; k++) {
    const built = E.buildSelection({ mode: 'deep', gender: '女', adult: true });
    const items = E.buildPaper({ plan: built.selection, depth: 'deep' });
    const answers = {};
    items.forEach((it) => { answers[it.dim + '#' + it.index] = ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)]; });
    const an = E.analyze(items, answers);
    if (an.ms.pranked) counted++;
  }
  ok('200 份随机作答无一被误判为乱选', counted === 0, `误判 ${counted} 次`);
}

/* 5. 选择 C / D 的“全程同一项”也会被识别（引擎层） */
{
  const built = E.buildSelection({ mode: 'quick', gender: '男', adult: true });
  const items = E.buildPaper({ plan: built.selection, depth: 'quick' });
  const mk = (L) => { const a = {}; items.forEach((it) => { a[it.dim + '#' + it.index] = L; }); return E.analyze(items, a); };
  ok('引擎可识别全程同一选项', mk('A').ms.pranked && mk('B').ms.pranked && !mk('A').ms.primary.rarity.toString().includes('6'));
}

console.log(fail ? `\n✗ ${fail} 项未通过` : '\n✓ 隐藏机制模拟全部通过');
process.exit(fail ? 1 : 0);
