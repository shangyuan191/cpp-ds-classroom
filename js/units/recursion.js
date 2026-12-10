/* 單元 4：遞迴 recursion（以及遞迴和堆疊的關係） */
(function (App) {
'use strict';
const { $, $$, esc } = App;

/* ---------------- 遞迴追蹤器：記錄每一步的呼叫堆疊、輸出、PUSH/POP 快照 ---------------- */
class Tracer {
  constructor(code) { this.code = code; this.F = []; this.stack = [{ name: 'main()', note: '等待結果', state: 'wait', main: true }]; this.out = ''; this.snaps = [{ stack: ['main'], op: '', cap: '開始' }]; this.extra = {}; }
  L(a, b, after) { return App.H(this.code, a, b, after); }
  snap(hl, msg, ex = {}) {
    this.F.push({ cs: this.stack.map(f => ({ ...f })), out: this.out, hl, msg, tl: this.snaps.length - 1, ...this.extra, ...ex });
  }
  push(name, note) {
    for (const f of this.stack) f.state = 'wait';
    this.stack.push({ name, note, state: 'run' });
    this.snaps.push({ stack: this.stack.map(f => f.main ? 'main' : f.name), op: 'PUSH', cap: 'call ' + name });
  }
  pop(ret) {
    const f = this.stack.pop();
    if (this.stack.length) this.stack[this.stack.length - 1].state = this.stack[this.stack.length - 1].main ? 'wait' : 'run';
    this.snaps.push({ stack: this.stack.map(x => x.main ? 'main' : x.name), op: 'POP', cap: ret === undefined ? 'return' : 'return ' + ret });
    return { name: f.name, ret: ret === undefined ? '（void）' : ret };
  }
  top() { return this.stack[this.stack.length - 1]; }
}
function traceStage(f, stage, snaps, opts = {}) {
  stage.innerHTML = `<div class="rec-stage">
    <div class="rec-top">${App.callStackHTML(f.cs.map(x => ({ name: x.name, note: x.note, state: x.main ? 'main' : x.state })), { anim: f.anim, popped: f.popped })}
    <div class="rec-side">${opts.side ? opts.side(f) : ''}<div class="console"><div class="cbh"><span>輸出</span></div><pre>${esc(f.out) || ' '}</pre></div></div></div>
    <div class="tl-wrap"><div class="tl-h">堆疊的變化（每一次 PUSH / POP 的樣子）</div>${App.timelineHTML(snaps, f.tl)}</div>
  </div>`;
  const cur = stage.querySelector('.snap.cur'); if (cur) { const tl = cur.parentElement; tl.scrollLeft = cur.offsetLeft - tl.clientWidth / 2 + cur.clientWidth / 2; }
}

/* ---------------- 範例函式 ---------------- */
const FN = {
  fact: {
    label: '階乘 fact(n)', def: 4, max: 6,
    code: `long long fact(int n) {
    if (n == 0) return 1;          // 終止條件：0! = 1
    return n * fact(n - 1);        // n! = n × (n-1)!
}

int main() {
    cout << fact(N) << endl;
    return 0;
}`,
    trace(n) {
      const T = new Tracer(this.code.replace('fact(N)', `fact(${n})`));
      T.snap(T.L('cout << fact('), `main 呼叫 <code>fact(${n})</code>。`);
      const go = k => {
        T.push(`fact(${k})`, `n = ${k}`); T.snap(T.L('long long fact'), `進入 <code>fact(${k})</code>：<b>PUSH</b> 一個新的記憶體空間，裡面記著 n = ${k}。`, { anim: 'push', vars: [['n', k]] });
        if (k === 0) { T.snap(T.L('if (n == 0)'), 'n 是 0，碰到<b>終止條件</b>，直接回傳 1，不再往下呼叫。', { vars: [['n', 0]] }); const p = T.pop(1); T.snap(T.L('if (n == 0)'), `<code>fact(0)</code> 結束：回傳 1，<b>POP</b> 掉它的記憶體空間。`, { popped: p }); return 1; }
        T.top().note = `n = ${k}，等待 fact(${k - 1}) 的答案…`;
        T.snap(T.L('return n * fact'), `n = ${k} 不是 0。要算 ${k} × fact(${k - 1})，但還不知道 fact(${k - 1})，只好<b>先暫停</b>，去呼叫 fact(${k - 1})。`, { vars: [['n', k]] });
        const r = go(k - 1);
        T.top().note = `n = ${k}，拿到 fact(${k - 1}) = ${r}`;
        T.snap(T.L('return n * fact'), `回到 <code>fact(${k})</code>：剛剛暫停的地方拿到 fact(${k - 1}) = ${r}，算出 ${k} × ${r} = <b>${k * r}</b>。`, { vars: [['n', k], [`fact(${k - 1})`, r]] });
        const p = T.pop(k * r); T.snap(T.L('return n * fact'), `<code>fact(${k})</code> 回傳 ${k * r}，<b>POP</b>。`, { popped: p });
        return k * r;
      };
      const r = go(n); T.out += r + '\n';
      T.snap(T.L('cout << fact('), `回到 main，印出 <b>${r}</b>。每一層都「先往下問、再往上算」。`);
      return T;
    },
  },
  countdown: {
    label: '先印再呼叫、呼叫完再印 f(n)', def: 3, max: 5,
    code: `void f(int n) {
    if (n == 0) return;       // 終止條件
    cout << n << " ";         // 呼叫自己「之前」印
    f(n - 1);
    cout << n << " ";         // 呼叫自己「之後」印
}

int main() {
    f(N);
    return 0;
}`,
    trace(n) {
      const T = new Tracer(this.code.replace('f(N)', `f(${n})`));
      const i1 = App.lineOf(T.code, 'cout << n << " ";'), i2 = App.lineOf(T.code, 'cout << n << " ";', i1 + 1), ic = App.lineOf(T.code, 'f(n - 1);');
      T.snap(T.L('    f(' + n), `main 呼叫 <code>f(${n})</code>。`);
      const go = k => {
        T.push(`f(${k})`, `n = ${k}`); T.snap(T.L('void f'), `進入 <code>f(${k})</code>，PUSH。`, { anim: 'push' });
        if (k === 0) { T.snap(T.L('if (n == 0)'), 'n 是 0，直接 return。'); const p = T.pop(); T.snap(T.L('if (n == 0)'), '<code>f(0)</code> 結束，POP。', { popped: p }); return; }
        T.out += k + ' '; T.snap([i1, i1], `呼叫自己<b>之前</b>先印 ${k}。`);
        T.top().note = `n = ${k}，等待 f(${k - 1}) 做完…`; T.snap([ic, ic], `呼叫 <code>f(${k - 1})</code>，f(${k}) 先暫停在這一行。`);
        go(k - 1);
        T.top().note = `n = ${k}，f(${k - 1}) 做完了`;
        T.out += k + ' '; T.snap([i2, i2], `回到 <code>f(${k})</code>，從暫停的地方繼續：呼叫<b>之後</b>再印 ${k}。`);
        const p = T.pop(); T.snap([i2 + 1, i2 + 1], `<code>f(${k})</code> 做完，POP。`, { popped: p });
      };
      go(n);
      T.snap(T.L('return 0;'), `結束！輸出是 <b>${T.out.trim()}</b>：去程（往下呼叫）時印出遞減，回程（一層層返回）時印出遞增。`);
      return T;
    },
  },
  fib: {
    label: '費氏數列 fib(n)', def: 4, max: 5,
    code: `int fib(int n) {
    if (n <= 2) return 1;              // 終止條件：第 1、2 項是 1
    return fib(n - 1) + fib(n - 2);    // 前兩項相加
}

int main() {
    cout << fib(N) << endl;
    return 0;
}`,
    trace(n) {
      const T = new Tracer(this.code.replace('fib(N)', `fib(${n})`));
      T.snap(T.L('cout << fib('), `main 呼叫 <code>fib(${n})</code>。`);
      const go = k => {
        T.push(`fib(${k})`, `n = ${k}`); T.snap(T.L('int fib'), `進入 <code>fib(${k})</code>，PUSH。`, { anim: 'push' });
        if (k <= 2) { const p = T.pop(1); T.snap(T.L('if (n <= 2)'), `n = ${k} ≤ 2，終止條件：回傳 1，POP。`, { popped: p }); return 1; }
        T.top().note = `等待 fib(${k - 1})…`; T.snap(T.L('return fib'), `先算左邊的 <code>fib(${k - 1})</code>。`);
        const a = go(k - 1);
        T.top().note = `fib(${k - 1}) = ${a}，等待 fib(${k - 2})…`; T.snap(T.L('return fib'), `拿到 fib(${k - 1}) = ${a}，再算右邊的 <code>fib(${k - 2})</code>。`);
        const b = go(k - 2);
        T.top().note = `${a} + ${b} = ${a + b}`;
        const p = T.pop(a + b); T.snap(T.L('return fib'), `fib(${k}) = ${a} + ${b} = <b>${a + b}</b>，回傳並 POP。`, { popped: p });
        return a + b;
      };
      const r = go(n); T.out += r + '\n';
      T.snap(T.L('cout << fib('), `印出 <b>${r}</b>。`);
      return T;
    },
  },
};

/* ---------------- 電影院問排數 ---------------- */
const ASK = `// 問第 k 個人：「你坐在第幾排？」
int ask(int k) {
    if (k == 1) return 1;     // 第 1 個人在第一排，他自己知道
    int front = ask(k - 1);   // 不知道 → 問前面那個人
    return front + 1;         // 我在他的下一排
}`;
function askFrames(n) {
  const F = []; const st = []; const bub = {};
  const L = (a, b) => App.H(ASK, a, b);
  const snap = (hl, msg, ex = {}) => F.push({ n, st: st.slice(), bub: { ...bub }, hl, msg, ...ex });
  snap(null, `你坐在很暗的電影院裡，看不清楚自己在第幾排。你決定問前面的人……`);
  const go = k => {
    st.push(k); bub[k] = k === n ? '我在第幾排？' : '你在第幾排？';
    if (k === 1) { bub[1] = '我在第 1 排！'; snap(L('if (k == 1)'), '第 1 個人前面沒有人了，他知道自己在<b>第 1 排</b>。這就是<b>終止條件</b>。', { who: 1 }); st.pop(); return 1; }
    snap(L('int front = ask'), `第 ${k} 個人也不知道，轉頭問第 ${k - 1} 個人。`, { who: k, ask: k });
    const r = go(k - 1);
    bub[k] = `前面是 ${r}，我是 ${r + 1}！`;
    snap(L('return front + 1'), `第 ${k} 個人聽到「${r}」，加 1 得到 <b>${r + 1}</b>，再告訴後面的人。`, { who: k, back: k });
    st.pop(); return r + 1;
  };
  const r = go(n);
  snap(null, `答案一路傳回來：你在<b>第 ${r} 排</b>！問題一層層往前傳（去程），答案一層層往後傳（回程）。`, { done: true });
  return F;
}
function theaterHTML(f) {
  const rows = [];
  for (let k = 1; k <= f.n; k++) {
    const on = f.st.includes(k); const isWho = f.who === k;
    rows.push(`<div class="seat${on ? ' on' : ''}${isWho ? ' who' : ''}"><span class="rowno">第 ${k} 個人</span><svg viewBox="0 0 40 44" aria-hidden="true"><circle cx="20" cy="12" r="9" fill="${k === f.n ? '#f0a500' : '#74c0fc'}"/><path d="M4 44 Q4 24 20 24 Q36 24 36 44Z" fill="${k === f.n ? '#f0a500' : '#74c0fc'}"/></svg>${f.bub[k] ? `<span class="bubble${isWho ? ' now' : ''}">${esc(f.bub[k])}</span>` : ''}${k === f.n ? '<span class="you">你</span>' : ''}</div>`);
  }
  return `<div class="theater"><div class="screen">銀幕</div>${rows.join('')}</div>`;
}

/* ---------------- 費氏數列遞迴樹 ---------------- */
function fibTree(n) {
  let id = 0; const nodes = [];
  const build = (k, depth) => { const nd = { id: id++, k, depth, kids: [] }; nodes.push(nd); if (k > 2) { nd.kids.push(build(k - 1, depth + 1)); nd.kids.push(build(k - 2, depth + 1)); } return nd; };
  const root = build(n, 0); let leaf = 0;
  const place = nd => { if (!nd.kids.length) { nd.x = leaf++; } else { nd.kids.forEach(place); nd.x = (nd.kids[0].x + nd.kids[nd.kids.length - 1].x) / 2; } };
  place(root);
  return { root, nodes, leaves: leaf, depth: Math.max(...nodes.map(x => x.depth)) + 1 };
}
function fibTreeFrames(n) {
  const tr = fibTree(n); const st = {}; const val = {}; const F = []; const cs = []; let calls = 0;
  const snap = (msg, ex = {}) => F.push({ tr, st: { ...st }, val: { ...val }, cs: cs.slice(), calls, msg, ...ex });
  snap(`要算 fib(${n})。每個圓圈代表一次函式呼叫，呼叫順序是：先左、再右。`);
  const go = nd => {
    st[nd.id] = 'run'; cs.push(`fib(${nd.k})`); calls++;
    snap(`呼叫 <code>fib(${nd.k})</code>（橘色＝正在算，堆疊裡有 ${cs.length} 層）。`, { cur: nd.id });
    if (!nd.kids.length) { val[nd.id] = 1; st[nd.id] = 'done'; cs.pop(); snap(`fib(${nd.k}) 碰到終止條件，回傳 1。`, { cur: nd.id }); return 1; }
    st[nd.id] = 'wait';
    const a = go(nd.kids[0]); st[nd.id] = 'wait';
    const b = go(nd.kids[1]);
    val[nd.id] = a + b; st[nd.id] = 'done'; cs.pop();
    snap(`fib(${nd.k}) = ${a} + ${b} = <b>${a + b}</b>，回傳。`, { cur: nd.id });
    return a + b;
  };
  const r = go(tr.root);
  const dup = tr.nodes.filter(x => x.k === 2).length;
  snap(`答案是 <b>${r}</b>。總共呼叫了 <b>${calls}</b> 次函式，其中光是 fib(2) 就被重複算了 ${dup} 次！`);
  return F;
}
function fibTreeSVG(f) {
  const { tr } = f; const W = Math.max(tr.leaves * 62, 200), H = tr.depth * 70 + 20;
  const X = x => 31 + x * 62, Y = d => 30 + d * 70;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="ftree" role="img" aria-label="費氏數列的遞迴樹">`;
  for (const nd of tr.nodes) for (const c of nd.kids) s += `<line x1="${X(nd.x)}" y1="${Y(nd.depth)}" x2="${X(c.x)}" y2="${Y(c.depth)}" class="${f.st[c.id] ? 'seen' : ''}"/>`;
  for (const nd of tr.nodes) {
    const st = f.st[nd.id] || 'todo';
    s += `<g class="fn ${st}${f.cur === nd.id ? ' cur' : ''}" transform="translate(${X(nd.x)} ${Y(nd.depth)})"><circle r="22"/><text y="-2">fib(${nd.k})</text>${f.val[nd.id] !== undefined ? `<text class="fv" y="13">= ${f.val[nd.id]}</text>` : ''}</g>`;
  }
  return s + '</svg>';
}

/* ---------------- 河內塔 ---------------- */
const HANOI = `void hanoi(int n, char from, char via, char to) {
    if (n == 0) return;                 // 沒有圓盤要搬
    hanoi(n - 1, from, to, via);        // 1. 上面 n-1 個先搬到「借放」的柱子
    cout << n << ": " << from << "->" << to << endl;  // 2. 最大的搬過去
    hanoi(n - 1, via, from, to);        // 3. 再把 n-1 個搬到終點
}`;
const DCOL = ['#ffc078', '#ff8787', '#da77f2', '#748ffc', '#38d9a9', '#ffd43b'];
function pegsHTML(pegs, opts = {}) {
  const n = opts.n; const names = ['A', 'B', 'C'];
  return `<div class="hanoi">${pegs.map((p, i) => `<button type="button" class="peg${opts.sel === i ? ' sel' : ''}${opts.from === i ? ' from' : ''}${opts.to === i ? ' to' : ''}" data-peg="${i}" aria-label="柱子 ${names[i]}，有 ${p.length} 個圓盤"><span class="pole"></span><span class="disks">${p.map((d, j) => `<span class="disk${j === p.length - 1 && opts.moved === d ? ' in' : ''}" style="width:${28 + d * (64 / n)}%;background:${DCOL[(d - 1) % 6]}">${d}</span>`).join('')}</span><b>${names[i]}</b></button>`).join('')}</div>`;
}
function hanoiFrames(n) {
  const code = HANOI;
  const T = new Tracer(code);
  const pegs = [Array.from({ length: n }, (_, i) => n - i), [], []]; const idx = { A: 0, B: 1, C: 2 }; let moves = 0;
  T.extra = {};
  const snap = (hl, msg, ex = {}) => { T.extra = { pegs: pegs.map(p => p.slice()), moves, n }; T.snap(hl, msg, ex); };
  const i1 = T.L('hanoi(n - 1, from, to, via)'), i2 = T.L('cout << n'), i3 = T.L('hanoi(n - 1, via, from, to)');
  snap(null, `目標：把 ${n} 個圓盤從 A 全部搬到 C（可以借 B 放），大的不能壓在小的上面。`);
  const go = (k, a, b, c) => {
    if (k === 0) return;   // hanoi(0, ...) 一進去就 return，畫面上省略，避免太雜
    T.push(`h(${k},${a}→${c})`, `借 ${b}`);
    snap(T.L('void hanoi'), `<code>hanoi(${k}, ${a}→${c})</code>：要把 ${k} 個圓盤從 ${a} 搬到 ${c}（可以借 ${b}）。`, { anim: 'push' });
    if (k === 1) {
      pegs[idx[c]].push(pegs[idx[a]].pop()); moves++; T.out += `1: ${a}->${c}\n`;
      T.top().note = `只有 1 個：直接從 ${a} 搬到 ${c}`;
      snap(i2, `只有 1 個圓盤（上面 0 個不用搬），直接把圓盤 <b>1</b> 從 ${a} 搬到 ${c}。（第 ${moves} 步）`, { moved: 1, from: idx[a], to: idx[c] });
      const p = T.pop(); snap(i3, `<code>hanoi(1, ${a}→${c})</code> 完成，POP。`, { popped: p }); return;
    }
    T.top().note = `步驟 1：先把 ${k - 1} 個搬到 ${b}`; snap(i1, `步驟 1：先把上面 ${k - 1} 個從 ${a} 搬到 ${b}（交給下一層遞迴去做）。`);
    go(k - 1, a, c, b);
    pegs[idx[c]].push(pegs[idx[a]].pop()); moves++;
    T.top().note = `步驟 2：圓盤 ${k} 從 ${a} 搬到 ${c}`; T.out += `${k}: ${a}->${c}\n`;
    snap(i2, `步驟 2：把圓盤 <b>${k}</b> 從 ${a} 搬到 ${c}。（第 ${moves} 步）`, { moved: k, from: idx[a], to: idx[c] });
    T.top().note = `步驟 3：把 ${k - 1} 個從 ${b} 搬到 ${c}`; snap(i3, `步驟 3：再把 ${k - 1} 個從 ${b} 搬到 ${c}。`);
    go(k - 1, b, a, c);
    const p = T.pop(); snap(i3, `<code>hanoi(${k}, ${a}→${c})</code> 完成，POP。`, { popped: p });
  };
  go(n, 'A', 'B', 'C');
  snap(null, `完成！總共 ${moves} 步（= 2<sup>${n}</sup> − 1）。`);
  return T;
}

const HERO = `<svg viewBox="0 0 360 300" class="hero-svg" role="img" aria-label="一層一層套在一起的框，代表函式呼叫自己">
  ${[0, 1, 2, 3, 4].map(i => `<rect x="${30 + i * 26}" y="${28 + i * 24}" width="${300 - i * 52}" height="${240 - i * 48}" rx="${14 - i}" fill="${i % 2 ? '#fff' : 'none'}" fill-opacity="${i % 2 ? .12 : 0}" stroke="#fff" stroke-width="${3 - i * .3}" opacity="${1 - i * .12}"/><text x="${44 + i * 26}" y="${50 + i * 24}" font-size="${15 - i}" font-weight="800" fill="#fff" font-family="JetBrains Mono,monospace">fact(${4 - i})</text>`).join('')}
  <text x="180" y="168" text-anchor="middle" font-size="18" font-weight="900" fill="#ffd43b" font-family="JetBrains Mono,monospace">1</text>
</svg>`;

App.unit({
  id: 'recursion', order: 4, title: '遞迴', en: 'Recursion', color: '#1c56c8',
  render(view) {
    App.page(view, this, {
      lead: '遞迴就是「函式呼叫自己」：把大問題拆成一樣、但小一點的問題，一直拆到小到可以直接回答。電腦背後是用「堆疊」記住每一層在等什麼。',
      hero: HERO,
      sections: [
        {
          id: 'what', title: '什麼是遞迴：電影院問排數',
          html: `<div class="two"><div><p class="lead">電影院裡很暗，你不知道自己坐第幾排。你可以問前面的人「你坐第幾排？」——他也不知道，就再問前面的人……一直問到第一排的人，他知道自己在第 1 排。答案再一路往回傳，每個人加 1。</p>
            <p>每個人做的事情<b>都一樣</b>（問前面的人、再加 1），只是問題<b>越來越小</b>（越來越靠前），直到碰到<b>可以直接回答</b>的人。這就是遞迴！</p>
            <div class="pg-ctrl"><label>你是第幾個人<select id="as-n">${[3, 4, 5, 6].map(n => `<option${n === 4 ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div></div>
            <div id="as-pl"></div></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#as-pl', el), { code: ASK, codeTitle: '寫成函式', render(f, stage) { stage.innerHTML = theaterHTML(f); } }));
            const go = () => P.load(askFrames(+$('#as-n', el).value)); $('#as-n', el).onchange = go; go();
          },
        },
        {
          id: 'rule', title: '遞迴的兩個要素',
          html: `<div class="two"><div>
            <div class="rule2"><div><b>1. 終止條件</b><p>最小、最簡單的情況，直接回答，不再呼叫自己。<br>例：第 1 個人知道自己在第 1 排。</p></div>
            <div><b>2. 遞迴關係</b><p>把問題變成「一樣、但小一點」的問題，交給自己去做。<br>例：我的排數 = 前面那個人的排數 + 1。</p></div></div>
            <p class="lead">如果<b>忘了寫終止條件</b>，函式會一直呼叫自己、永遠停不下來。每呼叫一次，電腦就要多記一層，最後記憶體不夠用，程式當掉——這叫做<b>堆疊溢位（stack overflow）</b>，評測會得到 <b>RE</b>。</p>
            <div class="pg-ctrl"><button type="button" class="go" id="ov-ok">執行「有」終止條件的版本</button><button type="button" id="ov-bad">執行「沒有」終止條件的版本</button></div>
            </div><div><div class="ovcode" id="ov-code"></div><div class="ovviz" id="ov-viz"></div></div></div>`,
          mount(el) {
            const good = `int sum(int n) {\n    if (n == 1) return 1;      // 終止條件\n    return n + sum(n - 1);\n}`;
            const bad = `int sum(int n) {\n    // 忘了寫終止條件！\n    return n + sum(n - 1);\n}`;
            let timer = null;
            const run = isGood => {
              clearInterval(timer);
              $('#ov-code', el).innerHTML = App.codeBlock(isGood ? good : bad, { title: isGood ? '有終止條件：sum(5)' : '沒有終止條件：sum(5)' });
              const viz = $('#ov-viz', el); const frames = []; let k = 5;
              const draw = (extra = '') => { viz.innerHTML = `<div class="ovstack">${frames.map((x, i) => `<span class="${i === frames.length - 1 ? 'top' : ''}">${x}</span>`).join('')}</div>${extra}`; };
              timer = setInterval(() => {
                if (isGood) {
                  if (k >= 1) { frames.unshift(`sum(${k})`); draw(); k--; }
                  else { clearInterval(timer); draw('<p class="pg-say good">到了 sum(1) 就停下來，一層層回傳：答案是 <b>15</b>。</p>'); }
                } else {
                  frames.unshift(`sum(${k})`); k--;
                  if (frames.length > 14) { frames.pop(); }
                  draw(`<p class="pg-say bad">呼叫到 sum(${k + 1})…還在繼續！</p>`);
                  if (k < -40) { clearInterval(timer); draw('<p class="pg-say bad"><b>Stack Overflow！</b> 記憶體用完了，程式當掉（RE）。n 一直減到負數也不會停，因為沒有終止條件。</p>'); }
                }
              }, App.reduce ? 30 : isGood ? 380 : 90);
            };
            $('#ov-ok', el).onclick = () => run(true); $('#ov-bad', el).onclick = () => run(false);
            $('#ov-code', el).innerHTML = App.codeBlock(good, { title: '按左邊的按鈕執行' });
            App.trackPlayer({ stop: () => clearInterval(timer) });
          },
        },
        {
          id: 'fact', title: '階乘：把公式變成遞迴',
          html: `<div class="two"><div>
            <p class="lead">n!（n 階乘）是從 1 乘到 n。仔細看，每一個階乘都藏著「小一號」的階乘：</p>
            <div class="facttab"><div><span>0! = 1</span><span>1! = 1</span><span>2! = 2 × 1</span><span>3! = 3 × 2 × 1</span><span>4! = 4 × 3 × 2 × 1</span></div><div class="arrow">→</div><div><span>0! = 1</span><span>1! = 1 × <b>0!</b></span><span>2! = 2 × <b>1!</b></span><span>3! = 3 × <b>2!</b></span><span>4! = 4 × <b>3!</b></span></div></div>
            <p>所以：<code>n! = n × (n−1)!</code>（遞迴關係），而且 <code>0! = 1</code>（終止條件）。</p>
            <div id="fx-pl"></div>
            </div><div>${App.codeBlock(`#include <iostream>
using namespace std;

// 回傳 n!（20! 很大，所以用 long long）
long long fact(int n) {
    if (n == 0) return 1;         // 終止條件：0! = 1
    return n * fact(n - 1);       // 遞迴關係：n! = n × (n-1)!
}

int main() {
    cout << fact(5) << endl;      // 輸出 120
    return 0;
}`, { title: '階乘的遞迴寫法' })}</div></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#fx-pl', el), { render(f, stage) { stage.innerHTML = `<div class="expand">${f.lines.map((l, i) => `<div class="${i === f.lines.length - 1 ? 'now' : ''}">${l}</div>`).join('')}</div>`; } }));
            const F = []; const lines = []; const n = 5;
            let expr = `${n}!`; lines.push(expr); F.push({ lines: lines.slice(), msg: '要算 5!。' });
            let pre = '';
            for (let k = n; k >= 1; k--) { pre += `${k} × `; lines.push(`→ ${pre}${k - 1}!`); F.push({ lines: lines.slice(), msg: `${k}! 換成 ${k} × ${k - 1}!（展開，問題變小）` }); }
            lines.push(`→ ${pre}1`); F.push({ lines: lines.slice(), msg: '碰到 0! = 1（終止條件），不用再展開了。' });
            let v = 1; for (let k = 1; k <= n; k++) { v *= k; const rest = Array.from({ length: n - k }, (_, i) => n - i).join(' × '); lines.push(`→ ${rest ? rest + ' × ' : ''}<b>${v}</b>`); F.push({ lines: lines.slice(), msg: `往回算：${k}! = ${v}（收回）` }); }
            F[F.length - 1].msg = '5! = <b>120</b>。先一路「展開」到最小，再一路「收回」算答案。';
            P.load(F);
          },
        },
        {
          id: 'stack', title: '遞迴和堆疊：電腦怎麼記住每一層',
          html: `<p class="lead">每呼叫一次函式，電腦就在記憶體裡<b>PUSH</b>一塊空間，記住這一層的參數和「做到哪裡」；函式 return 時就<b>POP</b>掉。最上面那層永遠是「正在執行」的，下面的都在<b>等</b>上面的答案。這就是為什麼遞迴和堆疊密不可分！</p>
          <div class="pg-ctrl"><label>函式<select id="rc-f">${Object.entries(FN).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></label><label>n<select id="rc-n"></select></label></div>
          <div id="rc-pl"></div>`,
          mount(el) {
            let snaps = [];
            const P = App.trackPlayer(new App.Player($('#rc-pl', el), { code: FN.fact.code, codeTitle: '程式', render(f, stage) { traceStage(f, stage, snaps); } }));
            const fill = () => { const fn = FN[$('#rc-f', el).value]; $('#rc-n', el).innerHTML = Array.from({ length: fn.max }, (_, i) => i + 1).map(n => `<option${n === fn.def ? ' selected' : ''}>${n}</option>`).join(''); };
            const go = () => { const fn = FN[$('#rc-f', el).value]; const T = fn.trace(+$('#rc-n', el).value); snaps = T.snaps; P.setCode(T.code); P.load(T.F); };
            $('#rc-f', el).onchange = () => { fill(); go(); }; $('#rc-n', el).onchange = go;
            el.addEventListener('click', e => { const s = e.target.closest('[data-snap]'); if (!s) return; const k = +s.dataset.snap; const i = P.frames.findIndex(f => f.tl === k); if (i >= 0) { P.stop(); P.i = i; P.show(); } });
            fill(); go();
          },
        },
        {
          id: 'fib', title: '費氏數列：遞迴樹',
          html: `<div class="two"><div><p class="lead">費氏數列 1、1、2、3、5、8、13……每一項是前兩項的和：<code>fib(n) = fib(n−1) + fib(n−2)</code>，<code>fib(1) = fib(2) = 1</code>。</p>
            <p>一次呼叫會變成<b>兩次</b>呼叫，畫出來像一棵倒過來的樹。仔細看：同一個 fib(2)、fib(3) 被算了好幾次！</p></div>
            <div>${App.codeBlock(`int fib(int n) {
    if (n <= 2) return 1;              // 終止條件
    return fib(n - 1) + fib(n - 2);    // 一次變兩次
}`, { title: '費氏數列的遞迴寫法' })}</div></div>
          <div class="pg-ctrl"><label>n<select id="ft-n">${[3, 4, 5, 6].map(n => `<option${n === 5 ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
          <div id="ft-pl"></div>
          <h3>為什麼 n 大一點就變超慢？</h3>
          <div class="two"><div><p>每多 1，呼叫次數大約變成 1.6 倍。算 fib(40) 要呼叫超過兩億次！</p>
            <div class="callbars" id="ft-bars"></div></div>
            <div><p class="lead">改用迴圈：只要記住「前兩項」，一路往後算，fib(75) 也一下就好。</p>${App.codeBlock(`long long a = 1, b = 1;          // 第 1、2 項
for (int i = 3; i <= n; i++) {   // 從第 3 項算到第 n 項
    long long c = a + b;         // 新的一項 = 前兩項的和
    a = b;                       // 往後挪一格
    b = c;
}
cout << b << endl;               // 第 n 項`, { title: '迴圈版本（快很多）' })}<p class="note">練習：<a href="#p-rec-fib-big">大費氏數列（遞迴太慢了！）</a></p></div></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#ft-pl', el), {
              render(f, stage) { stage.innerHTML = `<div class="ft-stage"><div class="scroll ft-wrap">${fibTreeSVG(f)}</div><div class="ft-side">${App.stackHTML(f.cs, { cap: 6, small: true, topTag: false, label: '呼叫堆疊', emptyText: '（空的）' })}<p class="calls">呼叫次數 <b>${f.calls}</b></p></div></div>`; },
            }));
            const go = () => P.load(fibTreeFrames(+$('#ft-n', el).value)); $('#ft-n', el).onchange = go; go();
            const fib = k => { let a = 1, b = 1; for (let i = 3; i <= k; i++) [a, b] = [b, a + b]; return k <= 2 ? 1 : b; };
            const rows = [10, 20, 30, 40].map(k => [k, 2 * fib(k) - 1]); const mx = rows[rows.length - 1][1];
            $('#ft-bars', el).innerHTML = rows.map(([k, c]) => `<div class="cbar"><span class="cb-k">fib(${k})</span><span class="cb-b"><i style="width:${Math.max(0.6, c / mx * 100)}%"></i></span><span class="cb-v">${c.toLocaleString('en-US')} 次</span></div>`).join('');
          },
        },
        {
          id: 'loop', title: '遞迴 vs 迴圈',
          html: `<p class="lead">能用遞迴寫的，通常也能用迴圈寫。試著比較同一個階乘的三種寫法：</p>
          <div class="three">${App.codeBlock(`long long fact(int n) {
    if (n == 0) return 1;
    return n * fact(n - 1);
}`, { title: '遞迴' })}${App.codeBlock(`long long ans = 1;
for (int i = 1; i <= n; i++) {
    ans = ans * i;     // 1×2×3×…×n
}
cout << ans;`, { title: 'for 迴圈' })}${App.codeBlock(`long long ans = 1;
int i = n;
while (i > 0) {
    ans = ans * i;     // n×(n-1)×…×1
    i--;
}
cout << ans;`, { title: 'while 迴圈' })}</div>
          <div class="two"><div class="rule2 one"><div><b>遞迴的好處</b><p>程式碼跟數學定義長得一樣，很好懂。有些問題（河內塔、之後的 DFS、樹）用遞迴寫特別自然。</p></div></div><div class="rule2 one"><div><b>遞迴要小心</b><p>每一層都要佔記憶體，太深會 stack overflow；像費氏數列這種重複計算很多的，會非常慢。</p></div></div></div>`,
        },
        {
          id: 'hanoi', title: '河內塔：遞迴的經典',
          html: `<div class="two"><div><p class="lead">把所有圓盤從 A 搬到 C。規則：一次只能搬一個，大的不能壓在小的上面。</p>
            <p>先自己玩：點一根柱子拿起最上面的圓盤，再點另一根放下。</p>
            <div class="pg-ctrl"><label>圓盤數<select id="hn-n">${[2, 3, 4, 5].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button type="button" class="ghostb" id="hn-reset">重來</button></div>
            <div id="hn-game"></div><p class="pg-say" id="hn-say" aria-live="polite">點一根柱子開始。</p></div>
            <div><div class="rule2 one"><div><b>遞迴的想法（搬 n 個，從 A 到 C）</b><ol><li>上面 n−1 個先搬到 B（這是一個小一號的河內塔！）</li><li>最大的那個從 A 搬到 C</li><li>再把 n−1 個從 B 搬到 C（又是小一號的河內塔）</li></ol><p>不用想 n−1 個<b>怎麼</b>搬，相信遞迴會搬好就對了。</p></div></div></div></div>
          <h3>看遞迴怎麼搬</h3>
          <div class="pg-ctrl"><label>圓盤數<select id="ha-n">${[1, 2, 3].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
          <div id="ha-pl"></div>`,
          mount(el) {
            let pegs, sel = null, moves = 0, n = 3; const say = $('#hn-say', el);
            const draw = () => { $('#hn-game', el).innerHTML = pegsHTML(pegs, { n, sel }); };
            const reset = () => { n = +$('#hn-n', el).value; pegs = [Array.from({ length: n }, (_, i) => n - i), [], []]; sel = null; moves = 0; draw(); say.className = 'pg-say'; say.innerHTML = `最少要 ${2 ** n - 1} 步。點一根柱子開始。`; };
            $('#hn-game', el).addEventListener('click', e => {
              const b = e.target.closest('[data-peg]'); if (!b) return; const i = +b.dataset.peg;
              if (sel === null) { if (!pegs[i].length) { say.innerHTML = '這根柱子沒有圓盤。'; return; } sel = i; draw(); say.className = 'pg-say'; say.innerHTML = `拿起圓盤 ${pegs[i][pegs[i].length - 1]}，再點要放的柱子。`; return; }
              if (i === sel) { sel = null; draw(); say.innerHTML = '放回去了。'; return; }
              const d = pegs[sel][pegs[sel].length - 1], t = pegs[i][pegs[i].length - 1];
              if (t !== undefined && t < d) { say.className = 'pg-say bad'; say.innerHTML = `不行！圓盤 ${d} 比 ${t} 大，不能壓在它上面。`; return; }
              pegs[i].push(pegs[sel].pop()); sel = null; moves++; draw();
              if (pegs[2].length === n) { say.className = 'pg-say good'; say.innerHTML = `完成！你用了 ${moves} 步${moves === 2 ** n - 1 ? '，就是最少步數！' : `（最少是 ${2 ** n - 1} 步）`}`; }
              else { say.className = 'pg-say'; say.innerHTML = `第 ${moves} 步。`; }
            });
            $('#hn-reset', el).onclick = reset; $('#hn-n', el).onchange = reset; reset();
            let snaps = [];
            const P = App.trackPlayer(new App.Player($('#ha-pl', el), { code: HANOI, codeTitle: '河內塔的遞迴', render(f, stage) { traceStage(f, stage, snaps, { side: x => pegsHTML(x.pegs, { n: x.n, moved: x.moved, from: x.from, to: x.to }) }); } }));
            const go = () => { const T = hanoiFrames(+$('#ha-n', el).value); snaps = T.snaps; P.load(T.F); };
            $('#ha-n', el).onchange = go; go();
          },
        },
        {
          id: 'quiz', title: '小測驗',
          html: `<div id="rc-quiz"></div>`,
          mount(el) {
            App.quiz($('#rc-quiz', el), [
              { q: '一個遞迴函式一定要有什麼，才不會無限呼叫下去？', opts: ['迴圈', '終止條件', '全域變數', 'cout'], ans: 1, why: '終止條件讓最小的情況直接回答，不再呼叫自己。' },
              { q: '這段程式 <code>f(3)</code> 會輸出什麼？', code: 'void f(int n) {\n    if (n == 0) return;\n    f(n - 1);\n    cout << n << " ";\n}', opts: ['3 2 1', '1 2 3', '3 2 1 1 2 3', '什麼都不印'], ans: 1, why: '先呼叫 f(n-1)、回來才印，所以最小的 1 最先印出來。' },
              { q: '計算 <code>fact(4)</code> 時，呼叫堆疊最多同時有幾層 fact？', code: 'long long fact(int n) {\n    if (n == 0) return 1;\n    return n * fact(n - 1);\n}', opts: ['1 層', '4 層', '5 層', '24 層'], ans: 2, why: 'fact(4)、fact(3)、fact(2)、fact(1)、fact(0) 會同時在堆疊裡，共 5 層。' },
              { q: '用 <code>fib(n) = fib(n-1) + fib(n-2)</code> 算 fib(50) 為什麼很慢？', opts: ['因為 50 太大，電腦算不出加法', '因為同樣的值被重複算了非常多次', '因為遞迴一定比迴圈慢 50 倍', '因為少了終止條件'], ans: 1, why: '每次呼叫會分成兩次，同一個 fib(k) 被重算很多遍，次數呈指數成長。' },
            ]);
          },
        },
        App.practice('recursion'),
      ],
    });
  },
});
})(window.App);
