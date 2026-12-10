/* 題庫：堆疊（stack） */
(function (App) {
const { problem, rng } = App;

problem({
  id: 'stack-basic', unit: 'stack', title: '堆疊基本操作', level: 1,
  story: `<p>請你用 <code>stack</code> 完成三種操作：</p>
<ul><li><code>1 x</code>：把數字 x 放進堆疊（push）。</li>
<li><code>2</code>：印出堆疊最上面的數字（top）。如果堆疊是空的，印出 <code>empty</code>。</li>
<li><code>3</code>：把最上面的數字拿掉（pop）。如果堆疊是空的，就什麼都不做。</li></ul>`,
  input: `第一行是操作數量 n（1 ≤ n ≤ 100000）。接下來 n 行，每行是一個操作（<code>1 x</code>、<code>2</code> 或 <code>3</code>），x 的絕對值不超過 10<sup>9</sup>。`,
  output: `每遇到一個 <code>2</code>，就輸出一行答案。`,
  samples: [
    { in: '7\n1 5\n1 8\n2\n3\n2\n3\n2\n', note: '放 5、放 8 → 頂端是 8；拿掉 8 → 頂端是 5；拿掉 5 → 空了。' },
    { in: '4\n3\n2\n1 -7\n2\n', note: '一開始是空的，pop 什麼都不做；top 印 empty。' },
  ],
  hints: ['操作 2 和 3 之前，一定要先用 <code>s.empty()</code> 檢查堆疊是不是空的。', '<code>s.pop()</code> 只會拿掉，不會回傳值；要看值請用 <code>s.top()</code>。'],
  starter: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    int n;
    cin >> n;
    stack<int> s;          // 準備一個空的堆疊

    for (int i = 0; i < n; i++) {
        int op;
        cin >> op;
        // TODO：依照 op 是 1、2、3 做不同的事

    }
    return 0;
}
`,
  solution: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    int n;
    cin >> n;
    stack<int> s;                  // 準備一個空的堆疊

    for (int i = 0; i < n; i++) {
        int op;
        cin >> op;                 // 先讀操作種類
        if (op == 1) {
            int x;
            cin >> x;              // 操作 1 後面還有一個數字
            s.push(x);             // 放到最上面
        } else if (op == 2) {
            if (s.empty()) {       // 空的就不能 top()
                cout << "empty" << endl;
            } else {
                cout << s.top() << endl;   // 看最上面，不會拿掉
            }
        } else {                   // op == 3
            if (!s.empty()) {      // 不是空的才能 pop()
                s.pop();           // 拿掉最上面（沒有回傳值）
            }
        }
    }
    return 0;
}
`,
  gen(R) {
    const out = [];
    for (const [n, pPush] of [[10, .5], [50, .4], [200, .6], [1000, .5], [5000, .3], [100000, .55], [100000, .5]]) {
      let s = `${n}\n`, size = 0;
      for (let i = 0; i < n; i++) { const r = R(); if (r < pPush) { s += `1 ${R.int(-1e9, 1e9)}\n`; size++; } else if (r < pPush + (1 - pPush) / 2) s += '2\n'; else { s += '3\n'; if (size) size--; } }
      out.push(s);
    }
    return out;
  },
  ref(inp) {
    const t = inp.trim().split(/\s+/).map(Number); let p = 1; const n = t[0]; const st = []; const o = [];
    for (let i = 0; i < n; i++) { const op = t[p++]; if (op === 1) st.push(t[p++]); else if (op === 2) o.push(st.length ? st[st.length - 1] : 'empty'); else st.pop(); }
    return o.join('\n') + '\n';
  },
});

problem({
  id: 'stack-reverse', unit: 'stack', title: '倒著念', level: 1,
  story: `<p>小明念了一串數字，請你把這串數字<b>倒過來</b>念一次。請練習用 <code>stack</code>：先全部 push 進去，再一個一個 top、pop 出來。</p>`,
  input: `第一行是 n（1 ≤ n ≤ 100000），第二行有 n 個整數。`,
  output: `一行，把這 n 個數字倒過來輸出，數字之間用一個空白隔開。`,
  samples: [{ in: '5\n1 2 3 4 5\n', note: '最後放進去的 5 最先出來。' }, { in: '3\n7 -2 7\n' }],
  hints: ['堆疊「後進先出」：最後 push 的數字，會最先被 top 拿到。', '用 <code>while (!s.empty())</code> 一直拿到空為止。'],
  starter: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    int n;
    cin >> n;
    stack<int> s;
    // TODO：讀入 n 個數字並 push 進堆疊

    // TODO：一個一個從頂端拿出來印出

    cout << endl;
    return 0;
}
`,
  solution: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    int n;
    cin >> n;
    stack<int> s;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        s.push(x);                 // 依序放進堆疊，最後一個在最上面
    }
    bool first = true;             // 用來控制空白：第一個數字前面不要空白
    while (!s.empty()) {           // 還有東西就一直拿
        if (!first) cout << " ";
        cout << s.top();           // 印出最上面
        s.pop();                   // 再把它拿掉，下一個才會露出來
        first = false;
    }
    cout << endl;
    return 0;
}
`,
  gen(R) { return [1, 2, 10, 100, 1000, 50000, 100000].map(n => `${n}\n${Array.from({ length: n }, () => R.int(-1e9, 1e9)).join(' ')}\n`); },
  ref(inp) { const t = inp.trim().split(/\s+/).map(Number); return t.slice(1, 1 + t[0]).reverse().join(' ') + '\n'; },
});

