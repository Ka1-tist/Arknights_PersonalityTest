/* 结果页：读取已保存的作答并生成完整报告 */
(function () {
  'use strict';
  const D = window.RHODES_DATA;
  const E = window.RHODES;
  const App = window.RHODES.App;
  const V = window.RHODES.Views;
  const util = App.util;

  const saved = App.Store.read();
  if (!saved || !saved.selection || !saved.answers || !Object.keys(saved.answers).length) {
    App.mount(App.missing());
    return;
  }

  const items = E.buildPaper({ plan: saved.selection, depth: saved.mode });
  // 若作答时生成了陷阱题，它替换掉了原位置的那一题，这里同步还原
  if (saved.trap && saved.trap.slot != null && saved.trap.oppKey) {
    const [d, i] = saved.trap.oppKey.split('#');
    items[saved.trap.slot] = { dim: d, index: Number(i), text: D.questions[d][Number(i)].t };
  }
  if (!items.length) {
    App.mount(App.missing());
    return;
  }

  const answered = items.filter((it) => saved.answers[it.dim + '#' + it.index]).length;
  /** 已提交的“乱选”标记（答卷中直接选择同一选项的情况由引擎自动判定） */
  const pranked = !!(saved.report && saved.report.prank);
  const complete = answered === items.length;
  const reportFinal = !!(saved.report && saved.report.final);
  // 只有“完整作答”或“明确选择按已完成部分生成报告”时才展示报告
  if (!complete && !reportFinal) {
    renderPending();
    return;
  }
  renderReport();

  function pinnedMachine() {
    const machines = D.operators.filter((o) => o.rarity === 2);
    if (!machines.length) return null;
    const id = saved.report && saved.report.primary;
    return machines.find((o) => o.id === id) || machines[0];
  }

  function renderPending() {
    const html = `<div class="panel center-panel">
      <div class="panel-tag">PENDING</div>
      <h2 class="h2">试卷尚未完成</h2>
      <p class="muted">本试卷共 ${items.length} 题，已完成 ${answered} 题。可以继续作答，也可以直接按已完成部分生成报告（未作答题目不计分）。</p>
      <div class="btn-row">
        <a class="btn primary" href="test.html?resume=1">继续作答</a>
        <button class="btn ghost" id="btnAnyway">直接提交并查看结果</button>
        <a class="btn ghost" href="index.html">返回首页</a>
      </div>
    </div>`;
    App.mount(html, {
      afterRender() {
        document.getElementById('btnAnyway').addEventListener('click', () => {
          const r = makeReport(false);
          App.Store.patch({ report: r });
          // 同步内存中的 saved，避免仍按“未提交”状态判断
          saved.report = r;
          if (!pranked && r.prank) { location.reload(); return; }
          renderReport(); // 直接就地渲染，不依赖页面刷新
        });
      }
    });
  }

  function makeReport(final) {
    const an = E.analyze(items, saved.answers);
    const t = util.now();
    return {
      code: an.code,
      consistency: an.sc.consistency,
      totalQuestions: items.length,
      answered: items.filter((it) => saved.answers[it.dim + '#' + it.index]).length,
      primary: an.ms.primary.id,
      isFallback: an.ms.isFallback,
      prank: !!an.ms.pranked,
      bestScore: an.ms.bestScore,
      final,
      finishedAt: t.full
    };
  }

  function renderReport() {
    const an = E.analyze(items, saved.answers);
    // 报告若已提交为“乱选”，锁定为二星机械干员，避免通过修改本地数据绕过隐藏机制
    const prankedNow = pranked || !!(saved.report && saved.report.prank);
    if (prankedNow) {
      const m = pinnedMachine();
      an.ms.primary = m;
      an.ms.isFallback = true;
      an.ms.pranked = true;
      an.ms.weak = false;
    }
    V.setAnalysis(an);
    const meta = saved.report || makeReport(false);
    const html = `
      <div class="kicker">REPORT · 测评报告</div>
      <h1 class="h1" style="font-size:32px;margin-bottom:6px">你的干员档案已完成比对</h1>
      <p class="muted" style="margin-top:0">
        ${saved.mode === 'deep' ? '完整测评' : '快速测评'} · 共 ${items.length} 题 · ${meta.finishedAt ? '完成于 ' + util.esc(meta.finishedAt) : '本次评估'}
        ${saved.gender ? ' · 选题依据：' + util.esc(saved.gender + ' · ' + (saved.adult === false ? '未满 18 岁' : '已成年')) + '（仅用于抽题，不影响结果）' : ''}
      </p>
      ${prankedNow ? '<p class="fallback-note" style="max-width:900px">⚠ 系统检测到你在作答过程中反复选择同一个选项，甚至对含义相反的题目也给出了同样的答案。</p>' : ''}
      ${!prankedNow && (an.ms.weak || an.ms.flat) ? '<p class="fallback-note" style="max-width:900px;border-color:var(--line-strong);color:var(--text-2)">⚠ 本次匹配偏弱：你的画像与现有四至六星干员档案的重合度不高，结果已按“最接近”强制匹配，仅供参考。</p>' : ''}
      ${!meta.final && saved.report ? '<p class="fallback-note" style="max-width:900px;border-color:var(--line-strong);color:var(--text-2)">⚠ 本报告按已完成部分生成（未作答题目不计分），完整作答会更准确。</p>' : ''}
      ${!prankedNow && an.sc.consistency < D.matchConfig.consistMin ? '<p class="fallback-note" style="max-width:900px;border-color:var(--line-strong);color:var(--text-2)">⚠ 作答一致性偏低：同一特质的正反两面回答并不一致，结果仅供参考，建议增加题量重测。</p>' : ''}
      ${V.reportCore(an)}
    `;
    App.mount(html, {
      afterRender() {
        V.animateBars();
        document.getElementById('btnPrint').addEventListener('click', () => window.print());
        document.getElementById('btnText').addEventListener('click', () => {
          const t = util.now();
          util.download(`罗德岛性格测评_${t.stamp}.txt`, V.textReport(an));
          util.toast('文本报告已导出');
        });
        // 备选干员点击 → 跳转档案
        document.getElementById('altList').addEventListener('click', (e) => {
          const row = e.target.closest('[data-op]');
          if (row) location.href = 'codex.html?id=' + encodeURIComponent(row.dataset.op);
        });
      }
    });
  }
})();
