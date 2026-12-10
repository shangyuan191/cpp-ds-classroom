/* 單元 1：堆疊 stack */
(function (App) {
'use strict';
const { $, $$, esc } = App;

const HERO = `<svg viewBox="0 0 360 300" class="hero-svg" role="img" aria-label="一疊盒子，最上面的先拿走">
  <defs><linearGradient id="sg1" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <path d="M110 40 V270 H250 V40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>
  ${[0, 1, 2, 3].map(i => `<g transform="translate(122 ${222 - i * 46})"><rect width="116" height="40" rx="7" fill="${['#ffd8a8', '#ffc078', '#ffa94d', '#fff'][i]}"/><rect width="116" height="12" rx="6" fill="url(#sg1)"/><text x="58" y="27" text-anchor="middle" font-size="18" font-weight="800" fill="#7a2e00" font-family="JetBrains Mono,monospace">${[6, 3, 14, 8][i]}</text></g>`).join('')}
  <g class="hero-float"><rect x="262" y="38" width="80" height="36" rx="7" fill="#fff" opacity=".95"/><text x="302" y="62" text-anchor="middle" font-size="15" font-weight="800" fill="#7a2e00" font-family="JetBrains Mono,monospace">push</text>
  <path d="M302 80 C302 110 270 110 250 110" stroke="#fff" stroke-width="3" fill="none" marker-end="url(#ah1)"/></g>
  <g><rect x="18" y="38" width="80" height="36" rx="7" fill="#7a2e00" opacity=".85"/><text x="58" y="62" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="JetBrains Mono,monospace">pop</text>
  <path d="M112 86 C90 86 60 92 58 78" stroke="#fff" stroke-width="3" fill="none" marker-end="url(#ah1)"/></g>
  <defs><marker id="ah1" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>
  <text x="180" y="292" text-anchor="middle" font-size="14" fill="#fff" opacity=".9">只能從上面放、從上面拿</text>
</svg>`;

/* ---------- 一步一步看程式 ---------- */
const DEMO = `#include <iostream>
#include <stack>              // 要用 stack 一定要加這行
using namespace std;

int main() {
    stack<int> s;             // 建立一個空的堆疊，裡面放 int
    s.push(6);                // 放入 6
    s.push(3);                // 放入 3
    s.push(7);                // 放入 7（現在最上面是 7）
    s.pop();                  // 拿掉最上面的 7
    s.push(14);               // 放入 14
    s.push(8);                // 放入 8
    cout << s.top() << endl;  // 看最上面是誰：8
    s.pop();                  // 拿掉 8
    cout << s.size() << endl; // 還剩幾個：3
    while (!s.empty()) {      // 只要不是空的，就一直拿
        cout << s.top() << " ";
        s.pop();
    }
    return 0;
}`;
function demoFrames() {
  const F = []; let st = []; let out = '';
  const L = sub => App.H(DEMO, sub);
  const snap = (hl, msg, extra = {}) => F.push({ st: st.slice(), out, hl, msg, vars: [['s.size()', st.length], ['s.top()', st.length ? st[st.length - 1] : '（空的）']], ...extra });
  snap(L('stack<int> s;'), '建立一個空的堆疊 <code>s</code>。');
  for (const [sub, v] of [['s.push(6)', 6], ['s.push(3)', 3], ['s.push(7)', 7]]) { st.push(v); snap(L(sub), `<code>push(${v})</code>：把 ${v} 放到最上面。`, { anim: 'push' }); }
  let p = st.pop(); snap(L('s.pop();'), `<code>pop()</code>：拿掉最上面的 ${p}。注意 pop() 不會告訴你拿掉的是誰。`, { popped: p });
  for (const [sub, v] of [['s.push(14)', 14], ['s.push(8)', 8]]) { st.push(v); snap(L(sub), `<code>push(${v})</code>：放到最上面。`, { anim: 'push' }); }
  out += '8\n'; snap(L('cout << s.top()'), '<code>top()</code>：只是「看」最上面是 8，不會拿掉。輸出 8。');
  p = st.pop(); snap(L('// 拿掉 8'), `<code>pop()</code>：拿掉 ${p}。`, { popped: p });
  out += st.length + '\n'; snap(L('cout << s.size()'), `<code>size()</code>：還剩 ${st.length} 個。`);
  while (st.length) {
    snap(L('while (!s.empty())'), '<code>!s.empty()</code>：堆疊不是空的，進入迴圈。');
    out += st[st.length - 1] + ' '; snap(L('cout << s.top() << " ";'), `印出最上面的 ${st[st.length - 1]}。`);
    p = st.pop(); snap(L('s.pop();', 's.pop();'), `拿掉 ${p}，下面的才會露出來。`, { popped: p, hl2: true });
  }
  snap(L('while (!s.empty())'), '堆疊空了，<code>!s.empty()</code> 是 false，迴圈結束。輸出順序是 14 3 6：<b>越晚放進去的，越早拿出來</b>。');
  F.forEach(f => { if (f.hl2) { const i = App.lineOf(DEMO, 's.pop();', App.lineOf(DEMO, 'cout << s.top() << " "')); f.hl = [i, i]; } });
  return F;
}

/* ---------- 用陣列自己做 ---------- */
const ARR = `int st[10];          // 用陣列存資料
int topIdx = -1;     // 最上面那格的位置；-1 代表空的

void push(int x) {
    topIdx++;            // 先往上一格
    st[topIdx] = x;      // 再把 x 放進去
}
void pop() {
    topIdx--;            // 往下一格就好，舊的值不用擦掉
}
int top() {
    return st[topIdx];   // 最上面那格的值
}
bool empty() {
    return topIdx == -1; // topIdx 是 -1 就代表空的
}`;

/* ---------- 括號配對 ---------- */
const PAREN = `bool check(string str) {
    stack<char> s;
    for (int i = 0; i < str.size(); i++) {
        char c = str[i];
        if (c == '(' || c == '[' || c == '{') {
            s.push(c);                  // 左括號：先記起來
        } else {
            if (s.empty()) return false;          // 沒有左括號可以配
            if (!match(s.top(), c)) return false; // 種類不一樣
            s.pop();                    // 配對成功
        }
    }
    return s.empty();   // 全部看完，堆疊要是空的
}`;
const PAIR = { ')': '(', ']': '[', '}': '{' };
function parenFrames(str) {
  const F = []; const st = []; const L = (a, b) => App.H(PAREN, a, b);
  const snap = (i, hl, msg, extra = {}) => F.push({ str, i, st: st.slice(), hl, msg, vars: [['i', i < 0 ? '-' : i], ['c', i >= 0 && i < str.length ? `'${str[i]}'` : '-']], ...extra });
  snap(-1, L('stack<char> s;'), `檢查字串 <code>${esc(str)}</code>。準備一個空的堆疊。`);
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if ('([{'.includes(c)) { st.push(c); snap(i, L("s.push(c);"), `<code>${c}</code> 是左括號，push 進去，等之後的右括號來配對。`, { anim: 'push' }); continue; }
    if (!st.length) { snap(i, L('if (s.empty()) return false;'), `<code>${c}</code> 是右括號，但堆疊是空的，沒有左括號可以配 → <b>No</b>`, { res: false }); return F; }
    const t = st[st.length - 1];
    if (t !== PAIR[c]) { snap(i, L('if (!match(s.top(), c))'), `<code>${c}</code> 要配 <code>${PAIR[c]}</code>，可是堆疊最上面是 <code>${t}</code> → <b>No</b>`, { res: false, bad: true }); return F; }
    st.pop(); snap(i, L('// 配對成功'), `<code>${c}</code> 和最上面的 <code>${t}</code> 配成一對，pop 掉。`, { popped: t });
  }
  snap(str.length, L('return s.empty();'), st.length ? `全部看完了，堆疊裡還剩 ${st.length} 個左括號沒被關起來 → <b>No</b>` : '全部看完，堆疊是空的，每個括號都配到了 → <b>Yes</b>', { res: !st.length });
  return F;
}

App.unit({
  id: 'stack', order: 1, title: '堆疊', en: 'Stack', color: '#d9480f',
  render(view) {
    const u = this;
    App.page(view, u, {
      lead: '堆疊就像一疊盤子：只能從最上面放，也只能從最上面拿。越晚放上去的，越早被拿走——這叫做「後進先出」。',
      hero: HERO,
      sections: [
        {
          id: 'life', title: '生活中的堆疊',
          html: `<div class="two"><div>
            <p class="lead">想像桌上有一疊盤子。你要拿盤子時，只會拿<b>最上面</b>那一個；洗好的盤子也只會放在<b>最上面</b>。想拿最下面那個？得先把上面的全部拿走。</p>
            <p>這種「<b>後進先出</b>」（Last In, First Out，簡稱 LIFO）的排列方式，在程式裡叫做<b>堆疊（stack）</b>。</p>
            <p>堆疊最大的用處是「<b>記得剛剛發生的事</b>」，而且是最近的先處理。</p></div>
            <div class="cards3">
              <div class="icard"><svg viewBox="0 0 80 60" aria-hidden="true"><ellipse cx="40" cy="48" rx="30" ry="7" fill="#ffd8a8"/><ellipse cx="40" cy="38" rx="30" ry="7" fill="#ffc078"/><ellipse cx="40" cy="28" rx="30" ry="7" fill="#ffa94d"/><ellipse cx="40" cy="18" rx="30" ry="7" fill="#fd7e14"/></svg><b>疊盤子</b><span>最後洗好的盤子放最上面，也最先被拿去用。</span></div>
              <div class="icard"><svg viewBox="0 0 80 60" aria-hidden="true"><rect x="8" y="10" width="64" height="42" rx="6" fill="#e9ecef"/><rect x="8" y="10" width="64" height="11" rx="5" fill="#adb5bd"/><path d="M26 36 L18 36 M18 36 L23 31 M18 36 L23 41" stroke="#d9480f" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="32" y="30" width="32" height="12" rx="3" fill="#ced4da"/></svg><b>瀏覽器「上一頁」</b><span>按上一頁，回到的是「最近」看過的那一頁。</span></div>
              <div class="icard"><svg viewBox="0 0 80 60" aria-hidden="true"><rect x="10" y="14" width="60" height="34" rx="6" fill="#e9ecef"/><text x="40" y="37" text-anchor="middle" font-size="15" font-weight="800" fill="#d9480f" font-family="JetBrains Mono,monospace">Ctrl+Z</text></svg><b>復原</b><span>Ctrl+Z 會先復原「最後」做的那一步。</span></div>
            </div></div>`,
        },
        {
          id: 'play', title: '堆疊遊樂場：自己按按看',
          html: `<p class="lead">輸入一個數字，按 <code>push</code> 放進去；按 <code>pop</code> 拿掉最上面那個。右邊會顯示每個動作在 C++ 裡怎麼寫。</p>
          <div class="playg">
            <div class="pg-left"><div class="pg-viz" id="st-viz"></div></div>
            <div class="pg-right">
              <div class="pg-ctrl">
                <label>數字<input type="number" id="st-x" value="7" inputmode="numeric"></label>
                <button type="button" class="go" data-op="push">push(x)</button>
                <button type="button" data-op="pop">pop()</button>
                <button type="button" data-op="top">top()</button>
                <button type="button" data-op="size">size()</button>
                <button type="button" data-op="empty">empty()</button>
                <button type="button" data-op="clear" class="ghostb">全部清空</button>
              </div>
              <div class="pg-say" id="st-say" aria-live="polite">現在堆疊是空的。先 push 幾個數字進去吧！</div>
              <div class="cb"><div class="cbh"><span>對應的 C++ 程式</span></div><pre class="code log" id="st-log"><span class="ln"><b>1</b><span class="t">stack</span>&lt;<span class="k">int</span>&gt; s;   <span class="c">// 一個空的堆疊</span></span></pre></div>
            </div>
          </div>`,
          mount(el) {
            const st = []; let n = 1; const log = $('#st-log', el), say = $('#st-say', el), viz = $('#st-viz', el), x = $('#st-x', el);
            const draw = (o = {}) => { viz.innerHTML = App.stackHTML(st, { cap: 8, ...o }); };
            const add = (code, cmt, cls = '') => { n++; log.insertAdjacentHTML('beforeend', `<span class="ln ${cls}"><b>${n}</b>${App.colorLine(code)}${cmt ? `   <span class="c">// ${esc(cmt)}</span>` : ''}</span>`); log.scrollTop = log.scrollHeight; };
            const bad = m => { say.className = 'pg-say bad'; say.innerHTML = m; viz.classList.remove('shake'); void viz.offsetWidth; viz.classList.add('shake'); };
            const ok = m => { say.className = 'pg-say'; say.innerHTML = m; };
            draw();
            el.addEventListener('click', e => {
              const op = e.target.closest('[data-op]')?.dataset.op; if (!op) return;
              if (op === 'push') {
                if (st.length >= 8) return bad('示範用的管子最多放 8 個。真正的 stack 可以放非常多！');
                const v = x.value === '' ? Math.floor(Math.random() * 90 + 10) : +x.value;
                st.push(v); draw({ anim: 'push' }); add(`s.push(${v});`, `放入 ${v}`); ok(`把 <b>${v}</b> 放到最上面。現在有 ${st.length} 個。`);
                x.value = Math.floor(Math.random() * 90 + 10);
              } else if (op === 'pop') {
                if (!st.length) { add('s.pop();', '錯誤！堆疊是空的', 'bad'); return bad('堆疊是空的，不能 <code>pop()</code>！真正的程式會發生<b>執行錯誤（RE）</b>。記得先用 <code>empty()</code> 檢查。'); }
                const v = st.pop(); draw({ popped: v }); add('s.pop();', `拿掉 ${v}（沒有回傳值）`); ok(`拿掉最上面的 <b>${v}</b>。`);
              } else if (op === 'top') {
                if (!st.length) { add('cout << s.top();', '錯誤！堆疊是空的', 'bad'); return bad('堆疊是空的，沒有「最上面」可以看！真正的程式會發生<b>執行錯誤（RE）</b>。'); }
                draw({ mark: { [st.length - 1]: 'hit' } }); add('cout << s.top();', `輸出 ${st[st.length - 1]}`); ok(`最上面是 <b>${st[st.length - 1]}</b>。top() 只是看，不會拿掉。`);
              } else if (op === 'size') { draw(); add('cout << s.size();', `輸出 ${st.length}`); ok(`堆疊裡有 <b>${st.length}</b> 個。`); }
              else if (op === 'empty') { draw(); add('cout << s.empty();', `輸出 ${st.length ? 0 : 1}（${st.length ? 'false：不是空的' : 'true：是空的'}）`); ok(st.length ? '不是空的，所以 empty() 是 <b>false</b>（印出來是 0）。' : '是空的，所以 empty() 是 <b>true</b>（印出來是 1）。'); }
              else { st.length = 0; draw(); add('while (!s.empty()) s.pop();', '全部清空'); ok('全部清空了。'); }
            });
          },
        },
        {
          id: 'cpp', title: 'C++ 的 stack 怎麼寫',
          html: `<div class="two"><div>
            <p class="lead">C++ 已經幫我們做好堆疊了，只要 <code>#include &lt;stack&gt;</code> 就能用。</p>
            <div class="scroll"><table class="optable"><thead><tr><th>寫法</th><th>做什麼</th><th>生活比喻</th></tr></thead><tbody>
              <tr><td><code>stack&lt;int&gt; s;</code></td><td>建立一個空的堆疊，裡面放 int</td><td>拿出一個空箱子</td></tr>
              <tr><td><code>s.push(x);</code></td><td>把 x 放到最上面</td><td>把書放進箱子</td></tr>
              <tr><td><code>s.pop();</code></td><td>拿掉最上面那個（<b>沒有回傳值</b>）</td><td>把最上面的書拿走</td></tr>
              <tr><td><code>s.top()</code></td><td>看最上面是誰（不會拿掉）</td><td>看最上面是哪本書</td></tr>
              <tr><td><code>s.empty()</code></td><td>是不是空的？（true / false）</td><td>箱子裡還有書嗎？</td></tr>
              <tr><td><code>s.size()</code></td><td>裡面有幾個</td><td>箱子裡有幾本書</td></tr>
            </tbody></table></div>
            <div class="warn"><b>新手最常犯的兩個錯</b><ol>
              <li><code>int x = s.pop();</code> 是錯的！pop() 只會拿掉、不會回傳。正確寫法是先 <code>int x = s.top();</code> 再 <code>s.pop();</code>。</li>
              <li>堆疊空的時候做 <code>top()</code> 或 <code>pop()</code>，程式會當掉（RE）。不確定的時候，先用 <code>if (!s.empty())</code> 檢查。</li></ol></div>
            </div><div>${App.codeBlock(`#include <iostream>
#include <stack>            // 1. 要用 stack 就要加這行
using namespace std;

int main() {
    stack<int> s;           // 2. 建立堆疊：< > 裡寫要放的型態
                            //    也可以 stack<string>、stack<char>

    s.push(10);             // 放入 10
    s.push(20);             // 放入 20（最上面是 20）

    int x = s.top();        // 3. 先用 top() 看最上面 → x = 20
    s.pop();                //    再用 pop() 拿掉

    if (!s.empty()) {       // 4. 不是空的才能 top() / pop()
        cout << s.top();    //    輸出 10
    }
    cout << s.size();       // 5. 還剩 1 個
    return 0;
}`, { title: '基本用法（附註解）' })}</div></div>`,
        },
        {
          id: 'step', title: '一步一步看程式',
          html: `<p class="lead">按「下一步」（或鍵盤的 → 鍵），看每一行程式執行後，堆疊和輸出怎麼變化。</p><div id="st-pl"></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#st-pl', el), {
              code: DEMO, codeTitle: '範例程式',
              render(f, stage) { stage.innerHTML = `<div class="pl-row">${App.stackHTML(f.st, { cap: 5, anim: f.anim, popped: f.popped })}<div class="console"><div class="cbh"><span>輸出</span></div><pre>${esc(f.out) || ' '}</pre></div></div>`; },
            }));
            P.load(demoFrames());
          },
        },
        {
          id: 'array', title: '自己用陣列做一個堆疊',
          html: `<div class="two"><div>
            <p class="lead">C++ 的 stack 是怎麼做出來的？其實用一個陣列加一個整數 <code>topIdx</code>（記錄最上面在第幾格）就可以了。</p>
            <ul class="steps"><li><b>push</b>：topIdx 往上一格，再把值放進去。</li><li><b>pop</b>：topIdx 往下一格就好，舊的值<b>不用擦掉</b>，因為之後 push 會直接蓋過去。</li><li><b>empty</b>：topIdx 等於 −1 就是空的。</li></ul>
            <div class="pg-ctrl"><label>數字<input type="number" id="ar-x" value="5"></label><button type="button" class="go" data-ar="push">push</button><button type="button" data-ar="pop">pop</button><button type="button" data-ar="reset" class="ghostb">重來</button></div>
            <div class="arrviz" id="ar-viz"></div>
            <p class="pg-say" id="ar-say" aria-live="polite">按 push 看看 topIdx 怎麼移動。灰色的格子是「已經不算數」的舊資料。</p>
            </div><div>${App.codeBlock(ARR, { title: '用陣列做堆疊' })}</div></div>`,
          mount(el) {
            const a = Array(10).fill(null); let top = -1; const viz = $('#ar-viz', el), say = $('#ar-say', el);
            const draw = (hit = -1) => { viz.innerHTML = `<div class="cells">${a.map((v, i) => `<div class="cell${i <= top ? ' live' : v !== null ? ' stale' : ''}${i === hit ? ' hit' : ''}"><small>st[${i}]</small><b>${v === null ? '' : v}</b>${i === top ? '<span class="ptr">topIdx</span>' : ''}</div>`).join('')}</div><p class="topv">topIdx = <b>${top}</b>${top === -1 ? '（空的）' : ''}</p>`; };
            draw();
            el.addEventListener('click', e => {
              const op = e.target.closest('[data-ar]')?.dataset.ar; if (!op) return;
              if (op === 'push') { if (top >= 9) { say.innerHTML = '陣列只有 10 格，滿了！（真正的程式要小心陣列不要開太小）'; return; } const v = +$('#ar-x', el).value || 0; top++; a[top] = v; draw(top); say.innerHTML = `<code>topIdx++</code> 變成 ${top}，再 <code>st[${top}] = ${v}</code>。`; $('#ar-x', el).value = Math.floor(Math.random() * 90 + 10); }
              else if (op === 'pop') { if (top < 0) { say.innerHTML = 'topIdx 已經是 −1（空的），不能再 pop！'; return; } top--; draw(); say.innerHTML = `<code>topIdx--</code> 變成 ${top}。原本那格的值還在（灰色），但已經不算在堆疊裡了。`; }
              else { a.fill(null); top = -1; draw(); say.innerHTML = '重來了。'; }
            });
          },
        },
        {
          id: 'paren', title: '堆疊的應用：括號配對',
          html: `<p class="lead">寫程式時，編輯器怎麼知道你的括號有沒有配好？就是用堆疊！遇到左括號就 push；遇到右括號，最上面的左括號必須和它是同一種，才能 pop 掉。</p>
            <div class="pg-ctrl"><label>括號字串<input type="text" id="pa-in" value="{[()()]}" maxlength="16" style="width:11em"></label><button type="button" class="go" id="pa-go">開始檢查</button>
            <span class="presets">試試：<button type="button" data-pa="([)]">([)]</button><button type="button" data-pa="(()">(()</button><button type="button" data-pa="())(">())(</button><button type="button" data-pa="{[()()]}">{[()()]}</button></span></div>
            <div id="pa-pl"></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#pa-pl', el), {
              code: PAREN, codeTitle: '檢查括號的函式',
              render(f, stage) {
                const chars = [...f.str].map((c, i) => `<span class="pch${i === f.i ? ' on' : ''}${i < f.i ? ' done' : ''}${i === f.i && f.res === false ? ' bad' : ''}">${esc(c)}</span>`).join('');
                const res = f.res === undefined ? '' : `<div class="verdict-big ${f.res ? 'yes' : 'no'}">${f.res ? 'Yes' : 'No'}</div>`;
                stage.innerHTML = `<div class="pl-row"><div><div class="pstr">${chars}</div>${res}</div>${App.stackHTML(f.st, { cap: 6, anim: f.anim, popped: f.popped, small: true })}</div>`;
              },
            }));
            const go = () => { const s = $('#pa-in', el).value.replace(/[^()[\]{}]/g, '').slice(0, 16) || '()'; $('#pa-in', el).value = s; P.load(parenFrames(s)); };
            $('#pa-go', el).onclick = go;
            $$('[data-pa]', el).forEach(b => b.onclick = () => { $('#pa-in', el).value = b.dataset.pa; go(); });
            go();
          },
        },
        {
          id: 'quiz', title: '小測驗',
          html: `<div id="st-quiz"></div>`,
          mount(el) {
            App.quiz($('#st-quiz', el), [
              { q: '依序 push 1、2、3，再 pop 一次。現在 top() 是多少？', opts: ['1', '2', '3', '堆疊是空的'], ans: 1, why: '3 最後放、最先被拿走，所以剩下 1、2，最上面是 2。' },
              { q: '下面哪一行是<b>錯的</b>？', code: 'stack<int> s;\ns.push(5);', opts: ['<code>int x = s.top();</code>', '<code>int x = s.pop();</code>', '<code>s.pop();</code>', '<code>cout &lt;&lt; s.size();</code>'], ans: 1, why: 'pop() 沒有回傳值，不能拿來指定給 x。要先 top() 拿值，再 pop()。', hint: '想想看：哪一個函式「只拿掉、不回傳」？' },
              { q: '這段程式會輸出什麼？', code: 'stack<int> s;\nfor (int i = 1; i <= 4; i++) s.push(i * 10);\nwhile (!s.empty()) {\n    cout << s.top() << " ";\n    s.pop();\n}', opts: ['10 20 30 40', '40 30 20 10', '40', '10'], ans: 1, why: '後進先出：最後放的 40 最先出來。' },
              { q: '堆疊的特性是？', opts: ['先進先出', '後進先出', '隨便拿', '最小的先出來'], ans: 1, why: '堆疊是後進先出（LIFO）。先進先出是下一個單元的「佇列」。' },
            ]);
          },
        },
        App.practice('stack', `<p class="note" style="margin-top:14px">延伸練習：ZeroJudge <a href="https://zerojudge.tw/ShowProblem?problemid=i213">i213. stack 練習</a>。</p>`),
      ],
    });
  },
});
})(window.App);