problem({
  id: 'stack-binary', unit: 'stack', title: '十進位轉二進位', level: 2,
  story: `<p>把十進位整數轉成二進位的方法是：一直除以 2，記下每次的<b>餘數</b>，最後把餘數<b>倒過來</b>念。</p>
<p>例如 13：13÷2=6 餘 <b>1</b>、6÷2=3 餘 <b>0</b>、3÷2=1 餘 <b>1</b>、1÷2=0 餘 <b>1</b>，倒過來是 <code>1101</code>。「倒過來」正是堆疊最擅長的事！</p>`,
  input: `有很多行，每行一個整數 N（0 ≤ N ≤ 10<sup>9</sup>），一直讀到輸入結束。`,
  output: `每個 N 輸出一行它的二進位表示。N = 0 時輸出 <code>0</code>。`,
  samples: [{ in: '13\n0\n8\n1\n' }],
  hints: ['讀到輸入結束的寫法：<code>while (cin >> n) { ... }</code>', '每次 push(n % 2)，然後 n = n / 2，直到 n 變成 0。', 'N = 0 要特別處理，否則什麼都不會印出來。'],
  starter: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    int n;
    while (cin >> n) {          // 一直讀，讀到沒有資料為止
        // TODO：把 n 轉成二進位並輸出

    }
    return 0;
}
`,
  solution: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    int n;
    while (cin >> n) {              // 一直讀，讀到沒有資料為止
        if (n == 0) {               // 0 的二進位就是 0（不特別處理會印出空行）
            cout << 0 << endl;
            continue;
        }
        stack<int> s;               // 每個數字都用一個新的空堆疊
        while (n > 0) {
            s.push(n % 2);          // 記下餘數
            n = n / 2;              // 商繼續除
        }
        while (!s.empty()) {        // 倒過來印：最後的餘數先印
            cout << s.top();
            s.pop();
        }
        cout << endl;
    }
    return 0;
}
`,
  gen(R) { const o = []; for (let k = 0; k < 6; k++) { const m = R.int(1, 60); o.push(Array.from({ length: m }, () => (R() < .1 ? R.int(0, 3) : R.int(0, 1e9))).join('\n') + '\n'); } o.push('1000000000\n0\n2\n1023\n1024\n'); return o; },
  ref(inp) { return inp.trim().split(/\s+/).map(x => Number(x).toString(2)).join('\n') + '\n'; },
});

