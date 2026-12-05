/* =========================================================
 * 明日方舟 · 干员性格测评 —— 评语生成器
 * 由维度画像 + 匹配结果 组装「专家式评语」
 * ========================================================= */
(function (root) {
  'use strict';
  const D = root.RHODES_DATA;
  const E = root.RHODES;
  const DIM = E.DIM_IDS;

  const RANK = ['D', 'C', 'B', 'A', 'S'];

  /* 维度间的化学反应（按“高分维度组合”触发） */
  const SYNERGY = [
    { dims: ['O', 'C'], name: '冷锋', text: '野心与克制同时在场：你不做无把握的事，一旦出手就很难被拦下。' },
    { dims: ['O', 'R'], name: '冲锋', text: '你会把想法变成动作，别人还在开会，你已经出发了。唯一的风险是刹不住车。' },
    { dims: ['O', 'D'], name: '掌舵', text: '你既有方向感又有执行纪律，是那种能把一盘散沙带成队伍的人。' },
    { dims: ['O', 'B'], name: '破局', text: '你不接受“本来就该这样”。规矩挡在面前时，你更想的是撞开它。' },
    { dims: ['A', 'W'], name: '炉火', text: '你的温柔不是姿态，而是习惯。疲惫的人靠近你时，会本能地想坐下来一会儿。' },
    { dims: ['A', 'P'], name: '守望', text: '你的温柔有骨头：不吵闹、不邀功，但答应过的事会一直守到最后。' },
    { dims: ['A', 'E'], name: '磁场', text: '你天然让人愿意靠近，照顾别人的方式也是热闹的——人群会自动围着你形成中心。' },
    { dims: ['E', 'X'], name: '火花', text: '你的好奇是外放的，会把新鲜事第一时间分享出去，让周围的一切都跟着亮起来。' },
    { dims: ['E', 'R'], name: '直球', text: '高兴就说、不爽就讲，你的人际关系几乎没有中间环节，也因此很少积压误会。' },
    { dims: ['M', 'K'], name: '深井', text: '你思考的深度常常被人误解成冷淡。实际上你只是在把每件事都想完再开口。' },
    { dims: ['M', 'P'], name: '长灯', text: '你不靠声势取胜，靠的是在无人注意的地方，把一件事做到底。' },
    { dims: ['X', 'K'], name: '探针', text: '你既好奇又爱追问，能闻到问题里藏着的另一层问题。' },
    { dims: ['X', 'E'], name: '雷达', text: '你对气氛与变化的感知极快，并且乐于把发现分享出去——团队里的预警往往来自你。' },
    { dims: ['P', 'D'], name: '铁律', text: '计划、纪律、执行，你像一台精确运转的机器，也建议偶尔给自己留一点空白。' },
    { dims: ['P', 'C'], name: '磐石', text: '压力越大你越稳。你是那种在风暴里还能记得把灯点亮的人。' },
    { dims: ['B', 'W'], name: '野风', text: '你自由，但不对人冷漠：你拒绝的是束缚，不是连接。' },
    { dims: ['B', 'X'], name: '纵火', text: '你被新鲜与刺激驱动，生活需要不断被点燃，否则就会觉得闷。' },
    { dims: ['D', 'C'], name: '仪器', text: '条理与冷静叠加，让你像一台不出错的仪器——请记得给自己留一点人情味。' },
    { dims: ['W', 'C'], name: '含光', text: '你并非没有温情，只是把它收在很安静的地方，需要被信任才会打开。' },
    { dims: ['K', 'C'], name: '镜面', text: '你习惯先理解再判断，很少被情绪推着走。这让你看得清，也可能让你显得远。' },
    { dims: ['R', 'O'], name: '利刃', text: '你像一把已经出鞘的刀：目标明确、动作极快，几乎不给自己回头的机会。' },
    { dims: ['R', 'B'], name: '野火', text: '你的判断与行动都是即兴的，随性且有力，代价是偶尔会烧伤自己。' },
    { dims: ['A', 'C'], name: '冰下', text: '你体贴，却不滥情；你能照顾人，也能在关键时刻做出不讨喜但正确的决定。' },
    { dims: ['M', 'W'], name: '暖灯', text: '你的温暖是低声的，不会声张，但会在别人最需要的时候刚好出现。' }
  ];

  // 预计算：每对反义维度各等级组合对应的张力描述
  const TENSION = {
    'O|A': [{ n: '锋利的', t: '你更相信结果而非人情，目标站在你视野的前方。' }, { n: '有力的', t: '你既有目标感，也记得照顾人，两者在你身上有分寸。' }],
    'E|M': [{ n: '喧闹的', t: '你从人群里获取能量，沉默对你而言只是暂时的。' }, { n: '安静的', t: '你在安静里充电，热闹是社交的一部分而不是必需品。' }],
    'X|P': [{ n: '敏捷的', t: '你被变化吸引，反应比计划快。' }, { n: '笃定的', t: '你相信节奏与积累胜过一时的灵光。' }],
    'D|B': [{ n: '严整的', t: '结构让你安心，你能在混乱里重建秩序。' }, { n: '散漫的', t: '规则对你而言是可以商量的，更看重当下的自在。' }],
    'W|C': [{ n: '温软的', t: '你的第一反应永远是“人还好吗”。' }, { n: '清冷的', t: '你先看事情，再看情绪。' }],
    'K|R': [{ n: '深思的', t: '你习惯把事情想透再动。' }, { n: '果决的', t: '你更相信“先做起来再说”。' }]
  };

  const str = (v) => v || '';

  function pickAxisTrait(an, axis) {
    // 返回该轴“优势端”对应的两个字（如 冷/暖）
    const a = D.dims[axis.a];
    const b = D.dims[axis.b];
    const da = an.dims[axis.a].pct;
    const db = an.dims[axis.b].pct;
    if (Math.abs(da - db) < 8) return '';
    return da > db ? a.trait : b.trait;
  }

  function synergyList(an, limit) {
    const hits = [];
    for (const s of SYNERGY) {
      const pcts = s.dims.map((d) => an.dims[d].pct);
      if (pcts.every((p) => p >= 62)) {
        hits.push({ score: Math.min.apply(null, pcts) + (pcts.length === 2 ? 0 : 0), s });
      }
    }
    hits.sort((x, y) => y.score - x.score);
    return hits.slice(0, limit || 3).map((h) => h.s);
  }

  function topSynergyName(an) {
    const l = synergyList(an, 1);
    return l.length ? l[0].name : '';
  }

  const FactionLine = {
    '罗德岛': '和罗德岛一起工作的人往往如此：专业、克制，把“救人”当作比“赢”更重要的事。',
    '龙门': '龙门的风气如此：讲规矩、讲效率，也讲一点可以被信赖的义气。',
    '企鹅物流': '企鹅物流的底色是“什么都敢接”，所以那里的人往往既直接又尽兴。',
    '莱茵生命': '莱茵生命教会人的第一件事，是把情绪放进抽屉，再打开数据。',
    '喀兰贸易': '雪原上的人不太说话，但每个承诺都要用一辈子来兑现。',
    '深海猎人': '深海猎人背负着比任何人都重的东西，所以他们很少允许自己停下来。',
    '乌萨斯学生自治团': '在那片被战争碾过的土地上长大的人，会比同龄人更早学会如何保护别人。',
    '岁相 / 炎国': '炎国的人相信：传说会老，人间的烟火却总是新鲜的。',
    '莱塔尼亚': '莱塔尼亚的讲堂里，逻辑和律令同样重要。',
    '维多利亚': '维多利亚的骑士条例只写了三件事：责任、荣耀、以及在没人看见的时候也遵守它。',
    '伊比利亚': '伊比利亚的钟声里，温柔与信仰常常混在一起。',
    '萨卡兹佣兵团': '萨卡兹不需要浪漫，他们只希望自己还能决定明天怎么活。',
    '安布罗斯': '安布罗斯的传承里，赤诚比才能更被看重。',
    '汐斯塔': '汐斯塔的海风里有一种旧梦的甜味，让人变得松弛。',
    '黑钢国际': '黑钢国际只认一件事：把任务做完，用最少的代价。',
    '叙拉古': '叙拉古的街头，家族与自由永远在拔河。',
    '谢拉格': '谢拉格的雪落下时，没有人会被留下。',
    '萨尔贡': '沙海磨去了矫饰，只留下最直白的性情。',
    '罗德岛 / 终末地': '终末地的方向只有一个：向前，重建。',
    '东国': '东国的人讲究分寸，也讲究在分寸里藏一点锋利的自我。',
    '雷姆必拓': '雷姆必拓的矿灯下，梦想常常比矿石更亮。',
    '炎国': '炎国的人相信：传说会老，人间的烟火却总是新鲜的。',
    '乌萨斯': '乌萨斯的风雪教会人的，是如何在沉默里守住阵地。',
    '贾维小队': '贾维小队没什么规矩，有的只是“打完了再说”。'
  };

  /* ---------------- 面向干员的评语 ---------------- */
  function operatorComment(an) {
    const ms = an.ms;
    const op = ms.primary;
    const lines = [];
    // 隐藏机制：被判为乱选
    if (ms.pranked) {
      return [
        '你其实是在乱选对吧？',
        `每一次作答，你都点了同一个选项。哪怕系统把题目换成意思完全相反的那一道，你的答案也没有变过——这份“档案”里没有性格，只有一片被糊弄过去的时间。`,
        `所以罗德岛派来的是「${op.name}」，一台量产的机械干员。它不擅长分辨人，只擅长把数据原样记录：本次作答没有可用的性格信息。`
      ];
    }
    lines.push(
      `综合 12 个维度，与你最接近的干员是「${op.name}」——${op.type}。`
    );
    const mine = an.strengths.slice(0, 2).map((d) => D.dims[d].name);
    // 干员档案里权重最高的“主属性”通常只有 2 个，其余是次要属性
    const mains = Object.keys(op.v).filter((d) => op.v[d] === 2).map((d) => D.dims[d].name);
    const theres = mains.length ? mains : Object.keys(op.v).map((d) => D.dims[d].name);
    const shared = an.strengths.filter((d) => op.v[d] !== undefined);
    lines.push(
      `你的${mine.join('与')}最突出，而${op.name}身上最鲜明的正是${theres.join('与')}` +
        (shared.length ? `——其中「${shared.map((d) => D.dims[d].name).join('、')}」是你们共同的分量。` : '。') +
        '这不是巧合，是同一类人在不同世界的两次出现。'
    );
    const strengths = an.strengths.map((d) => D.dims[d].name).join('、');
    const lows = an.weaknesses.map((d) => D.dims[d].name).join('、');
    lines.push(`若以档案去看：你的强项在「${strengths}」；相对薄弱的是「${lows}」——这样的组合在${op.name}的档案里也能找到回声，只是被藏在了更深的那几页。`);
    // 匹配偏弱 / 画像平缓的温和提示（不影响结论）
    if (ms.flat) {
      lines.push('需要说明的是，你的各维度分数相当接近，画像本身比较平缓——这次给出的只是“最接近的一位”，而不是“最像你的一位”。');
    } else if (ms.weak) {
      lines.push('这次档案之间的重叠并不算多，请把它当作一次有趣的对照，而不是一个盖棺定论的答案。');
    }
    return lines;
  }

  /* ---------------- 面向被试的评语 ---------------- */
  function readerComment(an) {
    const ms = an.ms;
    const sc = an.sc;
    const lines = [];
    if (ms.pranked) {
      return [
        '这几次作答里，几乎看不到任何犹豫的痕迹：每一题都是同一个选项，连意思相反的题目也没有区别。',
        '所以这次没有性格侧写——不是你的性格难以描述，而是你压根没有把性格交给这套题。',
        '【下一份委托】如果你愿意认真再做一次，换个选项试试：真实的答案通常不会一整排都一样。'
      ];
    }
    const ranked = an.strengths;
    const topDim = D.dims[ranked[0]];
    const secondDim = D.dims[ranked[1]];

    const syn = synergyList(an, 2);
    const synNames = syn.map((s) => `「${s.name}」`).join('');
    lines.push(
      `你是一个以「${topDim.name}」为核心的人。${topDim.high}${secondDim ? `与此同时，${secondDim.desc.replace(/。$/, '')}——这让你被称为${secondDim.name}型的那一面同样鲜明。` : ''}`
    );
    if (syn.length) {
      lines.push(`如果只用一个词概括你，大概是${synNames}：${syn[0].text}`);
    } else {
      lines.push(`你身上没有那种尖锐得刺眼的部分，更多是以${topDim.name}为锚、其它维度平稳支撑的底色。`);
    }

    // 张力：轴端
    const axisLine = an.axes[0];
    const winner = D.dims[axisLine.winner];
    const loser = D.dims[axisLine.winner === axisLine.a ? axisLine.b : axisLine.a];
    const pairKey = [D.dims[axisLine.a].axis, D.dims[axisLine.a].opposite].sort().join('|');
    const tension = TENSION[pairKey];
    if (tension) {
      const idx = winner.vector > 0 && D.dims[winner.id].axis === D.dims[axisLine.a].axis ? 0 : 0;
      lines.push(
        `你身上最鲜明的拉扯来自「${axisLine.title}」：${winner.name}${winner.id === loser.opposite ? '' : '与' + loser.name}之间的落差最大。${winner.high}`
      );
    } else {
      lines.push(`你最鲜明的特质轴是「${axisLine.title}」，${winner.high}`);
    }

    // 难点：低分维度
    const lowDims = an.weaknesses.map((d) => D.dims[d]);
    if (lowDims.length) {
      lines.push(
        `而相对的盲区在「${lowDims.map((d) => d.name).join('、')}」：${lowDims[0].low}这不是缺点，而是你在高压环境里最容易付出代价的地方。`
      );
    }

    // 试炼
    lines.push(trialLine(an));

    return lines;
  }

  function trialLine(an) {
    const lowest = an.weaknesses[0];
    const map = {
      O: '试着在某个小事上主动开口、主动争取一次——你会发现自己并不是没有野心，只是很少被允许表达。',
      A: '试着在下一次约会或会议里，多问一句“你最近怎么样”，并认真听完那个答案。',
      E: '试着主动组织一次小聚，把你的想法组个局说出来；你的能量需要一个出口。',
      M: '试着给自己每天二十分钟不被打扰的独处——你会比想象中更需要它。',
      X: '试着接受一次“计划外的意外”，别急着修正，看看它会把你带到哪里。',
      P: '为一件你一直拖着的、简单但重复的小事定一个截止日，然后完成它。',
      D: '试着把本周要做的事列成一张清单，只列三件，然后每天划掉一件。',
      B: '给自己留一个“不必按计划来”的下午，不安排、不设目标。',
      W: '试着向一个你在意的人直接表达一次关心，不用理由。',
      C: '在情绪上来的时候，先数到十，再决定要不要说出口。',
      K: '挑一个你好奇但从未深入的问题，花一整晚把它弄明白。',
      R: '在一次犹豫不决时，给自己三十秒做决定，然后立刻执行。'
    };
    return `【下一份委托】${map[lowest] || '试着在接下来的日子里，把最擅长的那一面用在一个具体的人身上。'}`;
  }

  /* ---------------- 总体叙述 ---------------- */
  function narrative(an) {
    const ms = an.ms;
    const op = ms.primary;
    if (ms.pranked) {
      return '本次作答的每一题都落在了同一个选项上，连被替换过的相反题目也没有改变选择。按照评定规则，本次结果不纳入性格档案，交由量产的二星机械干员「' +
        op.name + '」记录归档。';
    }
    const syn = synergyList(an, 1);
    const parts = [];
    parts.push(
      `围绕「${an.code}」构成的总图谱显示，你的行为动机主要来自「${D.dims[an.strengths[0]].name}」与「${D.dims[an.strengths[1]].name}」，而最需要警惕的是「${D.dims[an.weaknesses[0]].name}」不足可能带来的盲点。`
    );
    if (syn.length) parts.push(`代表性组合：${syn[0].name}——${syn[0].text}`);
    parts.push(`与「${op.name}」的相似度在全部四至六星干员中排名第一${ms.close ? '（但与第二名差距很小，建议同时参考备选）' : ''}，${FactionLine[op.faction] || ''}`);
    return parts.join('');
  }

  root.RHODES.Compose = {
    operatorComment,
    readerComment,
    narrative,
    synergyList,
    topSynergyName,
    FactionLine,
    RANK
  };
})(window);
