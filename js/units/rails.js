/* 單元 3：綜合應用──火車調度（Rails，ZeroJudge c123） */
(function (App) {
'use strict';
const { $, $$, esc } = App;

const CAR = ['#e8590c', '#0b7f74', '#6741d9', '#1971c2', '#c2255c', '#2b8a3e', '#e67700', '#5c940d', '#862e9c', '#0c8599'];
const car = (n, cls = '') => `<span class="car ${cls}" style="--cc:${CAR[(n - 1) % CAR.length]}">${n}</span>`;
/* 鐵軌畫面：B（左）← 車站（中間往下的死巷）← A（右） */
function railsHTML(s, opts = {}) {
  const stTop = s.st.length - 1;
  return `<div class="rails${opts.small ? ' small' : ''}">
    <div class="rl rl-b"><div class="rl-h">B 出站（終點）</div><div class="rl-cars">${s.B.map((x, i) => car(x, (opts.newB && i === s.B.length - 1 ? 'in' : '') + (opts.badB && i === s.B.length - 1 ? ' bad' : ''))).join('') || '<span class="rl-e">還沒有車廂</span>'}</div></div>
    <div class="rl rl-s"><div class="rl-h">車站（死巷＝堆疊）</div><div class="rl-pit">${s.st.map((x, i) => car(x, (i === stTop ? 'top' : '') + (opts.newS && i === stTop ? ' in' : '') + (opts.hit === x ? ' hit' : ''))).join('')}</div></div>
    <div class="rl rl-a"><div class="rl-h">A 進站（起點）</div><div class="rl-cars">${s.A.map((x, i) => car(x, opts.hitA && i === 0 ? 'hit' : '')).join('') || '<span class="rl-e">空了</span>'}</div></div>
  </div>`;
}

const ALGO = `for (int i = 0; i < n; i++) {
    int t = target[i];           // 現在要開到 B 的「目標車廂」

    // 目標還在 A 裡：把 A 的車廂一直開進車站，直到目標進站
    while (nextA <= t) {
        station.push(nextA);
        nextA++;
    }

    // 目標一定在車站裡，而且必須在最上面才開得出去
    if (station.top() == t) {
        station.pop();           // 開到 B
    } else {
        ok = false;              // 被別的車廂擋住了 → No
        break;
    }
}`;
function algoFrames(n, target) {
  const F = []; const A = []; for (let i = 1; i <= n; i++) A.push(i); const st = [], B = []; let nextA = 1;
  const L = (a, b) => App.H(ALGO, a, b);
  const snap = (hl, msg, ex = {}) => F.push({ s: { A: A.slice(), st: st.slice(), B: B.slice() }, target, ti: ex.ti ?? -1, hl, msg, vars: [['t', ex.t ?? '-'], ['nextA', nextA], ['station.top()', st.length ? st[st.length - 1] : '（空的）']], ...ex });
  snap(null, `目標順序是 <b>${target.join(' ')}</b>。照這個順序，一節一節把「目標車廂」開到 B。`);
  for (let i = 0; i < n; i++) {
    const t = target[i];
    snap(L('int t = target[i];'), `第 ${i + 1} 個目標是 <b>${t}</b> 號。`, { ti: i, t });
    if (nextA <= t) snap(L('while (nextA <= t) {'), `A 最前面是 ${nextA} 號，${nextA} ≤ ${t}，表示 ${t} 號還在 A 裡面（藏在後面），要把前面的車廂先開進車站。`, { ti: i, t, opts: { hitA: true } });
    else snap(L('while (nextA <= t) {'), A.length ? `A 最前面是 ${nextA} 號，比 ${t} 大，表示 ${t} 號已經在車站裡了，不用再從 A 開車廂進來。` : `A 已經空了，${t} 號一定在車站裡。`, { ti: i, t });
    while (nextA <= t) { A.shift(); st.push(nextA); nextA++; snap(L('station.push(nextA);', 'nextA++;'), `${nextA - 1} 號從 A 開進車站（push）。`, { ti: i, t, opts: { newS: true } }); }
    if (st[st.length - 1] === t) { snap(L('if (station.top() == t) {'), `車站最上面正好是 ${t} 號！`, { ti: i, t, opts: { hit: t } }); st.pop(); B.push(t); snap(L('station.pop();'), `${t} 號從車站開到 B（pop）。`, { ti: i, t, opts: { newB: true } }); }
    else { snap(L('ok = false;'), `車站最上面是 ${st[st.length - 1]} 號，不是 ${t} 號！${t} 號被壓在下面出不來，車廂又不能退回 A → <b>No</b>`, { ti: i, t, res: false, opts: { hit: st[st.length - 1] } }); return F; }
  }
  snap(null, `全部目標都順利開到 B 了 → <b>Yes</b>`, { res: true, ti: n });
  return F;
}

const HERO = `<svg viewBox="0 0 380 300" class="hero-svg" role="img" aria-label="鐵軌：A 開進車站，再從車站開到 B">
  <path d="M10 110 H370" stroke="#fff" stroke-width="5" opacity=".8"/><path d="M190 110 V260" stroke="#fff" stroke-width="5" opacity=".8"/>
  <path d="M10 122 H170 M210 122 H370" stroke="#fff" stroke-width="2" opacity=".4" stroke-dasharray="6 6"/>
  ${[0, 1, 2].map(i => `<g transform="translate(${236 + i * 44} 84)"><rect width="38" height="26" rx="5" fill="${['#fff', '#e5dbff', '#d0bfff'][i]}"/><circle cx="9" cy="28" r="4" fill="#3b2a7a"/><circle cx="29" cy="28" r="4" fill="#3b2a7a"/><text x="19" y="18" text-anchor="middle" font-size="13" font-weight="800" fill="#3b2a7a" font-family="JetBrains Mono,monospace">${i + 3}</text></g>`).join('')}
  ${[0, 1].map(i => `<g transform="translate(171 ${222 - i * 34})"><rect width="38" height="28" rx="5" fill="${['#b197fc', '#fff'][i]}"/><text x="19" y="19" text-anchor="middle" font-size="13" font-weight="800" fill="#3b2a7a" font-family="JetBrains Mono,monospace">${i + 1}</text></g>`).join('')}
  <text x="330" y="66" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">A</text><text x="40" y="66" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">B</text><text x="240" y="250" font-size="14" fill="#fff">車站（死巷）</text>
  <path d="M120 92 H60" stroke="#fff" stroke-width="3" marker-end="url(#ah3)"/><defs><marker id="ah3" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>
</svg>`;

App.unit({
  id: 'rails', order: 3, title: '火車調度', en: 'Stack + Queue', color: '#5f3dc4',
  render(view) {
    App.page(view, this, {
      lead: '堆疊和佇列一起上場！火車從 A 開來、經過一個死巷車站、開往 B。B 想要的車廂順序做得到嗎？這是 ZeroJudge c123（UVa 514 Rails）的經典題。',
      hero: HERO,
      sections: [
        {
          id: 'story', title: '題目在說什麼',
          html: `<div class="two"><div>
            <p class="lead">A 方向開來一列火車，車廂依序是 1、2、…、n。中間的車站是一條<b>死巷</b>：只有一個出入口。</p>
            <ul class="steps"><li>車廂可以從 A 開進車站，也可以從車站開到 B。</li><li>進了車站就不能退回 A；到了 B 也不能再回來。</li><li>因為車站只有一個出入口，<b>最後開進去的車廂會最先開出來</b>——車站就是一個<b>堆疊</b>！</li><li>A 和 B 則是照順序一節一節來、一節一節走，是<b>佇列</b>。</li></ul>
            <p>問題：給你 B 想要的車廂順序，做得到嗎？</p></div>
            <div>${railsHTML({ A: [1, 2, 3, 4, 5], st: [], B: [] }, { small: true })}<p class="note">A 的最左邊是「最前面」的車廂，會最先開進車站。</p></div></div>`,
        },
        {
          id: 'game', title: '自己當調度員',
          html: `<p class="lead">按按鈕開動車廂，試著讓 B 排出「目標順序」。做不到的時候想想看：是哪一節車廂擋住了？</p>
          <div class="pg-ctrl"><label>目標順序<select id="rg-t"><option>1 2 3 4 5</option><option>5 4 3 2 1</option><option>3 2 1 5 4</option><option>2 4 3 5 1</option><option>5 4 1 3 2</option><option>4 5 3 2 1</option></select></label><button type="button" id="rg-rand">隨機一個</button></div>
          <div class="target" id="rg-target"></div>
          <div id="rg-viz"></div>
          <div class="pg-ctrl"><button type="button" class="go" id="rg-in">A → 車站（push）</button><button type="button" class="go" id="rg-out">車站 → B（pop）</button><button type="button" class="ghostb" id="rg-reset">重來</button></div>
          <p class="pg-say" id="rg-say" aria-live="polite">B 的第一節要是目標的第一個數字。</p>`,
          mount(el) {
            let T = [1, 2, 3, 4, 5], s; const say = $('#rg-say', el);
            const reset = () => { s = { A: [1, 2, 3, 4, 5], st: [], B: [] }; draw(); say.className = 'pg-say'; say.innerHTML = `目標是 <b>${T.join(' ')}</b>。B 的第一節要是 ${T[0]} 號。`; };
            const draw = (o = {}) => {
              $('#rg-target', el).innerHTML = `<span class="lab">目標順序：</span>${T.map((x, i) => car(x, i < s.B.length ? (s.B[i] === x ? 'ok' : 'bad') : i === s.B.length ? 'next' : 'dim')).join('')}`;
              $('#rg-viz', el).innerHTML = railsHTML(s, o);
            };
            $('#rg-in', el).onclick = () => { if (!s.A.length) { say.innerHTML = 'A 已經沒有車廂了。'; return; } s.st.push(s.A.shift()); draw({ newS: true }); say.className = 'pg-say'; say.innerHTML = `${s.st[s.st.length - 1]} 號開進車站。`; };
            $('#rg-out', el).onclick = () => {
              if (!s.st.length) { say.className = 'pg-say bad'; say.innerHTML = '車站是空的，沒有車廂可以開出來！'; return; }
              const x = s.st.pop(); s.B.push(x); const want = T[s.B.length - 1];
              if (x !== want) { draw({ newB: true, badB: true }); say.className = 'pg-say bad'; say.innerHTML = `${x} 號開到 B 了，可是目標這個位置要的是 ${want} 號！車廂不能回頭，這次失敗了。按「重來」再試一次。`; return; }
              draw({ newB: true });
              if (s.B.length === T.length) { say.className = 'pg-say good'; say.innerHTML = '成功！B 的順序和目標一模一樣 → <b>Yes</b>'; }
              else { say.className = 'pg-say'; say.innerHTML = `${x} 號開到 B，正確！下一個要的是 ${T[s.B.length]} 號。`; }
            };
            $('#rg-reset', el).onclick = reset;
            $('#rg-t', el).onchange = () => { T = $('#rg-t', el).value.split(' ').map(Number); reset(); };
            $('#rg-rand', el).onclick = () => { T = [1, 2, 3, 4, 5]; for (let i = 4; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [T[i], T[j]] = [T[j], T[i]]; } reset(); };
            reset();
          },
        },
        {
          id: 'algo', title: '電腦怎麼判斷：一步一步推演',
          html: `<p class="lead">規則很簡單：照目標順序，一節一節處理「目標車廂」。</p>
          <ol class="steps"><li>如果目標還在 A 裡（A 最前面的編號 ≤ 目標），就把 A 的車廂一直開進車站，直到目標也進站。</li><li>這時候目標一定在車站裡。它必須在<b>最上面</b>才開得出去：是的話開到 B；不是的話，就被壓住了 → No。</li></ol>
          <div class="pg-ctrl"><label>目標順序<select id="ra-t"><option>4 5 3 7 6 2 1</option><option>5 4 1 3 2</option><option>1 2 3 4 5</option><option>3 2 1 5 4</option></select></label></div>
          <div id="ra-pl"></div>`,
          mount(el) {
            const P = App.trackPlayer(new App.Player($('#ra-pl', el), {
              code: ALGO, codeTitle: '判斷的程式',
              render(f, stage) {
                const tg = `<div class="target"><span class="lab">目標順序：</span>${f.target.map((x, i) => car(x, i < f.ti ? 'ok' : i === f.ti ? (f.res === false ? 'bad' : 'next') : 'dim')).join('')}</div>`;
                stage.innerHTML = tg + railsHTML(f.s, { small: true, ...(f.opts || {}) }) + (f.res === undefined ? '' : `<div class="verdict-big ${f.res ? 'yes' : 'no'}">${f.res ? 'Yes' : 'No'}</div>`);
              },
            }));
            const go = () => { const t = $('#ra-t', el).value.split(' ').map(Number); P.load(algoFrames(t.length, t)); };
            $('#ra-t', el).onchange = go; go();
          },
        },
        {
          id: 'code', title: '完整程式',
          html: `<div class="two"><div><p class="lead">這是「題庫 › 火車調度」的完整解答。重點：</p>
          <ul class="steps"><li>A 一定是 1、2、3… 依序開來，所以不需要真的開一個佇列，只要用 <code>nextA</code> 記「A 最前面是幾號」。</li><li>車站真的要用 <code>stack</code>。</li><li>B 也不用真的存：只要每節車廂都照目標順序開出來就好。</li></ul>
          <p>想先自己寫寫看？直接去 <a href="#p-rails">題庫：火車調度</a>，寫完再回來對照。</p></div>
          <div><details class="sol"><summary>展開完整程式（建議先自己寫）</summary>${App.codeBlock(App.getProblem('rails').solution, { title: '火車調度 參考解答' })}</details></div></div>`,
        },
        App.practice('rails', `<p class="note" style="margin-top:14px">延伸練習：ZeroJudge <a href="https://zerojudge.tw/ShowProblem?problemid=c123">c123. 00514 - Rails</a>（原題的輸入格式比較複雜，有多組資料）。</p>`),
      ],
    });
  },
});
})(window.App);