problem({
  id: 'stack-paren', unit: 'stack', title: '括號配對', level: 2,
  story: `<p>給你一串只有 <code>( ) [ ] { }</code> 的字串，請判斷括號是不是<b>正確配對</b>：</p>
<ul><li>每個左括號都要有同種類的右括號把它關起來。</li><li>先開的要後關：<code>([])</code> 是對的，<code>([)]</code> 是錯的。</li></ul>
<p>方法：由左到右看，遇到左括號就 push；遇到右括號，就看堆疊頂端是不是配對的左括號，是就 pop，不是（或堆疊是空的）就錯了。全部看完，堆疊必須是空的。</p>`,
  input: `第一行是 T（1 ≤ T ≤ 100），接下來 T 行，每行一個字串（長度 1 到 10000）。`,
  output: `每個字串輸出一行：配對正確輸出 <code>Yes</code>，否則輸出 <code>No</code>。`,
  samples: [{ in: '5\n([]){}\n([)]\n((\n)(\n{[()()]}\n', note: '第 3 個少了右括號（看完堆疊不是空的）；第 4 個一開始就遇到右括號，堆疊是空的。' }],
  hints: ['堆疊要存「字元」：<code>stack&lt;char&gt; s;</code>', '遇到右括號時，要先檢查 <code>s.empty()</code>，空的就直接是 No。', '最後別忘了檢查堆疊是不是空的。'],
  starter: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    int T;
    cin >> T;
    for (int k = 0; k < T; k++) {
        string str;
        cin >> str;
        stack<char> s;
        bool ok = true;
        // TODO：檢查 str 的每個字元

        if (ok) cout << "Yes" << endl;
        else cout << "No" << endl;
    }
    return 0;
}
`,
  solution: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

// 判斷 open 和 close 是不是同一種括號
bool match(char open, char close) {
    return (open == '(' && close == ')') ||
           (open == '[' && close == ']') ||
           (open == '{' && close == '}');
}

int main() {
    int T;
    cin >> T;
    for (int k = 0; k < T; k++) {
        string str;
        cin >> str;
        stack<char> s;                       // 存還沒被關起來的左括號
        bool ok = true;
        for (int i = 0; i < (int)str.size(); i++) {
            char c = str[i];
            if (c == '(' || c == '[' || c == '{') {
                s.push(c);                   // 左括號：先記起來
            } else {
                // 右括號：堆疊頂端必須是同種類的左括號
                if (s.empty() || !match(s.top(), c)) {
                    ok = false;              // 沒有可以配對的左括號 → 錯
                    break;
                }
                s.pop();                     // 配對成功，這對括號關起來了
            }
        }
        if (!s.empty()) ok = false;          // 還有左括號沒被關起來 → 錯
        if (ok) cout << "Yes" << endl;
        else cout << "No" << endl;
    }
    return 0;
}
`,
  gen(R) {
    const P = ['()', '[]', '{}'];
    const good = len => { let s = ''; const st = []; while (s.length + st.length < len) { if (st.length && (R() < .5 || s.length + st.length >= len - 1)) s += st.pop(); else { const p = P[R.int(0, 2)]; s += p[0]; st.push(p[1]); } } while (st.length) s += st.pop(); return s; };
    const bad = len => { let s = good(len); const i = R.int(0, s.length - 1); const ch = '()[]{}'[R.int(0, 5)]; s = s.slice(0, i) + ch + s.slice(i + 1); return s; };
    const o = [];
    for (const [T, L] of [[10, 6], [20, 20], [50, 100], [100, 1000], [30, 10000]]) {
      const lines = []; for (let i = 0; i < T; i++) { const len = Math.max(1, R.int(1, L)); lines.push(R() < .5 ? good(len + (len % 2)) : (R() < .7 ? bad(len) : good(len) + '(')); }
      o.push(`${T}\n${lines.join('\n')}\n`);
    }
    o.push('6\n)\n(\n]\n[]\n([{}])\n((())\n');
    return o;
  },
  ref(inp) {
    const t = inp.trim().split(/\s+/); const T = +t[0]; const o = [];
    const M = { ')': '(', ']': '[', '}': '{' };
    for (let k = 1; k <= T; k++) { const s = t[k]; const st = []; let ok = true; for (const c of s) { if ('([{'.includes(c)) st.push(c); else { if (!st.length || st[st.length - 1] !== M[c]) { ok = false; break; } st.pop(); } } if (st.length) ok = false; o.push(ok ? 'Yes' : 'No'); }
    return o.join('\n') + '\n';
  },
});

