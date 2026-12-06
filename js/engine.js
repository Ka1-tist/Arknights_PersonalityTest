/* =========================================================
 * 明日方舟 · 干员性格测评 —— 计分与匹配引擎（纯逻辑，无 DOM 依赖）
 * ========================================================= */
(function (root) {
  'use strict';
  const D = root.RHODES_DATA;
  const DIM_IDS = Object.keys(D.dims);
  const CFG = D.matchConfig;
  /* ---------------- 数学工具 ---------------- */
  function normalize(profile) {
    const vals = DIM_IDS.map((d) => profile[d] || 0);
    const min = Math.min.apply(null, vals);
    const max = Math.max.apply(null, vals);
    const span = Math.max(1, max - min);
    const out = {};
    DIM_IDS.forEach((d, i) => { out[d] = (vals[i] - min) / span; });
    return out;
  }
  function cos(a, b) {
    let dot = 0, na = 0, nb = 0;
    for (const d of DIM_IDS) { dot += a[d] * b[d]; na += a[d] * a[d]; nb += b[d] * b[d]; }
    return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mean = (arr) => arr.reduce((s, v) => s + v, 0) / (arr.length || 1);
  function stdev(arr) {
    const m = mean(arr);
    return Math.sqrt(mean(arr.map((v) => (v - m) * (v - m))));
  }
  function shrink(v) {
    const out = {};
    for (const d of DIM_IDS) out[d] = clamp(0.5 + 0.75 * (v[d] - 0.5), 0, 1);
    return out;
  }
  /** 锐化：把集中在低位的相似度拉开，从而得到更可读的百分比 */
  function sharpen(v) {
    const out = {};
    const k = CFG.sharpen || 1;
    const off = CFG.sharpenOffset || 0;
    for (const d of DIM_IDS) {
      out[d] = Math.pow(clamp(v[d] + off, 0, 1) / (1 + off), k);
    }
    return out;
  }
  /** 全干员共有倾向（预先归一化的平均档案） */
  function centroid() {
    if (centroid.cache) return centroid.cache;
    const ops = D.operators.filter((o) => o.rarity >= 4).map((o) => normalize(o.v));
    const c = {};
    for (const d of DIM_IDS) c[d] = mean(ops.map((o) => o[d]));
    centroid.cache = c;
    return c;
  }
  function subtractCommon(u) {
    const c = centroid();
    const out = {};
    for (const d of DIM_IDS) out[d] = clamp(u[d] - CFG.commonWeight * c[d], 0, 1);
    return out;
  }
  function plainFromOps(ops) {
    const p = {};
    for (const d of DIM_IDS) {
      let v = 0;
      let w = 0;
      for (const o of ops) {
        const c = o.cv || 1;
        v += (o.v[d] || 0) * c;
        w += c;
      }
      p[d] = v / (w || 1);
    }
    return p;
  }

  /* ---------------- 抽题 ---------------- */
  function shuffle(arr, rng) {
    const r = rng || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * 按性别 / 年龄段抽取题目（只影响“抽哪几题”，不影响计分规则）
   * - 基础题（每维度前 basePerDim 题）人人必抽
   * - 进阶题池 = 通用题（g: '*'）+ 该性别专属题（g: 男/女）+（非成年时）青年专属题（a: 'adult'）
   * - 防矛盾：同一维度里，同 theme 的题最多只抽 1 道
   *   （正向题与同主题的反向题因此不可能同时出现，例如“先计划再行动”与“先行动再计划”）
   * @param {Object} opt { mode:'quick'|'deep', gender:'男'|'女', adult:true|false, rng }
   * @returns {{ selection: Object, count: number, advancedPerDim: number }}
   */
  function buildSelection(opt) {
    const o = opt || {};
    const rng = o.rng || Math.random;
    const M = D.meta;
    const mode = o.mode === 'deep' ? 'deep' : 'quick';
    const totalPerDim = mode === 'deep' ? M.deepPerDim : M.quickPerDim;
    const basePerDim = M.basePerDim;
    const targetAdv = Math.max(0, totalPerDim - basePerDim);
    const gender = o.gender === '男' || o.gender === '女' ? o.gender : null;
    const adult = o.adult !== false;
    const selection = {};
    let count = 0;
    let advancedPerDim = targetAdv;
    for (const dim of DIM_IDS) {
      const bank = D.questions[dim] || [];
      const base = [];
      const groups = {}; // theme -> 候选下标（同主题只会被抽到一道）
      bank.forEach((q, i) => {
        if (i < basePerDim) { base.push(i); return; }
        const g = q.g || '*';
        const a = q.a || 'all';
        if (g !== '*' && g !== gender) return;    // 性别专属题只给对应性别
        if (a !== 'all' && a !== 'adult') return; // 年龄专属题（a: 'adult' = 仅未满 18 岁）
        if (a === 'adult' && adult) return;        // 成年者看不到“未满 18 岁”专属题
        const theme = q.theme || q.t;
        (groups[theme] = groups[theme] || []).push(i);
      });
      // 先每个主题随机挑 1 道作为候选，再从中随机取够目标题数
      const candidates = Object.keys(groups).map((t) => groups[t][Math.floor(rng() * groups[t].length)]);
      const need = Math.min(targetAdv, candidates.length);
      const picked = base.concat(shuffle(candidates, rng).slice(0, need)).sort((x, y) => x - y);
      if (need < targetAdv) advancedPerDim = Math.min(advancedPerDim, need);
      selection[dim] = picked;
      count += picked.length;
    }
    return { selection, count, advancedPerDim };
  }

  /**
   * 按维度抽取题目
   * @param {Object} opt  { depth: 'quick' | 'deep', perDim: number, plan: {O:[...idx]} }
   */
  function buildPaper(opt) {
    const o = opt || {};
    const per =
      o.perDim ||
      (o.depth === 'deep' ? D.meta.deepPerDim : D.meta.quickPerDim);
    const plan = o.plan || {};
    const items = [];
    for (const dim of DIM_IDS) {
      const bank = D.questions[dim] || [];
      let picked;
      if (Array.isArray(plan[dim]) && plan[dim].length) {
        picked = plan[dim].filter((i) => i >= 0 && i < bank.length);
      } else {
        picked = shuffle(bank.map((_, i) => i)).slice(0, per).map((idx) => idx);
      }
      // 按题目在题库中的顺序输出，保证同一套题每次顺序一致
      picked.sort((a, b) => a - b);
      for (const idx of picked) {
        const q = bank[idx];
        items.push({ dim, index: idx, text: typeof q === 'string' ? q : q.t });
      }
    }
    return shuffle(items);
  }

  /* ---------------- 计分 ---------------- */
  /**
   * @param {Array} items   buildPaper 的结果
   * @param {Object} answers { [questionKey]: 'A'|'B'|'C'|'D' }
   */
  function score(items, answers) {
    const groups = {};
    for (const d of DIM_IDS) groups[d] = [];
    const letters = []; // 已作答题目的数量记录
    for (const it of items) {
      const key = it.dim + '#' + it.index;
      const opt = D.options.find((o) => o.key === answers[key]);
      if (!opt) continue;
      groups[it.dim].push(opt.score);
      letters.push(opt.key);
    }
    const raw = {};
    const count = {};
    const variance = {};
    for (const d of DIM_IDS) {
      const g = groups[d];
      raw[d] = g.length ? mean(g) : 0;
      count[d] = g.length;
      variance[d] = g.length ? stdev(g) : 0;
    }
    const u = {};
    for (const d of DIM_IDS) u[d] = clamp(raw[d] / 10, 0, 1);

    // 作答倾斜（全部选同意 / 全部选否定 的风格签名）
    const p = {};
    for (const d of DIM_IDS) p[d] = Math.pow(u[d], 1.4);

    // 一致性：反义维度负相关的程度
    const corr = {};
    for (const d of DIM_IDS) {
      const o = D.dims[d].opposite;
      if (corr[o] !== undefined) continue;
      let num = 0, da = 0, db = 0;
      for (const dim of DIM_IDS) {
        const x = u[dim] - 0.5;
        const y = (u[D.dims[dim].opposite] - 0.5) * -1;
        num += x * y; da += x * x; db += y * y;
      }
      let c = da && db ? num / Math.sqrt(da * db) : 0;
      c = clamp((c + 1) / 2, 0, 1);
      corr[d] = c;
      corr[o] = c;
    }
    const spread = stdev(DIM_IDS.map((d) => u[d]));
    const avgVar = mean(DIM_IDS.map((d) => variance[d]));

    return {
      u, p, raw, count, variance, corr, spread, avgVar,
      consistency: Math.round(clamp(mean(DIM_IDS.map((d) => corr[d])), 0, 1) * 100),
      unanswered: items.length - letters.length,
      total: items.length
    };
  }

  /* ---------------- 匹配 ---------------- */
  function reasonFor(profile, op) {
    const dims = Object.keys(op.v)
      .sort((a, b) => op.v[b] - op.v[a])
      .map((d) => D.dims[d].name);
    if (!dims.length) return '';
    return `你的${dims.slice(0, 2).join('与')}倾向，与${op.name}身上那种「${op.type}」的气质高度重合。`;
  }

  /** 余弦相似度 0~1 → 匹配度刻度：[lo, mid, hi] 三点定标的分段幂函数映射
   *  仍保留给“按维度逐项”的可读性；新版整体匹配度使用 matchCalibration 分位数标定 */
  function simToFit(c) {
    const [lo, mid, hi] = CFG.fitCurve || [0.76, 0.855, 0.95];
    const p = CFG.fitSoft || 1;
    if (c <= lo) return 0;
    if (c <= mid) return 0.5 * Math.pow((c - lo) / (mid - lo), p);
    if (c <= hi) return 0.5 + 0.45 * Math.pow((c - mid) / (hi - mid), p);
    return 0.95 + 0.05 * Math.min(1, (c - hi) / (1 - hi + 1e-6));
  }

  /** 分段线性标定：把 raw 映射成可读分数（曲线形态由 matchCalibration 决定） */
  function calibrate(raw) {
    const cal = CFG.matchCalibration || { points: [[0.69, 3], [0.72, 30], [0.80, 62], [0.86, 80], [0.90, 90], [0.93, 96], [1.0, 100]] };
    const pts = cal.points;
    if (raw <= pts[0][0]) return Math.max(0, pts[0][1] * (raw / (pts[0][0] || 1)));
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      if (raw <= x1) return y0 + ((raw - x0) / (x1 - x0)) * (y1 - y0);
    }
    return Math.min(100, pts[pts.length - 1][1]);
  }

  /** 线性插值查表：xs 递增、ys 对应 */
  function interp(xs, ys, x) {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) {
      if (x <= xs[i]) return ys[i - 1] + ((x - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1]);
    }
    return ys[ys.length - 1];
  }

  /**
   * 新版匹配（v2）：余弦相似度 + 逐维度契合度，再由分位标定得出可读的匹配度
   * - raw 决定排名与分数，保证“最接近的人最像”；
   * - 分数整体经过标定，避免所有人都落在很低的区间。
   * @param {Object} sc  score() 的结果
   */
  function match(sc) {
    const us = normalize(sc.u);
    const regular = D.operators.filter((o) => o.rarity >= 4);
    const idealScore = CFG.idealByTier || { 2: 0.85, 1: 0.6, 0: 0.3 };
    const wCos = CFG.wCos == null ? 0.7 : CFG.wCos;
    const wProfile = CFG.wProfile == null ? 0.3 : CFG.wProfile;

    const ranked = regular.map((op) => {
      const pn = normalize(op.v);
      const cosv = cos(us, pn);
      // 逐维度契合度：按本人该维度的强烈程度加权（越强的特质越重要）
      let wSum = 0;
      let sSum = 0;
      for (const d of DIM_IDS) {
        const weight = Math.pow(Math.max(0.15, sc.u[d]), 1.3);
        const ideal = idealScore[op.v[d] || 0];
        sSum += weight * (1 - Math.abs(sc.u[d] - ideal));
        wSum += weight;
      }
      const profileMatch = sSum / (wSum || 1);
      const raw = wCos * cosv + wProfile * profileMatch;
      // 排序分：加上“边际信号”——干员档案的侧重点越接近个人画像最强的维度越靠前，
      // 用于区分整体相似的干员（例如同样温和坚定的几位中，谁的档案更贴住你的强项）
      let edge = 0;
      for (const d of DIM_IDS) {
        const opVal = op.v[d] || 0;
        if (!opVal) continue;
        edge += (opVal / 4) * (sc.u[d] > 0.5 ? (sc.u[d] - 0.5) * 2 : -(0.5 - sc.u[d]));
      }
      const rank = raw * (op.cv || 1) + (CFG.edgeWeight || 0.05) * (edge / 6);
      return { op, inherent: cosv, profileMatch, raw, edge, fit: raw * (op.cv || 1), rank, sim: raw };
    });
    // 排名：raw × 决定性程度 cv + 边际信号
    ranked.sort((a, b) => b.rank - a.rank || b.raw - a.raw);

    // 逐维度的“人-干员”契合度（用于雷达与说明）
    for (const r of ranked) {
      const dims = {};
      for (const d of DIM_IDS) {
        const ideal = idealScore[r.op.v[d] || 0];
        dims[d] = clamp(1 - Math.abs(sc.u[d] - ideal), 0, 1);
      }
      r.dims = dims;
      r.reason = reasonFor(sc.u, r.op);
    }
    // 分数 = 曲线标定：由相似度决定整体高度（高相似度高分，普通答题者偏低）
    const topRaw = ranked.length ? ranked[0].raw : 0;
    for (const r of ranked) {
      const gap = Math.max(0, topRaw - r.raw);
      r.spread = clamp(1 - gap / (CFG.gapScale || 0.16), 0, 1);
      r.overall = Math.round(clamp(calibrate(r.raw), 0, 100));
    }

    const top = ranked[0];
    const second = ranked[1];
    const uVals = DIM_IDS.map((d) => sc.u[d]);
    const spread = Math.max.apply(null, uVals) - Math.min.apply(null, uVals);
    const flat = spread < CFG.flatness;          // 画像是否过于平缓（仅作为提示）
    const weak = !!top && top.overall < (CFG.weakScore || 45); // 匹配度偏低时给出温和提示
    const primary = top.op;                      // 强制匹配：始终给出四至六星干员中最接近的一位
    const close = !!second && top.overall - second.overall < (CFG.margin || 3);

    return {
      us, ut: us, pt: sc.p,
      ranked,
      top: ranked.slice(0, CFG.topK),
      alt: ranked.slice(1, CFG.topK + 1),
      primary,
      isFallback: false,
      weak,
      close,
      spread,
      flat,
      topSim: top.raw,
      topBest: top.raw,
      bestScore: top ? top.overall : 0
    };
  }

  /**
   * 报告所需的全部分析
   */
  function analyze(items, answers) {
    const sc = score(items, answers);
    const ms = match(sc);
    const dims = {};
    for (const d of DIM_IDS) {
      const dim = D.dims[d];
      const rate = sc.count[d] ? sc.u[d] : 0;
      const grade = D.grades.find((g) => rate * 100 >= g.min);
      dims[d] = {
        rate,
        pct: Math.round(rate * 100),
        grade,
        strength: grade.label === 'S' || grade.label === 'A',
        count: sc.count[d]
      };
    }
    const sorted = DIM_IDS.slice().sort((a, b) => sc.u[b] - sc.u[a]);
    const strengths = sorted.slice(0, 3);
    // 相对薄弱：按得分率从低到高（只列出确实偏低的维度，避免与强项矛盾）
    const weaknesses = sorted.slice().reverse().filter((d) => sc.u[d] < 0.7).slice(0, 3);
    if (!weaknesses.length) weaknesses.push(sorted[sorted.length - 1]);

    // 性格类型码
    const code = D.dimGroups.map((g) => {
      const [a, b] = g.axes;
      return sc.u[a] >= sc.u[b] ? D.dims[a].name : D.dims[b].name;
    }).join('·');
    // 最鲜明的一组轴
    const axes = D.dimGroups.map((g) => {
      const [a, b] = g.axes;
      const diff = Math.abs(sc.u[a] - sc.u[b]);
      const winner = sc.u[a] >= sc.u[b] ? a : b;
      return { id: g.id, title: g.title, en: g.en, a, b, diff, winner };
    }).sort((x, y) => y.diff - x.diff);

    return {
      sc, ms, dims, strengths, weaknesses, code, axes,
      date: new Date().toISOString()
    };
  }

  root.RHODES = {
    DATA: D,
    DIM_IDS,
    buildSelection,
    buildPaper,
    score,
    match,
    analyze,
    normalize,
    cos,
    plainFromOps,
    simToFit,
    shuffle
  };
})(window);
