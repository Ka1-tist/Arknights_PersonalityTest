/* =========================================================
 * 明日方舟 · 干员性格测评 —— 性格维度定义
 * 12 个维度 = 6 组对立特质轴（每组两端各为一个维度）
 * ========================================================= */
window.RHODES_DATA = window.RHODES_DATA || {};

window.RHODES_DATA.dimGroups = [
  { id: 'I', title: '行为动力', en: 'SELF / OTHER', axes: ['O', 'A'] },
  { id: 'II', title: '内心世界', en: 'INNER WORLD', axes: ['E', 'M'] },
  { id: 'III', title: '行动节奏', en: 'TEMPO', axes: ['X', 'P'] },
  { id: 'IV', title: '处事作风', en: 'DISCIPLINE', axes: ['D', 'B'] },
  { id: 'V', title: '情感表达', en: 'EMOTION', axes: ['W', 'C'] },
  { id: 'VI', title: '自我追求', en: 'ASPIRATION', axes: ['K', 'R'] }
];

window.RHODES_DATA.dims = {
  O: {
    id: 'O', name: '进取', en: 'DRIVE', trait: '争',
    axis: 'A', opposite: 'A', vector: 1,
    icon: '▲', color: '#e8b34b',
    desc: '敢想敢做，主动争取，习惯把机会与责任握在自己手里。',
    high: '野心与行动力是你最鲜明的标签，你愿意为目标押上筹码。',
    low: '你更倾向顺势而为、量力而行，不喜欢无意义的争夺。',
    lowLabel: '随和'
  },
  A: {
    id: 'A', name: '亲和', en: 'EMPATHY', trait: '亲',
    axis: 'A', opposite: 'O', vector: -1,
    icon: '○', color: '#7fc6a4',
    desc: '重视他人的感受，善于照顾与合作，关系本身就是重要的目标。',
    high: '共情与体贴让你在人群中格外可靠，你总能察觉别人没有说出口的部分。',
    low: '你习惯就事论事，情感因素很少干扰你的判断。',
    lowLabel: '独立'
  },
  E: {
    id: 'E', name: '外放', en: 'EXTRAVERSION', trait: '朗',
    axis: 'E', opposite: 'M', vector: 1,
    icon: '◐', color: '#e58f65',
    desc: '热情主动，乐于表达与联结，在人群中更能获得能量。',
    high: '你像一束外放的信号，善于把气氛、人心和注意力聚拢到一起。',
    low: '你更习惯安静的独处，能量向内积蓄而非向外挥洒。',
    lowLabel: '内敛'
  },
  M: {
    id: 'M', name: '沉静', en: 'INTROVERSION', trait: '静',
    axis: 'E', opposite: 'E', vector: -1,
    icon: '◑', color: '#8ea3bd',
    desc: '安静内省，观察多于表达，需要独处来整理与恢复。',
    high: '你在安静中思考，在观察里获得力量，你的深度常常被低估。',
    low: '你很少沉溺于自我世界，更愿意把想法直接摆到台面上。',
    lowLabel: '交互'
  },
  X: {
    id: 'X', name: '敏锐', en: 'PERCEPTION', trait: '敏',
    axis: 'X', opposite: 'P', vector: 1,
    icon: '✦', color: '#d9c15b',
    desc: '反应快，善于捕捉细节与变化，享受新鲜和刺激。',
    high: '你对变化的嗅觉极其灵敏，能在别人反应过来之前就捕捉到关键信息。',
    low: '你偏好稳定与可预期的节奏，不喜欢被突如其来的变量打扰。',
    lowLabel: '笃定'
  },
  P: {
    id: 'P', name: '坚毅', en: 'PERSEVERANCE', trait: '毅',
    axis: 'X', opposite: 'X', vector: -1,
    icon: '▣', color: '#b06f4f',
    desc: '目标感强，能长期忍受枯燥与压力，认定的事会一步步做完。',
    high: '你是那种认定方向就能走到最后的人，时间与困难都很难让你转向。',
    low: '你不愿意被惯性绑住，随时准备为更好的选择调整方向。',
    lowLabel: '灵活'
  },
  D: {
    id: 'D', name: '秩序', en: 'ORDER', trait: '序',
    axis: 'D', opposite: 'B', vector: 1,
    icon: '▤', color: '#8fa6bb',
    desc: '重视规则与计划，做事有条理，喜欢一切尽在掌握。',
    high: '秩序是你的安全感来源，混乱在你眼里是需要被修复的系统。',
    low: '你不喜欢僵硬的框架，更信赖临场判断与自由发挥。',
    lowLabel: '随性'
  },
  B: {
    id: 'B', name: '自由', en: 'LIBERTY', trait: '逸',
    axis: 'D', opposite: 'D', vector: -1,
    icon: '⌁', color: '#c89ed0',
    desc: '讨厌束缚，随心而行，规则应为人让路而非反过来。',
    high: '自由是你不可让渡的底线，任何牢笼都只会让你更想飞出去。',
    low: '你很少为了标新立异而破坏秩序，稳妥常被优先考虑。',
    lowLabel: '守规'
  },
  W: {
    id: 'W', name: '温暖', en: 'WARMTH', trait: '暖',
    axis: 'W', opposite: 'C', vector: 1,
    icon: '❖', color: '#f2a6a0',
    desc: '善于表达善意与情感，让人觉得亲近、被照顾、被需要。',
    high: '你身上有一种让人放松的暖意，靠近你就会觉得世界没那么冷。',
    low: '你把情感收得很深，常常用行动而非言语来表达关心。',
    lowLabel: '疏离'
  },
  C: {
    id: 'C', name: '冷静', en: 'CALMNESS', trait: '冷',
    axis: 'W', opposite: 'W', vector: -1,
    icon: '❄', color: '#7fb6d9',
    desc: '理智克制，情绪稳定，面对危机也能保持清醒。',
    high: '你在风暴中心依然能保持清醒，情绪几乎不会成为你的把柄。',
    low: '你的情绪丰富而直接，感受力强的人很难真正冷眼旁观。',
    lowLabel: '感性'
  },
  K: {
    id: 'K', name: '渊识', en: 'KNOWLEDGE', trait: '智',
    axis: 'K', opposite: 'R', vector: 1,
    icon: '≋', color: '#9c9fd8',
    desc: '求知欲与洞察力突出，喜欢追根究底，用思考理解世界。',
    high: '你以思考丈量世界，别人看到表象时，你已经在追问结构与答案。',
    low: '相比求知，你更在意眼前具体的人和事。',
    lowLabel: '务实'
  },
  R: {
    id: 'R', name: '锐意', en: 'DECISIVENESS', trait: '决',
    axis: 'K', opposite: 'K', vector: -1,
    icon: '➤', color: '#e0664f',
    desc: '果断、直接、重效率，想清楚就做，讨厌拖泥带水。',
    high: '你判断果断、执行利落，从不让犹豫拖慢自己的脚步。',
    low: '你宁愿多想一想，也不愿仓促下决定。',
    lowLabel: '思虑'
  }
};

