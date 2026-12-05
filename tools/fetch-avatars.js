/* 抓取 arkwaifu.cc 的干员立绘缩略图，写入 data/avatars.js
 * 数据来源：arkwaifu.cc 的公开接口 https://api.arkwaifu.cc/api/cn/search?q=<中文名>
 * 用法：node tools/fetch-avatars.js */
const fs = require('fs');
const path = require('path');
const https = require('https');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'avatars.js');

/* 游戏内中文名（用于检索 arkwaifu），与 data/operators.js 中的 id 对应
 * 数组中多个名称表示按顺序尝试的备用检索词 */
const SEARCH_NAME = {
  amiya: ['阿米娅'], kaltsit: ['凯尔希'], chen: ['陈'], silverash: ['银灰'], skadi: ['斯卡蒂'], saria: ['塞雷娅'],
  exusiai: ['能天使'], hoshiguma: ['星熊'], texas: ['德克萨斯'], 'kroos-alt': ['嵯峨'], thorns: ['棘刺'], ling: ['令'],
  nian: ['年'], muelsyse: ['缪尔赛思'], horn: ['号角'], penance: ['斥罪'], ashlock6: ['空弦'],
  'skadi-corrupting': ['浊心斯卡蒂', '斯卡蒂'],
  rosa: ['迷迭香', '罗莎'],
  blaze: ['煌'], ulpan: ['乌尔比安'], 'ling-fu': ['灵狐', '诗怀雅'], nymph: ['薇薇安娜'],
  'jean': ['缄默德克萨斯', '德克萨斯'], irene: ['艾丽妮'], logos: ['逻各斯', '陈'],
  'texas-young': ['德克萨斯'], 'suzuran-adult': ['铃兰'],
  pramanix: ['初雪'], matterhorn: ['角峰'], lappland: ['拉普兰德'], sora: ['空'], liskarm: ['雷蛇'], franka: ['芙兰卡'],
  vanilla: ['临光'], mountain: ['山'], blitze: ['布洛卡'], shamare: ['铃兰'], zima: ['凛冬'], istina: ['真理'],
  whisperain: ['絮雨'], 'projekt-red': ['猎蜂'], asbestos: ['石棉'], malon: ['羽毛笔'], waaifu: ['槐琥'], azure: ['蓝毒'],
  pallas: ['帕拉斯'], eyjafjalla: ['艾雅法拉'], lin: ['林'], pozyomka: ['芙蓉'], ashlock: ['灰毫', '临光'], hellagur: ['赫拉格'],
  mudrock: ['泥岩'], crosby: ['克洛丝'],
  mlynar: ['玛恩纳'], courier: ['信使'], meteorite: ['流星'], indigo: ['远山'], gummy: ['古米'], matoimaru: ['缠丸'],
  kroos: ['克洛丝'], melantha: ['玫兰莎'], rope: ['暗索'], rangers: ['猎手'], utage: ['宴'],
  'mountain-young': ['山'], 'blaze-julian': ['炎熔'], erato: ['风笛'], bena: ['布丁'],
  vermeil: ['红隼'], dipshit: ['地灵'], snowfos: ['雪雉'],
  lancet2: ['Lancet-2', 'Lancet'], castle3: ['Castle-3', 'Castle'], thrmex: ['THRM-EX', 'THERMAL']
};

function get(url, timeout) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { Accept: 'application/json', 'User-Agent': 'rhodes-persona-test/1.0' }, timeout: timeout || 25000 }, (r) => {
      let d = '';
      r.on('data', (c) => (d += c));
      r.on('end', () => resolve({ status: r.statusCode, body: d }));
    });
    req.on('error', (e) => resolve({ status: 0, body: '', err: e.code }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, body: '' }); });
  });
}

