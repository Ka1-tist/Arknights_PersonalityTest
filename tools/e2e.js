/* 端到端测试（可选工具）：node tools/e2e.js
 * 需要 playwright-core 与 Chromium/Edge：
 *   npm i -D playwright-core    或设置 CHROME_PATH 指向浏览器可执行文件
 * 用 file:// 打开真实页面，与用户双击 index.html 的方式一致。 */
const path = require('path');
const fs = require('fs');

function loadChromium() {
  const candidates = ['playwright-core', 'D:/PerTest/_tools/browser/pw/package'];
  for (const c of candidates) {
    try { return require(c).chromium; } catch (e) { /* 试下一个 */ }
  }
  console.error('未找到 playwright-core，已跳过端到端测试。');
  process.exit(2);
}
const chromium = loadChromium();

const ROOT = path.join(__dirname, '..').replace(/\\/g, '/');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const EXE = process.env.CHROME_PATH || (fs.existsSync(EDGE) ? EDGE : null);
const SHOT = path.join(ROOT, '_shots');
fs.mkdirSync(SHOT, { recursive: true });
const url = (p) => 'file:///' + ROOT + '/' + p;

const results = [];
function check(name, ok, extra) {
  results.push({ name, ok, extra });
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${extra ? '  ' + extra : ''}`);
}

/** 校验当前试卷：抽题符合性别/年龄，且没有同主题（互相矛盾）的题 */
async function checksel(page, st, gender, adult) {
  const items = await page.evaluate(() => window.__RHODES_TEST.items);
  const q = await page.evaluate((keys) => {
    const D = window.RHODES_DATA;
    return keys.map((k) => {
      const [dim, idx] = k.split('#');
      const item = D.questions[dim][Number(idx)];
      return { dim: dim + '#' + idx, i: Number(idx), g: item.g || null, a: item.a || null, theme: item.theme || 'all', pol: item.pol || 'A' };
    });
  }, items.map((it) => it.dim + '#' + it.index));
  const bad = q.filter((x) => (x.g === '男' && gender !== '男') || (x.g === '女' && gender !== '女') || (x.a === 'adult' && adult));
  const adv = q.filter((x) => x.i >= BASE_PER_DIM);
  // 同维度同主题（进阶题）重复 = 可能是矛盾题
  const byDim = {};
  let conflict = 0;
  for (const x of adv) {
    const key = x.dim.split('#')[0] + '|' + x.theme;
    if (byDim[key]) conflict++;
    byDim[key] = true;
  }
  return { ok: bad.length === 0 && conflict === 0, msg: `${q.length} 题，进阶 ${adv.length} 题，性别/年龄不符 ${bad.length} 题，同主题冲突 ${conflict} 题` };
}
const BASE_PER_DIM = 5;

(async () => {
  const browser = await chromium.launch(EXE ? { executablePath: EXE, args: ['--headless=new'] } : {});
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  /* 1. 首页 */
  await page.goto(url('index.html'));
  await page.waitForSelector('.hero');
  check('首页有两个开始入口（快速 / 完整）', (await page.locator('[data-start="quick"]').count()) === 1 && (await page.locator('[data-start="deep"]').count()) === 1);
  check('首页可先选性别与年龄', (await page.locator('input[name="gender"]').count()) === 2 && (await page.locator('input[name="age"]').count()) === 2);
  check('首页无“继续上次测评”', (await page.getByText('继续上次').count()) === 0);
  // 顶栏：不含“开始测评”，也没有多余的小按钮
  check('顶栏不再有“开始测评”入口', (await page.locator('.nav [data-nav="test"]').count()) === 0);
  const navLabels = await page.locator('.nav .nav-label').allInnerTexts();
  check('顶栏导航只保留 首页/干员档案/测评手册', JSON.stringify(navLabels) === JSON.stringify(['首页', '干员档案', '测评手册']), navLabels.join(' | '));
  check('顶栏无多余的小按钮', (await page.locator('.topbar button').count()) === 0);
  await page.screenshot({ path: path.join(SHOT, '01-home.png'), fullPage: true });

  // 未选择时不进入答题
  await page.click('[data-start="quick"]');
  await page.waitForTimeout(400);
  check('未选性别/年龄时不会开始', /index\.html/.test(page.url()));

  // 选择“男 · 已成年”后快速测评
  await page.click('input[name="gender"][value="男"] + span');
  await page.click('input[name="age"][value="adult"] + span');
  await page.click('[data-start="quick"]');
  await page.waitForURL(/test\.html/, { timeout: 8000 });
  await page.waitForSelector('#choices .choice');
  check('快速测评 = 60 题', (await page.locator('.q-dot').count()) === 60);
  const st = await page.evaluate(() => window.__RHODES_TEST.state());
  checksel(page, st, '男', true).then((r) => check('快速测评只用基础题 & 符合性别年龄', r.ok, r.msg));
  await page.screenshot({ path: path.join(SHOT, '03-test.png') });

  // 完整测评（同一选择）→ 120 题，且进阶题符合性别与年龄
  await page.goto(url('index.html'));
  await page.waitForSelector('.hero');
  await page.click('input[name="gender"][value="女"] + span');
  await page.click('input[name="age"][value="under18"] + span');
  await page.click('[data-start="deep"]');
  await page.waitForURL(/test\.html/, { timeout: 8000 });
  await page.waitForSelector('#choices .choice');
  check('完整测评 = 120 题', (await page.locator('.q-dot').count()) === 120);
  const stD = await page.evaluate(() => window.__RHODES_TEST.state());
  const rD = await checksel(page, stD, '女', false);
  check('完整测评进阶题符合“女 · 未满18”', rD.ok, rD.msg);

  // 连续组卷 15 次：每份试卷都不能出现同主题（矛盾）的题
  const conflictRuns = [];
  let allOk = true;
  for (let k = 0; k < 15; k++) {
    await page.goto(url('index.html'));
    await page.waitForSelector('.hero');
    await page.click(`input[name="gender"][value="${k % 2 ? '女' : '男'}"] + span`);
    await page.click(`input[name="age"][value="${k % 3 ? 'adult' : 'under18'}"] + span`);
    await page.click('[data-start="deep"]');
    await page.waitForURL(/test\.html/, { timeout: 8000 });
    await page.waitForSelector('#choices .choice');
    const r = await checksel(page, null, k % 2 ? '女' : '男', k % 3 !== 0);
    if (!r.ok) { allOk = false; conflictRuns.push(r.msg); }
  }
  check('连续 15 份试卷均无互相矛盾的题', allOk, allOk ? '全部通过' : conflictRuns.join(' | '));

  const bankInfo = await page.evaluate(() => {
    const D = window.RHODES_DATA;
    return { dims: Object.keys(D.questions).length, total: Object.values(D.questions).reduce((s, a) => s + a.length, 0) };
  });
  check('题库已扩充（每维 24 题）', bankInfo.total >= 280 && bankInfo.dims === 12, `${bankInfo.dims} 维 / ${bankInfo.total} 题`);

  // 回到“男 · 成年”的完整测评，供后续报告测试
  await page.goto(url('index.html'));
  await page.waitForSelector('.hero');
  await page.click('input[name="gender"][value="男"] + span');
  await page.click('input[name="age"][value="adult"] + span');
  await page.click('[data-start="deep"]');
  await page.waitForURL(/test\.html/, { timeout: 8000 });
  await page.waitForSelector('#choices .choice');

  /* 3. 鲜明画像作答（坚毅·秩序·冷静·进取） */
  const its = await page.evaluate(() => window.__RHODES_TEST.items);
  const bias = { O: 'A', A: 'C', E: 'C', M: 'C', X: 'C', P: 'A', D: 'A', B: 'D', W: 'C', C: 'A', K: 'C', R: 'B' };
  const ans = {};
  for (const it of its) ans[it.dim + '#' + it.index] = bias[it.dim];
  await page.evaluate((v) => {
    const s = JSON.parse(localStorage.getItem('rhodes.persona.v1'));
    s.answers = v; s.report = null;
    localStorage.setItem('rhodes.persona.v1', JSON.stringify(s));
  }, ans);
  await page.goto(url('result.html'));
  await page.waitForSelector('.op-card');
  await page.waitForTimeout(1500);
  const opName = await page.locator('.op-card .op-name').innerText();
  const score = await page.locator('.op-card .match-badge b').innerText();
  check('报告给出匹配干员', !!opName, `${opName} / ${score}`);
  check('报告含评语', (await page.locator('.comment p').count()) >= 4);
  await page.screenshot({ path: path.join(SHOT, '04-result.png'), fullPage: true });

  /* 4. 干员立绘：arkwaifu 图片成功加载 */
  await page.waitForFunction(() => {
    const img = document.querySelector('.op-card .op-figure img.portrait');
    return img && img.complete;
  }, null, { timeout: 30000 }).catch(() => {});
  const fig = await page.evaluate(() => {
    const img = document.querySelector('.op-card .op-figure img.portrait');
    if (!img) return { ok: false, why: 'no img' };
    return { ok: img.complete && img.naturalWidth > 0, src: img.src.slice(0, 90), w: img.naturalWidth };
  });
  check('报告立绘来自 arkwaifu 且已加载', fig.ok === true && fig.src.includes('arkwaifu'), JSON.stringify(fig));

  /* 5. 图鉴：不显示二星干员，显示立绘 */
  await page.goto(url('codex.html'));
  await page.waitForSelector('.op-tile');
  const tileCount = await page.locator('.op-tile').count();
  const has2starTab = await page.locator('[data-r="2"]').count();
  const twoStarNames = await page.evaluate(() => ['Lancet-2', 'Castle-3', 'THRM-EX'].filter((n) => document.body.innerText.includes(n)).length);
  check('图鉴收录 72 位四至六星干员', tileCount === 72, 'tiles=' + tileCount);
  check('图鉴无二星筛选与二星条目', has2starTab === 0 && twoStarNames === 0);
  // 立绘为懒加载：模拟用户滚动浏览整页，并等待真实完成（CDN 可能较慢）
  for (let y = 0; y < 9000; y += 500) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => {
    const imgs = Array.from(document.querySelectorAll('.op-tile img.portrait'));
    return imgs.length > 0 && imgs.every((i) => i.complete);
  }, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1000);
  const codexImgs = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('.op-tile img.portrait'));
    return { total: imgs.length, loaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length };
  });
  check('图鉴立绘全部加载成功', codexImgs.loaded === codexImgs.total, JSON.stringify(codexImgs));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOT, '05-codex.png') });
  const codexFit = await page.evaluate(() => ({ fitText: document.body.innerText.includes('匹配度'), fitBtn: !!document.querySelector('[data-s="fit"]') }));
  check('干员档案不显示与最近一次测评的匹配度', !codexFit.fitText && !codexFit.fitBtn, JSON.stringify(codexFit));
  await page.goto(url('codex.html?id=kaltsit'));
  await page.waitForSelector('.modal');
  check('档案弹窗', (await page.locator('.modal .op-name').innerText()) === '凯尔希');
  check('档案弹窗不显示匹配度', !(await page.locator('.modal').innerText()).includes('匹配度'));
  await page.keyboard.press('Escape');

  /* 6. 手册只剩 01/04/05/06 */
  await page.goto(url('manual.html'));
  await page.waitForSelector('.manual-sec');
  const tags = await page.locator('.manual-sec .panel-tag').allInnerTexts();
  check('手册只保留 01/04/05/06', JSON.stringify(tags.map((s) => s.slice(0, 2))) === JSON.stringify(['01', '04', '05', '06']), tags.join(' | '));
  await page.screenshot({ path: path.join(SHOT, '06-manual.png'), fullPage: true });

  /* 7. 强制匹配：平缓 / 随机作答也一定给出四至六星干员，绝不出现二星机械干员 */
  const fbCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const fbp = await fbCtx.newPage();
  await fbp.goto(url('index.html'));
  await fbp.waitForSelector('.hero');
  await fbp.click('input[name="gender"][value="女"] + span');
  await fbp.click('input[name="age"][value="adult"] + span');
  await fbp.click('[data-start="quick"]');
  await fbp.waitForURL(/test\.html/);
  await fbp.waitForSelector('#choices .choice');
  const fbItems = await fbp.evaluate(() => window.__RHODES_TEST.items);

  const tryAnswers = async (answerFor) => {
    const ans = {};
    fbItems.forEach((it, i) => { ans[it.dim + '#' + it.index] = answerFor(i); });
    await fbp.evaluate((v) => {
      const s = JSON.parse(localStorage.getItem('rhodes.persona.v1'));
      s.answers = v; s.report = null;
      localStorage.setItem('rhodes.persona.v1', JSON.stringify(s));
    }, ans);
    await fbp.goto(url('result.html'));
    await fbp.waitForSelector('.op-card');
    return fbp.evaluate(() => {
      const name = document.querySelector('.op-card .op-name').textContent.trim();
      const stars = document.querySelector('.op-card .op-stars').textContent.trim().length;
      const score = document.querySelector('.op-card .match-badge b').textContent.trim();
      const hint = document.querySelectorAll('.fallback-note').length;
      return { name, stars, score, hint };
    });
  };
  // 全选“完全是我”→ 按正常规则强制匹配四至六星干员（隐藏机制已移除）
  const flatRes = await tryAnswers(() => 'A');
  check('全程同一选项 → 仍匹配四至六星干员', flatRes.stars >= 4 && !['Lancet-2', 'Castle-3', 'THRM-EX'].includes(flatRes.name), `${flatRes.name} / ${flatRes.stars}★ / ${flatRes.score}`);
  const flatFirst = await fbp.evaluate(() => { const c = document.querySelector('.comment'); return c ? c.innerText.trim().split('\n')[0] : ''; });
  check('全程同一选项不再出现“乱选”评语', flatFirst !== '你其实是在乱选对吧？', flatFirst.slice(0, 20));
  const metaText = await fbp.evaluate(() => (document.querySelector('.main > p.muted') || {}).innerText || '');
  check('结果页不显示性别与年龄段', !/选题依据|未满 18 岁|已成年/.test(metaText), metaText.replace(/\s+/g, ' ').slice(0, 60));
  await fbp.waitForTimeout(600);
  await fbp.screenshot({ path: path.join(SHOT, '08-flat.png'), fullPage: true });

  // 随机点选 20 次：结果都必须是四至六星
  let allRegular = true;
  const seen = new Set();
  for (let k = 0; k < 20; k++) {
    const r = await tryAnswers(() => ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)]);
    seen.add(r.name);
    if (r.stars < 4 || ['Lancet-2', 'Castle-3', 'THRM-EX'].includes(r.name)) { allRegular = false; check('随机作答出现二星干员', false, r.name); break; }
  }
  check('随机作答 20 次全部匹配四至六星干员', allRegular, `不同干员 ${seen.size} 位`);
  check('结果页不再出现“性格难以描述”隐藏块', (await fbp.locator('.hidden-traits').count()) === 0);
  await fbCtx.close();

  /* 8. 手机端 */
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mp = await mob.newPage();
  await mp.goto(url('index.html'));
  await mp.waitForSelector('.hero');
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('窄屏无横向溢出', overflow <= 1, 'overflow=' + overflow);
  await mp.screenshot({ path: path.join(SHOT, '07-mobile-home.png') });
  await mob.close();

  /* 9. 已删除的题库选择页不应再出现 */
  const selExists = fs.existsSync(path.join(ROOT, 'select.html'));
  check('select.html 已移除', !selExists);

  console.log('\nJS 错误：' + (errors.length ? '\n  ' + errors.join('\n  ') : '无'));
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${failed ? '✗' : '✓'} ${results.length - failed}/${results.length} 项通过`);
  await browser.close();
  process.exit(failed || errors.length ? 1 : 0);
})().catch((e) => {
  console.error('E2E 崩溃：', e);
  process.exit(2);
});