problem({
  id: 'stack-undo', unit: 'stack', title: '打字與復原', level: 2,
  story: `<p>有一台很簡單的打字機，只有兩個指令：</p>
<ul><li><code>type c</code>：在文字最後面打一個小寫字母 c。</li><li><code>undo</code>：復原（Ctrl+Z），把最後打的那個字母刪掉。如果沒有字可以刪，就什麼都不做。</li></ul>
<p>所有指令做完之後，請輸出最後的文字。這就是「復原」功能背後的堆疊！</p>`,
  input: `第一行是 n（1 ≤ n ≤ 100000），接下來 n 行，每行一個指令。`,
  output: `一行，最後的文字。如果一個字都沒有，輸出 <code>(empty)</code>。`,
  samples: [{ in: '6\ntype a\ntype b\nundo\ntype c\ntype d\nundo\n', note: 'a → ab → a → ac → acd → ac' }, { in: '2\nundo\ntype z\n' }],
  hints: ['讀指令用 <code>string cmd; cin >> cmd;</code>，是 type 的話再讀一個字元 <code>char c; cin >> c;</code>', '最後堆疊裡的字是倒過來的：可以先倒到另一個堆疊，或用字串來存。'],
  starter: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    stack<char> s;
    for (int i = 0; i < n; i++) {
        string cmd;
        cin >> cmd;
        // TODO：處理 type 和 undo

    }
    // TODO：輸出最後的文字（注意順序！）

    return 0;
}
`,
  solution: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    stack<char> s;                 // 每打一個字就 push，復原就 pop
    for (int i = 0; i < n; i++) {
        string cmd;
        cin >> cmd;
        if (cmd == "type") {
            char c;
            cin >> c;
            s.push(c);
        } else {                   // undo
            if (!s.empty()) s.pop();
        }
    }
    if (s.empty()) {
        cout << "(empty)" << endl;
        return 0;
    }
    // 堆疊頂端是「最後」打的字，所以拿出來的順序是倒的
    string text = "";
    while (!s.empty()) {
        text = s.top() + text;     // 每次接在前面，就變回正確順序
        s.pop();
    }
    cout << text << endl;
    return 0;
}
`,
  gen(R) {
    const o = [];
    for (const [n, pu] of [[10, .3], [100, .4], [1000, .2], [5000, .5], [100000, .3], [3, .99]]) {
      const lines = []; for (let i = 0; i < n; i++) lines.push(R() < pu ? 'undo' : 'type ' + String.fromCharCode(97 + R.int(0, 25)));
      o.push(`${n}\n${lines.join('\n')}\n`);
    }
    return o;
  },
  ref(inp) { const t = inp.trim().split(/\s+/); const n = +t[0]; let p = 1; const st = []; for (let i = 0; i < n; i++) { if (t[p++] === 'type') st.push(t[p++]); else st.pop(); } return (st.length ? st.join('') : '(empty)') + '\n'; },
});