function pickPaint(assets, name) {
  // 同一画作的多个图层（$1/$2/$3）按 base#paint 分组：优先取“差分默认集”里出现最多的小图层
  const norm = (s) => (s || '').trim();
  const same = assets.filter((a) => norm(a.title) === name);
  const source = assets.length ? assets : [];
  const pools = [same, source].filter((p) => p.length);
  for (const pool of pools) {
    const paints = {};
    for (const a of pool) {
      const m = /^(.*#\d+)\$(\d+)$/.exec(a.id);
      const key = m ? m[1] : a.id;
      const layer = m ? Number(m[2]) : 1;
      if (!paints[key]) paints[key] = { key, layers: {}, base: key.split('#')[0], names: new Set() };
      const paint = paints[key];
      if (!paint.layers[layer] || norm(a.title) === name) paint.layers[layer] = a;
      if (norm(a.title)) paint.names.add(norm(a.title));
    }
    const list = Object.values(paints).filter((p) => p.layers[1]);
    if (!list.length) continue;
    // 优先 char_ 前缀（本体立绘），其次差分层数多的（说明是该干员的主要演出立绘）
    list.sort((x, y) => {
      const px = x.base.startsWith('char_') ? 1 : 0;
      const py = y.base.startsWith('char_') ? 1 : 0;
      return py - px || Object.keys(y.layers).length - Object.keys(x.layers).length;
    });
    const best = list[0];
    const chosen = best.layers[1];
    return { asset: chosen, base: best.base, alternates: Object.keys(best.layers).length };
  }
  return null;
}

(async () => {
  const sb = { window: {} };
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', 'operators.js'), 'utf8'), sb, { filename: 'operators.js' });
  const ops = sb.window.RHODES_DATA.operators;

  const result = {};
  const unresolved = [];
  for (const op of ops) {
    const names = SEARCH_NAME[op.id] || [op.name];
    let assets = [];
    let pickedName = names[0];
    for (const name of names) {
      for (let attempt = 0; attempt < 3 && !assets.length; attempt++) {
        const url = 'https://api.arkwaifu.cc/api/cn/search?q=' + encodeURIComponent(name);
        const r = await get(url);
        if (r.status === 200) {
          try {
            const arr = JSON.parse(r.body);
            assets = arr.filter((x) => x.kind === 'narrative_asset' && x.category === 'character' && x.previewUrl);
          } catch (e) { /* 重试 */ }
        }
        if (!assets.length) await new Promise((res) => setTimeout(res, 1200));
      }
      if (assets.length) { pickedName = name; break; }
    }
    const best = pickPaint(assets, op.name) || pickPaint(assets, pickedName);
    if (best) {
      result[op.id] = {
        name: op.name,
        source: best.asset.id,
        portrait: best.base,
        url: best.asset.previewUrl
      };
      console.log(`✓ ${op.name.padEnd(8)} ${best.asset.id.padEnd(34)} 画作 ${best.base.padEnd(26)} 图层 ${best.alternates} 检索「${pickedName}」候选 ${assets.length}`);
    } else {
      unresolved.push(`${op.name}(${names.join('/')})`);
      console.log(`✗ ${op.name.padEnd(8)} 未找到（检索词：${names.join(' / ')}）`);
    }
    await new Promise((res) => setTimeout(res, 700));
  }

  const head = `/* 由 tools/fetch-avatars.js 自动生成
 * 来源：arkwaifu.cc（https://arkwaifu.cc）公开的叙事资源缩略图，
 * 版权归鹰角网络所有，仅用于非商业同人作品展示。
 * source 为 arkwaifu 资源 ID（assetId#paint$layer），url 为缩略图直链。 */
window.RHODES_DATA = window.RHODES_DATA || {};
window.RHODES_DATA.avatars = ${JSON.stringify(result, null, 2)};
`;
  fs.writeFileSync(OUT, head, 'utf8');
  console.log(`\n已写入 ${OUT}：${Object.keys(result).length}/${ops.length}`);
  if (unresolved.length) console.log('未找到：' + unresolved.join('、'));
})();
