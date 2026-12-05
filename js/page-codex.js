/* 干员档案：浏览全部四至六星干员及其性格档案，并支持与本人结果对照 */
(function () {
  'use strict';
  const D = window.RHODES_DATA;
  const E = window.RHODES;
  const App = window.RHODES.App;
  const util = App.util;
  const esc = util.esc;

  const saved = App.Store.read();
  let myRank = null;
  if (saved && saved.selection && saved.answers && Object.keys(saved.answers).length) {
    try {
      const items = E.buildPaper({ plan: saved.selection, depth: saved.mode });
      const an = E.analyze(items, saved.answers);
      myRank = {};
      an.ms.ranked.forEach((r) => { myRank[r.op.id] = Math.round(r.overall); });
      myRank.__primary = an.ms.primary.id;
    } catch (e) { myRank = null; }
  }

  const state = { rarity: 0, cls: '', sort: 'rarity' };
  const idParam = util.qs('id');

  const CLASSES = ['先锋', '近卫', '重装', '狙击', '术师', '医疗', '辅助', '特种'];
  const RARITIES = [6, 5, 4];
  /** 图鉴只收录四至六星干员 */
  const CODEX_OPS = D.operators.filter((o) => o.rarity >= 4);

  function list() {
    let arr = CODEX_OPS.slice();
    if (state.rarity) arr = arr.filter((o) => o.rarity === state.rarity);
    if (state.cls) arr = arr.filter((o) => o.className === state.cls);
    if (state.sort === 'rarity') arr.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name, 'zh'));
    else if (state.sort === 'fit' && myRank) arr.sort((a, b) => (myRank[b.id] || 0) - (myRank[a.id] || 0));
    else arr.sort((a, b) => String(D.factions[a.faction] && D.factions[a.faction].name).localeCompare(String(D.factions[b.faction] && D.factions[b.faction].name), 'zh') || a.name.localeCompare(b.name, 'zh'));
    return arr;
  }

  function tile(op) {
    const fit = myRank ? myRank[op.id] : null;
    const isPrimary = myRank && myRank.__primary === op.id;
    return `<a class="op-tile ${'r' + op.rarity}" data-op="${op.id}" href="codex.html?id=${encodeURIComponent(op.id)}">
      <span class="rarity-edge"></span>
      <span class="tile-figure">${App.portraitHTML(op, 120, 'full')}</span>
      <span class="tile-in">
        <span class="t-name">${esc(op.name)}</span>
        <span class="t-stars">${util.starStr(op.rarity)} · ${esc(op.className)}</span>
        <span class="t-type">${esc(op.type)}</span>
        ${fit != null ? `<span class="mini-bar"><i style="width:${fit}%"></i></span><span class="t-fit">匹配度 ${fit}${isPrimary ? ' · 最接近' : ''}</span>` : ''}
      </span>
    </a>`;
  }

  function gridHTML() {
    const arr = list();
    if (!arr.length) return '<p class="muted">没有符合条件的干员。</p>';
    return arr.map(tile).join('');
  }

  function pageHTML() {
    const total = D.operators.filter((o) => o.rarity >= 4).length;
    return `
    <div class="kicker">CODEX · 干员档案</div>
    <h1 class="h1" style="font-size:32px">干员性格档案库</h1>
    <p class="muted" style="max-width:820px">
      本库收录 ${total} 位四至六星干员的性格档案与立绘。
      标签为档案整理者（PRTS）依据干员语音、档案与剧情线索归纳的主观印象，供比对参考。
      ${myRank ? '<b class="gold">已载入你的测评结果，卡片上显示与你的匹配度。</b>' : ''}
    </p>

    <div class="codex-toolbar">
      <input class="search" id="search" placeholder="搜索干员名 / 职业 / 阵营 / 风格…" aria-label="搜索干员">
      <div class="filters" id="rarityFilters">
        <button class="filter ${state.rarity === 0 ? 'on' : ''}" data-r="0">全部星级</button>
        ${RARITIES.map((r) => `<button class="filter ${state.rarity === r ? 'on' : ''}" data-r="${r}">${r}★</button>`).join('')}
      </div>
      <div class="filters" id="classFilters">
        <button class="filter on" data-c="">全部职业</button>
        ${CLASSES.map((c) => `<button class="filter" data-c="${c}">${c}</button>`).join('')}
      </div>
      <div class="filters" id="sortFilters">
        <button class="filter on" data-s="rarity">按星级</button>
        <button class="filter" data-s="faction">按阵营</button>
        ${myRank ? '<button class="filter" data-s="fit">按匹配度</button>' : ''}
      </div>
    </div>

    <div class="mono dim" style="font-size:12px;margin-bottom:12px" id="count"></div>
    <div class="codex-grid" id="grid">${gridHTML()}</div>

    <div class="rule"></div>
    <section class="grid g3">
      ${D.dimGroups.map((g) => `<div class="axis-card"><h4>${g.id} · ${g.en}</h4>
        <div class="axis-pair"><div class="side"><b style="color:${D.dims[g.axes[0]].color}">${D.dims[g.axes[0]].name}</b><span class="dim" style="font-size:11px">${D.dims[g.axes[0]].en}</span></div><div class="vs">VS</div><div class="side" style="text-align:right"><b style="color:${D.dims[g.axes[1]].color}">${D.dims[g.axes[1]].name}</b><span class="dim" style="font-size:11px">${D.dims[g.axes[1]].en}</span></div></div>
        <p>${esc(D.dims[g.axes[0]].desc)}</p></div>`).join('')}
    </section>`;
  }

  function modal(op) {
    const fac = D.factions[op.faction] || { name: op.faction, tag: '' };
    const dims = Object.keys(op.v).sort((a, b) => op.v[b] - op.v[a]);
    const fit = myRank ? myRank[op.id] : null;
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.innerHTML = `<div class="modal ${'r' + op.rarity}" role="dialog" aria-modal="true" aria-label="${esc(op.name)} 档案">
      <button class="modal-close" aria-label="关闭">×</button>
      <div class="modal-head">
        ${App.portraitHTML(op, 96)}
        <div>
          <div class="op-stars">${util.starStr(op.rarity)}</div>
          <div class="op-name" style="font-size:24px">${esc(op.name)}</div>
          <div class="op-tags" style="margin-top:8px">
            <span class="tag">${esc(op.className)}</span><span class="tag">${esc(fac.name)}</span>
            <span class="tag">${esc(op.type)}</span>
          </div>
        </div>
      </div>
      <div class="modal-body">
        <blockquote class="op-quote" style="--rc:var(--rc)">「${esc(op.quote)}」</blockquote>
        <p class="op-bio">${esc(op.bio)}</p>
        <h3 class="h3">性格维度</h3>
        <div class="dims-inline">
          ${dims.map((d) => `<span class="${op.v[d] === 2 ? 'top' : ''}" style="color:${D.dims[d].color};border-color:${op.v[d] === 2 ? 'currentColor' : ''}">${D.dims[d].name} ${op.v[d] === 2 ? '★★' : '★'}</span>`).join('')}
        </div>
        ${fit != null ? `<div class="match-badge"><b>${fit}</b><span>与你（本机最近一次测评）的匹配度</span></div>` : '<p class="dim" style="font-size:12px">完成测评后，这里会显示你与该干员的匹配度。</p>'}
      </div>
    </div>`;
    document.body.appendChild(mask);
    const close = () => mask.remove();
    mask.addEventListener('click', (e) => { if (e.target === mask || e.target.classList.contains('modal-close')) close(); });
    document.addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); }
    });
  }

  App.mount(pageHTML(), {
    afterRender() {
      const update = () => {
        const arr = list();
        document.getElementById('grid').innerHTML = gridHTML();
        document.getElementById('count').textContent = `显示 ${arr.length} / ${CODEX_OPS.length} 位干员`;
      };
      document.getElementById('search').addEventListener('input', (e) => {
        const kw = e.target.value.trim();
        state.kw = kw;
        document.getElementById('grid').innerHTML = keywordGrid(kw);
        const n = document.querySelectorAll('#grid .op-tile').length;
        document.getElementById('count').textContent = `显示 ${n} / ${CODEX_OPS.length} 位干员${kw ? '（关键词：' + kw + '）' : ''}`;
      });
      document.getElementById('rarityFilters').addEventListener('click', (e) => {
        const b = e.target.closest('[data-r]');
        if (!b) return;
        state.rarity = Number(b.dataset.r);
        document.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x === b));
        update();
      });
      document.getElementById('classFilters').addEventListener('click', (e) => {
        const b = e.target.closest('[data-c]');
        if (!b) return;
        state.cls = b.dataset.c;
        document.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === b));
        update();
      });
      document.getElementById('sortFilters').addEventListener('click', (e) => {
        const b = e.target.closest('[data-s]');
        if (!b) return;
        state.sort = b.dataset.s;
        document.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x === b));
        update();
      });
      document.getElementById('grid').addEventListener('click', (e) => {
        const a = e.target.closest('[data-op]');
        if (!a) return;
        e.preventDefault();
        const op = CODEX_OPS.find((o) => o.id === a.dataset.op);
        if (op) modal(op);
      });
      update();
      if (idParam) {
        const op = CODEX_OPS.find((o) => o.id === idParam);
        if (op) modal(op);
      }
    }
  });

  function keywordGrid(kw) {
    const k = kw.toLowerCase();
    const arr = CODEX_OPS.filter((o) => {
      const fac = D.factions[o.faction];
      const hay = [o.name, o.className, o.type, o.bio, fac && fac.name, fac && fac.tag].join(' ').toLowerCase();
      return hay.includes(k);
    });
    return arr.length ? arr.map(tile).join('') : '<p class="muted">没有找到符合条件的干员。</p>';
  }
})();
