/* 答题页：逐题作答、进度、跳题；未完成时刷新可续答 */
(function () {
  'use strict';
  const D = window.RHODES_DATA;
  const E = window.RHODES;
  const App = window.RHODES.App;
  const util = App.util;
  const esc = util.esc;

  const saved = App.Store.read();

  /** 生成一份新试卷（按已选性别 / 年龄抽题）；未选择时默认“男 · 成年” */
  function newPaper(depth) {
    const g = saved && (saved.gender === '男' || saved.gender === '女') ? saved.gender : '男';
    const adult = saved ? saved.adult !== false : true;
    const built = E.buildSelection({ mode: depth, gender: g, adult });
    App.Store.patch({
      mode: depth, gender: g, adult,
      selection: built.selection, startedAt: Date.now(), answers: {}, report: null
    });
    return built.selection;
  }

  function ensurePaper() {
    if (!saved || !saved.selection) return null;
    const has = E.DIM_IDS.every((d) => (saved.selection[d] || []).length);
    if (!has) return null;
    const items = E.buildPaper({ plan: saved.selection, depth: saved.mode });
    return items.length ? items : null;
  }

  let items = ensurePaper();
  if (!items) {
    // 没有试卷（例如直接打开 test.html）→ 新建一份
    newPaper((saved && saved.mode) === 'deep' ? 'deep' : 'quick');
    items = ensurePaper();
  }
  if (!items) {
    App.mount(App.missing());
    return;
  }

  let idx = 0;
  let answers = (App.Store.read().answers && {}) || {};
  let answeredOrder = ((App.Store.read() || {}).order || []).slice(); // 真实作答过的题目顺序
  let lastKeyAction = null;
  /** 自动前进：记录点击的是哪一题，避免快速点击时“迟到的前进”作用到新题 */
  let advanceFrom = null;
  let advanceTimer = null;
  /* ---------------- 隐藏机制：乱选检测 ---------------- */
  const PRANK = D.prank || {};
  let trap = (App.Store.read() || {}).trap || null; // { slot, letter, theme, srcKey, oppKey, originalKey }

  // 恢复位置：若先前生成的陷阱题还没作答，则沿用替换后的题目；否则回到未作答的那一题
  if (trap && trap.slot >= 0 && trap.oppKey) {
    const [tdim, tidx] = trap.oppKey.split('#');
    items[trap.slot] = { dim: tdim, index: Number(tidx), text: D.questions[tdim][Number(tidx)].t };
  }
  const firstUnanswered = items.findIndex((it, i) => (trap && trap.slot === i) || !answers[it.dim + '#' + it.index]);
  idx = firstUnanswered >= 0 ? firstUnanswered : 0;

  function keyOf(it) { return it.dim + '#' + it.index; }
  /** 指定位置实际显示的题目（陷阱题代入的位置以“代入的题”为准，除非它已作废或被拒） */
  function displayedAt(i) {
    if (trap && trap.slot === i && trap.oppKey) {
      const [d, k] = trapOppKey().split('#');
      return { dim: d, index: Number(k), text: D.questions[d][Number(k)].t };
    }
    return items[i];
  }

  /** 陷阱位当前显示的题目键：未作答 → 代入题；判为乱选 → 代入题（答案同字母）；改选通过 → 原题 */
  function trapOppKey() {
    if (!trap || !trap.oppKey) return trap.originalKey;
    const used = !!answers[trap.oppKey];
    if (trap.failed || !used) return trap.oppKey;
    if (trap.resolved || !!answers[trap.originalKey]) return trap.originalKey;
    return trap.oppKey;
  }

  /** 当前试卷实际包含的题目（陷阱位按实际显示的那道题计算） */
  function paperItems() {
    const copy = items.slice();
    if (trap && trap.slot != null && trap.oppKey) {
      copy[trap.slot] = displayedAt(trap.slot);
    }
    return copy;
  }
  function doneCount() {
    const keys = new Set(paperItems().map(keyOf));
    return Object.keys(answers).filter((k) => keys.has(k)).length;
  }

  function pageHTML() {
    return `
    <div class="kicker">ASSESS · 测评进行中</div>
    <div class="test-head">
      <div class="progress-wrap">
        <div class="progress-meta">
          <span id="pgLabel">QUESTION 01 / ${util.pad(items.length)}</span>
          <span id="pgTime" class="dim">预计剩余 -- 分钟</span>
        </div>
        <div class="progress"><div class="progress-bar" id="pgBar"></div></div>
      </div>
    </div>
    <p class="dim" style="font-size:12px;margin:-6px 0 0">选题依据：${util.esc((saved.gender || '男') + ' · ' + (saved.adult === false ? '未满 18 岁' : '已成年'))}（仅用于抽题）</p>

    <section class="panel question-card" id="card">
      <div class="q-meta" id="qMeta"></div>
      <h2 class="q-title" id="qTitle">—</h2>
      <div class="choices" id="choices"></div>
      <div class="test-nav">
        <button class="btn ghost small" id="btnPrev">${App.ICON.back} 上一题</button>
        <span class="swap-note" id="swapNote"></span>
        <span class="grow"></span>
        <button class="btn small" id="btnNext">下一题 ${App.ICON.arrow}</button>
        <button class="btn primary small" id="btnFinish">提交试卷</button>
      </div>
    </section>

    <section class="panel">
      <div class="panel-tag">OVERVIEW</div>
      <h3 class="h3" style="margin-top:16px">答题总览</h3>
      <div class="q-dots" id="dots"></div>
      <p class="dim" style="font-size:12px;margin:14px 0 0">
        快捷键：数字键 1-4 或 A-D 选择，← → 切换题目。中途关闭页面，下次打开会从上次的进度继续。
      </p>
    </section>`;
  }

  function itemDim(it) { return D.dims[it.dim]; }

  function renderDots() {
    const box = document.getElementById('dots');
    box.innerHTML = items
      .map((it, i) => {
        const cls = ['q-dot'];
        if (answers[keyOf(it)]) cls.push('done');
        if (i === idx) cls.push('current');
        return `<button class="${cls.join(' ')}" data-i="${i}" title="第 ${i + 1} 题 · ${itemDim(it).name}">${i + 1}</button>`;
      })
      .join('');
  }

  function estimate() {
    const per = saved.mode === 'deep' ? D.meta.deepSeconds : D.meta.quickSeconds;
    const left = items.length - doneCount();
    const sec = left * per;
    if (!left) return '已完成全部题目';
    const m = Math.ceil(sec / 60);
    return `预计剩余约 ${m} 分钟`;
  }

  function render() {
    const base = items[idx];
    // 当前显示的位置可能被陷阱题替换过，需要按“实际显示的题目”渲染，并用同一种方式取答案
    const it = displayedAt(idx);
    const dim = itemDim(it);
    const qNoInDim = D.questions[it.dim].indexOf(it.text) + 1;
    // 若处于未提交的“按已完成部分生成”状态，继续作答时清掉旧报告，避免结果页误判
    const storeNow = App.Store.read();
    if (storeNow && storeNow.report && !storeNow.report.final) App.Store.patch({ report: null });
    document.getElementById('qMeta').innerHTML = `
      <span>Q${util.pad(idx + 1)} / ${util.pad(items.length)}</span>
      <span class="dim-badge" style="--dc:${dim.color}">${dim.icon} ${dim.name} · ${dim.en}</span>
      <span class="dim">题库 #${util.pad(qNoInDim)} ${qNoInDim <= 5 ? '基础题' : '进阶题'}</span>`;
    document.getElementById('qTitle').textContent = it.text;

    const cur = answers[keyOf(it)];
    document.getElementById('choices').innerHTML = D.options
      .map(
        (o) => `<button class="choice ${cur === o.key ? 'selected' : ''}" data-key="${o.key}">
          <span class="key">${o.key}</span><span class="c-text">${o.text}</span>
          <span class="shortcut">按 ${o.key}</span>
        </button>`
      )
      .join('');

    const pct = Math.round((doneCount() / items.length) * 100);
    document.getElementById('pgBar').style.width = pct + '%';
    document.getElementById('pgLabel').textContent = `QUESTION ${util.pad(idx + 1)} / ${util.pad(items.length)} · 已完成 ${doneCount()}`;
    document.getElementById('pgTime').textContent = estimate();

    document.getElementById('btnPrev').disabled = idx === 0;
    document.getElementById('btnNext').disabled = idx === items.length - 1;
    const notes = [];
    if (answers[keyOf(it)]) notes.push(`本题已选「${answers[keyOf(it)]}」`);
    if (lastKeyAction && lastKeyAction.idx === idx) notes.push(lastKeyAction.note);
    document.getElementById('swapNote').textContent = notes.join(' · ');
    renderDots();
  }

  function save() {
    App.Store.patch({ answers });
  }

  /* ---------------- 隐藏机制：乱选检测（PRANK / trap 在文件顶部声明） ---------------- */

  /** 找出与该题“主题相同、含义相反”的题（同维度优先）；找不到时依次退到相反维度、其他维度 */
  function findOppositeQuestion(it) {
    const src = D.questions[it.dim][it.index];
    const theme = src.theme || 'all';
    const pol = src.pol || 'A';
    const want = pol === 'A' ? 'D' : 'A';
    const scan = (dim) =>
      (D.questions[dim] || []).map((q) => ({ dim, q })).find((x) => (x.q.theme || 'all') !== 'all' && x.q.theme === theme && (x.q.pol || 'A') === want);
    const sameDim = scan(it.dim);
    if (sameDim) return sameDim;
    const oppDim = D.dims[it.dim].opposite;
    const fromOpp = scan(oppDim);
    if (fromOpp) return fromOpp;
    // 该主题在这两个维度上只有同向的题 → 退而求其次，找任意一道相反维度的题
    // 同向题（如“计划优先 / 随性”）无法直接矛盾 → 退而使用“该维度的对立维度”作为相反处境
    const oppAny = (D.questions[oppDim] || [])
      .map((q, i) => ({ dim: oppDim, i, q }))
      .find((x) => (x.q.pol || 'A') === 'A');
    return oppAny || null;
  }

  /** 取一道题的正 / 反向版本，用于生成“同一处境下含义相反”的题目 */
  function variantOf(dim, q, want) {
    const pool = (D.questions[dim] || []).map((x, i) => ({ dim, i, q: x }));
    return pool.find((x) => x.q.theme === q.theme && (x.q.pol || 'A') === want) || null;
  }

  /** 用原题所在维度的“对立维度”中的基础题，与陷阱题拼成同一处境 + 相反含义 */
  function makeOppositeItem(src, srcItem) {
    const baseDim = srcItem.dim;
    const srcQ = D.questions[baseDim][srcItem.index];
    const srcPol = srcQ.pol || 'A';
    const srcTheme = srcQ.theme || 'all';
    // 正向题 → 换成对立维度的题（角度相同但方向相反）；反向题 → 换回同维度同主题的正向题
    if (srcPol === 'D') {
      const v = variantOf(baseDim, srcQ, 'A');
      if (v) return { dim: v.dim, index: v.i, text: v.q.t, oppPol: 'A', oppTheme: srcTheme };
    }
    const oppDim = D.dims[baseDim].opposite;
    const pool = (D.questions[oppDim] || []).map((x, i) => ({ dim: oppDim, i, q: x }));
    const item = pool[0];
    if (!item) return null;
    return { dim: oppDim, index: item.i, text: item.q.t, oppPol: item.q.pol || 'A', oppTheme: item.q.theme || 'all', viaOpposite: true };
  }

  /** 判断下一题是否需要换成“矛盾题”：进度过半 + 已答的每一题都选了同一个选项 */
  function maybeTrap(nextIdx) {
    if (trap || nextIdx >= items.length) return;
    const total = items.length;
    const answeredCount = doneCount();
    if (answeredCount < Math.max(2, PRANK.sameLetterMin || 2) || answeredCount / total < (PRANK.progressAtLeast || 0.5)) return;
    const shown = items.slice(0, nextIdx).map((it, i) => displayedAt(i));
    const letters = shown.map((it) => answers[keyOf(it)]).filter(Boolean);
    if (letters.length < (PRANK.sameLetterMin || 2)) return;
    if (!letters.every((x) => x === letters[0])) return; // 并非全程同一选项

    // 最近 5 题
    const recent = items.slice(Math.max(0, nextIdx - 5), nextIdx).map((it, i) => displayedAt(i)); 
    // 本卷已出现的题目（含最近 5 题与后续题目），陷阱题不能与它们重复
    const inPaper = new Set(items.map(keyOf).concat(shown.map(keyOf)));
    const pickFree = (dim2, preferTheme) => {
      const list = (D.questions[dim2] || []).map((x, i) => ({ dim: dim2, index: i, text: x.t, theme: x.theme || 'all' }));
      const ok = (x) => !inPaper.has(keyOf(x));
      return (preferTheme && list.find((x) => x.theme === preferTheme && ok(x))) || list.find(ok) || null;
    };

    for (const srcItem of recent) {
      const srcQ = D.questions[srcItem.dim][srcItem.index];
      const srcPol = srcQ.pol || 'A';
      let variant = null;
      if (srcPol === 'D') {
        // 反向题 → 换回同维度同主题的正向题（且不能与本卷其它题目重复）
        const v = variantOf(srcItem.dim, srcQ, 'A');
        if (v && !inPaper.has(v.dim + '#' + v.i)) variant = { dim: v.dim, index: v.i, text: v.q.t };
      }
      if (!variant) {
        // 正向题 → 换到该维度的对立维度（含义相反），优先同主题
        variant = pickFree(D.dims[srcItem.dim].opposite, srcQ.theme);
      }
      if (!variant) continue;
      const original = items[nextIdx];
      trap = {
        slot: nextIdx,
        letter: letters[0],
        theme: srcQ.theme || 'all',
        srcKey: keyOf(srcItem),
        srcPolarity: srcPol,
        oppKey: variant.dim + '#' + variant.index,
        oppPolarity: (D.questions[variant.dim][variant.index].pol || 'A'),
        originalKey: keyOf(original),
        originalText: original.text
      };
      items[nextIdx] = { dim: variant.dim, index: variant.index, text: variant.text };
      App.Store.patch({ trap });
      return;
    }
  }

  /** 若被试把陷阱题改成了别的选项 → 还原原本那道题 */
  function resolveTrapIfChanged() {
    if (!trap || trap.resolved) return;
    const it = items[trap.slot];
    if (!it) return;
    const given = answers[keyOf(it)];
    if (!given || given === trap.letter) return;
    // 被试没有给出同样的答案：陷阱题作废，原本的题目按 displayedAt 的规则回到原位
    trap.resolved = true;
    trap.failed = false;
    App.Store.patch({ trap });
  }

  /** 陷阱题作答后：若改选，则陷阱作废、原题复位；若与原来相同，则判定为乱选 */
  function settleTrap(key) {
    if (!trap || trap.resolved || trap.failed) return;
    if (key === undefined) return;
    // 被试发现自己被测试 / 修改了陷阱题答案 → 视为通过
    const store = App.Store.read() || {};
    if (store.report && store.report.prank) App.Store.patch({ report: null });
    if (key === trap.letter) {
      trap.failed = true;
    } else {
      // 没有给出同样的答案：陷阱题作废，原本的题目回到原位
      trap.failed = false;
      trap.resolved = true;
    }
    // 只保留“当前显示的那道题”的答案，避免残留另一题的答案导致计数错乱
    if (trap.oppKey && keyOf(displayedAt(idx)) !== trap.oppKey) delete answers[trap.oppKey];
    if (trap.originalKey && keyOf(displayedAt(idx)) !== trap.originalKey) delete answers[trap.originalKey];
    App.Store.patch({ answers, trap });
  }

  /** 记录原始作答顺序：只有“可见选项被真实点击”时才记一道，避免恢复时重复计数 */
  function markAnswered(it) {
    const key = keyOf(it);
    if (answeredOrder.includes(key)) return;
    answeredOrder.push(key);
    App.Store.patch({ order: answeredOrder });
  }

  function answer(key) {
    const it = displayedAt(idx);
    if (answers[keyOf(it)] === key) return; // 本题已记录该答案，忽略重复点击
    answers[keyOf(it)] = key;
    save();
    markAnswered(it);
    lastKeyAction = null;
    settleTrap(key);
    resolveTrapIfChanged();
    // 自动前进：仅当仍停留在触发前进的那一题时才前进，快速连续点击也不会跑偏
    const from = idx;
    advanceFrom = from;
    clearTimeout(advanceTimer);
    if (idx < items.length - 1) {
      advanceTimer = setTimeout(() => {
        if (idx === from && advanceFrom === from) {
          // 跳过已答过的位置（陷阱题代入的那道题可能早已作答），直到找到没答过的一题
          let next = from + 1;
          while (next < items.length - 1 && answers[keyOf(displayedAt(next))]) next += 1;
          idx = next;
          maybeTrap(idx);
          render();
        }
        advanceFrom = null;
      }, 170);
    } else {
      advanceFrom = null;
      render();
      if (doneCount() === items.length) util.toast('全部作答完成，可以提交试卷了');
    }
  }

  function go(delta) {
    const next = Math.min(items.length - 1, Math.max(0, idx + delta));
    if (next !== idx) {
      clearTimeout(advanceTimer);
      advanceFrom = null;
      idx = next;
      lastKeyAction = null;
      render();
    }
  }

  function escapeText(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /** 页面内确认框（替代阻塞式 confirm），返回 Promise<boolean> */
  function askConfirm(message) {
    return new Promise((resolve) => {
      const mask = document.createElement('div');
      mask.className = 'modal-mask';
      mask.innerHTML = `<div class="modal" role="dialog" aria-modal="true" style="width:min(460px,100%)">
        <div class="modal-body">
          <h3 class="h3">确认提交</h3>
          <p class="muted" style="margin:8px 0 20px;white-space:pre-line">${escapeText(message)}</p>
          <div class="btn-row" style="margin-top:0;justify-content:flex-end">
            <button class="btn ghost small" data-act="cancel">继续作答</button>
            <button class="btn primary small" data-act="ok">确认提交</button>
          </div>
        </div>
      </div>`;
      document.body.appendChild(mask);
      // 注意：按钮含 data-act 属性，因此只应在按钮被点击时结算，
      // 点击遮罩空白处取消；其余内部区域点击应忽略（否则事件冒泡会立刻把结果判为取消）
      mask.addEventListener('click', (e) => {
        const act = e.target.closest('[data-act]');
        if (act) {
          const ok = act.dataset.act === 'ok';
          mask.remove();
          resolve(ok);
        } else if (e.target === mask) {
          mask.remove();
          resolve(false);
        }
      });
    });
  }

  function finish() {
    const missing = items.length - doneCount();
    const proceed = missing > 0
      ? askConfirm(`还有 ${missing} 题未作答，未作答的题目不会参与计分。确定要提交吗？`)
      : Promise.resolve(true);
    proceed.then((ok) => {
      if (!ok) return;
      const answeredCount = doneCount();
      const an = E.analyze(items, answers);
      const t = util.now();
      const reportObj = {
        code: an.code,
        consistency: an.sc.consistency,
        totalQuestions: items.length,
        primary: an.ms.primary.id,
        isFallback: an.ms.isFallback,
        bestScore: an.ms.bestScore,
        gender: (App.Store.read() || {}).gender || null,
        adult: (App.Store.read() || {}).adult !== false,
        final: answeredCount === items.length, // 是否完整作答
        prank: !!(trap && trap.failed),        // 触发了隐藏的“乱选”机制
        finishedAt: t.full
      };
      App.Store.patch({ answers, report: reportObj });
      location.href = 'result.html';
    });
  }

  App.mount(pageHTML(), {
    afterRender() {
      document.getElementById('choices').addEventListener('click', (e) => {
        const btn = e.target.closest('.choice');
        if (btn) answer(btn.dataset.key);
      });
      document.getElementById('dots').addEventListener('click', (e) => {
        const b = e.target.closest('.q-dot');
        if (b) { idx = Number(b.dataset.i); lastKeyAction = null; maybeTrap(idx); render(); }
      });
      document.getElementById('btnPrev').addEventListener('click', () => go(-1));
      document.getElementById('btnNext').addEventListener('click', () => go(1));
      document.getElementById('btnFinish').addEventListener('click', finish);

      document.addEventListener('keydown', (e) => {
        if (e.target && /input|textarea/i.test(e.target.tagName)) return;
        const k = e.key.toUpperCase();
        if (['1', 'A'].includes(k)) answer('A');
        else if (['2', 'B'].includes(k)) answer('B');
        else if (['3', 'C'].includes(k)) answer('C');
        else if (['4', 'D'].includes(k)) answer('D');
        else if (e.key === 'ArrowRight') go(1);
        else if (e.key === 'ArrowLeft') go(-1);
        else return;
        e.preventDefault();
      });

      // 供自动化测试检查页面状态与绑定事件
      window.__RHODES_TEST = Object.assign(window.__RHODES_TEST || {}, {
        state: () => ({
          idx,
          total: items.length,
          done: doneCount(),
          answers: doneCount(),
          path: location.pathname,
          report: (App.Store.read() || {}).report || null,
          confirmOpen: !!document.querySelector('.modal-mask')
        }),
        items: items.map((it) => ({ dim: it.dim, index: it.index, text: it.text })),
        snapshot: () => ({
          idx,
          trap,
          items: items.map((it, i) => ({ i, key: keyOf(it), text: it.text, shown: keyOf(displayedAt(i)) })),
          answers,
          done: doneCount()
        })
      });

      render();
    }
  });
})();
