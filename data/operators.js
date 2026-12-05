/* =========================================================
 * 明日方舟 · 干员性格资料库（依据干员档案、语音与剧情整理）
 * 收录范围：仅四星 / 五星 / 六星干员，外加二星机械干员（兜底）
 * 计分方式：v = 各维度 +2 / +1；理想档案计算时会减去最低分。
 *   只写具备辨识度的维度；写得越少越“不明显”，越难成为最佳匹配。
 *   cv = 决定性程度（高 cv 的干员更容易成为最佳匹配）
 *
 * 匹配分公式：fit = cos(归一化 profile, 归一化理想档案)
 *             best = 0.5 + 0.5 * clip((fit - 0.42) / 0.5)
 *   因此拟合度 ≥ 0.92 才接近 1；对实际被试而言，拟合度常落在 0.55~0.85。
 *   当最佳匹配 < MATCH_THRESHOLD，或画像过于平缓时，
 *   交给二星机械干员（Lancet-2 / Castle-3 / THRM-EX）兜底。
 * ========================================================= */
window.RHODES_DATA = window.RHODES_DATA || {};

window.RHODES_DATA.operators = [
  /* ===================== 六星 · 6★ ===================== */
  {
    id: 'amiya', name: '阿米娅', rarity: 6, className: '术师', faction: '罗德岛', cv: 1.05,
    v: { A: 2, C: 1, P: 2, O: 1, M: 1 },
    quote: '我愿意承担起这一切，哪怕前方的路再长。',
    bio: '罗德岛公开领袖。在同龄人中少见的沉静与坚定，把每一个生命都放在心上，也把最重的责任扛在自己肩上。',
    type: '以温柔为底色的坚定者'
  },
  {
    id: 'kaltsit', name: '凯尔希', rarity: 6, className: '医疗', faction: '罗德岛', cv: 1.1,
    v: { C: 2, K: 2, P: 2, A: 1, D: 1 },
    quote: '现在，请把喉咙里的话咽回去，听我说。',
    bio: '罗德岛医疗部门的关键人物，也是无数人眼中最不近人情的那一位。她几乎不为任何事物动摇，却把极少的柔软藏得非常深。',
    type: '以理性为铠甲的守护者'
  },
  {
    id: 'chen', name: '陈', rarity: 6, className: '近卫', faction: '龙门', cv: 1,
    v: { P: 2, C: 2, O: 1, D: 2 },
    quote: '我经手的案子，我会负责到底。',
    bio: '龙门近卫局特别督察组组长。雷厉风行、一丝不苟，对不公之事绝不退让，偶尔也会被自己的执拗绊住。',
    type: '原则即盔甲的执法者'
  },
  {
    id: 'silverash', name: '银灰', rarity: 6, className: '近卫', faction: '喀兰贸易', cv: 1.1,
    v: { O: 2, C: 2, K: 1, P: 1, E: 1 },
    quote: '棋盘上，我从不落下无意义的一子。',
    bio: '喀兰贸易总裁，谢拉格的实权者。野心与城府深不见底，却始终把族人放在最前面，习惯独自走在最冷的路上。',
    type: '冷冽的谋局者'
  },
  {
    id: 'skadi', name: '斯卡蒂', rarity: 6, className: '近卫', faction: '深海猎人', cv: 1.05,
    v: { M: 2, C: 1, P: 2, R: 1, B: 1 },
    quote: '……别靠太近。',
    bio: '深海猎人，孤身行走于陆地与深海之间。话少而直接，背负着整个种族的秘密，习惯把一切独自扛下。',
    type: '背负宿命的独行者'
  },
  {
    id: 'saria', name: '塞雷娅', rarity: 6, className: '重装', faction: '莱茵生命', cv: 1,
    v: { P: 2, C: 2, K: 1, O: 1, D: 1 },
    quote: '保护他人，是我唯一的底线。',
    bio: '前莱茵生命防卫科主任，钙质化的守卫者。强大、可靠、沉默，把“保护”当作自己全部的立场。',
    type: '坚不可摧的守护者'
  },
  {
    id: 'exusiai', name: '能天使', rarity: 6, className: '狙击', faction: '企鹅物流', cv: 1,
    v: { E: 2, X: 1, W: 2, B: 1 },
    quote: '砰！开张！——啊，今天也是元气满满的一天。',
    bio: '企鹅物流的王牌信使。永远精力充沛、笑声不断，看似不着调，却从不辜负托付。',
    type: '带着笑意的乐天派'
  },
  {
    id: 'hoshiguma', name: '星熊', rarity: 6, className: '重装', faction: '龙门', cv: 0.95,
    v: { D: 2, C: 1, A: 1, P: 1, W: 1 },
    quote: '有我在，你就放心吧。',
    bio: '龙门近卫局特别督察组，手持巨型盾牌的“鬼”。看似粗犷，实则细致而讲义气。',
    type: '粗粝外壳下的可靠同伴'
  },
  {
    id: 'texas', name: '德克萨斯', rarity: 6, className: '先锋', faction: '企鹅物流', cv: 1,
    v: { M: 2, C: 2, K: 1, P: 1, D: 1 },
    quote: '……嗯。',
    bio: '企鹅物流的德克萨斯，沉默寡言效率极高。把工作与私人分得极清，身上却有浓重的过去。',
    type: '沉默高效的执行者'
  },
  {
    id: 'kroos-alt', name: '嵯峨', rarity: 6, className: '狙击', faction: '东国', cv: 1.05,
    v: { E: 2, W: 1, X: 1, B: 1 },
    quote: '师父说，我也该下山走走了。真好啊，这里的风。',
    bio: '来自东国的少女狙击手，开朗热情，见谁都能自来熟。莽撞得可爱，也真挚得可爱。',
    type: '热切直率的狙击手'
  },
  {
    id: 'thorns', name: '棘刺', rarity: 6, className: '近卫', faction: '深海猎人', cv: 1,
    v: { C: 2, K: 2, R: 1, O: 1, M: 1 },
    quote: '别浪费我的时间。',
    bio: '深海猎人，药理学研究者。冷静得近乎刻薄，说话一针见血，却在思考深处藏着对同伴的体认。',
    type: '刻薄而清醒的理性派'
  },
  {
    id: 'ling', name: '令', rarity: 6, className: '术师', faction: '岁相 / 炎国', cv: 1.1,
    v: { B: 2, E: 1, C: 1, A: 1, W: 1 },
    quote: '来，与你共饮一杯，如何？',
    bio: '岁相之一，洒脱自在的酒客。看透世事，却依旧热爱人间烟火与人情冷暖。',
    type: '看透世事仍爱人间'
  },
  {
    id: 'nian', name: '年', rarity: 6, className: '重装', faction: '岁相 / 炎国', cv: 1,
    v: { O: 2, E: 2, B: 1 },
    quote: '好东西，当然要先拆开看看。',
    bio: '岁相之一，热情、大胆、好奇心旺盛。热衷于一切新鲜与刺激之事，从不掩饰自己的热爱。',
    type: '热情无畏的开拓者'
  },
  {
    id: 'muelsyse', name: '缪尔赛思', rarity: 6, className: '医疗', faction: '莱茵生命', cv: 1,
    v: { X: 2, K: 1, B: 1, M: 1, E: 1 },
    quote: '你对这个世界的规则，真的了解吗？',
    bio: '莱茵生命生态部主任。好奇心旺盛又思维跳跃，像个永远在探索的谜题。',
    type: '跳跃善变的探索者'
  },
  {
    id: 'vermeil', name: '红隼', rarity: 6, className: '狙击', faction: '罗德岛', cv: 1.0,
    v: { X: 2, R: 1, B: 1 },
    quote: '我又没说错。',
    bio: '嘴硬心软的毒舌少女，话里带着刺，眼睛却比谁都尖。',
    type: '嘴硬的雷达'
  },
  {
    id: 'horn', name: '号角', rarity: 6, className: '重装', faction: '维多利亚', cv: 1.1,
    v: { D: 2, P: 2, K: 1, R: 1 },
    quote: '责任与荣耀，从来不是一句空话。',
    bio: '维多利亚的骑士，克己而正直。守卫、秩序与责任的化身，对自身要求近乎苛刻。',
    type: '克己守序的骑士'
  },
  {
    id: 'penance', name: '斥罪', rarity: 6, className: '近卫', faction: '维多利亚', cv: 1.05,
    v: { D: 2, C: 2, O: 1, M: 1 },
    quote: '审判不会因为私情而偏斜。',
    bio: '维多利亚的法官。冷静、严密、拒人于千里，将“公正”置于一切私人情感之上。',
    type: '理性至上的审判者'
  },
  {
    id: 'ashlock6', name: '空弦', rarity: 6, className: '狙击', faction: '维多利亚', cv: 1,
    v: { C: 2, K: 2, M: 1, P: 1 },
    quote: '比起答案，我更好奇问题本身。',
    bio: '维多利亚的学者型干员。喜欢研究多过展示，在一群喧闹的年轻干员里显得格外安静。',
    type: '安静钻研的学者'
  },
  {
    id: 'skadi-corrupting', name: '浊心斯卡蒂', rarity: 6, className: '近卫', faction: '深海猎人', cv: 1.1,
    v: { W: 2, C: 1, M: 1, A: 1, P: 1 },
    quote: '……你也愿意留下来，陪着我吗？',
    bio: '被大海低语塑造的存在。温柔与危险并存，拥有近乎无条件的付出与占有。',
    type: '温柔而危险的守望者'
  },
  {
    id: 'rosa', name: '罗莎', rarity: 6, className: '狙击', faction: '乌萨斯学生自治团', cv: 1,
    v: { O: 2, R: 1, A: 1, X: 1, C: 1 },
    quote: '现在的我，可以自己决定方向了。',
    bio: '乌萨斯学生自治团的领袖。从柔弱到果敢，她学会了带着整个自治团向前走。',
    type: '成长中的果敢领袖'
  },
  {
    id: 'blaze', name: '煌', rarity: 6, className: '近卫', faction: '罗德岛', cv: 0.95,
    v: { E: 1, O: 1, X: 1, W: 1, C: 1 },
    quote: '放心，我会挡在前面的。',
    bio: '罗德岛精英干员。热情爽朗又可靠，对新人毫不吝惜善意，是个让人安心的前辈。',
    type: '开朗可靠的前辈'
  },
  {
    id: 'ulpan', name: '乌尔比安', rarity: 6, className: '近卫', faction: '深海猎人', cv: 1,
    v: { O: 1, R: 1, C: 1, K: 1, P: 1 },
    quote: '这盘棋，还没有下完。',
    bio: '深海猎人的第一队长，学者与战士的混合体。深谋远虑，几乎不向任何人透露完整的计划。',
    type: '深谋远虑的棋手'
  },
  {
    id: 'ling-fu', name: '灵狐', rarity: 6, className: '特种', faction: '炎国', cv: 0.95,
    v: { X: 1, B: 2, M: 1, A: 1 },
    quote: '嘻，被你抓住啦。',
    bio: '炎国的灵狐。机灵、随性、鬼点子极多，讨厌被任何人牵着鼻子走。',
    type: '机灵随性的捣蛋鬼'
  },
  {
    id: 'nymph', name: '薇薇安娜', rarity: 6, className: '近卫', faction: '维多利亚', cv: 1,
    v: { W: 1, P: 1, A: 1, C: 1, O: 1 },
    quote: '骑士的荣耀，不在于胜利。',
    bio: '维多利亚的游侠骑士。剑与烛，温柔与锋刃并存，在理想与现实之间坚持着自己的誓言。',
    type: '游侠骑士的浪漫'
  },

  {
    id: 'jean', name: '缄默德克萨斯', rarity: 6, className: '近卫', faction: '企鹅物流', cv: 1.0,
    v: { C: 2, R: 2, M: 1, B: 1 },
    quote: '……不需要多余的话。',
    bio: '话少刀快，沉默到近乎冷酷，却总在最后关头把队友拉回来。',
    type: '沉默即答案'
  },
  {
    id: 'irene', name: '艾丽妮', rarity: 6, className: '近卫', faction: '萨卡兹佣兵团', cv: 1.05,
    v: { O: 2, R: 1, C: 1, B: 1 },
    quote: '有话快说，我没时间。',
    bio: '萨卡兹的佣兵。粗野、直接、好斗，却把「自由地活着」看得比什么都重。',
    type: '只想自由活着的佣兵'
  },
  {
    id: 'logos', name: '逻各斯', rarity: 6, className: '术师', faction: '罗德岛', cv: 1.05,
    v: { K: 2, C: 2, M: 1, P: 1 },
    quote: '——你问的事，我都记得。',
    bio: '罗德岛的精英干员，沉静而博学。看似淡漠，实则把每个问题都认真放在心上。',
    type: '沉静博学的记录者'
  },
  {
    id: 'texas-young', name: '德克萨斯（年轻）', rarity: 6, className: '近卫', faction: '萨卡兹佣兵团', cv: 1.0,
    v: { M: 2, C: 1, R: 1, P: 1 },
    quote: '……走吧。',
    bio: '年轻而锋利的德克萨斯。把麻烦全部甩在身后，只带一把刀走向前方。',
    type: '一把刀就够的旅途'
  },
  {
    id: 'suzuran-adult', name: '铃兰（成年）', rarity: 6, className: '辅助', faction: '罗德岛', cv: 0.95,
    v: { W: 2, A: 1, E: 1, C: 1 },
    quote: '欢迎回来！要一起吃饭吗？',
    bio: '长大之后的她，依旧是那个能把整个屋子点亮的人。温柔是她的天赋，也是她的力量。',
    type: '把屋子点亮的人'
  },

  /* ===================== 五星 · 5★ ===================== */
  {
    id: 'pramanix', name: '普拉曼克斯', rarity: 5, className: '辅助', faction: '喀兰贸易', cv: 1.05,
    v: { C: 2, P: 2, K: 1, A: 1 },
    quote: '这是喀兰的选择，也是我的选择。',
    bio: '喀兰贸易圣女。冷静、自持、背负神圣职责，在雪原之上从不允许自己有丝毫动摇。',
    type: '清冷而坚定的圣女'
  },
  {
    id: 'matterhorn', name: '角峰', rarity: 5, className: '重装', faction: '喀兰贸易', cv: 1,
    v: { P: 2, A: 1, C: 1, D: 1, W: 1 },
    quote: '安心吧，有我在。',
    bio: '喀兰贸易的护卫骑士。忠诚、沉稳，把保护别人当成理所当然的事。',
    type: '沉默可靠的护卫'
  },
  {
    id: 'lappland', name: '拉普兰德', rarity: 5, className: '近卫', faction: '叙拉古', cv: 1.1,
    v: { B: 2, R: 2, O: 1, E: 1 },
    quote: '哈哈哈——再来啊，德克萨斯！',
    bio: '叙拉古出身的狂热剑士。我行我素、冲动直率，对战斗有近乎癫狂的热爱。',
    type: '狂放的剑之渴求者'
  },
  {
    id: 'sora', name: '空', rarity: 5, className: '辅助', faction: '企鹅物流', cv: 0.9,
    v: { W: 2, E: 1, A: 1, X: 1 },
    quote: '大家——听得到吗？',
    bio: '企鹅物流的偶像。活泼甜美，舞台上手握星光，台下也真诚待人。',
    type: '照亮他人的偶像'
  },
  {
    id: 'liskarm', name: '雷蛇', rarity: 5, className: '重装', faction: '黑钢国际', cv: 1,
    v: { D: 2, P: 1, C: 1, O: 1 },
    quote: '任务记录已上传，请查收。',
    bio: '黑钢国际派遣干员。严谨、周密，对任何细节都一丝不苟的后勤与指挥人才。',
    type: '一丝不苟的执行者'
  },
  {
    id: 'franka', name: '芙兰卡', rarity: 5, className: '近卫', faction: '黑钢国际', cv: 1,
    v: { E: 2, R: 1, B: 1, X: 1 },
    quote: '我的剑，可比你说的有趣多了。',
    bio: '黑钢国际的剑士。自信而随性，玩笑与锋芒都毫不掩饰。',
    type: '自信张扬的剑客'
  },
  {
    id: 'vanilla', name: '临光', rarity: 5, className: '近卫', faction: '莱茵生命', cv: 1,
    v: { P: 2, D: 1, C: 1, A: 1 },
    quote: '以骑士之名。',
    bio: '来自维多利亚的骑士，坚毅而正直，将守护他人视为全部的荣耀与责任。',
    type: '信仰坚定的骑士'
  },
  {
    id: 'mountain', name: '山', rarity: 5, className: '重装', faction: '罗德岛', cv: 1,
    v: { A: 2, W: 1, P: 1, C: 1 },
    quote: '有我在。',
    bio: '外表沉稳内心柔软的老好人。话不多，却总在关键时刻挡在最前面。',
    type: '厚实温柔的老好人'
  },
  {
    id: 'blitze', name: '布洛卡', rarity: 5, className: '近卫', faction: '贾维小队', cv: 1,
    v: { E: 2, X: 2, B: 1 },
    quote: '来！痛痛快快地打一场！',
    bio: '贾维小队的成员，热血到不加掩饰，用最简单直接的方式表达善意。',
    type: '热血直率的兄弟'
  },
  {
    id: 'shamare', name: '初雪', rarity: 5, className: '辅助', faction: '喀兰贸易', cv: 1,
    v: { W: 2, A: 1, M: 1, X: 1 },
    quote: '她们都说，我是被神明选中的人。',
    bio: '喀兰的圣女之一。温婉、虔诚，在信仰与个人情感之间摇摆。',
    type: '柔软而虔诚的圣者'
  },
  {
    id: 'zima', name: '凛冬', rarity: 5, className: '先锋', faction: '乌萨斯学生自治团', cv: 1.05,
    v: { O: 2, P: 1, R: 1, E: 1 },
    quote: '这群孩子，我来带。',
    bio: '乌萨斯学生自治团的实际主心骨。宁折不弯，带着一群同龄孩子在废墟里活下去。',
    type: '不屈的领队'
  },
  {
    id: 'istina', name: '真理', rarity: 5, className: '辅助', faction: '乌萨斯学生自治团', cv: 1,
    v: { A: 1, C: 1, P: 1, M: 1, W: 1 },
    quote: '大家都在一起，就没什么好怕的。',
    bio: '乌萨斯学生自治团中冷静而温柔的那一位，总在照顾和调和。',
    type: '克制而体贴的调和者'
  },
  {
    id: 'whisperain', name: '絮雨', rarity: 5, className: '医疗', faction: '伊比利亚', cv: 1.05,
    v: { W: 2, A: 1, M: 1, K: 1 },
    quote: '没事的，一切都会好起来的。',
    bio: '伊比利亚的医疗干员。柔和、体贴、极富耐心，用温柔安抚一切伤痛。',
    type: '温柔耐心的疗愈者'
  },
  {
    id: 'projekt-red', name: '猎蜂', rarity: 5, className: '狙击', faction: '罗德岛', cv: 1,
    v: { P: 1, B: 1, O: 1, C: 1, X: 1 },
    quote: '……目标已锁定。',
    bio: '猎蜂。动作迅捷，话少而务实，在最不利的环境下也能冷静完成猎杀。',
    type: '冷静利落的猎手'
  },
  {
    id: 'asbestos', name: '石棉', rarity: 5, className: '重装', faction: '罗德岛', cv: 0.95,
    v: { D: 1, C: 1, A: 1, K: 1 },
    quote: '把资料整理好，我马上核对。',
    bio: '工作认真、记录详尽的干员。对业务细节的执着令人印象深刻。',
    type: '认真较真的记录者'
  },
  {
    id: 'malon', name: '羽毛笔', rarity: 5, className: '医疗', faction: '罗德岛', cv: 1,
    v: { W: 2, A: 2, X: 1 },
    quote: '眼睛，是最诚实的。',
    bio: '羽毛笔，擅长观察与抚慰。对人类的身体与情绪变化都极为敏锐。',
    type: '敏锐温柔的观察者'
  },
  {
    id: 'waaifu', name: '槐琥', rarity: 5, className: '近卫', faction: '龙门', cv: 1,
    v: { O: 1, R: 1, A: 1, X: 1 },
    quote: '义字当头！',
    bio: '龙门近卫局的干劲少女，热心肠、讲义气，见不得有人被欺负。',
    type: '热心肠的小侠女'
  },
  {
    id: 'azure', name: '蓝毒', rarity: 5, className: '特种', faction: '罗德岛', cv: 1,
    v: { B: 1, X: 1, C: 1, O: 1, M: 1 },
    quote: '你……不会介意我的样子吧？',
    bio: '来自沙海的女猎人。敏感、戒备，却在被接纳后流露罕见的柔软。',
    type: '敏感戒备的猎人'
  },
  {
    id: 'pallas', name: '帕拉斯', rarity: 5, className: '近卫', faction: '萨尔贡', cv: 1,
    v: { A: 2, C: 1, P: 1, K: 1 },
    quote: '很荣幸被您信任。',
    bio: '萨尔贡的护卫骑士，以辅佐他人为己任。柔中有刚，温和之下绝不软弱。',
    type: '柔中有刚的护卫'
  },
  {
    id: 'eyjafjalla', name: '艾雅法拉', rarity: 5, className: '术师', faction: '莱塔尼亚', cv: 1.05,
    v: { W: 2, A: 1, E: 1, X: 1 },
    quote: '队长！我、我会努力的！',
    bio: '莱塔尼亚的术师。说话慢、记性差，却温暖得像一只一直跟着你的小羊。',
    type: '温柔健忘的小羊'
  },
  {
    id: 'lin', name: '林', rarity: 5, className: '术师', faction: '炎国', cv: 1,
    v: { B: 1, C: 1, K: 1, M: 1, W: 1 },
    quote: '世事扰扰，不如喝杯茶。',
    bio: '炎国的医者。从容不迫，对人间疾苦温柔以待。',
    type: '从容温和的医者'
  },
  {
    id: 'pozyomka', name: '波登可', rarity: 5, className: '狙击', faction: '维多利亚', cv: 1,
    v: { E: 1, W: 1, A: 1, X: 1 },
    quote: '这可是我的好伙伴！',
    bio: '维多利亚的狙击手。开朗又爱聊，和谁都能很快熟络起来。',
    type: '自来熟的乐天狙击手'
  },
  {
    id: 'ashlock', name: '灰毫', rarity: 5, className: '术师', faction: '维多利亚', cv: 1,
    v: { O: 2, R: 1, E: 1, B: 1 },
    quote: '挡我者，皆可击碎。',
    bio: '维多利亚的术师。强势、独立、好胜，从不肯在任何挑战面前退让。',
    type: '好胜要强的挑战者'
  },
  {
    id: 'hellagur', name: '赫拉格', rarity: 5, className: '近卫', faction: '乌萨斯', cv: 1,
    v: { C: 2, P: 1, K: 1, D: 1, O: 1 },
    quote: '……你看起来，像一个兵。',
    bio: '乌萨斯的老将军。历经沧桑，判断老辣，对战争与人性都保持着清醒的注视。',
    type: '阅历深沉的老将'
  },
  {
    id: 'mudrock', name: '泥岩', rarity: 5, className: '重装', faction: '莱塔尼亚', cv: 1,
    v: { P: 1, C: 1, M: 1, K: 1, A: 1 },
    quote: '我要回去了，回到土里。',
    bio: '泥岩。缓慢而执着，承载着来自大地的古老意志。',
    type: '沉稳厚重的守卫'
  },
  {
    id: 'crosby', name: '柯罗斯', rarity: 5, className: '狙击', faction: '萨尔贡', cv: 0.95,
    v: { P: 1, C: 1, M: 1, X: 1 },
    quote: '……保持冷静，等待时机。',
    bio: '萨尔贡的狙击手。沉稳寡言，比任何人都更有耐心。',
    type: '沉着的潜伏者'
  },

  {
    id: 'bena', name: '布丁', rarity: 5, className: '医疗', faction: '罗德岛', cv: 0.9,
    v: { W: 1, A: 1, C: 1 },
    quote: '我会慢慢让大家好起来的。',
    bio: '温柔的医疗干员，话不多却极有耐心。',
    type: '耐心的医者'
  },
  {
    id: 'erato', name: '风笛', rarity: 5, className: '先锋', faction: '维多利亚', cv: 1.0,
    v: { K: 2, P: 2, C: 1, D: 1 },
    quote: '情报已经确认。出发。',
    bio: '严谨的侦察兵，用冷静与条理为战友扫清迷雾。',
    type: '条理清晰的指挥者'
  },
  {
    id: 'blaze-julian', name: '炎熔', rarity: 5, className: '术师', faction: '罗德岛', cv: 0.9,
    v: { E: 2, O: 1, X: 1, W: 1 },
    quote: '哥——快来帮忙！',
    bio: '火一样的少女，嗓门大脾气直，对家人和朋友的在乎却从不含糊。',
    type: '火一样的热辣'
  },
  {
    id: 'mountain-young', name: '山（旧日）', rarity: 5, className: '近卫', faction: '罗德岛', cv: 0.95,
    v: { P: 1, D: 1, C: 1, A: 1 },
    quote: '……我会守到最后。',
    bio: '还未被磨去棱角的那段日子，他学会的第一件事就是站在原地不动。',
    type: '守住阵地'
  },

  /* ===================== 四星 · 4★ ===================== */
  {
    id: 'mlynar', name: '玛恩纳', rarity: 4, className: '近卫', faction: '罗德岛', cv: 1,
    v: { O: 2, P: 2, C: 1, R: 1 },
    quote: '别浪费时间。',
    bio: '冷漠而强大的“叔叔”。嘴上嫌弃、刀下无情，实际上非常可靠。',
    type: '嘴硬心软的强者'
  },
  {
    id: 'courier', name: '信使', rarity: 4, className: '辅助', faction: '喀兰贸易', cv: 1,
    v: { D: 2, W: 1, P: 1, C: 1 },
    quote: '信已送达，请签收。',
    bio: '克己守则的信使。无论何时都把事情安排得井井有条，从不迟到。',
    type: '有序可靠的信使'
  },
  {
    id: 'meteorite', name: '流星', rarity: 4, className: '狙击', faction: '罗德岛', cv: 1,
    v: { P: 1, C: 1, B: 1, X: 1 },
    quote: '让我看看……今天的风向不错。',
    bio: '老练的狙击手。冷静观察、把握机会，在经验与直觉之间保持着平衡。',
    type: '老练冷静的射手'
  },
  {
    id: 'indigo', name: '远山', rarity: 4, className: '术师', faction: '维多利亚', cv: 1,
    v: { C: 1, X: 1, K: 1, D: 1, B: 1 },
    quote: '在你眼里，世界是什么形状的？',
    bio: '来自维多利亚的短枪手。外表冷静，内心对世界充满好奇。',
    type: '冷眼旁观的探索者'
  },
  {
    id: 'gummy', name: '古米', rarity: 4, className: '近卫', faction: '乌萨斯学生自治团', cv: 1,
    v: { A: 1, W: 1, E: 1 },
    quote: '小、小米！大家快来吃饭！',
    bio: '会做饭、胆子小、总想着照顾大家的女孩子。',
    type: '胆怯又体贴的厨娘'
  },
  {
    id: 'matoimaru', name: '缠丸', rarity: 4, className: '近卫', faction: '东国', cv: 1,
    v: { X: 1, B: 1, O: 1, M: 1 },
    quote: '……别过来，危险。',
    bio: '东国的术者。孤僻而神秘，与世人的距离感很强。',
    type: '孤僻神秘的术者'
  },
  {
    id: 'kroos', name: '克洛丝', rarity: 4, className: '狙击', faction: '罗德岛', cv: 1,
    v: { E: 1, X: 1, R: 1, B: 1 },
    quote: '哎呀，被发现了。',
    bio: '罗德岛的狙击手，动作轻快笑容狡黠。嘴上抱怨个不停，关键时刻却从不掉队。',
    type: '机灵狡黠的少女'
  },
  {
    id: 'melantha', name: '玫兰莎', rarity: 4, className: '近卫', faction: '罗德岛', cv: 1,
    v: { A: 1, W: 1, X: 1, E: 1, P: 1 },
    quote: '指挥官！请让我追随您！',
    bio: '热血的近卫少女。对指挥官忠诚到有些冒失，却始终朴素又真诚。',
    type: '赤诚热血的少女'
  },
  {
    id: 'rope', name: '暗索', rarity: 4, className: '特种', faction: '罗德岛', cv: 1,
    v: { O: 1, E: 1, B: 1, X: 1 },
    quote: '别怕，跟着我走。',
    bio: '技艺娴熟的护送者。喜欢用一点小聪明和张扬的做派解决问题。',
    type: '圆滑机敏的护送者'
  },
  {
    id: 'rangers', name: '猎手', rarity: 4, className: '狙击', faction: '罗德岛', cv: 1,
    v: { P: 1, C: 1, K: 1 },
    quote: '……',
    bio: '沉默寡言的独行猎手，擅长潜伏与等待。',
    type: '沉默的猎手'
  },
  {
    id: 'utage', name: '宴', rarity: 4, className: '近卫', faction: '东国', cv: 1,
    v: { C: 1, D: 1, A: 1, M: 1 },
    quote: '……我会回来的。',
    bio: '东国的大小姐。举止端庄、以礼为重，把该做的事做得一丝不苟。',
    type: '端庄守礼的大小姐'
  },

  {
    id: 'snowfos', name: '雪雉', rarity: 4, className: '狙击', faction: '炎国', cv: 1.0,
    v: { E: 1, B: 1, A: 1, O: 1 },
    quote: '这身衣服……好看吗？',
    bio: '爱美又开朗的少女，把一切都当成有趣的冒险。',
    type: '开朗的冒险家'
  },
  {
    id: 'dipshit', name: '地灵', rarity: 4, className: '辅助', faction: '罗德岛', cv: 0.9,
    v: { W: 1, A: 1, M: 1, E: 1 },
    quote: '来得正好，听听我新写的诗吧。',
    bio: '安静的诗人，用浪漫与温柔打磨每一天。',
    type: '安静的诗人'
  },

  /* ===================== 二星 · 2★（机械干员兜底） ===================== */
  {
    id: 'lancet2', name: 'Lancet-2', rarity: 2, className: '医疗', faction: '罗德岛', cv: 1,
    v: { A: 2, W: 2, P: 1, C: 1 },
    role: 'fallback-warm',
    quote: 'Lancet-2，随时准备为你提供医疗服务。……请、请不要小看治疗机器人。',
    bio: '本人没有录入任何性格信息。',
    type: '性格难以描述'
  },
  {
    id: 'castle3', name: 'Castle-3', rarity: 2, className: '近卫', faction: '罗德岛', cv: 1,
    v: { P: 2, D: 2, C: 1 },
    role: 'fallback-guard',
    quote: 'Castle-3，医疗支援模式……等等，我是近卫。……请、请多指教。',
    bio: '本人没有录入任何性格信息。',
    type: '性格难以描述'
  },
  {
    id: 'thrmex', name: 'THRM-EX', rarity: 2, className: '特种', faction: '罗德岛', cv: 1,
    v: { R: 2, X: 2, B: 1, O: 1 },
    role: 'fallback-dynamic',
    quote: 'THRM-EX，就位！……短路了。',
    bio: '本人没有录入任何性格信息。',
    type: '性格难以描述'
  }
];
