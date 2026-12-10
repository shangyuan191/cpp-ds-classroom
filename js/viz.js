/* 教材共用的視覺元件與單元頁版型 */
(function (App) {
'use strict';
const { $, $$, esc } = App;

/* ---------- 堆疊（直立的管子） ----------
   items: 由下到上的值；opts.anim: 'push' 讓最上面那個掉下來；opts.popped: 剛被拿走的值（會往上飛走）
   opts.mark: { 索引: 'hit'|'dim' }；opts.label：標題 */
App.stackHTML = function (items, opts = {}) {
  const cap = opts.cap || Math.max(6, items.length + 1);
  const tops = items.length - 1;
  const boxes = items.map((v, i) => `<div class="sbox${i === tops && opts.anim === 'push' ? ' in' : ''}${opts.mark && opts.mark[i] ? ' ' + opts.mark[i] : ''}${i === tops ? ' istop' : ''}">${esc(v)}${i === tops && opts.topTag !== false ? '<span class="toptag">top</span>' : ''}</div>`).join('');
  const ghost = opts.popped !== undefined && opts.popped !== null ? `<div class="sbox ghost out">${esc(opts.popped)}</div>` : '';
  return `<div class="stackv${opts.small ? ' small' : ''}" style="--cap:${cap}">
    ${opts.label ? `<div class="sv-l">${opts.label}</div>` : ''}
    <div class="tube">${ghost}<div class="stk">${boxes}</div>${items.length === 0 ? `<div class="emptytag">${opts.emptyText || '空的'}</div>` : ''}</div>
  </div>`;
};

/* ---------- 佇列（水平的隊伍：左邊是 front 出口，右邊是 back 入口） ---------- */
App.queueHTML = function (items, opts = {}) {
  const n = items.length;
  const boxes = items.map((v, i) => `<div class="qbox${i === n - 1 && opts.anim === 'push' ? ' in' : ''}${opts.mark && opts.mark[i] ? ' ' + opts.mark[i] : ''}">${esc(v)}${i === 0 && opts.tags !== false ? '<span class="qtag f">front</span>' : ''}${i === n - 1 && opts.tags !== false ? '<span class="qtag b">back</span>' : ''}</div>`).join('');
  const ghost = opts.popped !== undefined && opts.popped !== null ? `<div class="qbox ghost out">${esc(opts.popped)}</div>` : '';
  return `<div class="queuev${opts.small ? ' small' : ''}">
    ${opts.label ? `<div class="sv-l">${opts.label}</div>` : ''}
    <div class="lane"><span class="exit">${opts.exitText || '出口'}</span>${ghost}<div class="qs">${boxes}${n === 0 ? `<span class="emptytag">${opts.emptyText || '空的'}</span>` : ''}</div><span class="entry">${opts.entryText || '入口'}</span></div>
  </div>`;
};

/* ---------- 呼叫堆疊（遞迴用） ----------
   frames: 由下（main）到上；每個 { name, note, ret, state:'run'|'wait'|'ret' } */
App.callStackHTML = function (frames, opts = {}) {
  const n = frames.length;
  return `<div class="cstack">
    <div class="cs-title">${opts.title || '呼叫堆疊（記憶體）'}</div>
    <div class="cs-body">
      ${opts.popped ? `<div class="cframe ghost out"><b>${esc(opts.popped.name)}</b><span>回傳 ${esc(opts.popped.ret)}</span></div>` : ''}
      <div class="cs-list">${frames.map((f, i) => `<div class="cframe ${f.state || ''}${i === n - 1 ? ' top' : ''}${i === n - 1 && opts.anim === 'push' ? ' in' : ''}"><b>${esc(f.name)}</b><span>${f.note || ''}</span></div>`).join('')}</div>
    </div>
  </div>`;
};
/* ---------- 時間軸：每一次 PUSH / POP 後的堆疊快照（像投影片一頁一頁） ---------- */
App.timelineHTML = function (snaps, cur) {
  return `<div class="tline scroll" aria-label="堆疊變化的時間軸">${snaps.map((s, i) => `<div class="snap${i === cur ? ' cur' : ''}${i > cur ? ' fut' : ''}" data-snap="${i}">
    <div class="sn-st">${s.stack.map(x => `<i>${esc(x)}</i>`).join('')}</div>
    <div class="sn-op ${s.op === 'POP' ? 'pop' : s.op === 'PUSH' ? 'push' : ''}">${s.op || '開始'}</div>
    <div class="sn-cap">${esc(s.cap || '')}</div></div>`).join('')}</div>`;
};

/* ---------- 單元頁版型 ----------
   App.page(view, u, { lead, hero, sections:[{ id, title, html, mount(el) }] }) */
App.page = function (view, u, cfg) {
  view.innerHTML = `
  <header class="uhero" style="--c:${u.color}">
    <div class="wrap uh-grid">
      <div class="uh-text">
        <p class="uh-k">單元 ${u.order}</p>
        <h1>${esc(u.title)}<small>${esc(u.en || '')}</small></h1>
        <p class="uh-lead">${cfg.lead}</p>
        <nav class="toc" aria-label="本單元內容">${cfg.sections.map(s => `<button type="button" data-goto="${s.id}">${esc(s.title)}</button>`).join('')}</nav>
      </div>
      <div class="uh-pic">${cfg.hero || ''}</div>
    </div>
  </header>
  ${cfg.sections.map((s, i) => `<section class="les${i % 2 ? ' alt' : ''}" id="s-${s.id}"><div class="wrap"><h2>${esc(s.title)}</h2>${s.html}</div></section>`).join('')}`;
  $$('[data-goto]', view).forEach(b => b.onclick = () => { const el = document.getElementById('s-' + b.dataset.goto); el && el.scrollIntoView({ behavior: App.reduce ? 'auto' : 'smooth', block: 'start' }); });
  for (const s of cfg.sections) if (s.mount) s.mount($('#s-' + s.id, view));
};
App.practice = (unitId, extra = '') => ({
  id: 'practice', title: '練習題',
  html: `<p class="lead">每一題都可以直接在網頁上寫程式、按「提交評分」，馬上知道對不對。建議由上往下做。</p>${App.problemList(unitId)}${extra}`,
});
App.trackPlayer = p => { (App._players = App._players || []).push(p); return p; };
})(window.App);
