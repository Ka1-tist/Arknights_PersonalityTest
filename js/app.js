/* =========================================================
 * 明日方舟 · 干员性格测评 —— 页面公共外壳
 * 所有页面都是同一套静态 HTML，通过 <body data-page="x"> 由 JS 渲染
 * 注意：不使用 ES Module，直接 file:// 双击打开也能完整运行
 * ========================================================= */
(function (root) {
  'use strict';
  const D = root.RHODES_DATA;
  const E = root.RHODES;

  const NAV = [
    { id: 'home', href: 'index.html', label: '首页', sub: 'TERMINAL' },
    { id: 'codex', href: 'codex.html', label: '干员档案', sub: 'CODEX' },
    { id: 'manual', href: 'manual.html', label: '测评手册', sub: 'MANUAL' }
  ];

  /* ---------------- 存储 ---------------- */
  const LS_KEY = 'rhodes.persona.v1';
  const Store = {
    read() {
      try {
        const raw = JSON.parse(localStorage.getItem(LS_KEY));
        // 防御：损坏数据或非对象时视为空，避免整页崩溃
        return raw && typeof raw === 'object' ? raw : null;
      } catch (e) {
        return null;
      }
    },
    write(obj) {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(obj));
        return true;
      } catch (e) {
        return false;
      }
    },
    /** 合并式写入：局部字段更新，保留已有数据（如已完成的报告） */
    patch(patch) {
      const cur = Store.read() || {};
      const next = Object.assign({}, cur, patch);
      Store.write(next);
      return next;
    },
    clear() {
      try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignore */ }
    }
  };

  /* ---------------- 工具 ---------------- */
  const util = {
    qs(name) {
      return new URLSearchParams(location.search).get(name);
    },
    esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },
    pad(n, len) {
      return String(n).padStart(len || 2, '0');
    },
    now() {
      const d = new Date();
      const p = util.pad;
      return {
        date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
        time: `${p(d.getHours())}:${p(d.getMinutes())}`,
        stamp: `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`,
        full: `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
      };
    },
    download(filename, text, mime) {
      const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 800);
    },
    toast(msg, type) {
      let el = document.getElementById('toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'toast';
        el.className = 'toast';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.className = 'toast show ' + (type || '');
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.className = 'toast ' + (type || ''); }, 2600);
    },
    rarityClass(r) { return 'r' + r; },
    starStr(r) { return '★'.repeat(r); },
    /** 路径：因为在同一目录下，直接用相对文件名即可（file:// 也安全） */
    href(name) { return name; }
  };

  /* ---------------- 干员头像 ---------------- */
  const CLASS_GLYPH = {
    '先锋': '⟐', '近卫': '⚔', '重装': '⬢', '狙击': '◎', '术师': '✶', '医疗': '✚', '辅助': '❖', '特种': '✧'
  };
  /** 无头像时的兜底：职业符号 + 名字首字（SVG） */
  function portraitSVG(op, size) {
    const s = size || 120;
    const fac = D.factions[op.faction] || { tag: 'RHODES' };
    const c1 = { 6: '#c9a25a', 5: '#b8a9c9', 4: '#8fa6bb', 2: '#6f7b72' }[op.rarity] || '#8fa6bb';
    const initials = /^[A-Za-z]/.test(op.name) ? op.name.slice(0, 3).toUpperCase() : op.name.slice(0, 1);
    return `<svg class="portrait" viewBox="0 0 120 120" width="${s}" height="${s}" aria-hidden="true">
      <defs>
        <linearGradient id="g${op.id}${s}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${c1}" stop-opacity="0.85"/>
          <stop offset="1" stop-color="#14181c" stop-opacity="0.95"/>
        </linearGradient>
        <pattern id="p${op.id}${s}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1.5"/>
        </pattern>
      </defs>
      <rect width="120" height="120" fill="url(#g${op.id}${s})"/>
      <rect width="120" height="120" fill="url(#p${op.id}${s})"/>
      <path d="M0 96 L120 64 L120 120 L0 120 Z" fill="#0d1013" opacity="0.55"/>
      <text x="60" y="62" text-anchor="middle" font-size="34" font-family="serif" fill="#ffffff" opacity="0.92">${CLASS_GLYPH[op.className] || '◆'}</text>
      <text x="60" y="86" text-anchor="middle" font-size="15" font-family="sans-serif" fill="#ffffff" opacity="0.88">${util.esc(initials)}</text>
      <text x="6" y="112" font-size="8" font-family="monospace" fill="#ffffff" opacity="0.5">${util.esc(fac.tag)}</text>
    </svg>`;
  }
  const AVATARS = (D.avatars && D.avatars) || {};
  /** 返回显示用 HTML：有 arkwaifu 立绘则用 <img>，加载失败自动回退为 SVG 占位 */
  function portraitHTML(op, size, extraClass) {
    const s = size || 120;
    const av = AVATARS[op.id];
    if (!av || !av.url) return portraitSVG(op, s);
    const fallback = util.esc(portraitSVG(op, s));
    return `<img class="portrait ${extraClass || ''}" src="${util.esc(av.url)}" width="${s}" height="${s}"
      alt="${util.esc(op.name)} 立绘" loading="lazy" decoding="async" referrerpolicy="no-referrer"
      data-fallback="${fallback}"
      onerror="this.onerror=null;this.outerHTML=this.getAttribute('data-fallback')">`;
  }
  /** 头像数据来源（用于页脚署名） */
  const AVATAR_CREDIT = { source: 'arkwaifu.cc', count: Object.keys(AVATARS).length };

  /* ---------------- 右上角基础背景 ---------------- */
  function backdrop() {
    return `<div class="backdrop" aria-hidden="true">
      <div class="bd-grid"></div>
      <div class="bd-scan"></div>
      <div class="bd-glow"></div>
      <div class="bd-hazard"></div>
    </div>`;
  }

  function renderLoader() {
    return `<div class="app">${backdrop()}
      <div class="boot" role="status"><div class="boot-ring"></div><div class="boot-text">RHODES ISLAND · PRTS 连接中…</div></div>
    </div>`;
  }

  function header(active) {
    const items = NAV.map((n) => {
      const on = n.id === active ? ' active' : '';
      return `<a class="nav-item${on}" href="${n.href}" data-nav="${n.id}">
        <span class="nav-label">${n.label}</span><span class="nav-sub">${n.sub}</span></a>`;
    }).join('');
    return `<header class="topbar">
      <a class="brand" href="index.html" aria-label="返回首页">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-text"><b>RHODES ISLAND</b><i>干员性格测评系统</i></span>
      </a>
      <nav class="nav" aria-label="主导航">${items}</nav>
      <div class="clock" id="clock" aria-hidden="true">--:--</div>
    </header>`;
  }

  function footer() {
    return `<footer class="foot">
      <div class="foot-note">
        非商业同人作品，与鹰角网络及《明日方舟》官方无关；干员立绘来自
        <a href="https://arkwaifu.cc" target="_blank" rel="noreferrer noopener">arkwaifu.cc</a>，版权归鹰角网络所有。
        结果仅供娱乐与自我认识参考，不构成心理诊断。
      </div>
    </footer>`;
  }

  /* ---------------- 图标集 ---------------- */
  const ICON = {
    arrow: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h13M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>',
    dice: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><circle cx="15" cy="15" r="1.4" fill="currentColor"/><circle cx="9" cy="15" r="1.4" fill="currentColor"/><circle cx="15" cy="9" r="1.4" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
    print: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 9V3h10v6M7 17H4V9h16v8h-3M7 13h10v8H7z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    save: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M19 12H6M12 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
  };

  /* ---------------- 渲染到 #app ---------------- */
  function mount(html, opts) {
    const app = document.getElementById('app');
    if (!app) return;
    const page = document.body.getAttribute('data-page') || '';
    app.innerHTML = `${backdrop()}${header(page)}<main class="main" id="main">${html}</main>${footer()}`;
    if (opts && opts.afterRender) opts.afterRender(app);
    startClock();
    window.scrollTo(0, 0);
  }

  let clockTimer = null;
  function startClock() {
    const el = document.getElementById('clock');
    if (!el) return;
    const tick = () => {
      const d = new Date();
      el.textContent = `LMD ${d.getFullYear()}.${util.pad(d.getMonth() + 1)}.${util.pad(d.getDate())} ${util.pad(d.getHours())}:${util.pad(d.getMinutes())}`;
    };
    tick();
    clearInterval(clockTimer);
    clockTimer = setInterval(tick, 20000);
  }

  function missing() {
    return `<div class="panel center-panel">
      <div class="panel-tag">NO DATA</div>
      <h2 class="h2">尚未找到测评记录</h2>
      <p class="muted">请先完成一次测评。</p>
      <div class="btn-row"><a class="btn primary" href="index.html?start=1">开始测评 ${ICON.arrow}</a></div>
    </div>`;
  }

  root.RHODES.App = {
    NAV, Store, util, ICON, portraitSVG, portraitHTML, AVATARS, AVATAR_CREDIT, mount, missing, renderLoader, backdrop, CLASS_GLYPH
  };
})(window);