problem({
  id: 'stack-postfix', unit: 'stack', title: '後序運算式', level: 3,
  story: `<p>我們平常寫 <code>3 + 4</code>，運算子在中間；「後序運算式」把運算子寫在兩個數字<b>後面</b>：<code>3 4 +</code>。好處是不需要括號，例如 <code>(3 + 4) * 2</code> 寫成 <code>3 4 + 2 *</code>。</p>
<p>計算方法（用堆疊）：由左到右看，遇到數字就 push；遇到運算子，就 pop 出兩個數字（<b>先 pop 出來的是右邊的數</b>），算完再把結果 push 回去。最後堆疊裡剩下的數字就是答案。</p>`,
  input: `第一行是 n（1 ≤ n ≤ 10000），代表有幾個符號。第二行是 n 個用空白隔開的符號，每個是 0 到 1000 的整數，或 <code>+ - * /</code> 其中之一。保證運算式正確、不會除以 0，計算過程的數字都在 long long 範圍內。除法是整數除法（小數直接捨去）。`,
  output: `輸出計算結果。`,
  samples: [{ in: '5\n3 4 + 2 *\n', note: '(3 + 4) × 2 = 14' }, { in: '5\n10 3 - 4 /\n', note: '(10 − 3) ÷ 4 = 1（整數除法）' }],
  hints: ['每個符號先用 <code>string tok; cin >> tok;</code> 讀進來，再判斷它是不是運算子。', '數字字串轉成整數：<code>stoll(tok)</code>。', '減法和除法要注意順序：先 pop 的是 b、後 pop 的是 a，答案是 a − b、a / b。'],
  starter: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    stack<long long> s;
    for (int i = 0; i < n; i++) {
        string tok;
        cin >> tok;
        // TODO：數字就 push；運算子就 pop 兩個、計算、再 push

    }
    cout << s.top() << endl;
    return 0;
}
`,
  solution: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    stack<long long> s;
    for (int i = 0; i < n; i++) {
        string tok;
        cin >> tok;
        if (tok == "+" || tok == "-" || tok == "*" || tok == "/") {
            long long b = s.top(); s.pop();   // 先拿出來的是「右邊」的數
            long long a = s.top(); s.pop();   // 再拿出來的是「左邊」的數
            long long r;
            if (tok == "+") r = a + b;
            else if (tok == "-") r = a - b;
            else if (tok == "*") r = a * b;
            else r = a / b;                   // 整數除法
            s.push(r);                        // 結果放回去，等著被下一個運算子用
        } else {
            s.push(stoll(tok));               // 數字字串 → long long
        }
    }
    cout << s.top() << endl;                  // 最後剩下的就是答案
    return 0;
}
`,
  gen(R) {
    const o = [];
    const build = (depth) => {
      if (depth <= 0 || R() < .25) { const v = R.int(0, 1000); return { tok: [String(v)], v }; }
      const A = build(depth - 1), B = build(depth - 1); const ops = ['+', '-', '*', '/'];
      for (let tries = 0; tries < 8; tries++) {
        const op = ops[R.int(0, 3)]; let v;
        if (op === '/' && B.v === 0) continue;
        if (op === '+') v = A.v + B.v; else if (op === '-') v = A.v - B.v; else if (op === '*') v = A.v * B.v; else v = Math.trunc(A.v / B.v);
        if (Math.abs(v) > 1e12) continue;
        return { tok: [...A.tok, ...B.tok, op], v };
      }
      return { tok: [...A.tok, ...B.tok, '+'], v: A.v + B.v };
    };
    for (const d of [1, 2, 3, 5, 8, 10, 12]) { const e = build(d); o.push(`${e.tok.length}\n${e.tok.join(' ')}\n`); }
    o.push('1\n42\n');
    return o;
  },
  ref(inp) {
    const t = inp.trim().split(/\s+/); const n = +t[0]; const st = [];
    for (let i = 1; i <= n; i++) { const k = t[i]; if ('+-*/'.includes(k) && k.length === 1) { const b = st.pop(), a = st.pop(); st.push(k === '+' ? a + b : k === '-' ? a - b : k === '*' ? a * b : Math.trunc(a / b)); } else st.push(Number(k)); }
    return st[st.length - 1] + '\n';
  },
});

})(window.App);
