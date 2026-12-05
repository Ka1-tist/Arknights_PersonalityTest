/* 隐藏机制端到端测试：node tools/prank-e2e.js
 * 需要 playwright-core 与 Edge/Chromium（可用 CHROME_PATH 指定） */
const path = require('path');
let chromium;
try { chromium = require('playwright-core').chromium; } catch (e) { chromium = require('D:/PerTest/_tools/browser/pw/package').chromium; }

const ROOT = path.join(__dirname, '..').replace(/\\/g, '/');
const EXE = process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = (p) => 'file:///' + ROOT + '/' + p;
let fail = 0;
const ok = (n, c, e) => { console.log(`${c ? '  ✓' : '  ✗'} ${n}${e ? '  ' + e : ''}`); if (!c) fail++; };

/** 从首页开始一份“男 · 成年”的快速测评 */
async function startQuick(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url('index.html'));
  await page.waitForSelector('.hero');
  await page.click('input[name="gender"][value="男"] + span');
  await page.click('input[name="age"][value="adult"] + span');
  await page.click('[data-start="quick"]');
  await page.waitForURL(/test\.html/);
  await page.waitForSelector('#choices .choice');
  return { ctx, page, errors };
}

/** 读出当前存储的陷阱信息 */
async function readTrap(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('rhodes.persona.v1') || '{}').trap || null);
}

/** 提交（未答完时会弹出确认框；结果页若显示“试卷尚未完成”则点直接提交） */
async function submitAndReadResult(page) {
  console.log('    提交前已完成：', (await page.evaluate(() => window.__RHODES_TEST.state())).done, '题');
  await page.evaluate(() => document.getElementById('btnFinish').click());
  const dlg = page.locator('.modal-mask [data-act="ok"]');
  if (await dlg.waitFor({ timeout: 3000 }).then(() => true).catch(() => false)) await dlg.click();
  await page.waitForURL(/result\.html/, { timeout: 15000 });
  const card = await page.locator('.op-card').waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
  if (!card) {
    const btn = page.locator('#btnAnyway');
    const has = await btn.waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
    console.log('    结果页显示：', (await page.evaluate(() => document.body.innerText)).slice(0, 120).replace(/\n+/g, ' | '), '| btnAnyway:', has);
    if (has) {
      await btn.click();
      await page.waitForSelector('.op-card', { timeout: 15000 });
    }
  }
  await page.waitForTimeout(800);
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--headless=new'] });

  /* ---- 场景 1：全程选 A ---- */
  {
    const { ctx, page, errors } = await startQuick(browser);
    const total = await page.locator('.q-dot').count();
    let trapSeen = null;
    for (let i = 0; i < total + 5; i++) {
      const st = await page.evaluate(() => window.__RHODES_TEST.state());
      if (st.done >= total) break;
      const t = await readTrap(page);
      if (t && !trapSeen && st.idx === t.slot) {
        trapSeen = await page.evaluate((tr) => {
          const D = window.RHODES_DATA;
          const [od, oi] = tr.oppKey.split('#');
          const opp = D.questions[od][Number(oi)];
          const [sd, si] = tr.srcKey.split('#');
          const src = D.questions[sd][Number(si)];
          return {
            slot: tr.slot,
            oppText: opp.t, oppTheme: opp.theme || 'all', oppPol: opp.pol || 'A',
            srcText: src.t, srcTheme: src.theme || 'all', srcPol: src.pol || 'A',
            shown: document.getElementById('qTitle').textContent.trim()
          };
        }, t);
        await page.screenshot({ path: path.join(ROOT, 'docs', 'prank-trap.png') }).catch(() => {});
      }
      await page.click('#choices .choice[data-key="A"]', { timeout: 5000 });
      for (let w = 0; w < 50; w++) {
        const s2 = await page.evaluate(() => window.__RHODES_TEST.state());
        if (s2.done > st.done) break;
        await page.waitForTimeout(60);
      }
    }
    ok('进度过半且全程同选项 → 出现陷阱题', !!trapSeen, trapSeen ? `第 ${trapSeen.slot + 1} 题 / 共 ${total} 题` : '未出现');
    if (trapSeen) {
      console.log(`    原题：「${trapSeen.srcText}」（${trapSeen.srcTheme} / ${trapSeen.srcPol}）`);
      console.log(`    陷阱：「${trapSeen.oppText}」（${trapSeen.oppTheme} / ${trapSeen.oppPol}）`);
      ok('陷阱题与原题不同（同一次测试不会重复出现同一题）', trapSeen.oppText !== trapSeen.srcText, `${trapSeen.srcPol} → ${trapSeen.oppPol}`);
      ok('页面确实显示了被替换后的题目', trapSeen.shown === trapSeen.oppText, trapSeen.shown.slice(0, 24));
    }
    await submitAndReadResult(page);
    const name = await page.locator('.op-card .op-name').innerText();
    const stars = (await page.locator('.op-card .op-stars').innerText()).trim().length;
    const first = (await page.locator('.comment').first().innerText()).trim().split('\n')[0].trim();
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('rhodes.persona.v1')).report);
    ok('结果匹配到二星机械干员', stars === 2 && ['Lancet-2', 'Castle-3', 'THRM-EX'].includes(name), `${name} / ${stars}★`);
    ok('评语第一句为「你其实是在乱选对吧？」', first === '你其实是在乱选对吧？', first);
    ok('提交的报告带有乱选标记', !!(stored && stored.prank === true), stored ? String(stored.primary) : '');
    ok('无 JS 报错', errors.length === 0, errors.join(' | '));
    await page.screenshot({ path: path.join(ROOT, 'docs', 'prank-result.png'), fullPage: true }).catch(() => {});
    await ctx.close();
  }

  /* ---- 场景 2：陷阱题改选别的选项 → 不判乱选 ---- */
  {
    const { ctx, page } = await startQuick(browser);
    const total = await page.locator('.q-dot').count();
    let trapSlot = null;
    for (let i = 0; i < total + 5; i++) {
      const st = await page.evaluate(() => window.__RHODES_TEST.state());
      if (st.done >= total) break;
      const t = await readTrap(page);
      const isTrapNow = !!(t && !t.resolved && st.idx === t.slot);
      if (isTrapNow) trapSlot = st.idx;
      const letter = isTrapNow ? 'C' : 'A';
      await page.click(`#choices .choice[data-key="${letter}"]`, { timeout: 5000 });
      for (let w = 0; w < 50; w++) {
        const s2 = await page.evaluate(() => window.__RHODES_TEST.state());
        if (s2.done > st.done) break;
        await page.waitForTimeout(60);
      }
    }
    ok('场景 2 中出现过陷阱题', trapSlot !== null, trapSlot !== null ? `第 ${trapSlot + 1} 题` : '');
    const after = await readTrap(page);
    ok('改选后陷阱被判为通过', !!(after && after.failed === false && after.resolved === true), after ? `failed=${after.failed}` : '');
    await submitAndReadResult(page);
    const stars = (await page.locator('.op-card .op-stars').innerText()).trim().length;
    const first = (await page.locator('.comment').first().innerText()).trim().split('\n')[0].trim();
    ok('改选后不会被判为乱选（匹配四至六星）', stars >= 4 && first !== '你其实是在乱选对吧？', `${stars}★ / ${first.slice(0, 24)}`);
    await ctx.close();
  }

  await browser.close();
  console.log(fail ? `\n✗ ${fail} 项未通过` : '\n✓ 隐藏机制端到端测试全部通过');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('崩溃：', e); process.exit(2); });
