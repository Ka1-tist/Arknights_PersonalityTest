/* 完整选择与一致性测试：node tools/preselect-test.js */
const path = require('path');
let chromium;
try { chromium = require('playwright-core').chromium; } catch (e) { chromium = require('D:/PerTest/_tools/browser/pw/package').chromium; }
const ROOT = path.join(__dirname, '..').replace(/\\/g, '/');
const EXE = process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = (p) => 'file:///' + ROOT + '/' + p;
let fail = 0;
const ok = (n, c, e) => { console.log(`${c ? '  ✓' : '  ✗'} ${n}${e ? '  ' + e : ''}`); if (!c) fail++; };

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--headless=new'] });
  for (const [mode, letter] of [['quick', 'A'], ['deep', 'A'], ['quick', 'C'], ['deep', 'D']]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url('index.html'));
    await page.waitForSelector('.hero');
    await page.click('input[name="gender"][value="男"] + span');
    await page.click('input[name="age"][value="adult"] + span');
    await page.click(`[data-start="${mode}"]`);
    await page.waitForSelector('#choices .choice');
    let preselect = 0, dupInPaper = 0, visited = 0, sawTrap = false, lastDone = -1;
    const seenQuestions = new Set();
    let stalls = 0;
    for (let i = 0; stalls < 3; i++) {
      const st = await page.evaluate(() => window.__RHODES_TEST.state());
      if (st.done >= st.total) break;
      if (i > 0 && st.done === lastDone) stalls++; else stalls = 0;
      lastDone = st.done;
      const snap = await page.evaluate(() => window.__RHODES_TEST.snapshot());
      const sel = await page.locator('#choices .choice.selected').count();
      if (sel) preselect++;
      if (snap.trap) {
        sawTrap = true;
        // 试卷中不能出现重复的题目
        const keys = snap.items.map((x) => x.shown).filter(Boolean);
        dupInPaper = Math.max(dupInPaper, keys.length - new Set(keys).size);
      }
      const cur = await page.evaluate(() => document.getElementById('qTitle').textContent.trim());
      seenQuestions.add(cur);
      visited++;
      await page.click(`#choices .choice[data-key="${letter}"]`, { timeout: 5000 });
      for (let t = 0; t < 100; t++) { const s2 = await page.evaluate(() => window.__RHODES_TEST.state()); if (s2.done > st.done) break; await page.waitForTimeout(80); }
    }
    const fin = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('rhodes.persona.v1'));
      const st = window.__RHODES_TEST.state();
      return { done: st.done, total: st.total, keys: Object.keys(s.answers).length };
    });
    const label = `${mode === 'deep' ? '完整' : '快速'} · 全选 ${letter}`;
    ok(`${label}：没有题目被预先选中`, preselect === 0, `预选 ${preselect} 次，拜访 ${visited} 题`);
    ok(`${label}：没有重复出现的题目`, dupInPaper === 0, `重复 ${dupInPaper} 题`);
    ok(`${label}：不再出现被替换的矛盾题`, !sawTrap, '');
    ok(`${label}：完成进度与已答记录一致`, fin.keys === fin.done, `keys=${fin.keys} done=${fin.done}/${fin.total}`);
    ok(`${label}：无 JS 报错`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(fail ? `\n✗ ${fail} 项未通过` : '\n✓ 预选与一致性测试全部通过');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('崩溃：', e); process.exit(2); });
