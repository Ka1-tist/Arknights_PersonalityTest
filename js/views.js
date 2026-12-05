/* =========================================================
 * 明日方舟 · 干员性格测评 —— 视图组件（报告、雷达图、干员卡片）
 * ========================================================= */
(function (root) {
  'use strict';
  const D = root.RHODES_DATA;
  const E = root.RHODES;
  const App = root.RHODES.App;
  const util = App.util;
  const esc = util.esc;

  /* ---------------- 雷达图 ---------------- */
  function radarSVG(an, size) {
    const S = size || 380;
    const c = S / 2;
    const r = S * 0.34;
    const n = E.DIM_IDS.length;
    const pt = (i, radius) => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      return [c + Math.cos(a) * radius, c + Math.sin(a) * radius];
    };
    let svg = `<svg class="radar" viewBox="0 0 ${S} ${S}" role="img" aria-label="性格维度雷达图">`;
    for (let ring = 1; ring <= 4; ring++) {
      const rr = (r * ring) / 4;
      const pts = [];
      for (let i = 0; i < n; i++) pts.push(pt(i, rr).map((v) => v.toFixed(1)).join(','));
      svg += `<polygon class="grid-line" points="${pts.join(' ')}"/>`;
    }
    for (let i = 0; i < n; i++) {
      const [x, y] = pt(i, r);
      svg += `<line class="axis-line" x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
    }
    const vals = E.DIM_IDS.map((d) => Math.max(0.06, an.sc.u[d] || 0));
    const poly = vals.map((v, i) => pt(i, r * v).map((x) => x.toFixed(1)).join(',')).join(' ');
    svg += `<polygon class="area" points="${poly}"/>`;
    vals.forEach((v, i) => {
      const [x, y] = pt(i, r * v);
      svg += `<circle class="dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`;
    });
    E.DIM_IDS.forEach((d, i) => {
      const [x, y] = pt(i, r + 20);
      const dim = D.dims[d];
      const anchor = Math.abs(x - c) < 8 ? 'middle' : x > c ? 'start' : 'end';
      svg += `<text class="lbl" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}">${dim.name}</text>`;
    });
    svg += '</svg>';
    return svg;
  }

  /* ---------------- 维度条 ---------------- */
  function dimRows(onlyGroup) {
    const groups = onlyGroup
      ? D.dimGroups.filter((g) => g.id === onlyGroup)
      : D.dimGroups;
    return groups
      .map((g) => {
        const rows = g.axes
          .map((id) => {
            const dim = D.dims[id];
            const info = currentAnalysis && currentAnalysis.dims[id];
            const pct = info ? info.pct : 0;
            const grade = info ? info.grade.label : '-';
            return `<div class="dim-row" style="--dc:${dim.color}">
              <div class="dim-name"><i>${dim.icon}</i>${dim.name}</div>
              <div class="dim-track"><div class="dim-fill" data-w="${pct}"></div></div>
              <div class="dim-val"><span class="grade ${grade}">${grade}</span> ${pct}</div>
            </div>`;
          })
          .join('');
        return `<div class="dim-group-title">${g.id} · ${g.en} <span>${g.title}</span></div>${rows}`;
      })
      .join('');
  }

  let currentAnalysis = null;

  /* ---------------- 评语块 ---------------- */
  function commentHTML(an) {
    const opLines = root.RHODES.Compose.operatorComment(an);
    const rdLines = root.RHODES.Compose.readerComment(an);
    const op = an.ms.primary;
    return `
      <div class="comment">
        <p>${opLines.join('</p><p>')}</p>
      </div>
      <div class="rule"></div>
      <h3 class="h3">▍ 性格侧写</h3>
      <div class="comment">
        <p>${rdLines.join('</p><p>')}</p>
      </div>
      <div class="rule"></div>
      <h3 class="h3">▍ 编队评定</h3>
      <div class="comment">
        <p>${esc(root.RHODES.Compose.narrative(an))}</p>
        <p class="dim mono">评估印记：${esc(an.code)} ／ 样本 ${an.sc.total} 题 ／ 有效作答 ${an.sc.total - an.sc.unanswered} ／ 一致性 ${an.sc.consistency}% ／ ${
      an.sc.consistency < D.matchConfig.consistMin
        ? '⚠ 作答一致性偏低，建议重测或增加题量后再参考本结论'
        : '作答一致性正常'
    }</p>
        <p class="dim">（本结论基于现有四至六星干员档案）</p>
      </div>`;
  }

  /* ---------------- 主要干员卡片 ---------------- */
  function opCard(op, an) {
    const fac = D.factions[op.faction] || { name: op.faction, tag: '' };
    const ms = an.ms;
    const hit = an.ms.ranked.find((r) => r.op.id === op.id);
    // 二星机械干员不在常规比对列表里（乱选结果），此时沿用引擎给出的匹配度
    const score = Math.round(hit ? hit.overall : (an.ms.bestScore || 0));
    return `<div class="op-card ${'r' + op.rarity}">
      <div class="rarity-bar"></div>
      <div class="op-figure">${App.portraitHTML(op, 320, 'full')}</div>
      <div class="op-head">
        <div class="op-stars">${util.starStr(op.rarity)}</div>
        <div class="op-name">${esc(op.name)}</div>
        <div class="op-tags">
          <span class="tag">${esc(op.className)}</span>
          <span class="tag">${esc(fac.name)}</span>
          <span class="tag">${esc(op.type)}</span>
        </div>
      </div>
      <div class="op-body">
        <blockquote class="op-quote">「${esc(op.quote)}」</blockquote>
        <p class="op-bio">${esc(op.bio)}</p>
        <div class="match-badge"><b>${score}</b><span>性格匹配度 / 100</span></div>
        ${ms.close ? '<div class="fallback-note" style="border-color:var(--line-strong);color:var(--text-2)">与紧随其后的干员差距极小的「多重镜像」，请同时参考备选名单</div>' : ''}
      </div>
    </div>`;
  }

  /* ---------------- 备选名单 ---------------- */
  function altList(an) {
    const list = an.ms.top.slice(0, D.matchConfig.topK);
    if (!list.length) return '<p class="muted">无备选档案。</p>';
    return list
      .map((r) => {
        const op = r.op;
        const pct = Math.round(r.overall);
        return `<div class="alt-item ${'r' + op.rarity}" data-op="${op.id}">
        ${App.portraitHTML(op, 54)}
        <div>
          <div class="alt-name">${esc(op.name)} <span class="dim" style="font-size:12px">${util.starStr(op.rarity)} · ${esc(op.className)}</span></div>
          <div class="alt-sub">${esc(op.type)} ／ ${esc(op.faction)}</div>
          <div class="mini-bar"><i style="width:${pct}%"></i></div>
        </div>
        <div class="alt-score">${pct}<small>匹配度</small></div>
      </div>`;
      })
      .join('');
  }

  /* ---------------- 维度轴解析 ---------------- */
  function axisBars(an) {
    return D.dimGroups
      .map((g) => {
        const [a, b] = g.axes;
        const da = D.dims[a];
        const db = D.dims[b];
        const ua = an.sc.u[a];
        const ub = an.sc.u[b];
        const total = ua + ub || 1;
        const leftPct = Math.round((ua / total) * 100);
        return `<div class="ratio-row">
          <span style="color:${da.color}">${da.name}</span>
          <div class="ratio" style="--c1:${da.color};--c2:${db.color}">
            <i style="left:0;width:${leftPct}%"></i>
            <span class="mid"></span>
          </div>
        </div>
        <div class="ratio-row" style="padding-top:0;padding-bottom:10px">
          <span></span>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted)">
            <span>${da.high.split('，')[0]}</span><span>${db.high.split('，')[0]}</span>
          </div>
        </div>`;
      })
      .join('');
  }

  /* ---------------- 完整结果区 ---------------- */
  function reportCore(an) {
    currentAnalysis = an;
    const op = an.ms.primary;
    const syn = root.RHODES.Compose.synergyList(an, 3);
    const t = util.now();
    return `
      <section class="report-block">
        <div class="report-top">
          ${opCard(op, an)}
          <div class="panel">
            <div class="panel-tag">PERSONA PROFILE</div>
            <div class="typecode">${esc(an.code)}</div>
            <p class="thesis">${esc(D.dims[an.strengths[0]].high)}</p>
            <div class="metric-row" style="margin-top:18px">
              <div class="metric"><b>${util.pad(an.sc.total)}</b><span>题目数量</span></div>
              <div class="metric"><b>${an.sc.consistency}<small style="font-size:14px">%</small></b><span>作答一致性</span></div>
              <div class="metric"><b>${D.operators.filter((o) => o.rarity >= 4).length}<small style="font-size:14px">位</small></b><span>比对干员</span></div>
              <div class="metric"><b style="font-size:15px;line-height:1.9">${t.date}<br>${t.time}</b><span>评估时间</span></div>
            </div>
            <div class="rule"></div>
            <div class="synergy">
              ${syn.length ? syn.map((s) => `<div class="sy"><b>${esc(s.name)}</b><span class="dim">${s.dims.map((d) => D.dims[d].name).join('·')}</span></div>`).join('') : '<div class="dim">未形成显著的特质组合</div>'}
            </div>
          </div>
        </div>
      </section>

      <section class="report-block panel">
        <div class="panel-tag">COMMENT</div>
        <h2 class="h2" style="margin-top:16px">评语 · 「${esc(op.name)}」视角</h2>
        ${commentHTML(an)}
      </section>

      <section class="report-block grid g2">
        <div class="panel">
          <div class="panel-tag">DIMENSIONS</div>
          <h3 class="h3" style="margin-top:16px">性格维度 · 十二维</h3>
          ${dimRows()}
        </div>
        <div class="panel">
          <div class="panel-tag">RADAR</div>
          <h3 class="h3" style="margin-top:16px">能力雷达</h3>
          <div class="radar-wrap">${radarSVG(an, 400)}</div>
          <p class="dim" style="font-size:12px;margin:0">越靠近外缘表示该维度越突出；评级由各维度得分率换算而来。</p>
        </div>
      </section>

      <section class="report-block grid g2">
        <div class="panel">
          <div class="panel-tag">AXES</div>
          <h3 class="h3" style="margin-top:16px">对立轴倾向</h3>
          ${axisBars(an)}
        </div>
        <div class="panel">
          <div class="panel-tag">ALTERNATIVES</div>
          <h3 class="h3" style="margin-top:16px">备选干员 · TOP ${an.ms.top.length}</h3>
          <div id="altList">${altList(an)}</div>
          <p class="dim" style="font-size:12px;margin-top:12px">点击任意备选干员可查看档案详情。匹配度越高，说明其性格档案与你的画像越接近。</p>
        </div>
      </section>

      <section class="report-block panel">
        <div class="panel-tag">TRAINING</div>
        <h3 class="h3" style="margin-top:16px">关注维度</h3>
        <div class="grid g3">
          ${an.weaknesses
            .slice(0, 3)
            .map(
              (d) => `<div class="feature"><div class="f-icon" style="color:${D.dims[d].color}">${D.dims[d].icon}</div>
            <h3>${D.dims[d].name} · ${D.dims[d].en}</h3><p>${esc(D.dims[d].low)}</p></div>`
            )
            .join('')}
        </div>
        <div class="btn-row">
          <a class="btn primary" href="index.html?start=1">再测一次 ${App.ICON.arrow}</a>
          <a class="btn ghost" href="codex.html">查看干员档案</a>
          <button class="btn ghost" id="btnPrint">${App.ICON.print} 打印 / 导出 PDF</button>
          <button class="btn ghost" id="btnText">${App.ICON.save} 导出文本报告</button>
          <a class="btn ghost" href="manual.html">了解计分方式</a>
        </div>
      </section>`;
  }

  function textReport(an) {
    const op = an.ms.primary;
    const t = util.now();
    const lines = [];
    lines.push('════════ RHODES ISLAND · 干员性格测评报告 ════════');
    lines.push(`评估时间：${t.full}`);
    lines.push(`性格印记：${an.code}`);
    lines.push(`题目数量：${an.sc.total}　一致性：${an.sc.consistency}%`);
    lines.push('');
    lines.push(`【匹配干员】${op.rarity}★ ${op.name} · ${op.className} · ${op.faction}`);
    lines.push(`风格：${op.type}`);
    lines.push(`匹配度：${Math.round(an.ms.ranked[0].overall)} / 100`);
    lines.push(`台词：「${op.quote}」`);
    lines.push(`简介：${op.bio}`);
    lines.push('');
    lines.push('【评语 · 干员视角】');
    root.RHODES.Compose.operatorComment(an).forEach((l) => lines.push('  ' + l));
    lines.push('');
    lines.push('【评语 · 性格侧写】');
    root.RHODES.Compose.readerComment(an).forEach((l) => lines.push('  ' + l));
    lines.push('');
    lines.push('【编队评定】');
    lines.push('  ' + root.RHODES.Compose.narrative(an));
    lines.push('');
    lines.push('【十二维度】');
    E.DIM_IDS.forEach((d) => {
      const info = an.dims[d];
      lines.push(`  ${info.pad ? '' : ''}${D.dims[d].name}(${d})  ${String(info.pct).padStart(3)}  ${info.grade.label}`);
    });
    lines.push('');
    lines.push('【备选干员】');
    an.ms.top.slice(0, D.matchConfig.topK).forEach((r, i) => {
      lines.push(`  ${i + 1}. ${r.op.rarity}★ ${r.op.name}（${r.op.className}）匹配度 ${Math.round(r.overall)}`);
    });
    lines.push('');
    lines.push('──────────────────────────────────────────');
    lines.push('本报告为娱乐性质的同人测评，不构成心理诊断。');
    return lines.join('\n');
  }

  root.RHODES.Views = {
    radarSVG,
    dimRows,
    commentHTML,
    opCard,
    altList,
    reportCore,
    textReport,
    setAnalysis(an) { currentAnalysis = an; },
    animateBars(scope) {
      requestAnimationFrame(() => {
        (scope || document).querySelectorAll('.dim-fill').forEach((el) => {
          el.style.width = (el.getAttribute('data-w') || 0) + '%';
        });
      });
    }
  };
})(window);
