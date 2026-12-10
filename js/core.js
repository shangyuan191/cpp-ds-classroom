/* 共用元件：程式碼顯示、逐步播放器、小測驗、路由、進度儲存 */
(function (App) {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
App.$ = $; App.$$ = $$; App.esc = esc; App.reduce = reduce;

/* ---------------- 儲存（localStorage 可能不能用，所以都包 try） ---------------- */
App.store = {
  get(k, d) { try { const v = localStorage.getItem('dsclass:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('dsclass:' + k, JSON.stringify(v)); } catch (e) { /* 忽略 */ } },
};
App.solved = () => App.store.get('solved', {});
App.markSolved = id => { const s = App.solved(); s[id] = Date.now(); App.store.set('solved', s); };

/* ---------------- 程式碼上色 ---------------- */
const KW = /\b(int|long|bool|char|void|double|float|auto|const|return|if|else|for|while|do|break|continue|switch|case|default|using|namespace|true|false|struct)\b/g;
const TY = /\b(stack|queue|vector|string|deque|pair|cout|cin|endl)\b/g;
function colorLine(t) {
  if (/^\s*#/.test(t)) return `<span class="pp">${esc(t)}</span>`;
  let ci = -1, inS = false;
  for (let i = 0; i < t.length - 1; i++) { const c = t[i]; if (c === '"' && t[i - 1] !== '\\') inS = !inS; if (!inS && c === '/' && t[i + 1] === '/') { ci = i; break; } }
  const code = ci >= 0 ? t.slice(0, ci) : t, com = ci >= 0 ? t.slice(ci) : '';
  // 單引號用 &apos;（裡面沒有數字），才不會被下面「替數字上色」的規則拆壞
  let h = esc(code).replace(/&#39;/g, '&apos;')
    .replace(/(&quot;(?:[^&]|&(?!quot;))*?&quot;|&apos;\\?.&apos;)/g, '\u0001$1\u0002')
    .replace(/\b(\d+)\b/g, '\u0003$1\u0004')
    .replace(KW, '<span class="k">$1</span>')
    .replace(TY, '<span class="t">$1</span>')
    .replace(/\u0001/g, '<span class="s">').replace(/\u0002/g, '</span>')
    .replace(/\u0003/g, '<span class="n">').replace(/\u0004/g, '</span>');
  return h + (com ? `<span class="c">${esc(com)}</span>` : '');
}
App.colorLine = colorLine;
App.codeHTML = (src, from = 0, to) => {
  const L = src.replace(/\n$/, '').split('\n'); to = to ?? L.length - 1;
  let h = ''; for (let i = from; i <= to; i++) h += `<span class="ln" data-i="${i}"><b>${i + 1}</b>${colorLine(L[i]) || ' '}</span>`;
  return h;
};
// 回傳「含有 sub 的那一行」的索引（從 from 開始找）
App.lineOf = (src, sub, from = 0) => { const L = src.split('\n'); for (let i = from; i < L.length; i++) if (L[i].includes(sub)) return i; console.warn('lineOf 找不到', sub); return from; };
App.H = (src, a, b, after) => { const st = after ? App.lineOf(src, after) : 0; const i = App.lineOf(src, a, st); return [i, b ? App.lineOf(src, b, i) : i]; };

// 可複製的程式碼區塊
App.codeBlock = (src, opts = {}) => `<div class="cb${opts.cls ? ' ' + opts.cls : ''}"><div class="cbh"><span>${esc(opts.title || 'C++')}</span><button class="copy" type="button">複製</button></div><pre class="code">${App.codeHTML(src)}</pre><textarea hidden>${esc(src)}</textarea></div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('.copy'); if (!b) return;
  const src = b.closest('.cb').querySelector('textarea').value;
  const done = () => { b.textContent = '已複製'; setTimeout(() => (b.textContent = '複製'), 1400); };
  try { navigator.clipboard.writeText(src).then(done, () => { b.textContent = '請手動選取'; }); } catch (err) { b.textContent = '請手動選取'; }
});

App.setHL = function (pre, hl, smooth = true) {
  for (const e of pre.querySelectorAll('.ln.on')) e.classList.remove('on');
  if (!hl) return;
  for (let i = hl[0]; i <= hl[1]; i++) { const el = pre.querySelector(`.ln[data-i="${i}"]`); if (el) el.classList.add('on'); }
  const el = pre.querySelector(`.ln[data-i="${hl[0]}"]`);
  if (el && pre.clientHeight && pre.scrollHeight > pre.clientHeight) {
    const top = el.offsetTop - pre.clientHeight * 0.3;
    pre.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }
};

/* ---------------- 逐步播放器 ----------------
   new App.Player(box, { code: 程式碼字串（可省略）, render(frame) })
   frames: [{ msg, hl:[起行,迄行], vars:[[名字,值]], ...畫面需要的資料 }] */
const SPEED = [1600, 1100, 750, 450, 220];
App.Player = class {
  constructor(box, opts) {
    this.box = box; this.opts = opts; this.frames = []; this.i = 0; this.timer = null;
    box.classList.add('player');
    box.innerHTML = `
      ${opts.code ? `<div class="pl-code"><div class="cbh"><span>${esc(opts.codeTitle || '程式碼')}</span><span class="hint">黃色 = 正在執行</span></div><pre class="code">${App.codeHTML(opts.code)}</pre></div>` : ''}
      <div class="pl-main">
        <div class="pl-stage"></div>
        <div class="pl-status">
          <p class="msg" aria-live="polite"></p>
          <div class="vars"></div>
          <div class="ctrl">
            <button type="button" data-a="first">重來</button>
            <button type="button" data-a="prev">上一步</button>
            <button type="button" data-a="next" class="go">下一步</button>
            <button type="button" data-a="play">自動播放</button>
            <label class="spd">速度<input type="range" min="0" max="4" value="2"></label>
            <span class="cnt"></span>
          </div>
        </div>
      </div>`;
    this.stage = $('.pl-stage', box); this.pre = $('.pl-code pre', box);
    this.msg = $('.msg', box); this.vars = $('.vars', box); this.cnt = $('.cnt', box);
    this.bPrev = $('[data-a=prev]', box); this.bNext = $('[data-a=next]', box); this.bPlay = $('[data-a=play]', box); this.sp = $('input[type=range]', box);
    box.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'first') { this.stop(); this.i = 0; this.show(); }
      else if (a === 'prev') { this.stop(); this.go(-1); }
      else if (a === 'next') { this.stop(); this.go(1); }
      else this.play();
    });
    this.sp.addEventListener('input', () => { if (this.timer) { this.stop(); this.play(); } });
    box.tabIndex = -1;
    box.addEventListener('keydown', e => { if (e.target.closest('input,textarea,select')) return; if (e.key === 'ArrowRight') { this.stop(); this.go(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { this.stop(); this.go(-1); e.preventDefault(); } });
  }
  load(frames, i = 0) { this.stop(); this.frames = frames; this.i = Math.max(0, Math.min(i, frames.length - 1)); this.show(false); }
  setCode(src, title) { if (!this.pre) return; this.opts.code = src; this.pre.innerHTML = App.codeHTML(src); if (title) $('.pl-code .cbh span', this.box).textContent = title; }
  show(smooth = true) {
    const f = this.frames[this.i]; if (!f) return;
    this.opts.render(f, this.stage, this.i);
    this.msg.innerHTML = f.msg || '';
    const pm = this.i > 0 ? Object.fromEntries(this.frames[this.i - 1].vars || []) : {};
    this.vars.innerHTML = (f.vars || []).map(([k, v]) => `<span class="v${k in pm && String(pm[k]) !== String(v) ? ' chg' : ''}"><i>${esc(k)}</i>${esc(v)}</span>`).join('');
    if (this.pre) App.setHL(this.pre, f.hl, smooth);
    this.cnt.textContent = `步驟 ${this.i + 1} / ${this.frames.length}`;
    this.bPrev.disabled = this.i === 0; this.bNext.disabled = this.i === this.frames.length - 1;
  }
  go(d) { const j = this.i + d; if (j < 0 || j >= this.frames.length) { this.stop(); return false; } this.i = j; this.show(); return true; }
  stop() { clearInterval(this.timer); this.timer = null; this.bPlay.textContent = '自動播放'; this.bPlay.classList.remove('on'); }
  play() {
    if (this.timer) { this.stop(); return; }
    if (this.i === this.frames.length - 1) this.i = 0;
    this.bPlay.textContent = '暫停'; this.bPlay.classList.add('on');
    this.timer = setInterval(() => { if (!this.go(1)) this.stop(); }, SPEED[+this.sp.value]);
  }
};

/* ---------------- 小測驗 ----------------
   App.quiz(el, [{ q, code?, opts:[...], ans: 正確選項索引, why }]) */
App.quiz = function (el, qs) {
  el.classList.add('quiz');
  el.innerHTML = qs.map((q, i) => `<div class="qz" data-q="${i}">
    <p class="qq"><b>第 ${i + 1} 題</b>　${q.q}</p>
    ${q.code ? `<pre class="code mini">${App.codeHTML(q.code)}</pre>` : ''}
    <div class="qo">${q.opts.map((o, j) => `<button type="button" data-o="${j}">${o}</button>`).join('')}</div>
    <p class="qw" hidden></p></div>`).join('');
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-o]'); if (!b) return;
    const box = b.closest('.qz'); const q = qs[+box.dataset.q]; const j = +b.dataset.o;
    $$('[data-o]', box).forEach(x => x.classList.remove('right', 'wrong'));
    const ok = j === q.ans; b.classList.add(ok ? 'right' : 'wrong');
    const w = $('.qw', box); w.hidden = false; w.className = 'qw ' + (ok ? 'ok' : 'no');
    w.innerHTML = ok ? '<b>答對了！</b> ' + q.why : '<b>再想想看。</b> ' + (q.hint || '可以回到上面的操作區試一次，再選一次。');
  });
};

/* ---------------- 小工具 ---------------- */
App.fit = (el, cols, lo, hi, pad = 24) => Math.max(lo, Math.min(hi, Math.floor((el.clientWidth - pad) / cols)));
App.toast = function (text, kind = '') {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.className = 'show ' + kind; t.textContent = text; clearTimeout(t._h); t._h = setTimeout(() => (t.className = ''), 2200);
};
App.levelStars = n => '★'.repeat(n) + '<span class="dim">' + '★'.repeat(3 - n) + '</span>';
App.problemList = function (unitId) {
  const solved = App.solved();
  const list = App.problems.filter(p => !unitId || p.unit === unitId);
  return `<div class="plist">${list.map(p => `<a class="pcard${solved[p.id] ? ' done' : ''}" href="#p-${p.id}"><span class="pc-st">${solved[p.id] ? '✓' : ''}</span><span class="pc-t">${esc(p.title)}</span><span class="pc-l" aria-label="難度 ${p.level}">${App.levelStars(p.level)}</span></a>`).join('')}</div>`;
};

/* ---------------- 路由 ---------------- */
App.views = {};
App.route = function () {
  const h = location.hash.slice(1);
  const view = $('#view');
  for (const p of App._players || []) p.stop && p.stop();
  App._players = [];
  let key = 'home', arg = null;
  if (h.startsWith('p-') && App.getProblem(h.slice(2))) { key = 'problem'; arg = App.getProblem(h.slice(2)); }
  else if (h === 'problems') key = 'problems';
  else if (App.units.some(u => u.id === h && !u.soon)) { key = 'unit'; arg = App.units.find(u => u.id === h); }
  // 上方分頁的目前位置
  const cur = key === 'unit' ? arg.id : key === 'problem' ? arg.unit : key;
  $$('.nav a').forEach(a => { if (a.dataset.k === cur || (key === 'problem' && a.dataset.k === 'problems' && false)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.documentElement.style.setProperty('--acc', key === 'unit' ? arg.color : key === 'problem' ? (App.units.find(u => u.id === arg.unit) || {}).color || '#1f56c9' : '#1f56c9');
  view.innerHTML = '';
  if (key === 'unit') { arg.render(view); document.title = arg.title + '｜C++ 資料結構教室'; }
  else App.views[key](view, arg);
  if (!App._noScroll) window.scrollTo(0, 0);
  App._noScroll = false;
};
App.buildNav = function () {
  const nav = $('.nav');
  const soon = App.units.filter(u => u.soon);
  nav.innerHTML = `<a href="#home" data-k="home">首頁</a>` +
    App.units.filter(u => !u.soon).map(u => `<a href="#${u.id}" data-k="${u.id}" style="--c:${u.color}"><i style="background:${u.color}"></i>${esc(u.title)}</a>`).join('') +
    `<a href="#problems" data-k="problems">題庫</a>` +
    (soon.length ? `<span class="soon" title="之後會加入的單元">即將推出：${soon.map(u => esc(u.title)).join('、')}</span>` : '');
};
})(window.App);
