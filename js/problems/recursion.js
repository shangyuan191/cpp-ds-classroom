/* 題庫：遞迴 */
(function (App) {
const { problem } = App;

problem({
  id: 'rec-sum', unit: 'recursion', title: '1 加到 n', level: 1,
  story: `<p>請用<b>遞迴</b>算出 1 + 2 + … + n。</p><p>想法：<code>sum(n) = n + sum(n − 1)</code>，而 <code>sum(1) = 1</code>（終止條件）。</p>`,
  input: `一個整數 n（1 ≤ n ≤ 1000）。`,
  output: `輸出 1 加到 n 的總和。`,
  samples: [{ in: '5\n', note: 'sum(5) = 5 + sum(4) = 5 + 4 + sum(3) = … = 15' }, { in: '1\n' }],
  hints: ['先寫終止條件：<code>if (n == 1) return 1;</code>', '再寫遞迴關係：<code>return n + sum(n - 1);</code>'],
  starter: `#include <iostream>
using namespace std;

int sum(int n) {
    // TODO：終止條件

    // TODO：遞迴關係

}

int main() {
    int n;
    cin >> n;
    cout << sum(n) << endl;
    return 0;
}
`,
  solution: `#include <iostream>
using namespace std;

// sum(n) = 1 + 2 + ... + n
int sum(int n) {
    if (n == 1) return 1;          // 終止條件：最小的問題，直接知道答案
    return n + sum(n - 1);         // 遞迴關係：把問題變小一點，交給自己
}

int main() {
    int n;
    cin >> n;
    cout << sum(n) << endl;
    return 0;
}
`,
  gen(R) { return ['2\n', '10\n', '100\n', `${R.int(100, 999)}\n`, '1000\n']; },
  ref(inp) { const n = +inp.trim(); return n * (n + 1) / 2 + '\n'; },
});

problem({
  id: 'rec-fact', unit: 'recursion', title: '階乘', level: 1,
  story: `<p>n! = n × (n − 1) × … × 2 × 1，而且規定 0! = 1。請用遞迴寫出 <code>factorial(n)</code>。</p><p>注意：20! 大約是 2.4 × 10<sup>18</sup>，int 裝不下，要用 <code>long long</code>。</p>`,
  input: `有很多行，每行一個整數 n（0 ≤ n ≤ 20），一直讀到輸入結束。`,
  output: `每個 n 輸出一行 n!。`,
  samples: [{ in: '5\n0\n10\n' }],
  hints: ['終止條件：<code>n == 0</code> 時回傳 1。', '<code>return n * factorial(n - 1);</code>，回傳型態要是 long long。', '讀到結束：<code>while (cin >> n)</code>'],
  starter: `#include <iostream>
using namespace std;

long long factorial(int n) {
    // TODO

}

int main() {
    int n;
    while (cin >> n) {
        cout << factorial(n) << endl;
    }
    return 0;
}
`,
  solution: `#include <iostream>
using namespace std;

long long factorial(int n) {
    if (n == 0) return 1;              // 終止條件：0! = 1
    return n * factorial(n - 1);       // n! = n × (n-1)!
}

int main() {
    int n;
    while (cin >> n) {                 // 一直讀到沒有資料
        cout << factorial(n) << endl;
    }
    return 0;
}
`,
  gen(R) { return ['1\n2\n3\n', '20\n', '13\n14\n15\n', Array.from({ length: 21 }, (_, i) => i).join('\n') + '\n']; },
  ref(inp) { return inp.trim().split(/\s+/).map(x => { let r = 1n; for (let i = 2n; i <= BigInt(x); i++) r *= i; return r.toString(); }).join('\n') + '\n'; },
});

problem({
  id: 'rec-fib', unit: 'recursion', title: '費氏數列', level: 1,
  story: `<p>費氏數列：1、1、2、3、5、8、13、…，從第 3 項開始，每一項都是前兩項的和。</p><p>用遞迴寫：<code>f(1) = f(2) = 1</code>，<code>f(n) = f(n − 1) + f(n − 2)</code>。</p>`,
  input: `一個整數 n（1 ≤ n ≤ 25）。`,
  output: `輸出費氏數列的第 n 項。`,
  samples: [{ in: '6\n', note: '1, 1, 2, 3, 5, 8 → 第 6 項是 8' }, { in: '1\n' }],
  hints: ['終止條件有兩個：n 是 1 或 2 都回傳 1。', '<code>return fib(n - 1) + fib(n - 2);</code>'],
  starter: `#include <iostream>
using namespace std;

int fib(int n) {
    // TODO

}

int main() {
    int n;
    cin >> n;
    cout << fib(n) << endl;
    return 0;
}
`,
  solution: `#include <iostream>
using namespace std;

int fib(int n) {
    if (n == 1 || n == 2) return 1;        // 終止條件：前兩項都是 1
    return fib(n - 1) + fib(n - 2);        // 每一項 = 前兩項的和
}

int main() {
    int n;
    cin >> n;
    cout << fib(n) << endl;
    return 0;
}
`,
  gen() { return ['2\n', '3\n', '10\n', '20\n', '24\n', '25\n']; },
  ref(inp) { const n = +inp.trim(); let a = 1, b = 1; for (let i = 3; i <= n; i++) [a, b] = [b, a + b]; return (n <= 2 ? 1 : b) + '\n'; },
});

problem({
  id: 'rec-power', unit: 'recursion', title: '次方', level: 2,
  story: `<p>請用遞迴算 a<sup>b</sup>。</p><p>想法：<code>a<sup>b</sup> = a × a<sup>b−1</sup></code>，而任何數的 0 次方都是 1。</p>`,
  input: `第一行是 T（1 ≤ T ≤ 100），接下來 T 行，每行兩個整數 a、b（1 ≤ a ≤ 9，0 ≤ b ≤ 15）。`,
  output: `每行輸出 a<sup>b</sup>。`,
  samples: [{ in: '3\n2 10\n3 0\n9 15\n' }],
  hints: ['9<sup>15</sup> 超過 int 的範圍，請用 long long。', '終止條件：b == 0 回傳 1。'],
  starter: `#include <iostream>
using namespace std;

long long power(long long a, int b) {
    // TODO

}

int main() {
    int T;
    cin >> T;
    for (int i = 0; i < T; i++) {
        long long a;
        int b;
        cin >> a >> b;
        cout << power(a, b) << endl;
    }
    return 0;
}
`,
  solution: `#include <iostream>
using namespace std;

long long power(long long a, int b) {
    if (b == 0) return 1;              // 終止條件：a 的 0 次方 = 1
    return a * power(a, b - 1);        // a^b = a × a^(b-1)
}

int main() {
    int T;
    cin >> T;
    for (int i = 0; i < T; i++) {
        long long a;
        int b;
        cin >> a >> b;
        cout << power(a, b) << endl;
    }
    return 0;
}
`,
  gen(R) { const o = []; for (let k = 0; k < 4; k++) { const T = R.int(5, 100); o.push(`${T}\n` + Array.from({ length: T }, () => `${R.int(1, 9)} ${R.int(0, 15)}`).join('\n') + '\n'); } o.push('2\n1 15\n9 14\n'); return o; },
  ref(inp) { const t = inp.trim().split(/\s+/).map(Number); const o = []; for (let i = 0; i < t[0]; i++) o.push(Math.pow(t[1 + 2 * i], t[2 + 2 * i])); return o.join('\n') + '\n'; },
});

problem({
  id: 'rec-gcd', unit: 'recursion', title: '最大公因數', level: 2,
  story: `<p>輾轉相除法：<code>gcd(a, b) = gcd(b, a % b)</code>，一直做到 b 變成 0，這時候的 a 就是最大公因數。</p><p>例如 gcd(48, 18) = gcd(18, 12) = gcd(12, 6) = gcd(6, 0) = 6。</p>`,
  input: `第一行是 T（1 ≤ T ≤ 1000），接下來 T 行，每行兩個正整數 a、b（1 ≤ a, b ≤ 10<sup>9</sup>）。`,
  output: `每行輸出 a 和 b 的最大公因數。`,
  samples: [{ in: '3\n48 18\n7 5\n100 1000\n' }],
  hints: ['終止條件：<code>if (b == 0) return a;</code>', 'a 比 b 小也沒關係：gcd(5, 7) 第一步會變成 gcd(7, 5)。'],
  starter: `#include <iostream>
using namespace std;

int gcd(int a, int b) {
    // TODO

}

int main() {
    int T;
    cin >> T;
    for (int i = 0; i < T; i++) {
        int a, b;
        cin >> a >> b;
        cout << gcd(a, b) << endl;
    }
    return 0;
}
`,
  solution: `#include <iostream>
using namespace std;

int gcd(int a, int b) {
    if (b == 0) return a;          // 終止條件：除到餘數是 0，a 就是答案
    return gcd(b, a % b);          // 輾轉相除：問題變成更小的 (b, a % b)
}

int main() {
    int T;
    cin >> T;
    for (int i = 0; i < T; i++) {
        int a, b;
        cin >> a >> b;
        cout << gcd(a, b) << endl;
    }
    return 0;
}
`,
  gen(R) { const o = []; for (const T of [10, 100, 1000]) { o.push(`${T}\n` + Array.from({ length: T }, () => { const g = R.int(1, 1000); return `${g * R.int(1, 1e6)} ${g * R.int(1, 1e6)}`; }).join('\n') + '\n'); } o.push('3\n1000000000 999999999\n832040 514229\n1 1\n'); return o; },
  ref(inp) { const t = inp.trim().split(/\s+/).map(Number); const o = []; const g = (a, b) => (b ? g(b, a % b) : a); for (let i = 0; i < t[0]; i++) o.push(g(t[1 + 2 * i], t[2 + 2 * i])); return o.join('\n') + '\n'; },
});

problem({
  id: 'rec-countdown', unit: 'recursion', title: '倒數再數回來', level: 2,
  story: `<p>請寫一個遞迴函式，輸入 n 時，輸出 <code>n n−1 … 2 1 1 2 … n−1 n</code>。</p><p>提示：同一個函式裡，在「呼叫自己之前」印一次、「呼叫自己之後」再印一次。想想看為什麼這樣就會先倒數、再數回來？</p>`,
  input: `一個整數 n（1 ≤ n ≤ 500）。`,
  output: `一行，共 2n 個數字，用一個空白隔開。`,
  samples: [{ in: '3\n', note: '3 2 1 1 2 3' }],
  hints: ['<code>void f(int n) { if (n == 0) return; cout &lt;&lt; n &lt;&lt; " "; f(n - 1); cout &lt;&lt; n &lt;&lt; " "; }</code>', '最後多一個空白沒關係，評測會忽略每行結尾的空白。'],
  starter: `#include <iostream>
using namespace std;

void f(int n) {
    // TODO

}

int main() {
    int n;
    cin >> n;
    f(n);
    cout << endl;
    return 0;
}
`,
  solution: `#include <iostream>
using namespace std;

void f(int n) {
    if (n == 0) return;        // 終止條件：數到 0 就停
    cout << n << " ";          // 「去程」：呼叫自己之前印 → n, n-1, ..., 1
    f(n - 1);                  // 先把比較小的部分做完
    cout << n << " ";          // 「回程」：子問題做完才印 → 1, 2, ..., n
}

int main() {
    int n;
    cin >> n;
    f(n);
    cout << endl;
    return 0;
}
`,
  gen() { return ['1\n', '2\n', '10\n', '100\n', '500\n']; },
  ref(inp) { const n = +inp.trim(); const a = []; for (let i = n; i >= 1; i--) a.push(i); for (let i = 1; i <= n; i++) a.push(i); return a.join(' ') + '\n'; },
});

problem({
  id: 'rec-hanoi', unit: 'recursion', title: '河內塔', level: 3,
  story: `<p>有 A、B、C 三根柱子，A 上有 n 個圓盤，由上到下編號 1（最小）到 n（最大）。請把全部圓盤移到 C，規則：一次只能移一個；大的圓盤不能放在小的上面。</p>
<p>遞迴想法（把 n 個從 A 移到 C、借 B）：</p><ol><li>先把上面 n − 1 個從 A 移到 B（借 C）。</li><li>把第 n 個（最大的）從 A 移到 C。</li><li>再把 n − 1 個從 B 移到 C（借 A）。</li></ol>`,
  input: `一個整數 n（1 ≤ n ≤ 10）。`,
  output: `每一步輸出一行 <code>Move 圓盤編號 from 起點 to 終點</code>，最後一行輸出總步數。`,
  samples: [{ in: '2\n' }, { in: '3\n' }],
  hints: ['函式可以這樣設計：<code>void hanoi(int n, char from, char via, char to)</code>', '終止條件：n == 0 什麼都不用做。', '總步數可以用一個全域變數來數。'],
  starter: `#include <iostream>
using namespace std;

int steps = 0;   // 數總共走了幾步

// 把 n 個圓盤從 from 移到 to，中間可以借 via
void hanoi(int n, char from, char via, char to) {
    // TODO

}

int main() {
    int n;
    cin >> n;
    hanoi(n, 'A', 'B', 'C');
    cout << steps << endl;
    return 0;
}
`,
  solution: `#include <iostream>
using namespace std;

int steps = 0;   // 數總共走了幾步（全域變數，每一層遞迴都看得到）

// 把 n 個圓盤從 from 移到 to，中間可以借 via
void hanoi(int n, char from, char via, char to) {
    if (n == 0) return;                    // 終止條件：沒有圓盤要搬
    hanoi(n - 1, from, to, via);           // 1. 上面 n-1 個先搬到「借放」的柱子
    cout << "Move " << n << " from " << from << " to " << to << endl;   // 2. 最大的直接搬過去
    steps++;
    hanoi(n - 1, via, from, to);           // 3. 再把 n-1 個從借放的柱子搬到終點
}

int main() {
    int n;
    cin >> n;
    hanoi(n, 'A', 'B', 'C');
    cout << steps << endl;
    return 0;
}
`,
  gen() { return ['1\n', '4\n', '5\n', '8\n', '10\n']; },
  ref(inp) { const n = +inp.trim(); const o = []; const h = (k, a, b, c) => { if (!k) return; h(k - 1, a, c, b); o.push(`Move ${k} from ${a} to ${c}`); h(k - 1, b, a, c); }; h(n, 'A', 'B', 'C'); o.push(String(o.length)); return o.join('\n') + '\n'; },
});

problem({
  id: 'rec-fib-big', unit: 'recursion', title: '大費氏數列（遞迴太慢了！）', level: 3,
  story: `<p>和「費氏數列」一樣，但 n 最大到 75，而且一次問很多個。</p><p>如果用 <code>fib(n − 1) + fib(n − 2)</code> 的遞迴，同一個值會被重複算非常多次，會<b>超過時間（TLE）</b>。請改用迴圈：用兩個變數記住「前兩項」，一路往後算。</p>`,
  input: `第一行是 T（1 ≤ T ≤ 100），接下來 T 行，每行一個 n（1 ≤ n ≤ 75）。`,
  output: `每個 n 輸出一行費氏數列的第 n 項（f(1) = f(2) = 1）。`,
  samples: [{ in: '3\n6\n50\n75\n' }],
  hints: ['f(75) 大約是 2 × 10<sup>15</sup>，要用 long long。', '<code>a = 1, b = 1;</code> 然後重複 <code>c = a + b; a = b; b = c;</code>'],
  starter: `#include <iostream>
using namespace std;

int main() {
    int T;
    cin >> T;
    for (int k = 0; k < T; k++) {
        int n;
        cin >> n;
        // TODO：用迴圈算出第 n 項

    }
    return 0;
}
`,
  solution: `#include <iostream>
using namespace std;

int main() {
    int T;
    cin >> T;
    for (int k = 0; k < T; k++) {
        int n;
        cin >> n;
        long long a = 1, b = 1;        // a = 前前一項，b = 前一項（一開始是第 1、2 項）
        for (int i = 3; i <= n; i++) { // 從第 3 項一路算到第 n 項
            long long c = a + b;       // 新的一項 = 前兩項的和
            a = b;                     // 往後挪一格
            b = c;
        }
        cout << b << endl;             // n 是 1 或 2 時，迴圈不會跑，b 剛好是 1
    }
    return 0;
}
`,
  gen(R) { return [`5\n1\n2\n3\n4\n5\n`, `20\n` + Array.from({ length: 20 }, () => R.int(30, 75)).join('\n') + '\n', `100\n` + Array.from({ length: 100 }, () => R.int(1, 75)).join('\n') + '\n', '2\n75\n74\n']; },
  ref(inp) { const t = inp.trim().split(/\s+/).map(Number); const f = [0, 1, 1]; for (let i = 3; i <= 75; i++) f[i] = f[i - 1] + f[i - 2]; return t.slice(1, 1 + t[0]).map(n => f[n]).join('\n') + '\n'; },
});

})(window.App);
