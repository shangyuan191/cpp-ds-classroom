/* 線上評測：編輯器、執行、提交、題目頁、題庫頁 */
(function (App) {
'use strict';
const { $, $$, esc } = App;

/* ---------------- Web Worker（在背景執行學生程式，當掉或跑太久都不會卡住網頁） ---------------- */
let workerURL = null;
function makeWorker() {
  if (!workerURL) {
    const src = `const CPP=(${CPPLIB.toString()})();
self.onmessage=e=>{const d=e.data;
  if(d.type==='check'){self.postMessage({type:'check',error:CPP.check(d.code)});return;}
  const t0=Date.now();const r=CPP.runOnce(d.code,d.input,{});
  self.postMessage({type:'run',out:r.out,error:r.error||null,ms:Date.now()-t0});};`;
    workerURL = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  }
  return new Worker(workerURL);
}
// 執行一次：回傳 Promise<{out, error, ms, tle}>
// 在主執行緒直接執行（用時間預算判斷超時）
function runHere(code, input, timeLimit) {
  const CPP = App.CPP || (App.CPP = CPPLIB());
  const t0 = Date.now(); const r = CPP.runOnce(code, input, { timeLimit });
  if (r.error && r.error.kind === 'TLE') return { out: '', error: null, tle: true, ms: timeLimit };
  return { out: r.out, error: r.error || null, ms: Date.now() - t0 };
}
App.runCode = function (code, input, timeLimit = 3000) {
  return new Promise(resolve => {
    let w;
    if (App.noWorker) { setTimeout(() => resolve(runHere(code, input, timeLimit)), 0); return; }
    try { w = makeWorker(); } catch (e) {
      // 這個瀏覽器不能用背景執行緒：改在主執行緒跑
      App.noWorker = true; setTimeout(() => resolve(runHere(code, input, timeLimit)), 0); return;
    }
    const t0 = Date.now();
    const timer = setTimeout(() => { w.terminate(); resolve({ out: '', error: null, tle: true, ms: timeLimit }); }, timeLimit);
    w.onmessage = e => {
      clearTimeout(timer); w.terminate();
      const r = e.data;
      // 背景執行緒的堆疊比較淺：遞迴太深時，改在主執行緒再跑一次（主執行緒可以遞迴比較多層）
      if (r.error && r.error.so) {
        const CPP = App.CPP || (App.CPP = CPPLIB());
        const left = Math.max(500, timeLimit - (Date.now() - t0));
        const t1 = Date.now(); const r2 = CPP.runOnce(code, input, { timeLimit: left });
        if (r2.error && r2.error.kind === 'TLE') { resolve({ out: '', error: null, tle: true, ms: timeLimit }); return; }
        resolve({ out: r2.out, error: r2.error || null, ms: Date.now() - t1 }); return;
      }
      resolve(r);
    };
    // 背景執行緒啟動失敗（例如被瀏覽器擋下）：之後都改在主執行緒跑
    w.onerror = e => { e.preventDefault && e.preventDefault(); clearTimeout(timer); w.terminate(); App.noWorker = true; resolve(runHere(code, input, timeLimit)); };
    w.postMessage({ type: 'run', code, input });
  });
};
const norm = s => s.replace(/\r/g, '').split('\n').map(x => x.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
function firstDiff(want, got) {
  const a = norm(want).split('\n'), b = norm(got).split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) return { line: i + 1, want: a[i], got: b[i] };
  return null;
}
App.VERDICT = {
  AC: { name: '答案正確', tip: '太棒了！' },
  WA: { name: '答案錯誤', tip: '程式有跑完，但輸出和答案不一樣。檢查輸出格式（空白、換行、大小寫），以及特殊情況（例如空的、只有一個）。' },
  CE: { name: '編譯錯誤', tip: '程式有文法錯誤，還沒辦法執行。照著錯誤訊息的行號去找，常見原因：少分號、括號沒配對、變數沒宣告。' },
  RE: { name: '執行錯誤', tip: '程式跑到一半出錯了。常見原因：對空的 stack/queue 做 top、pop、front；陣列超出範圍；除以 0；遞迴沒有終止條件。' },
  TLE: { name: '超過時間', tip: '程式跑太久了。可能是無窮迴圈（迴圈的條件永遠成立），或是方法太慢（例如重複計算很多次的遞迴）。' },
};

/* ---------------- 程式編輯器（textarea + 上色 + 行號） ---------------- */
App.Editor = class {
  constructor(box, code, onChange) {
    box.classList.add('ed');
    box.innerHTML = `<div class="ed-g" aria-hidden="true"></div><div class="ed-w"><pre class="ed-hl" aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="程式碼編輯器"></textarea></div>`;
    this.g = $('.ed-g', box); this.hl = $('.ed-hl', box); this.ta = $('textarea', box); this.onChange = onChange; this.err = 0;
    this.ta.value = code; this.paint();
    this.ta.addEventListener('input', () => { this.err = 0; this.paint(); onChange && onChange(this.ta.value); });
    this.ta.addEventListener('scroll', () => { this.hl.scrollTop = this.ta.scrollTop; this.hl.scrollLeft = this.ta.scrollLeft; this.g.scrollTop = this.ta.scrollTop; });
    this.ta.addEventListener('keydown', e => this.key(e));
  }
  get value() { return this.ta.value; }
  set value(v) { this.ta.value = v; this.err = 0; this.paint(); }
  markLine(n) { this.err = n; this.paint(); if (n) { const lh = 21; this.ta.scrollTop = Math.max(0, (n - 4) * lh); } }
  paint() {
    const L = this.ta.value.split('\n');
    this.hl.innerHTML = L.map(l => App.colorLine(l) || ' ').join('\n') + '\n';
    this.g.innerHTML = L.map((_, i) => `<span${i + 1 === this.err ? ' class="err"' : ''}>${i + 1}</span>`).join('');
  }
  key(e) {
    const ta = this.ta, v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
    const ins = (txt, cur) => { ta.setRangeText(txt, s, en, 'end'); if (cur !== undefined) ta.selectionStart = ta.selectionEnd = s + cur; ta.dispatchEvent(new Event('input')); };
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ins('    '); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const ls = v.lastIndexOf('\n', s - 1) + 1; const line = v.slice(ls, s); const ind = line.match(/^\s*/)[0];
      const opens = /\{\s*$/.test(line); const closes = v[s] === '}';
      if (opens && closes) ins('\n' + ind + '    \n' + ind, 1 + ind.length + 4);
      else ins('\n' + ind + (opens ? '    ' : ''));
    }
    else if (e.key === '}') {
      const ls = v.lastIndexOf('\n', s - 1) + 1; const before = v.slice(ls, s);
      if (/^\s+$/.test(before) && s === en) { e.preventDefault(); const ni = before.slice(0, Math.max(0, before.length - 4)); ta.setRangeText(ni + '}', ls, s, 'end'); ta.dispatchEvent(new Event('input')); }
    }
  }
};

/* ---------------- 題目頁 ---------------- */
App.views.problem = function (view, p) {
  const unit = App.units.find(u => u.id === p.unit) || { title: '', color: '#1f56c9' };
  const tests = App.testsOf(p);
  const saved = App.store.get('code:' + p.id, null);
  const sameUnit = App.problems.filter(x => x.unit === p.unit); const idx = sameUnit.indexOf(p);
  const nextP = sameUnit[idx + 1];
  document.title = p.title + '｜C++ 資料結構教室';
  view.innerHTML = `
  <div class="prob">
    <section class="ps">
      <p class="crumb"><a href="#${unit.id}">${esc(unit.title)}</a> › <a href="#problems">題庫</a></p>
      <h1>${esc(p.title)} <span class="lvl" aria-label="難度">${App.levelStars(p.level)}</span>${App.solved()[p.id] ? '<span class="solved">已通過</span>' : ''}</h1>
      <div class="st">${p.story}</div>
      <h3>輸入</h3><div class="st">${p.input}</div>
      <h3>輸出</h3><div class="st">${p.output}</div>
      ${p.samples.map((s, i) => `<div class="sample"><div><h4>範例輸入 ${i + 1}<button type="button" class="mini-b" data-use="${i}">用這組執行</button></h4><pre>${esc(s.in)}</pre></div><div><h4>範例輸出 ${i + 1}</h4><pre>${esc(tests[i].out)}</pre></div>${s.note ? `<p class="note">說明：${s.note}</p>` : ''}</div>`).join('')}
      <details class="hints"><summary>卡住了？看提示</summary><ol>${p.hints.map(h => `<li>${h}</li>`).join('')}</ol></details>
      <details class="sol"><summary>參考解答（建議通過後再看）</summary>${App.codeBlock(p.solution, { title: '參考解答' })}</details>
    </section>
    <section class="pe">
      <div class="ebar"><b>你的程式</b><span class="saved" aria-live="polite"></span><button type="button" class="mini-b" id="reset">重設成一開始的樣子</button></div>
      <div id="ed"></div>
      <div class="ebtn">
        <button type="button" id="run">執行</button>
        <button type="button" id="submit" class="go">提交評分</button>
        <span class="tip">執行：用下面的輸入試跑。提交：用全部 ${tests.length} 組測資評分。</span>
      </div>
      <div class="io">
        <label>輸入<textarea id="cin" spellcheck="false">${esc(p.samples[0].in)}</textarea></label>
        <div><span class="lab">輸出</span><pre id="cout" class="out"></pre></div>
      </div>
      <div id="result" aria-live="polite"></div>
      ${nextP ? `<p class="nextp">下一題：<a href="#p-${nextP.id}">${esc(nextP.title)}</a></p>` : `<p class="nextp"><a href="#${unit.id}">回到「${esc(unit.title)}」單元</a></p>`}
    </section>
  </div>`;
  let saveT = null;
  const savedEl = $('.saved', view);
  const ed = new App.Editor($('#ed', view), saved || p.starter, v => { clearTimeout(saveT); saveT = setTimeout(() => { App.store.set('code:' + p.id, v); savedEl.textContent = '已自動儲存'; }, 500); });
  $('#reset', view).onclick = () => { ed.value = p.starter; App.store.set('code:' + p.id, p.starter); savedEl.textContent = '已重設'; };
  $$('[data-use]', view).forEach(b => b.onclick = () => { $('#cin', view).value = p.samples[+b.dataset.use].in; $('#run', view).click(); });
  const res = $('#result', view), out = $('#cout', view);
  const busy = on => { $('#run', view).disabled = on; $('#submit', view).disabled = on; };
  const errHTML = e => `<div class="verdict ${e.kind}"><b>${e.kind}</b> ${App.VERDICT[e.kind].name}</div><p class="emsg">${e.line ? `第 ${e.line} 行：` : ''}${esc(e.msg)}</p>`;

  $('#run', view).onclick = async () => {
    busy(true); out.textContent = '執行中…'; res.innerHTML = '';
    const r = await App.runCode(ed.value, $('#cin', view).value);
    busy(false);
    out.textContent = r.out || (r.error || r.tle ? '' : '（沒有輸出）');
    if (r.tle) res.innerHTML = `<div class="verdict TLE"><b>TLE</b> 超過時間</div><p class="emsg">程式執行超過 3 秒還沒結束，是不是有無窮迴圈？</p>`;
    else if (r.error) { res.innerHTML = errHTML(r.error); ed.markLine(r.error.line); }
    else res.innerHTML = `<p class="note">執行完成（${r.ms} ms）。要評分請按「提交評分」。</p>`;
  };

  $('#submit', view).onclick = async () => {
    busy(true); out.textContent = '';
    res.innerHTML = `<div class="verdict run">評分中… <span id="prog">0 / ${tests.length}</span></div><table class="tests"><tbody></tbody></table>`;
    const tb = $('tbody', res);
    const rows = []; let stopRest = false; let first = null;
    for (let i = 0; i < tests.length; i++) {
      const t = tests[i]; let v, detail = '', ms = '';
      if (stopRest) { v = 'skip'; }
      else {
        const r = await App.runCode(ed.value, t.in);
        if (r.error && r.error.kind === 'CE') {
          res.innerHTML = errHTML(r.error) + `<p class="note">${App.VERDICT.CE.tip}</p>`; ed.markLine(r.error.line); busy(false); return;
        }
        ms = r.ms + ' ms';
        if (r.tle) { v = 'TLE'; ms = '> 3 s'; stopRest = true; }
        else if (r.error) { v = 'RE'; detail = (r.error.line ? `第 ${r.error.line} 行：` : '') + r.error.msg; }
        else { const d = firstDiff(t.out, r.out); if (!d) v = 'AC'; else { v = 'WA'; if (t.sample) detail = `第 ${d.line} 行：答案是「${d.want ?? '（沒有這行）'}」，你的輸出是「${d.got ?? '（沒有這行）'}」`; else detail = '隱藏測資，請檢查特殊情況或較大的資料'; } }
      }
      if (!first && v !== 'AC' && v !== 'skip') first = v;
      rows.push(v);
      tb.insertAdjacentHTML('beforeend', `<tr><td>${t.name}</td><td><span class="tag ${v}">${v === 'skip' ? '略過' : v}</span></td><td class="ms">${ms}</td><td class="dt">${esc(detail)}</td></tr>`);
      $('#prog', res).textContent = `${i + 1} / ${tests.length}`;
    }
    busy(false);
    const all = rows.every(x => x === 'AC');
    const head = $('.verdict', res);
    if (all) {
      head.className = 'verdict AC'; head.innerHTML = `<b>AC</b> 全部 ${tests.length} 組測資都通過了！`;
      if (!App.solved()[p.id]) { App.markSolved(p.id); App.toast('通過！已記錄在題庫裡', 'ok'); }
    } else {
      head.className = 'verdict ' + first; head.innerHTML = `<b>${first}</b> ${App.VERDICT[first].name}（通過 ${rows.filter(x => x === 'AC').length} / ${tests.length}）`;
      head.insertAdjacentHTML('afterend', `<p class="note">${App.VERDICT[first].tip}${stopRest ? ' 因為有測資超過時間，後面的測資先略過。' : ''}</p>`);
    }
  };
};

/* ---------------- 題庫頁 ---------------- */
App.views.problems = function (view) {
  document.title = '題庫｜C++ 資料結構教室';
  const solved = App.solved();
  view.innerHTML = `<div class="band pagehead"><div class="wrap"><h1>題庫</h1><p>共 ${App.problems.length} 題，已通過 <b>${App.problems.filter(p => solved[p.id]).length}</b> 題。每題都可以在網頁上寫程式、提交評分。星星越多越難。</p></div></div>
  <div class="wrap plistpage">${App.units.filter(u => !u.soon).map(u => `<section><h2><i style="background:${u.color}"></i>${esc(u.title)}</h2>${App.problemList(u.id)}</section>`).join('')}</div>`;
};
})(window.App);
