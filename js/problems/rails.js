/* 題庫：堆疊＋佇列綜合（火車調度） */
(function (App) {
const { problem } = App;

problem({
  id: 'rails', unit: 'rails', title: '火車調度', level: 3,
  story: `<p>A 方向開來一列火車，車廂依序是 1、2、…、n。中間有一個<b>死巷車站</b>（只有一個出入口，所以最後開進去的車廂會最先開出來，就是堆疊！），車廂只能：</p>
<ul><li>從 A 開進車站（A 的最前面那節 → 車站的最上面）。</li><li>從車站開到 B（車站最上面那節 → 接到 B 的最後面）。</li></ul>
<p>車廂一旦進了車站就不能回到 A，到了 B 也不能再回來。給你 B 想要的車廂順序，請判斷做不做得到。</p>`,
  input: `第一行是 n、q（1 ≤ n ≤ 1000，1 ≤ q ≤ 100）。接下來 q 行，每行是 1～n 的一種排列，代表 B 想要的順序。`,
  output: `每個排列輸出一行：做得到輸出 <code>Yes</code>，否則輸出 <code>No</code>。`,
  samples: [{ in: '5 3\n1 2 3 4 5\n5 4 1 3 2\n3 2 1 5 4\n', note: '第 2 個：要讓 1 出站時，車站頂端是 3，3 和 2 擋在 1 前面，做不到。' }],
  hints: ['照 B 想要的順序，一節一節處理「目標車廂」。', '如果目標還在 A 裡（A 的最前面 ≤ 目標），就把 A 的車廂一直開進車站，直到目標進站。', '這時候車站頂端一定要是目標，是就開到 B，不是就 No。'],
  starter: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    for (int k = 0; k < q; k++) {
        int target[1005];
        for (int i = 0; i < n; i++) cin >> target[i];

        stack<int> station;   // 車站（堆疊）
        int nextA = 1;        // A 最前面那節車廂的編號
        bool ok = true;
        // TODO

        if (ok) cout << "Yes" << endl;
        else cout << "No" << endl;
    }
    return 0;
}
`,
  solution: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    for (int k = 0; k < q; k++) {
        int target[1005];
        for (int i = 0; i < n; i++) cin >> target[i];

        stack<int> station;   // 車站（死巷 → 堆疊）
        int nextA = 1;        // A 是 1, 2, 3, ... 依序開來，只要記「下一節是幾號」
        bool ok = true;

        for (int i = 0; i < n; i++) {
            int t = target[i];                    // 現在要開到 B 的車廂
            // 目標還在 A 裡面：把 A 的車廂一直開進車站，直到目標進站為止
            while (nextA <= t) {
                station.push(nextA);
                nextA++;
            }
            // 現在目標一定在車站裡，而且必須在最上面才開得出去
            if (station.top() == t) {
                station.pop();                    // 開到 B
            } else {
                ok = false;                       // 被別的車廂擋住了
                break;
            }
        }
        if (ok) cout << "Yes" << endl;
        else cout << "No" << endl;
    }
    return 0;
}
`,
  gen(R) {
    const perm = n => { const a = Array.from({ length: n }, (_, i) => i + 1); for (let i = n - 1; i > 0; i--) { const j = R.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const valid = n => { const res = []; const st = []; let nx = 1; while (res.length < n) { if (nx <= n && (st.length === 0 || R() < .5)) st.push(nx++); else res.push(st.pop()); } return res; };
    const o = [];
    for (const [n, q] of [[3, 6], [5, 10], [8, 20], [50, 30], [300, 50], [1000, 100], [1, 1]]) {
      const lines = []; for (let i = 0; i < q; i++) lines.push((R() < .5 ? valid(n) : perm(n)).join(' '));
      o.push(`${n} ${q}\n${lines.join('\n')}\n`);
    }
    return o;
  },
  ref(inp) {
    const t = inp.trim().split(/\s+/).map(Number); const n = t[0], q = t[1]; let p = 2; const o = [];
    for (let k = 0; k < q; k++) { const tg = t.slice(p, p + n); p += n; const st = []; let nx = 1, ok = true; for (const x of tg) { while (nx <= x) st.push(nx++); if (st[st.length - 1] === x) st.pop(); else { ok = false; break; } } o.push(ok ? 'Yes' : 'No'); }
    return o.join('\n') + '\n';
  },
});

})(window.App);
