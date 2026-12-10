/* App 命名空間：單元與題目的登記處（新增單元時，只要多一個檔案呼叫 App.unit / App.problem） */
(function (root) {
  const App = root.App = root.App || {};
  App.units = [];
  App.problems = [];
  App.unit = def => { App.units.push(def); App.units.sort((a, b) => a.order - b.order); };
  App.problem = def => { App.problems.push(def); };
  App.getProblem = id => App.problems.find(p => p.id === id);

  // 固定種子的亂數：同一題每次產生的測資都一樣
  App.rng = function (seed) {
    let s = seed >>> 0;
    const R = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    R.int = (a, b) => a + Math.floor(R() * (b - a + 1));
    return R;
  };
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // 取得某題的全部測資：範例在前、隱藏測資在後；答案由參考程式算出
  App.testsOf = function (p) {
    if (p._tests) return p._tests;
    const list = p.samples.map((s, i) => ({ in: s.in, out: p.ref(s.in), sample: true, name: `範例 ${i + 1}` }));
    const hidden = p.gen(App.rng(hash(p.id)));
    hidden.forEach((inp, i) => list.push({ in: inp, out: p.ref(inp), sample: false, name: `測資 ${i + 1}` }));
    p._tests = list;
    return list;
  };
})(typeof window !== 'undefined' ? window : globalThis);