/* 干员所属阵营 / 阵营风格描述（四/五/六星主要来源） */
window.RHODES_DATA.factions = {
  '罗德岛': { name: '罗德岛', tag: 'RHODES ISLAND', style: '专业、克制、以救人为先' },
  '龙门': { name: '龙门', tag: 'LUNG MEN', style: '秩序与效率并存的城市执法力量' },
  '企鹅物流': { name: '企鹅物流', tag: 'PENGUIN LOGISTICS', style: '什么货都送，什么场面都见' },
  '莱茵生命': { name: '莱茵生命', tag: 'RHINE LAB', style: '科研至上，理性而冷冽的研究者' },
  '喀兰贸易': { name: '喀兰贸易', tag: 'KARLAN TRADE', style: '雪原信仰与商业手腕' },
  '深海猎人': { name: '深海猎人', tag: 'ABYSSAL HUNTERS', style: '被大海诅咒的守望者' },
  '乌萨斯学生自治团': { name: '乌萨斯学生自治团', tag: 'USSG', style: '在废墟中长大的同龄人' },
  '岁相 / 炎国': { name: '岁相 / 炎国', tag: 'YAN', style: '古老传说与人间烟火' },
  '莱塔尼亚': { name: '莱塔尼亚', tag: 'LEITHANIEN', style: '音律与魔法交织的学术国度' },
  '哥伦比亚': { name: '哥伦比亚', tag: 'COLUMBIA', style: '开拓者的新大陆' },
  '维多利亚': { name: '维多利亚', tag: 'VICTORIA', style: '王权、骑士与灰烬' },
  '伊比利亚': { name: '伊比利亚', tag: 'IBERIA', style: '圣地、钟声与异端审判' },
  '萨卡兹佣兵团': { name: '萨卡兹佣兵团', tag: 'SARKAZ', style: '战争塑造的民族' },
  '安布罗斯': { name: '安布罗斯', tag: 'AMBROSIA', style: '赤诚与传承' },
  '汐斯塔': { name: '汐斯塔', tag: 'SIRACUSA', style: '海风与旧梦' },
  '黑钢国际': { name: '黑钢国际', tag: 'BLACKSTEEL', style: '职业佣兵的秩序' },
  '叙拉古': { name: '叙拉古', tag: 'SIracusa'.toUpperCase(), style: '家族、音乐与宿命' },
  '谢拉格': { name: '谢拉格', tag: 'KJERRAG', style: '雪原信仰' },
  '萨尔贡': { name: '萨尔贡', tag: 'SARGON', style: '沙海与王庭' },
  '罗德岛 / 终末地': { name: '罗德岛 / 终末地', tag: 'END FIELD', style: '开拓与重建' },
  '东国': { name: '东国', tag: 'HIGASHI', style: '和风与现代交错' },
  '雷姆必拓': { name: '雷姆必拓', tag: 'RIM BILLITON', style: '荒野矿工与梦想' },
  '炎国': { name: '炎国', tag: 'YAN', style: '医道、神怪与市井烟火' },
  '乌萨斯': { name: '乌萨斯', tag: 'URSUS', style: '风雪与铁血的旧日荣光' },
  '贾维小队': { name: '贾维小队', tag: 'GAVIAL SQUAD', style: '吵闹而热血的三人组' }
};

