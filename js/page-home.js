/* 首页：先选择性别与年龄，再开始测评（快速 60 题 / 完整 120 题） */
(function () {
  'use strict';
  const D = window.RHODES_DATA;
  const E = window.RHODES;
  const App = window.RHODES.App;
  const util = App.util;
  const esc = util.esc;

  const quickN = E.DIM_IDS.length * D.meta.quickPerDim;
  const deepN = E.DIM_IDS.length * D.meta.deepPerDim;

  /** 生成本次试卷并进入答题页；性别 / 年龄只影响抽题 */
  function start(mode) {
    const gender = document.querySelector('input[name="gender"]:checked');
    const age = document.querySelector('input[name="age"]:checked');
    if (!gender || !age) {
      util.toast('请先选择性别与年龄', 'error');
      return;
    }
    const adult = age.value === 'adult';
    const built = E.buildSelection({ mode, gender: gender.value, adult });
    App.Store.patch({
      mode,
      gender: gender.value,
      adult,
      selection: built.selection,
      startedAt: Date.now(),
      answers: {},
      report: null
    });
    location.href = 'test.html';
  }

  const html = `
    <section class="hero hero-simple">
      <div>
        <div class="kicker">PRTS · PERSONA TERMINAL</div>
        <h1 class="h1">干员性格测评</h1>
        <p class="hero-sub">测出你的性格画像，匹配与你最接近的干员，并给出评语。</p>

        <div class="profile-picker" role="group" aria-labelledby="pickerTitle">
          <div class="picker-title" id="pickerTitle">开始前，请选择你的性别与年龄</div>
          <div class="picker-row">
            <span class="picker-label">性别</span>
            <div class="seg" id="genderSeg">
              <label><input type="radio" name="gender" value="男"><span>男</span></label>
              <label><input type="radio" name="gender" value="女"><span>女</span></label>
            </div>
          </div>
          <div class="picker-row">
            <span class="picker-label">年龄</span>
            <div class="seg" id="ageSeg">
              <label><input type="radio" name="age" value="under18"><span>未满 18 岁</span></label>
              <label><input type="radio" name="age" value="adult"><span>已成年</span></label>
            </div>
          </div>
          <p class="picker-note">性别与年龄只用于挑选题目，不参与计分、不影响结果。</p>
        </div>

        <div class="btn-row" style="margin-top:18px">
          <button class="btn primary" data-start="quick">快速测评 · ${quickN} 题 ${App.ICON.arrow}</button>
          <button class="btn ghost" data-start="deep">完整测评 · ${deepN} 题</button>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="emblem"><span>RHODES ISLAND</span></div>
      </div>
    </section>
  `;

  App.mount(html, {
    afterRender(app) {
      app.querySelectorAll('[data-start]').forEach((btn) => {
        btn.addEventListener('click', () => start(btn.dataset.start));
      });
      // index.html?start=1 直接进入完整测评（若已选过性别/年龄则沿用）
      if (util.qs('start')) {
        const saved = App.Store.read() || {};
        const g = saved.gender === '男' || saved.gender === '女' ? saved.gender : '男';
        const a = saved.adult === false ? 'under18' : 'adult';
        const gEl = document.querySelector(`input[name="gender"][value="${g}"]`);
        const aEl = document.querySelector(`input[name="age"][value="${a}"]`);
        if (gEl) gEl.checked = true;
        if (aEl) aEl.checked = true;
        start('deep');
      }
    }
  });
})();
