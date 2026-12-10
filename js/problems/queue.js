/* 題庫：佇列（queue） */
(function (App) {
const { problem } = App;

problem({
  id: 'queue-basic', unit: 'queue', title: '佇列基本操作', level: 1,
  story: `<p>請你用 <code>queue</code> 完成三種操作：</p>
<ul><li><code>1 x</code>：數字 x 排到隊伍最後面（push）。</li>
<li><code>2</code>：印出隊伍最前面的數字（front）。如果佇列是空的，印出 <code>empty</code>。</li>
<li><code>3</code>：最前面的數字離開隊伍（pop）。如果佇列是空的，就什麼都不做。</li></ul>`,
  input: `第一行是操作數量 n（1 ≤ n ≤ 100000）。接下來 n 行，每行是一個操作，x 的絕對值不超過 10<sup>9</sup>。`,
  output: `每遇到一個 <code>2</code>，就輸出一行答案。`,
  samples: [{ in: '7\n1 5\n1 8\n2\n3\n2\n3\n2\n', note: '先來的 5 在最前面；5 離開後輪到 8；8 離開後空了。和「堆疊基本操作」同一組輸入，答案卻不一樣！' }],
  hints: ['佇列看最前面要用 <code>q.front()</code>，佇列沒有 top()。', '操作 2 和 3 之前，先用 <code>q.empty()</code> 檢查。'],
  starter: `#include <iostream>
#include <queue>
using namespace std;

int main() {
    int n;
    cin >> n;
    queue<int> q;          // 準備一個空的佇列

    for (int i = 0; i < n; i++) {
        int op;
        cin >> op;
        // TODO：依照 op 是 1、2、3 做不同的事

    }
    return 0;
}
`,
  solution: `#include <iostream>
#include <queue>
using namespace std;

int main() {
    int n;
    cin >> n;
    queue<int> q;                   // 準備一個空的佇列

    for (int i = 0; i < n; i++) {
        int op;
        cin >> op;
        if (op == 1) {
            int x;
            cin >> x;
            q.push(x);              // 排到最後面
        } else if (op == 2) {
            if (q.empty()) cout << "empty" << endl;
            else cout << q.front() << endl;   // 看最前面
        } else {
            if (!q.empty()) q.pop();          // 最前面的離開
        }
    }
    return 0;
}
`,
  gen(R) {
    const out = [];
    for (const [n, pPush] of [[10, .5], [50, .4], [200, .6], [1000, .5], [5000, .3], [100000, .55]]) {
      let s = `${n}\n`;
      for (let i = 0; i < n; i++) { const r = R(); if (r < pPush) s += `1 ${R.int(-1e9, 1e9)}\n`; else if (r < pPush + (1 - pPush) / 2) s += '2\n'; else s += '3\n'; }
      out.push(s);
    }
    return out;
  },
  ref(inp) {
    const t = inp.trim().split(/\s+/).map(Number); let p = 1; const n = t[0]; const q = []; let h = 0; const o = [];
    for (let i = 0; i < n; i++) { const op = t[p++]; if (op === 1) q.push(t[p++]); else if (op === 2) o.push(h < q.length ? q[h] : 'empty'); else if (h < q.length) h++; }
    return o.join('\n') + '\n';
  },
});

problem({
  id: 'queue-bank', unit: 'queue', title: '銀行叫號', level: 1,
  story: `<p>銀行櫃台依照「先到先服務」的規則叫號。有兩種事件：</p>
<ul><li><code>IN 名字</code>：有一位客人來排隊。</li><li><code>OUT</code>：櫃台叫下一位，請輸出被叫到的客人名字。如果沒有人在排隊，輸出 <code>nobody</code>。</li></ul>
<p>所有事件結束後，再輸出一行還在排隊的人數。</p>`,
  input: `第一行是 n（1 ≤ n ≤ 50000），接下來 n 行，每行一個事件。名字只有英文字母，長度不超過 10。`,
  output: `每個 <code>OUT</code> 輸出一行，最後再輸出一行剩下的人數。`,
  samples: [{ in: '6\nIN Amy\nIN Bob\nOUT\nIN Cat\nOUT\nOUT\n' }, { in: '3\nOUT\nIN Dan\nIN Eve\n', note: '最後還有 2 個人在排隊。' }],
  hints: ['佇列可以放字串：<code>queue&lt;string&gt; q;</code>'],
  starter: `#include <iostream>
#include <queue>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    queue<string> q;
    for (int i = 0; i < n; i++) {
        string cmd;
        cin >> cmd;
        // TODO

    }
    // TODO：輸出還在排隊的人數

    return 0;
}
`,
  solution: `#include <iostream>
#include <queue>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    queue<string> q;                   // 佇列裡放的是名字（字串）
    for (int i = 0; i < n; i++) {
        string cmd;
        cin >> cmd;
        if (cmd == "IN") {
            string name;
            cin >> name;
            q.push(name);              // 新客人排到最後面
        } else {                       // OUT
            if (q.empty()) {
                cout << "nobody" << endl;
            } else {
                cout << q.front() << endl;   // 最早來的人先被叫到
                q.pop();
            }
        }
    }
    cout << q.size() << endl;          // 還在排隊的人數
    return 0;
}
`,
  gen(R) {
    const names = ['Amy', 'Bob', 'Cat', 'Dan', 'Eve', 'Fay', 'Gus', 'Hal', 'Ivy', 'Joe', 'Kim', 'Leo', 'Mia', 'Ned', 'Oli', 'Pam'];
    const o = [];
    for (const [n, pin] of [[8, .5], [30, .4], [200, .6], [2000, .5], [50000, .55], [50000, .3]]) {
      const l = []; for (let i = 0; i < n; i++) l.push(R() < pin ? 'IN ' + names[R.int(0, names.length - 1)] + (R() < .3 ? String.fromCharCode(97 + R.int(0, 25)) : '') : 'OUT');
      o.push(`${n}\n${l.join('\n')}\n`);
    }
    return o;
  },
  ref(inp) { const t = inp.trim().split(/\s+/); const n = +t[0]; let p = 1; const q = []; let h = 0; const o = []; for (let i = 0; i < n; i++) { if (t[p++] === 'IN') q.push(t[p++]); else o.push(h < q.length ? q[h++] : 'nobody'); } o.push(q.length - h); return o.join('\n') + '\n'; },
});

problem({
  id: 'queue-cards', unit: 'queue', title: '丟卡片', level: 2,
  story: `<p>桌上有一疊卡片，由上到下是 1、2、3、…、n。只要卡片還有兩張以上，就重複做這件事：</p>
<ol><li>把最上面的卡片<b>丟掉</b>。</li><li>再把現在最上面的卡片<b>移到最底下</b>。</li></ol>
<p>請輸出被丟掉的卡片順序，以及最後剩下的那一張。「從上面拿、放到下面」正好就是佇列的 pop 和 push！</p>`,
  input: `一個整數 n（2 ≤ n ≤ 100000）。`,
  output: `第一行：被丟掉的卡片，依照丟掉的順序，用一個空白隔開。第二行：最後剩下的卡片。`,
  samples: [{ in: '7\n', note: '1 2 3 4 5 6 7 → 丟 1，2 移到底 → 3 4 5 6 7 2 → 丟 3 …' }, { in: '2\n' }],
  hints: ['先把 1 到 n 依序 push 進佇列，最上面就是 front()。', '「移到最底下」= 先記下 front()、pop()，再 push() 回去。'],
  starter: `#include <iostream>
#include <queue>
using namespace std;

int main() {
    int n;
    cin >> n;
    queue<int> q;
    for (int i = 1; i <= n; i++) q.push(i);   // 最上面是 1

    // TODO

    return 0;
}
`,
  solution: `#include <iostream>
#include <queue>
using namespace std;

int main() {
    int n;
    cin >> n;
    queue<int> q;
    for (int i = 1; i <= n; i++) q.push(i);   // 最上面（最前面）是 1

    bool first = true;
    while (q.size() >= 2) {          // 還有兩張以上就繼續
        // 1. 丟掉最上面那張
        if (!first) cout << " ";
        cout << q.front();
        q.pop();
        first = false;
        // 2. 把下一張移到最底下：拿出來，再排到最後面
        int top = q.front();
        q.pop();
        q.push(top);
    }
    cout << endl;
    cout << q.front() << endl;       // 最後剩下的那一張
    return 0;
}
`,
  gen() { return ['3\n', '4\n', '10\n', '64\n', '1000\n', '99999\n', '100000\n']; },
  ref(inp) { const n = +inp.trim(); const q = []; let h = 0; for (let i = 1; i <= n; i++) q.push(i); const d = []; while (q.length - h >= 2) { d.push(q[h++]); q.push(q[h++]); } return d.join(' ') + '\n' + q[h] + '\n'; },
});

problem({
  id: 'queue-bomb', unit: 'queue', title: '傳炸彈（佇列版）', level: 2,
  story: `<p>N 個人圍成一圈，編號 1 到 N。炸彈從 1 號開始傳，大家一起數「1、2、…」，<b>數到 M 的人</b>就出局離開；下一輪從出局者的下一個人重新數 1。一直玩到所有人都出局。</p>
<p>用佇列模擬「圍成一圈」：最前面的人數過了就移到最後面（pop 再 push），數到第 M 個時直接 pop 掉。</p>`,
  input: `一行兩個整數 N、M（1 ≤ N ≤ 1000，1 ≤ M ≤ 1000）。`,
  output: `一行，依照出局的順序輸出 N 個人的編號，用一個空白隔開。`,
  samples: [{ in: '5 2\n', note: '數 1、2 → 2 號出局；從 3 號數 1、2 → 4 號出局 …' }, { in: '4 1\n' }],
  hints: ['數 1 到 M−1 的人：從最前面拿出來、再排到最後面。', '第 M 個人：從最前面拿出來、印出、不再放回去。'],
  starter: `#include <iostream>
#include <queue>
using namespace std;

int main() {
    int N, M;
    cin >> N >> M;
    queue<int> q;
    for (int i = 1; i <= N; i++) q.push(i);

    // TODO：一直模擬到佇列空掉

    cout << endl;
    return 0;
}
`,
  solution: `#include <iostream>
#include <queue>
using namespace std;

int main() {
    int N, M;
    cin >> N >> M;
    queue<int> q;
    for (int i = 1; i <= N; i++) q.push(i);   // 1 號在最前面

    bool first = true;
    while (!q.empty()) {
        // 數 1 到 M-1 的人：沒事，移到隊伍最後面（繞一圈的效果）
        for (int k = 1; k < M; k++) {
            int x = q.front();
            q.pop();
            q.push(x);
        }
        // 數到 M 的人：出局
        if (!first) cout << " ";
        cout << q.front();
        q.pop();
        first = false;
    }
    cout << endl;
    return 0;
}
`,
  gen(R) { return ['1 1\n', '7 3\n', '10 10\n', '6 13\n', `${R.int(50, 100)} ${R.int(1, 30)}\n`, '1000 1\n', '1000 1000\n', `${R.int(500, 1000)} ${R.int(100, 999)}\n`]; },
  ref(inp) { const [N, M] = inp.trim().split(/\s+/).map(Number); const q = []; let h = 0; for (let i = 1; i <= N; i++) q.push(i); const o = []; while (q.length - h > 0) { for (let k = 1; k < M; k++) q.push(q[h++]); o.push(q[h++]); } return o.join(' ') + '\n'; },
});

})(window.App);
