/* 單元 2：佇列 queue */
(function (App) {
'use strict';
const { $, $$, esc } = App;

const person = (x, c, lbl) => `<g transform="translate(${x} 0)"><circle cx="0" cy="150" r="17" fill="${c}"/><path d="M-24 232 Q-24 176 0 176 Q24 176 24 232 Z" fill="${c}"/><text x="0" y="214" text-anchor="middle" font-size="16" font-weight="800" fill="#063d38" font-family="JetBrains Mono,monospace">${lbl}</text></g>`;
const HERO = `<svg viewBox="0 0 380 300" class="hero-svg" role="img" aria-label="一排人在排隊，前面的人先離開">
  <rect x="10" y="236" width="360" height="6" rx="3" fill="#fff" opacity=".5"/>
  <rect x="300" y="110" width="64" height="126" rx="6" fill="#fff" opacity=".9"/><text x="332" y="150" text-anchor="middle" font-size="14" font-weight="800" fill="#0b6e65">售票</text><text x="332" y="170" text-anchor="middle" font-size="14" font-weight="800" fill="#0b6e65">窗口</text>
  ${person(258, '#fff', '1')}${person(204, '#c3fae8', '2')}${person(150, '#96f2d7', '3')}${person(96, '#63e6be', '4')}
  <g class="hero-float">${person(36, '#38d9a9', '5')}</g>
  <text x="258" y="270" text-anchor="middle" font-size="13" fill="#fff">front</text><text x="96" y="270" text-anchor="middle" font-size="13" fill="#fff">back</text>
  <text x="190" y="40" text-anchor="middle" font-size="15" fill="#fff" opacity=".95">先來的先買票，後來的排在最後面</text>
</svg>`;

const DEMO = `#include <iostream>
#include <queue>               // 要用 queue 一定要加這行
using namespace std;

int main() {
    queue<int> q;              // 建立一個空的佇列
    q.push(6);                 // 6 排進隊伍
    q.push(3);                 // 3 排在 6 後面
    q.push(7);                 // 7 排在最後面
    q.pop();                   // 最前面的 6 離開
    q.push(14);                // 14 排到最後面
    cout << q.front() << endl; // 最前面是誰：3
    cout << q.back() << endl;  // 最後面是誰：14
    cout << q.size() << endl;  // 有幾個：3
    while (!q.empty()) {       // 只要不是空的，就一直讓最前面的離開
        cout << q.front() << " ";
        q.pop();
    }
    return 0;
}`;
function demoFrames() {
  const F = []; const q = []; let out = '';
  const L = sub => App.H(DEMO, sub);
  const snap = (hl, msg, ex = {}) => F.push({ q: q.slice(), out, hl, msg, vars: [['q.size()', q.length], ['q.front()', q.length ? q[0] : '（空的）'], ['q.back()', q.length ? q[q.length - 1] : '（空的）']], ...ex });
  snap(L('queue<int> q;'), '建立一個空的佇列 <code>q</code>。');
  for (const v of [6, 3, 7]) { q.push(v); snap(L(`q.push(${v})`), `<code>push(${v})</code>：${v} 排到隊伍的<b>最後面</b>。`, { anim: 'push' }); }
  let p = q.shift(); snap(L('q.pop();'), `<code>pop()</code>：<b>最前面</b>的 ${p} 離開（先來的先走）。`, { popped: p });
  q.push(14); snap(L('q.push(14)'), '<code>push(14)</code>：排到最後面。', { anim: 'push' });
  out += q[0] + '\n'; snap(L('q.front()'), `<code>front()</code>：看最前面是 ${q[0]}（不會離開）。`, { mark: { 0: 'hit' } });
  out += q[q.length - 1] + '\n'; snap(L('q.back()'), `<code>back()</code>：看最後面是 ${q[q.length - 1]}。`, { mark: { [q.length - 1]: 'hit' } });
  out += q.length + '\n'; snap(L('q.size()'), `<code>size()</code>：有 ${q.length} 個。`);
  const li = App.lineOf(DEMO, 'q.pop();', App.lineOf(DEMO, 'cout << q.front() << " "'));
  while (q.length) {
    snap(L('while (!q.empty())'), '佇列不是空的，進入迴圈。');
    out += q[0] + ' '; snap(L('cout << q.front() << " ";'), `印出最前面的 ${q[0]}。`, { mark: { 0: 'hit' } });
    p = q.shift(); snap([li, li], `${p} 離開隊伍。`, { popped: p });
  }
  snap(L('while (!q.empty())'), '佇列空了，迴圈結束。輸出順序 3 7 14 和放進去的順序<b>一樣</b>：先進先出。');
  return F;
}

const ARR = `int qu[10];          // 用陣列存資料
int head = 0;        // 最前面那個人在第幾格
int tail = 0;        // 下一個人要排在第幾格

void push(int x) {
    qu[tail] = x;    // 排在 tail 那格
    tail++;          // tail 往後一格
}
void pop() {
    head++;          // 最前面的人離開：head 往後一格
}
int front() {
    return qu[head];
}
bool empty() {
    return head == tail;   // head 追上 tail 就代表沒有人了
}`;

const BOMB = `queue<int> q;
for (int i = 1; i <= N; i++) q.push(i);   // 1 號在最前面

while (!q.empty()) {
    for (int k = 1; k < M; k++) {   // 數 1 到 M-1 的人
        int x = q.front();          // 從前面出來
        q.pop();
        q.push(x);                  // 排到最後面（繞一圈）
    }
    cout << q.front() << " ";       // 數到 M 的人出局
    q.pop();
}`;
function bombFrames(N, M) {
  const F = []; const q = []; for (let i = 1; i <= N; i++) q.push(i); const out = [];
  const L = (a, b, c) => App.H(BOMB, a, b, c);
  const snap = (hl, msg, ex = {}) => F.push({ q: q.slice(), out: out.slice(), N, hl, msg, ...ex });
  snap(L('queue<int> q;', 'for (int i = 1;'), `${N} 個人依序排進佇列，1 號在最前面。佇列的最前面就是「現在輪到數數的人」。`);
  while (q.length) {
    for (let k = 1; k < M; k++) { const x = q.shift(); q.push(x); snap(L('int x = q.front();', 'q.push(x);'), `${x} 號數「${k}」，沒事：從最前面出來，排到最後面。`, { anim: 'push', cnt: k, who: x }); }
    const x = q.shift(); out.push(x);
    snap(L('cout << q.front() << " ";', 'q.pop();', 'while (!q.empty())'), `${x} 號數到「${M}」，<b>出局</b>！`, { popped: x, cnt: M, who: x, boom: true });
  }
  snap(L('while (!q.empty())'), `全部出局了。出局順序：${out.join('、')}。`);
  return F;
}

App.unit({
  id: 'queue', order: 2, title: '佇列', en: 'Queue', color: '#0b7f74',
  render(view) {
    App.page(view, this, {
      lead: '佇列就像排隊：新來的人排在最後面，最前面的人先離開。先來的先處理——這叫做「先進先出」。',
      hero: HERO,
      sections: [
        {
          id: 'life', title: '生活中的佇列',
          html: `<div class="two"><div>
            <p class="lead">去電影院買票，先來的人先買，買完從前面離開；後來的人排到隊伍的最後面。這種「<b>先進先出</b>」（First In, First Out，簡稱 FIFO）的排列方式，在程式裡叫做<b>佇列（queue）</b>。</p>
            <p>佇列和堆疊剛好相反：堆疊是「最新的先處理」，佇列是「最舊的先處理」，很公平。</p></div>
            <div class="cards3">
              <div class="icard"><svg viewBox="0 0 80 60" aria-hidden="true"><rect x="8" y="20" width="64" height="30" rx="5" fill="#c3fae8"/><rect x="18" y="8" width="44" height="18" rx="3" fill="#fff" stroke="#0b7f74" stroke-width="2"/><rect x="22" y="40" width="36" height="14" rx="2" fill="#fff"/></svg><b>印表機</b><span>大家送出的文件，照送出的順序印。</span></div>
              <div class="icard"><svg viewBox="0 0 80 60" aria-hidden="true"><rect x="14" y="10" width="52" height="40" rx="6" fill="#0b7f74"/><text x="40" y="38" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" font-family="JetBrains Mono,monospace">017</text></svg><b>銀行叫號</b><span>號碼牌小的先被叫到。</span></div>
              <div class="icard"><svg viewBox="0 0 80 60" aria-hidden="true">${[0, 1, 2].map(i => `<circle cx="${20 + i * 20}" cy="22" r="7" fill="#38d9a9"/><rect x="${13 + i * 20}" y="31" width="14" height="20" rx="6" fill="#38d9a9"/>`).join('')}</svg><b>排隊買飲料</b><span>先點的人先拿到。</span></div>
            </div></div>`,
        },
        {
          id: 'play', title: '佇列遊樂場：自己按按看',
          html: `<p class="lead">左邊是出口（front），右邊是入口（back）。<code>push</code> 從右邊排進來，<code>pop</code> 讓最左邊的離開。</p>
          <div class="playg wide">
            <div class="pg-viz" id="qu-viz"></div>
            <div class="pg-right">
              <div class="pg-ctrl">
                <label>數字<input type="number" id="qu-x" value="7"></label>
                <button type="button" class="go" data-op="push">push(x)</button>
                <button type="button" data-op="pop">pop()</button>
                <button type="button" data-op="front">front()</button>
                <button type="button" data-op="back">back()</button>
                <button type="button" data-op="size">size()</button>
                <button type="button" data-op="empty">empty()</button>
                <button type="button" data-op="clear" class="ghostb">全部清空</button>
              </div>
              <div class="pg-say" id="qu-say" aria-live="polite">現在佇列是空的。先 push 幾個數字進去吧！</div>
              <div class="cb"><div class="cbh"><span>對應的 C++ 程式</span></div><pre class="code log" id="qu-log"><span class="ln"><b>1</b><span class="t">queue</span>&lt;<span class="k">int</span>&gt; q;   <span class="c">// 一個空的佇列</span></span></pre></div>
            </div>
          </div>`,
          mount(el) {
            const q = []; let n = 1; const log = $('#qu-log', el), say = $('#qu-say', el), viz = $('#qu-viz', el), x = $('#qu-x', el);
            const draw = (o = {}) => { viz.innerHTML = App.queueHTML(q, o); };
            const add = (code, cmt, cls = '') => { n++; log.insertAdjacentHTML('beforeend', `<span class="ln ${cls}"><b>${n}</b>${App.colorLine(code)}${cmt ? `   <span class="c">// ${esc(cmt)}</span>` : ''}</span>`); log.scrollTop = log.scrollHeight; };
            const bad = m => { say.className = 'pg-say bad'; say.innerHTML = m; viz.classList.remove('shake'); void viz.offsetWidth; viz.classList.add('shake'); };
            const ok = m => { say.className = 'pg-say'; say.innerHTML = m; };
            draw();
            el.addEventListener('click', e => {
              const op = e.target.closest('[data-op]')?.dataset.op; if (!op) return;
              const emp = what => { add(`q.${what}();`, '錯誤！佇列是空的', 'bad'); bad(`佇列是空的，不能 <code>${what}()</code>！真正的程式會發生<b>執行錯誤（RE）</b>。`); };
              if (op === 'push') {
                if (q.length >= 8) return bad('示範用的隊伍最多排 8 個。真正的 queue 可以放非常多！');
                const v = x.value === '' ? Math.floor(Math.random() * 90 + 10) : +x.value;
                q.push(v); draw({ anim: 'push' }); add(`q.push(${v});`, `${v} 排到最後面`); ok(`<b>${v}</b> 排到隊伍最後面。現在有 ${q.length} 個。`); x.value = Math.floor(Math.random() * 90 + 10);
              } else if (op === 'pop') { if (!q.length) return emp('pop'); const v = q.shift(); draw({ popped: v }); add('q.pop();', `最前面的 ${v} 離開`); ok(`最前面的 <b>${v}</b> 離開了。`); }
              else if (op === 'front') { if (!q.length) return emp('front'); draw({ mark: { 0: 'hit' } }); add('cout << q.front();', `輸出 ${q[0]}`); ok(`最前面是 <b>${q[0]}</b>。`); }
              else if (op === 'back') { if (!q.length) return emp('back'); draw({ mark: { [q.length - 1]: 'hit' } }); add('cout << q.back();', `輸出 ${q[q.length - 1]}`); ok(`最後面是 <b>${q[q.length - 1]}</b>。`); }
              else if (op === 'size') { draw(); add('cout << q.size();', `輸出 ${q.length}`); ok(`有 <b>${q.length}</b> 個。`); }
              else if (op === 'empty') { draw(); add('cout << q.empty();', `輸出 ${q.length ? 0 : 1}`); ok(q.length ? '不是空的：empty() 是 <b>false</b>。' : '是空的：empty() 是 <b>true</b>。'); }
              else { q.length = 0; draw(); add('while (!q.empty()) q.pop();', '全部清空'); ok('全部清空了。'); }
            });
          },
        },
        {
          id: 'cpp', title: 'C++ 的 queue 怎麼寫',
          html: `<div class="two"><div>
            <p class="lead">和 stack 很像，只要 <code>#include &lt;queue&gt;</code>。差別在於看資料要用 <code>front()</code> 和 <code>back()</code>。</p>
            <div class="scroll"><table class="optable"><thead><tr><th>寫法</th><th>做什麼</th><th>生活比喻</th></tr></thead><tbody>
              <tr><td><code>queue&lt;int&gt; q;</code></td><td>建立一個空的佇列</td><td>開一條新的隊伍</td></tr>
              <tr><td><code>q.push(x);</code></td><td>x 排到最後面</td><td>新的人來排隊</td></tr>
              <tr><td><code>q.pop();</code></td><td>最前面的離開（<b>沒有回傳值</b>）</td><td>買完票離開</td></tr>
              <tr><td><code>q.front()</code></td><td>看最前面是誰</td><td>現在輪到誰</td></tr>
              <tr><td><code>q.back()</code></td><td>看最後面是誰</td><td>隊伍最後是誰</td></tr>
              <tr><td><code>q.empty()</code></td><td>是不是空的</td><td>還有人在排隊嗎</td></tr>
              <tr><td><code>q.size()</code></td><td>有幾個</td><td>隊伍有幾個人</td></tr>
            </tbody></table></div>
            <div class="warn"><b>和 stack 的差別</b><ol><li>queue <b>沒有 top()</b>，要用 <code>front()</code>。寫 <code>q.top()</code> 會編譯錯誤（CE）。</li><li>pop() 一樣沒有回傳值，空的時候一樣不能 pop / front。</li></ol></div>
            </div><div>${App.codeBlock(`#include <iostream>
#include <queue>            // 1. 要用 queue 就要加這行
using namespace std;

int main() {
    queue<int> q;           // 2. 建立佇列
    q.push(10);             // 10 排進來
    q.push(20);             // 20 排在 10 後面

    int x = q.front();      // 3. 最前面是 10
    q.pop();                //    10 離開

    if (!q.empty()) {       // 4. 不是空的才能 front() / pop()
        cout << q.front();  //    輸出 20
    }
    cout << q.size();       // 5. 還剩 1 個
    return 0;
}`, { title: '基本用法（附註解）' })}</div></div>`,
        },
        {
          id: 'compare', title: '堆疊 vs 佇列：同樣的資料，不同的順序',
          html: `<p class="lead">把同一串數字分別放進堆疊和佇列，再全部拿出來，看看出來的順序有什麼不同。</p>
          <div class="pg-ctrl"><label>數字（用空白隔開）<input type="text" id="cmp-in" value="1 2 3 4 5" style="width:12em"></label><button type="button" class="go" id="cmp-go">開始</button></div>
          <div id="cmp-pl"></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#cmp-pl', el), {
              render(f, stage) {
                stage.innerHTML = `<div class="cmp2"><div><h4>堆疊 stack</h4>${App.stackHTML(f.st, { cap: 6, anim: f.anim, popped: f.ps, small: true })}<p class="outl">拿出來的順序：<b>${f.os.join(' ') || '—'}</b></p></div><div><h4>佇列 queue</h4>${App.queueHTML(f.q, { anim: f.anim, popped: f.pq, small: true })}<p class="outl">拿出來的順序：<b>${f.oq.join(' ') || '—'}</b></p></div></div>`;
              },
            }));
            const go = () => {
              const xs = $('#cmp-in', el).value.trim().split(/\s+/).filter(Boolean).slice(0, 6);
              const F = []; const st = [], q = [], os = [], oq = [];
              const snap = (msg, ex = {}) => F.push({ st: st.slice(), q: q.slice(), os: os.slice(), oq: oq.slice(), msg, ...ex });
              snap('兩個都是空的。');
              for (const x of xs) { st.push(x); q.push(x); snap(`兩邊都放進 <b>${esc(x)}</b>。`, { anim: 'push', vars: [['放入', x]] }); }
              while (st.length) { const a = st.pop(), b = q.shift(); os.push(a); oq.push(b); snap(`堆疊拿出最上面的 <b>${esc(a)}</b>；佇列拿出最前面的 <b>${esc(b)}</b>。`, { ps: a, pq: b }); }
              snap(`堆疊出來的順序和放進去<b>相反</b>（後進先出）；佇列出來的順序和放進去<b>一樣</b>（先進先出）。`);
              P.load(F);
            };
            $('#cmp-go', el).onclick = go; go();
          },
        },
        {
          id: 'step', title: '一步一步看程式',
          html: `<p class="lead">按「下一步」，看每一行執行後佇列和輸出的變化。</p><div id="qu-pl"></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#qu-pl', el), {
              code: DEMO, codeTitle: '範例程式',
              render(f, stage) { stage.innerHTML = `<div class="pl-col">${App.queueHTML(f.q, { anim: f.anim, popped: f.popped, mark: f.mark })}<div class="console"><div class="cbh"><span>輸出</span></div><pre>${esc(f.out) || ' '}</pre></div></div>`; },
            }));
            P.load(demoFrames());
          },
        },
        {
          id: 'array', title: '自己用陣列做一個佇列',
          html: `<div class="two"><div>
            <p class="lead">用陣列做佇列需要兩個整數：<code>head</code> 記最前面在第幾格，<code>tail</code> 記下一個要排在第幾格。</p>
            <ul class="steps"><li><b>push</b>：放在 tail 那格，tail 往後一格。</li><li><b>pop</b>：head 往後一格。</li><li><b>empty</b>：head 追上 tail（相等）就是空的。</li></ul>
            <div class="pg-ctrl"><label>數字<input type="number" id="aq-x" value="5"></label><button type="button" class="go" data-aq="push">push</button><button type="button" data-aq="pop">pop</button><button type="button" data-aq="reset" class="ghostb">重來</button></div>
            <div class="arrviz" id="aq-viz"></div>
            <p class="pg-say" id="aq-say" aria-live="polite">試試看一直 push 再一直 pop：前面離開的格子會空出來，但 tail 只會往後走。</p>
            </div><div>${App.codeBlock(ARR, { title: '用陣列做佇列' })}</div></div>`,
          mount(el) {
            const a = Array(10).fill(null); let head = 0, tail = 0; const viz = $('#aq-viz', el), say = $('#aq-say', el);
            const draw = () => { viz.innerHTML = `<div class="cells">${a.map((v, i) => `<div class="cell${i >= head && i < tail ? ' live' : v !== null ? ' stale' : ''}"><small>qu[${i}]</small><b>${v === null ? '' : v}</b>${i === head ? '<span class="ptr">head</span>' : ''}${i === tail ? '<span class="ptr2">tail</span>' : ''}</div>`).join('')}${tail === 10 ? '<div class="cell end"><span class="ptr2">tail</span></div>' : ''}</div><p class="topv">head = <b>${head}</b>，tail = <b>${tail}</b>，裡面有 <b>${tail - head}</b> 個${head === tail ? '（空的）' : ''}</p>`; };
            draw();
            el.addEventListener('click', e => {
              const op = e.target.closest('[data-aq]')?.dataset.aq; if (!op) return;
              if (op === 'push') { if (tail >= 10) { say.innerHTML = 'tail 已經到底了！就算前面有空格也用不到。這就是陣列佇列的缺點；進階的「環狀佇列」會讓 tail 繞回開頭。真正寫程式用 C++ 的 queue 就不用煩惱。'; return; } const v = +$('#aq-x', el).value || 0; a[tail] = v; tail++; draw(); say.innerHTML = `<code>qu[${tail - 1}] = ${v}</code>，tail 變成 ${tail}。`; $('#aq-x', el).value = Math.floor(Math.random() * 90 + 10); }
              else if (op === 'pop') { if (head === tail) { say.innerHTML = 'head 等於 tail，佇列是空的，不能 pop！'; return; } head++; draw(); say.innerHTML = `head 往後一格變成 ${head}。前面的格子空出來了（灰色）。`; }
              else { a.fill(null); head = tail = 0; draw(); say.innerHTML = '重來了。'; }
            });
          },
        },
        {
          id: 'bomb', title: '佇列的應用：傳炸彈',
          html: `<p class="lead">N 個人圍成一圈傳炸彈，數到 M 的人出局。怎麼用佇列表示「圍成一圈」？訣竅是：<b>數過的人從前面出來、排到最後面</b>，佇列就像一直在轉的圓圈。</p>
          <div class="pg-ctrl"><label>N（人數）<select id="bo-n">${[4, 5, 6, 7, 8].map(n => `<option${n === 5 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>M（數到幾）<select id="bo-m">${[1, 2, 3, 4].map(n => `<option${n === 2 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button type="button" class="go" id="bo-go">重新開始</button></div>
          <div id="bo-pl"></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#bo-pl', el), {
              code: BOMB, codeTitle: '用佇列模擬',
              render(f, stage) {
                const N = f.N, R = 78, cx = 110, cy = 100;
                const alive = new Set(f.q);
                let s = `<svg viewBox="0 0 220 200" class="ring" role="img" aria-label="圍成一圈的人">`;
                for (let p = 1; p <= N; p++) { const a = -Math.PI / 2 + 2 * Math.PI * (p - 1) / N, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); const on = alive.has(p); const hit = f.who === p; s += `<circle cx="${x}" cy="${y}" r="17" fill="${hit && f.boom ? 'var(--red)' : hit ? '#f0a500' : on ? 'var(--bg)' : 'var(--paper)'}" stroke="${on || hit ? 'var(--ink)' : 'var(--rule)'}" stroke-width="2"/><text x="${x}" y="${y}" fill="${hit && f.boom ? '#fff' : on || hit ? 'var(--ink)' : 'var(--mute)'}">${p}</text>`; if (hit && f.cnt) s += `<text class="cnt" x="${cx + (R + 30) * Math.cos(a)}" y="${cy + (R + 30) * Math.sin(a)}">數${f.cnt}</text>`; }
                s += '</svg>';
                stage.innerHTML = `<div class="pl-col"><div class="pl-row">${s}<div>${App.queueHTML(f.q, { anim: f.anim, popped: f.popped, small: true, label: '佇列 q（左邊是最前面）' })}<p class="outl">出局順序：<b>${f.out.join(' ') || '—'}</b></p></div></div></div>`;
              },
            }));
            const go = () => P.load(bombFrames(+$('#bo-n', el).value, +$('#bo-m', el).value));
            $('#bo-go', el).onclick = go; $('#bo-n', el).onchange = go; $('#bo-m', el).onchange = go; go();
          },
        },
        {
          id: 'quiz', title: '小測驗',
          html: `<div id="qu-quiz"></div>`,
          mount(el) {
            App.quiz($('#qu-quiz', el), [
              { q: '依序 push 1、2、3，再 pop 一次。現在 front() 是多少？', opts: ['1', '2', '3', '佇列是空的'], ans: 1, why: '最前面的 1 先離開，現在最前面是 2。' },
              { q: '要看佇列最前面的值，要用哪一個？', opts: ['<code>q.top()</code>', '<code>q.front()</code>', '<code>q.first()</code>', '<code>q[0]</code>'], ans: 1, why: 'queue 用 front() 看最前面；queue 沒有 top()，也不能用 [ ]。' },
              { q: '這段程式會輸出什麼？', code: 'queue<int> q;\nfor (int i = 1; i <= 4; i++) q.push(i * 10);\nq.pop();\nq.push(50);\ncout << q.front() << " " << q.back();', opts: ['10 50', '20 50', '20 40', '50 20'], ans: 1, why: '10 離開後最前面是 20；50 排在最後面。' },
              { q: '下面哪一個情況最適合用佇列？', opts: ['瀏覽器的「上一頁」', '文字編輯器的 Ctrl+Z', '印表機依序印大家送來的文件', '檢查括號有沒有配對'], ans: 2, why: '印表機是先送先印（先進先出）。其他三個都是「最近的先處理」，要用堆疊。' },
            ]);
          },
        },
        App.practice('queue', `<p class="note" style="margin-top:14px">延伸練習：ZeroJudge <a href="https://zerojudge.tw/ShowProblem?problemid=e447">e447. queue 練習</a>。</p>`),
      ],
    });
  },
});
})(window.App);
