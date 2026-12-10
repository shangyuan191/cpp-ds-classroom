/* 首頁（學習地圖）、之後的單元預留、啟動 */
(function (App) {
'use strict';
const { $, esc } = App;

// 之後會加入的單元：先佔位（soon: true 會在上方顯示「即將推出」）
App.unit({ id: 'sort', order: 5, title: '排序', soon: true, color: '#868e96' });
App.unit({ id: 'search', order: 6, title: '搜尋', soon: true, color: '#868e96', note: '線性、二分、BFS、DFS' });
App.unit({ id: 'graph', order: 7, title: '圖論', soon: true, color: '#868e96' });
App.unit({ id: 'shortest', order: 8, title: '最短路徑', soon: true, color: '#868e96' });

App.views.home = function (view) {
  document.title = 'C++ 資料結構教室';
  const solved = App.solved();
  const units = App.units;
  const stations = units.map((u, i) => {
    const ps = App.problems.filter(p => p.unit === u.id); const done = ps.filter(p => solved[p.id]).length;
    const inner = `<span class="dot" style="--c:${u.color}">${u.order}</span><b>${esc(u.title)}</b><small>${u.soon ? (u.note ? esc(u.note) + '・' : '') + '即將推出' : `${esc(u.en || '')}・練習 ${done}/${ps.length}`}</small>${!u.soon && ps.length ? `<span class="prog"><i style="width:${done / ps.length * 100}%;background:${u.color}"></i></span>` : ''}`;
    return u.soon ? `<div class="stn soon">${inner}</div>` : `<a class="stn" href="#${u.id}" style="--c:${u.color}">${inner}</a>`;
  }).join('');
  const total = App.problems.length, got = App.problems.filter(p => solved[p.id]).length;
  view.innerHTML = `
  <header class="home-hero"><div class="wrap">
    <h1>C++ 資料結構教室</h1>
    <p class="hh-lead">用 C++ 學堆疊、佇列和遞迴。每個概念都可以<b>自己動手按</b>、<b>一步一步看程式跑</b>，最後在網頁上直接寫程式、提交評分。</p>
    <div class="metro" role="list" aria-label="學習路線">${stations}</div>
    <p class="hh-sub">已通過 <b>${got}</b> / ${total} 題練習。進度只存在這台電腦的瀏覽器裡。</p>
  </div></header>
  <section class="les"><div class="wrap">
    <h2>怎麼使用這份教材</h2>
    <div class="how3">
      <div><b>1. 照單元順序看</b><p>從「堆疊」開始。每個單元由上往下：生活例子 → 自己按按看 → C++ 寫法 → 一步一步看程式 → 小測驗。</p></div>
      <div><b>2. 動手操作</b><p>看到按鈕就按按看。「下一步」可以用鍵盤的 → 鍵，程式碼裡<span class="hlmark">黃色</span>的那行就是正在執行的地方。</p></div>
      <div><b>3. 寫練習題</b><p>每個單元最後有練習題。按「執行」先用範例試跑，再按「提交評分」。卡住了可以看提示。</p></div>
    </div>
  </div></section>
  <section class="les alt"><div class="wrap">
    <h2>線上評測的結果代表什麼</h2>
    <div class="vlist">
      ${['AC', 'WA', 'CE', 'RE', 'TLE'].map(k => `<div><span class="tag ${k}">${k}</span><b>${App.VERDICT[k].name}</b><p>${App.VERDICT[k].tip}</p></div>`).join('')}
    </div>
    <details class="hints"><summary>這個評測系統支援哪些 C++？</summary>
      <p>網頁裡的評測是一個<b>教學用的 C++ 直譯器</b>，不需要網路、不需要安裝。它支援高中常用的寫法：</p>
      <ul><li><code>cin</code> / <code>cout</code> / <code>getline</code>、<code>endl</code>、<code>fixed &lt;&lt; setprecision</code></li>
      <li><code>int</code>、<code>long long</code>、<code>double</code>、<code>char</code>、<code>bool</code>、<code>string</code>、一維和二維陣列</li>
      <li><code>vector</code>、<code>stack</code>、<code>queue</code>、<code>deque</code>、<code>pair</code>、<code>priority_queue</code>、<code>sort</code>、<code>max</code> / <code>min</code> / <code>swap</code></li>
      <li>函式（含參考參數 <code>&amp;</code>、遞迴）、<code>if</code> / <code>for</code> / <code>while</code> / <code>do</code> / <code>switch</code>、<code>for (auto x : v)</code></li></ul>
      <p>不支援：指標、<code>struct</code> / <code>class</code>、<code>printf</code> / <code>scanf</code>、<code>#define</code>。另外，為了幫助除錯，陣列超出範圍、對空的 stack 做 pop 這類錯誤會直接顯示 RE（真正的 C++ 不一定會當掉）。遞迴最多大約 3000 層（真正的 C++ 可以更深）。</p>
    </details>
  </div></section>`;
};

/* ---------- 啟動 ---------- */
App.buildNav();
addEventListener('hashchange', App.route);
App.route();
})(window.App);
