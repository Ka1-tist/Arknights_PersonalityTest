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
    const letters = []; // 按作答顺序记录所选选项字母（用于识别“全程乱选同一项”）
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
      total: items.length,
      answered: letters.length,
      answeredKey: letters.length ? (letters.every((x) => x === letters[0]) ? letters[0] : null) : null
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
   *  c ≤ lo → 0；c = mid → 50；c ≥ hi → 95~100；不扣共性的画像余弦普遍偏高，
   *  因此标定区间由 matchConfig.fitCurve 决定，且不做上限截断以保证区分度 */
  function simToFit(c) {
    const [lo, mid, hi] = CFG.fitCurve || [0.76, 0.855, 0.95];
    const p = CFG.fitSoft || 1;
    if (c <= lo) return 0;
    if (c <= mid) return 0.5 * Math.pow((c - lo) / (mid - lo), p);
    if (c <= hi) return 0.5 + 0.45 * Math.pow((c - mid) / (hi - mid), p);
    return 0.95 + 0.05 * Math.min(1, (c - hi) / (1 - hi + 1e-6));
  }

  /**
   * @param {Object} sc  score() 的结果
   */
  function match(sc) {
    const us = normalize(sc.u);
    // 固有性格：不做“扣共性”，避免把个人画像压成小残差后失去区分度
    const ut = us;
    const pt = sc.p;
    const regular = D.operators.filter((o) => o.rarity >= 4);

    // 预计算每位干员的归一化档案
    const profiles = regular.map((op) => ({ op, pn: normalize(op.v) }));

    const ranked = profiles.map((x) => {
      // 固有性格相似度 与 作答风格相似度
      const inherent = cos(ut, x.pn);
      const style = cos(pt, x.pn);
      const fit = clamp(
        CFG.wInherent * simToFit(inherent) + CFG.wAnswer * simToFit(style),
        0, 1
      ) * (x.op.cv || 1);
      return { op: x.op, inherent, style, fit, sim: fit };
    });
    ranked.sort((a, b) => b.fit - a.fit || b.inherent - a.inherent);

    // 逐维度匹配度（+2 视为完全契合，占优的维度得分最高）
    for (const r of ranked) {
      const dims = {};
      for (const d of DIM_IDS) {
        const opVal = r.op.v[d] || 0;
        const ideal = opVal === 2 ? 1 : opVal === 1 ? 0.7 : 0.18;
        dims[d] = sc.count[d]
          ? clamp(ideal * (sc.u[d] / 0.85), 0, 1)
          : ideal;
      }
      r.dims = dims;
      const mix = CFG.scoreMix == null ? 0.85 : CFG.scoreMix;
      r.overall = Math.round(
        (mix * r.fit + (1 - mix) * mean(DIM_IDS.map((d) => dims[d]))) * 100
      );
      r.reason = reasonFor(sc.u, r.op);
    }

    const top = ranked[0];
    const second = ranked[1];
    const uVals = DIM_IDS.map((d) => sc.u[d]);
    const spread = Math.max.apply(null, uVals) - Math.min.apply(null, uVals);
    const flat = spread < CFG.flatness;          // 画像是否过于平缓（仅作为提示）
    const weak = !!(top && top.fit < CFG.threshold); // 相似度是否偏低（仅作为提示）

    // 隐藏机制：全程每一题都选了同一个选项（A/B/C/D）→ 判定为乱选，改由二星机械干员接管
    const pranked = !!sc.answeredKey && sc.answered > 0;
    let primary = top.op;
    if (pranked) {
      const machines = D.operators.filter((o) => o.rarity === 2);
      if (machines.length) {
        const rnd = (typeof CFG.pickMachine === 'function' ? CFG.pickMachine() : Math.random());
        primary = machines[Math.min(machines.length - 1, Math.floor(rnd * machines.length))];
      }
    } else {
      // 强制匹配：无论画像是否平缓，都给出四至六星干员中最接近的一位
      primary = top.op;
    }
    const close = !pranked && !!second && top.fit - second.fit < CFG.margin;

    return {
      us, ut, pt,
      ranked,
      top: ranked.slice(0, CFG.topK),
      alt: ranked.slice(1, CFG.topK + 1),
      primary,
      isFallback: pranked,
      pranked,
      weak,
      close,
      spread,
      flat,
      topSim: top.fit,
      topBest: top.fit,
      bestScore: pranked ? Math.round(CFG.prankFloor * 100) : top.overall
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