/* 评级阈值（按维度得分率） */
window.RHODES_DATA.grades = [
  { min: 88, label: 'S', title: '卓越' },
  { min: 72, label: 'A', title: '突出' },
  { min: 55, label: 'B', title: '良好' },
  { min: 38, label: 'C', title: '一般' },
  { min: 0,  label: 'D', title: '偏弱' }
];

/* 匹配参数（与 js/engine.js 保持一致）
 * 匹配度 = 100 × (0.85 × simToFit(固有性格余弦) + 0.15 × 维度逐项均值)
 * fitCurve 的三点经过蒙特卡洛标定：
 *   随机作答的被试，最佳匹配的固有余弦约 0.73~0.85（中位 0.77）
 *   与某位干员相似的被试，最佳匹配的固有余弦约 0.86~0.95（中位 0.91）
 * 因此取 0.77 → 约 7 分，0.855 → 约 53 分，0.95 → 约 93 分，超过 0.97 可达 95 分以上。 */
window.RHODES_DATA.matchConfig = {
  threshold: 0.12,   // 相似度低于此值时，报告会提示“本次匹配偏弱”（仍给出最接近的四至六星干员）
  flatness: 0.45,    // 画像过于平缓（最高维度与最低维度得分率之差 < 此值）时给出提示
  wInherent: 0.85,   // 干员固有性格在相似度中的占比
  wAnswer: 0.15,     // 答题风格（作答倾向）在相似度中的占比
  fitCurve: [0.76, 0.855, 0.95], // 余弦 → 匹配度刻度：0.76→0%，0.855→50%，0.95→95%
  fitSoft: 1,        // 映射曲线的幂次：>1 使高分更稀有，<1 使高分更常见
  scoreMix: 0.85,    // 最终匹配度中“属性拟合度”的权重（其余为维度逐项匹配均值）
  margin: 0.015,     // 与第二名差距小于此值时，视为“多重镜像”
  consistMin: 0.42,  // 一致性低于此值不建议将结果作为结论
  prankFloor: 0.1,   // 乱选（全程同一选项）时显示的最低匹配度
  topK: 5
};

/* 隐藏机制：乱选判定
 * 1. 答题进度过半、且已答的每一题都选了同一个选项（A/B/C/D）时触发；
 * 2. 把下一题替换为与最近 5 题中某一题相矛盾的题目；
 * 3. 若被试仍然给出同样的选择 → 结果改为二星机械干员，评语为「你其实是在乱选对吧？」 */
window.RHODES_DATA.prank = {
  progressAtLeast: 0.5, // 进度达到该比例后开始检查
  sameLetterMin: 2,     // 至少连续同选项的题数（防误判）
  failIfSameCount: 1    // 陷阱题作答与原选项相同即判定为乱选
};
