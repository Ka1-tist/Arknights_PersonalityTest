/* 测评手册：01 模型 / 04 干员档案 / 05 常见问题 / 06 本地数据 */
(function () {
  'use strict';
  const D = window.RHODES_DATA;
  const E = window.RHODES;
  const App = window.RHODES.App;
  const util = App.util;
  const esc = util.esc;

  const FAQ = [
    {
      q: '结果一定会有对应的干员吗？',
      a: '是的。测评结束后一定会给出四至六星干员中最接近你的一位，并附上匹配度。匹配度按“与这位干员的档案有多接近”标定：越贴近某位干员的性格，分数越高；如果画像比较平缓（比如很多题都选了「比较符合」），或与现有档案的重合度不高，分数会偏低，报告也会给出「本次匹配偏弱」的提示，但仍然会按“最接近”给出结果。'
    },
    {
      q: '为什么要先选择性别和年龄？',
      a: '只为挑选题目：每个维度里有一部分进阶题分别面向男性、女性，以及未满 18 岁的同学（例如“校运会”“课间”这类情境）。选择之后，组卷时会抽到与你更贴近的题目。性别与年龄不参与计分，也不会影响结果；同样的回答，换一个选项只会换掉几道题。'
    },
    {
      q: '快速测评和完整测评有什么区别？',
      a: '题库按 12 个性格维度分组，每个维度 24 题。快速测评只做每个维度的 5 道基础题（共 60 题）；完整测评是 5 道基础题 + 5 道按性别 / 年龄抽取的进阶题（共 120 题），结果更稳定。每次开始的题目都会随机重抽，结果可能会有一点不同。'
    },
    {
      q: '作答时要注意什么？',
      a: '凭第一反应作答即可，不要试图「答出想成为的自己」。同一题反复斟酌会让正反两面的回答变得不一致，一致性指标会下降。中途关闭页面，下次打开会从上次的进度继续。'
    },
    {
      q: '为什么没有完全一样的另一个人？',
      a: '干员档案是主观归纳，同一干员在不同玩家心中的形象可能不同。匹配度越高只说明档案越像，并不等于「你就是这个人」。如果觉得不像自己，多是因为档案与你的理解有偏差。'
    },
    {
      q: '结果会保存在哪里？会上传吗？',
      a: '所有计算都在浏览器本地完成。作答记录只保存在浏览器的 localStorage 中，不会上传到任何服务器；清除浏览器数据即可删除。'
    },
    {
      q: '这个测评科学吗？',
      a: '它是一个粉丝向的娱乐工具，不是心理学量表。维度模型参考了常见的人格特质理论，但题目与干员档案都是为乐趣而设计的。请不要把结果当作心理诊断。'
    }
  ];

  function pageHTML() {
    return `
    <div class="kicker">MANUAL · 测评手册</div>
    <h1 class="h1" style="font-size:32px">测评说明</h1>

    <section class="manual-sec panel">
      <div class="panel-tag">01 · MODEL</div>
      <h2 class="h2" style="margin-top:16px">十二维性格模型</h2>
      <p>模型由六组对立特质轴组成，每组轴的两端各是一个维度。你在每道题上的作答会累积到对应维度，
      最终得到 12 个 0-100 的分数。互为反义的维度（例如「外放 / 沉静」）会互相校验：如果一个人同时自称极度外放又极度沉静，说明作答存在矛盾。</p>
      <div class="grid g3" style="margin-top:16px">
        ${D.dimGroups
          .map((g) => {
            const [a, b] = g.axes;
            return `<div class="axis-card">
            <h4>${g.id} · ${g.en} · ${g.title}</h4>
            <div class="axis-pair">
              <div class="side"><b style="color:${D.dims[a].color}">${D.dims[a].icon} ${D.dims[a].name}</b><span class="dim" style="font-size:11px">${D.dims[a].en}</span></div>
              <div class="vs">⟷</div>
              <div class="side" style="text-align:right"><b style="color:${D.dims[b].color}">${D.dims[b].icon} ${D.dims[b].name}</b><span class="dim" style="font-size:11px">${D.dims[b].en}</span></div>
            </div>
            <p><b style="color:${D.dims[a].color}">${D.dims[a].name}</b>：${esc(D.dims[a].desc)}<br>
            <b style="color:${D.dims[b].color}">${D.dims[b].name}</b>：${esc(D.dims[b].desc)}</p>
            </div>`;
          })
          .join('')}
      </div>
    </section>

    <section class="manual-sec panel">
      <div class="panel-tag">04 · CODEX</div>
      <h2 class="h2" style="margin-top:16px">干员档案的收录原则</h2>
      <p>
        收录范围：<b>四星、五星、六星干员</b>（共 ${D.operators.filter((o) => o.rarity >= 4).length} 位），测评结果只会在这些干员中产生。
        每位干员的性格档案由 PRTS 依据其语音、档案与剧情线索归纳为若干维度的强弱，并标注一项“决定性程度”（cv）：
        性格越鲜明、越容易辨认的干员，越容易成为最佳匹配；档案越平淡的干员，越难被普通人匹配上。
      </p>
      <p>
        干员立绘来自 <a href="https://arkwaifu.cc" target="_blank" rel="noreferrer noopener">arkwaifu.cc</a> 的公开资源，版权归鹰角网络所有。
        你上传的评测数据只保存在本机，不会发往 arkwaifu。
      </p>
    </section>

    <section class="manual-sec panel">
      <div class="panel-tag">05 · FAQ</div>
      <h2 class="h2" style="margin-top:16px">常见问题</h2>
      ${FAQ.map((f) => `<div class="faq-item"><button class="faq-q">${esc(f.q)}</button><div class="faq-a">${esc(f.a)}</div></div>`).join('')}
    </section>

    <section class="manual-sec panel">
      <div class="panel-tag">06 · DATA</div>
      <h2 class="h2" style="margin-top:16px">本地数据</h2>
      <p class="muted" style="margin-top:0">所有测评数据都保存在本机浏览器中。你可以导出或随时清除。</p>
      <div class="btn-row" style="margin-top:10px">
        <button class="btn ghost small" id="btnExport">${App.ICON.save} 导出本地数据（JSON）</button>
        <button class="btn danger small" id="btnWipe">清除全部本地数据</button>
        <a class="btn primary small" href="index.html?start=1">开始测评 ${App.ICON.arrow}</a>
      </div>
    </section>`;
  }

  App.mount(pageHTML(), {
    afterRender() {
      document.querySelectorAll('.faq-q').forEach((b) => {
        b.addEventListener('click', () => {
          b.parentElement.classList.toggle('open');
        });
      });
      document.getElementById('btnExport').addEventListener('click', () => {
        const data = App.Store.read();
        if (!data) return util.toast('本机暂无数据', 'error');
        util.download(`罗德岛测评_本地数据_${util.now().stamp}.json`, JSON.stringify(data, null, 2), 'application/json');
      });
      document.getElementById('btnWipe').addEventListener('click', () => {
        if (!confirm('确定要清除本机保存的全部测评数据吗？此操作不可撤销。')) return;
        App.Store.clear();
        util.toast('已清除本机数据');
      });
    }
  });
})();
