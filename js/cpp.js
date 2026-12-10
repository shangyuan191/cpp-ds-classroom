/* =====================================================================
   教學用 C++ 直譯器（C++ 子集）
   支援：int / long long / double / char / bool / string、陣列、
         vector / stack / queue / deque / pair、函式（含參考參數、遞迴）、
         cin / cout / getline、if / for / while / do / switch、range-for
   錯誤：CE（編譯錯誤）、RE（執行錯誤）、輸出太多
   整個檔案包在 CPPLIB() 裡，方便放進 Web Worker 執行。
   ===================================================================== */
function CPPLIB() {
'use strict';

class CE extends Error { constructor(msg, line) { super(msg); this.line = line; this.kind = 'CE'; } }
class RTE extends Error { constructor(msg, line) { super(msg); this.line = line; this.kind = 'RE'; } }
class ExitSig { constructor(code) { this.code = code; } }
class TLESig { }

/* ------------------------------ 詞法分析 ------------------------------ */
const OPS3 = ['<<=', '>>='];
const OPS2 = ['++', '--', '+=', '-=', '*=', '/=', '%=', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>', '::', '->', '&=', '|=', '^='];
const OPS1 = '+-*/%=<>!&|^~?:;,.()[]{}';
function lex(src) {
  const toks = []; let i = 0, line = 1; const n = src.length;
  const isId0 = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
  const isDig = c => c >= '0' && c <= '9';
  function esc(j, ln) {
    const c = src[j];
    const map = { n: 10, t: 9, r: 13, '0': 0, '\\': 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11 };
    if (c in map) return map[c];
    throw new CE(`看不懂的跳脫字元「\\${c}」`, ln);
  }
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === ' ' || c === '　') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const st = line; i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
      if (i >= n) throw new CE('註解 /* 沒有用 */ 結束', st);
      i += 2; continue;
    }
    if (c === '#') { let j = i; while (j < n && src[j] !== '\n') j++; toks.push({ t: 'pp', v: src.slice(i, j).trim(), line }); i = j; continue; }
    if (isId0(c)) { let j = i + 1; while (j < n && (isId0(src[j]) || isDig(src[j]))) j++; toks.push({ t: 'id', v: src.slice(i, j), line }); i = j; continue; }
    if (isDig(c) || (c === '.' && isDig(src[i + 1]))) {
      let j = i, isF = false, v;
      if (c === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) { j += 2; while (j < n && /[0-9a-fA-F]/.test(src[j])) j++; v = parseInt(src.slice(i + 2, j), 16); }
      else {
        while (j < n && isDig(src[j])) j++;
        if (src[j] === '.') { isF = true; j++; while (j < n && isDig(src[j])) j++; }
        if (src[j] === 'e' || src[j] === 'E') { isF = true; j++; if (src[j] === '+' || src[j] === '-') j++; while (j < n && isDig(src[j])) j++; }
        v = Number(src.slice(i, j));
      }
      let suf = ''; while (j < n && /[uUlLfF]/.test(src[j])) { suf += src[j]; j++; }
      if (j < n && isId0(src[j])) throw new CE(`數字「${src.slice(i, j + 1)}」後面不能直接接英文字`, line);
      toks.push({ t: 'num', v, f: isF, ll: /l/i.test(suf), line }); i = j; continue;
    }
    if (c === "'") {
      let j = i + 1, v;
      if (src[j] === '\\') { v = esc(j + 1, line); j += 2; } else { v = src.charCodeAt(j); j++; }
      if (src[j] !== "'") throw new CE("字元要用一對單引號包起來，例如 'a'（字串請用雙引號 \"abc\"）", line);
      toks.push({ t: 'chr', v, line }); i = j + 1; continue;
    }
    if (c === '"') {
      let j = i + 1, s = '';
      while (j < n && src[j] !== '"') {
        if (src[j] === '\n') throw new CE('字串少了結尾的雙引號 "', line);
        if (src[j] === '\\') { s += String.fromCharCode(esc(j + 1, line)); j += 2; } else { s += src[j]; j++; }
      }
      if (j >= n) throw new CE('字串少了結尾的雙引號 "', line);
      toks.push({ t: 'str', v: s, line }); i = j + 1; continue;
    }
    const t3 = src.substr(i, 3), t2 = src.substr(i, 2);
    if (OPS3.includes(t3)) { toks.push({ t: 'op', v: t3, line }); i += 3; continue; }
    if (OPS2.includes(t2)) { toks.push({ t: 'op', v: t2, line }); i += 2; continue; }
    if (OPS1.includes(c)) { toks.push({ t: 'op', v: c, line }); i++; continue; }
    if (c === '；') throw new CE('這裡用了全形分號「；」，請改成半形的 ;', line);
    if ('（），“”'.includes(c)) throw new CE(`這裡用了全形符號「${c}」，請改成半形（英文輸入法）`, line);
    throw new CE(`看不懂的符號「${c}」`, line);
  }
  toks.push({ t: 'eof', v: '(程式結尾)', line });
  return toks;
}

/* ------------------------------ 型態 ------------------------------ */
const T = {
  int: { k: 'int' }, ll: { k: 'll' }, dbl: { k: 'double' }, bool: { k: 'bool' }, char: { k: 'char' },
  str: { k: 'string' }, void: { k: 'void' }, auto: { k: 'auto' },
  ostream: { k: 'ostream' }, istream: { k: 'istream' }, manip: { k: 'manip' }, cstr: { k: 'cstr' },
};
const NUMK = new Set(['int', 'll', 'double', 'bool', 'char']);
const isNum = t => NUMK.has(t.k);
const isIntT = t => t.k === 'int' || t.k === 'll' || t.k === 'bool' || t.k === 'char';
const CONT = new Set(['vector', 'stack', 'queue', 'deque', 'priority_queue']);
function tname(t) {
  switch (t.k) {
    case 'll': return 'long long';
    case 'vector': case 'stack': case 'queue': case 'deque': case 'priority_queue': return `${t.k}<${tname(t.e)}>`;
    case 'pair': return `pair<${tname(t.a)}, ${tname(t.b)}>`;
    case 'array': return `${tname(t.e)} 陣列`;
    case 'iter': return '迭代器';
    default: return t.k;
  }
}
function sameT(a, b) {
  if (a.k !== b.k) return false;
  if (a.k === 'pair') return sameT(a.a, b.a) && sameT(a.b, b.b);
  if (CONT.has(a.k) || a.k === 'array') return sameT(a.e, b.e);
  return true;
}
function promote(a, b) {
  if (a.k === 'double' || b.k === 'double') return T.dbl;
  if (a.k === 'll' || b.k === 'll') return T.ll;
  return T.int;
}
function defaultVal(t) {
  switch (t.k) {
    case 'int': case 'll': case 'double': case 'bool': case 'char': return 0;
    case 'string': return '';
    case 'vector': case 'stack': case 'deque': case 'priority_queue': return [];
    case 'queue': return { a: [], h: 0 };
    case 'pair': return [defaultVal(t.a), defaultVal(t.b)];
    default: return 0;
  }
}
function copier(t) {
  switch (t.k) {
    case 'vector': case 'stack': case 'deque': case 'priority_queue': {
      const ec = copier(t.e);
      return ec ? v => v.map(ec) : v => v.slice();
    }
    case 'queue': { const ec = copier(t.e) || (x => x); return v => ({ a: v.a.slice(v.h).map(ec), h: 0 }); }
    case 'pair': { const ca = copier(t.a) || (x => x), cb = copier(t.b) || (x => x); return v => [ca(v[0]), cb(v[1])]; }
    default: return null;
  }
}
function comparator(t) {
  if (isNum(t)) return (a, b) => a - b;
  if (t.k === 'string') return (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  if (t.k === 'pair') { const ca = comparator(t.a), cb = comparator(t.b); return (x, y) => ca(x[0], y[0]) || cb(x[1], y[1]); }
  if (t.k === 'vector') { const ce = comparator(t.e); return (x, y) => { const n = Math.min(x.length, y.length); for (let i = 0; i < n; i++) { const r = ce(x[i], y[i]); if (r) return r; } return x.length - y.length; }; }
  return null;
}

/* ------------------------------ 語法分析 ------------------------------ */
const BASE = new Set(['int', 'long', 'short', 'unsigned', 'signed', 'char', 'bool', 'double', 'float', 'void', 'string', 'auto', 'size_t', 'const']);
const TEMPL = new Set(['vector', 'stack', 'queue', 'deque', 'pair', 'priority_queue', 'greater', 'less']);
const STDNAMES = new Set(['cout', 'cin', 'endl', 'vector', 'stack', 'queue', 'deque', 'pair', 'string', 'priority_queue', 'getline', 'make_pair', 'fixed', 'setprecision', 'to_string']);
const TEMPL_NAMES = new Set(['vector', 'stack', 'queue', 'deque', 'pair', 'priority_queue']);
const HEADER_OF = { stack: ['stack'], queue: ['queue'], priority_queue: ['queue'], vector: ['vector', 'queue'], deque: ['deque', 'queue', 'stack'], cout: ['iostream'], cin: ['iostream'], setprecision: ['iomanip'] };

function parse(toks) {
  let p = 0;
  const typedefs = new Map();
  const info = { headers: new Set(), usingStd: false };
  const peek = (k = 0) => toks[Math.min(p + k, toks.length - 1)];
  const next = () => toks[p++];
  const is = (v, k = 0) => { const t = peek(k); return (t.t === 'op' || t.t === 'id') && t.v === v; };
  const accept = v => { if (is(v)) { p++; return true; } return false; };
  function show(t) { return t.t === 'eof' ? '程式結尾' : t.t === 'str' ? `"${t.v}"` : t.t === 'chr' ? 'a 字元' : String(t.v); }
  function expect(v, what) {
    if (is(v)) return next();
    const t = peek();
    if (v === ';') { const pl = toks[p - 1] ? toks[p - 1].line : t.line; throw new CE(`這裡少了分號 ;（在「${show(toks[p - 1] || t)}」後面）`, pl); }
    if (v === ')' || v === ']' || v === '}') throw new CE(`少了「${v}」${what ? '（' + what + '）' : ''}，卻看到「${show(t)}」`, t.line);
    throw new CE(`這裡應該是「${v}」${what ? '（' + what + '）' : ''}，卻看到「${show(t)}」`, t.line);
  }
  function expectId(what) {
    const t = peek();
    if (t.t !== 'id') throw new CE(`這裡應該是${what || '名字'}，卻看到「${show(t)}」`, t.line);
    return next().v;
  }
  function skipStd() { if (is('std') && is('::', 1)) { p += 2; return true; } return false; }

  function isTypeStart(k = 0) {
    let t = peek(k);
    if (t.t !== 'id') return false;
    let j = k;
    if (t.v === 'std' && is('::', k + 1)) { j = k + 2; t = peek(j); }
    if (t.t !== 'id') return false;
    if (TEMPL.has(t.v)) return is('<', j + 1);
    if (t.v === 'string' && is('::', j + 1)) return false;
    return BASE.has(t.v) || typedefs.has(t.v);
  }
  function closeAngle() {
    const t = peek();
    if (t.t === 'op' && t.v === '>') { p++; return; }
    if (t.t === 'op' && t.v === '>>') { t.v = '>'; return; }
    throw new CE(`這裡應該是「>」來結束 < >，卻看到「${show(t)}」`, t.line);
  }
  function parseType() {
    while (accept('const')) { /* const 直接忽略 */ }
    skipStd();
    const t = peek(); const line = t.line;
    if (t.t !== 'id') throw new CE(`這裡應該是型態（例如 int），卻看到「${show(t)}」`, line);
    let ty;
    if (typedefs.has(t.v)) { p++; ty = typedefs.get(t.v); }
    else switch (t.v) {
      case 'unsigned': case 'signed':
        p++;
        if (accept('long')) { accept('long'); accept('int'); ty = T.ll; }
        else if (accept('char')) ty = T.char;
        else { accept('short'); accept('int'); ty = T.int; }
        break;
      case 'long': p++; if (accept('long')) { accept('int'); ty = T.ll; } else if (accept('double')) ty = T.dbl; else { accept('int'); ty = T.ll; } break;
      case 'short': p++; accept('int'); ty = T.int; break;
      case 'int': p++; ty = T.int; break;
      case 'char': p++; ty = T.char; break;
      case 'bool': p++; ty = T.bool; break;
      case 'double': case 'float': p++; ty = T.dbl; break;
      case 'void': p++; ty = T.void; break;
      case 'string': p++; ty = T.str; break;
      case 'auto': p++; ty = T.auto; break;
      case 'size_t': p++; ty = T.ll; break;
      case 'vector': case 'stack': case 'queue': case 'deque': case 'priority_queue': case 'greater': case 'less': {
        p++; expect('<', `${t.v} 後面要寫 <型態>`);
        const e = parseType();
        if (t.v === 'priority_queue' && accept(',')) { parseType(); if (accept(',')) { parseType(); } }
        closeAngle(); ty = { k: t.v, e, line }; break;
      }
      case 'pair': { p++; expect('<'); const a = parseType(); expect(','); const b = parseType(); closeAngle(); ty = { k: 'pair', a, b }; break; }
      default: throw new CE(`「${t.v}」不是型態`, line);
    }
    while (accept('const')) { /* int const */ }
    if (is('*')) throw new CE('本教學系統還不支援指標（*），請改用陣列或 vector', peek().line);
    return ty;
  }

  /* ---------- 運算式 ---------- */
  const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=', '&=', '|=', '^=']);
  const LEVELS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '<=', '>', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  function parseExpr() { return parseAssign(); }
  function parseAssign() {
    const l = parseCond();
    const t = peek();
    if (t.t === 'op' && ASSIGN.has(t.v)) { p++; const r = is('{') ? parseInitList() : parseAssign(); return { t: 'assign', op: t.v, l, r, line: t.line }; }
    return l;
  }
  function parseCond() {
    const c = parseBin(0);
    if (is('?')) { const line = next().line; const a = parseAssign(); expect(':', '三元運算子 ? : 少了冒號'); const b = parseAssign(); return { t: 'cond', c, a, b, line }; }
    return c;
  }
  function parseBin(lv) {
    if (lv === LEVELS.length) return parseUnary();
    let l = parseBin(lv + 1);
    for (;;) {
      const t = peek();
      if (t.t === 'op' && LEVELS[lv].includes(t.v)) { p++; const r = parseBin(lv + 1); l = { t: 'bin', op: t.v, l, r, line: t.line }; }
      else return l;
    }
  }
  function parseUnary() {
    const t = peek();
    if (t.t === 'op') {
      if (t.v === '!' || t.v === '-' || t.v === '+' || t.v === '~') { p++; return { t: 'un', op: t.v, e: parseUnary(), line: t.line }; }
      if (t.v === '++' || t.v === '--') { p++; return { t: 'pre', op: t.v, e: parseUnary(), line: t.line }; }
      if (t.v === '*' || t.v === '&') throw new CE(`本教學系統還不支援指標或取位址（${t.v}）`, t.line);
      if (t.v === '(' && isTypeStart(1)) {
        const save = p; p++;
        const ty = parseType();
        if (accept(')')) return { t: 'cast', ty, e: parseUnary(), line: t.line };
        p = save;
      }
    }
    if (t.t === 'id' && t.v === 'sizeof') throw new CE('本教學系統不支援 sizeof', t.line);
    if (t.t === 'id' && (t.v === 'new' || t.v === 'delete')) throw new CE('本教學系統不支援 new / delete', t.line);
    return parsePostfix();
  }
  function parseArgs() {
    const args = [];
    if (accept(')')) return args;
    for (;;) { args.push(is('{') ? parseInitList() : parseAssign()); if (accept(')')) return args; expect(',', '參數之間用逗號隔開'); }
  }
  function parsePostfix() {
    let e = parsePrimary();
    for (;;) {
      const t = peek();
      if (t.t !== 'op') return e;
      if (t.v === '[') { p++; const ix = parseExpr(); expect(']'); e = { t: 'idx', o: e, i: ix, line: t.line }; }
      else if (t.v === '(') { p++; const args = parseArgs(); e = { t: 'call', f: e, args, line: t.line }; }
      else if (t.v === '.') {
        p++; const name = expectId('成員名稱');
        if (accept('(')) { const args = parseArgs(); e = { t: 'mcall', o: e, name, args, line: t.line }; }
        else e = { t: 'mem', o: e, name, line: t.line };
      }
      else if (t.v === '->') throw new CE('本教學系統不支援指標（->）', t.line);
      else if (t.v === '++' || t.v === '--') { p++; e = { t: 'post', op: t.v, e, line: t.line }; }
      else return e;
    }
  }
  function parseInitList() {
    const line = expect('{').line; const items = [];
    if (accept('}')) return { t: 'init', items, line };
    for (;;) { items.push(is('{') ? parseInitList() : parseAssign()); if (accept('}')) break; expect(',', '大括號裡的值用逗號隔開'); if (accept('}')) break; }
    return { t: 'init', items, line };
  }
  function parsePrimary() {
    const t = peek();
    if (t.t === 'num') { p++; let ty = t.f ? T.dbl : (t.ll || t.v > 2147483647 ? T.ll : T.int); return { t: 'lit', v: t.v, ty, line: t.line }; }
    if (t.t === 'chr') { p++; return { t: 'lit', v: t.v, ty: T.char, line: t.line }; }
    if (t.t === 'str') { p++; let s = t.v; while (peek().t === 'str') s += next().v; return { t: 'lit', v: s, ty: T.cstr, line: t.line }; }
    if (t.t === 'op' && t.v === '(') { p++; const e = parseExpr(); expect(')', '括號沒有配對'); return e; }
    if (t.t === 'op' && t.v === '{') return parseInitList();
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') { p++; return { t: 'lit', v: t.v === 'true' ? 1 : 0, ty: T.bool, line: t.line }; }
      // 型態建構：int(x)、vector<int>(n)、pair<int,int>(a,b)、string(3,'a')
      if (isTypeStart()) {
        const k = peek().v === 'std' ? 2 : 0;
        const nm = peek(k).v;
        if ((TEMPL.has(nm) || nm === 'string' || ((nm === 'int' || nm === 'double' || nm === 'char' || nm === 'bool' || nm === 'long') && is('(', k + 1)) || typedefs.has(nm))) {
          const ty = parseType();
          if (accept('(')) { const args = parseArgs(); return { t: 'construct', ty, args, line: t.line }; }
          if (is('{')) { const il = parseInitList(); return { t: 'construct', ty, args: [il], brace: true, line: t.line }; }
          throw new CE(`型態「${tname(ty)}」後面應該是 ( 或 {`, t.line);
        }
      }
      let name = next().v;
      if (name === 'std' && accept('::')) name = expectId();
      if (is('::')) { p++; const sub = expectId(); name = name + '::' + sub; }
      if (name === 'string::npos') return { t: 'lit', v: -1, ty: T.ll, line: t.line };
      return { t: 'var', name, line: t.line };
    }
    throw new CE(`這裡應該是一個值或運算式，卻看到「${show(t)}」`, t.line);
  }

  /* ---------- 宣告 ---------- */
  function parseDeclarators(baseTy, firstLine) {
    const list = [];
    for (;;) {
      const line = peek().line;
      const isRef = accept('&');
      if (is('*')) throw new CE('本教學系統還不支援指標（*）', line);
      const name = expectId('變數名稱');
      const dims = [];
      while (accept('[')) { if (accept(']')) { dims.push(null); continue; } dims.push(parseExpr()); expect(']'); }
      let init = null, ctor = null;
      if (accept('=')) init = is('{') ? parseInitList() : parseAssign();
      else if (is('(')) { p++; ctor = parseArgs(); }
      else if (is('{')) init = parseInitList();
      list.push({ name, isRef, dims, init, ctor, line });
      if (!accept(',')) break;
    }
    return list;
  }

  /* ---------- 敘述 ---------- */
  function parseBlock() {
    const line = expect('{').line; const body = [];
    while (!is('}')) { if (peek().t === 'eof') throw new CE('大括號 { } 沒有配對：少了「}」', line); body.push(parseStmt()); }
    p++;
    return { t: 'block', body, line };
  }
  function parseDeclStmt() {
    const line = peek().line;
    const ty = parseType();
    const decls = parseDeclarators(ty, line);
    expect(';');
    return { t: 'decl', ty, decls, line };
  }
  function parseStmt() {
    const t = peek(); const line = t.line;
    if (t.t === 'op' && t.v === '{') return parseBlock();
    if (t.t === 'op' && t.v === ';') { p++; return { t: 'empty', line }; }
    if (t.t === 'pp') throw new CE('#include 要寫在程式最上面，不能寫在函式裡面', line);
    if (t.t === 'id') {
      switch (t.v) {
        case 'if': { p++; expect('(', 'if 後面要接 ('); const c = parseExpr(); expect(')', 'if 的條件少了 )'); const a = parseStmt(); let b = null; if (accept('else')) b = parseStmt(); return { t: 'if', c, a, b, line }; }
        case 'while': { p++; expect('(', 'while 後面要接 ('); const c = parseExpr(); expect(')', 'while 的條件少了 )'); const b = parseStmt(); return { t: 'while', c, b, line }; }
        case 'do': { p++; const b = parseStmt(); expect('while', 'do 要搭配 while'); expect('('); const c = parseExpr(); expect(')'); expect(';'); return { t: 'do', c, b, line }; }
        case 'for': {
          p++; expect('(', 'for 後面要接 (');
          let init = null, cond = null, upd = [];
          if (!accept(';')) {
            if (isTypeStart()) {
              const save = p; const ty = parseType(); const isRef = accept('&'); const name = peek().t === 'id' ? next().v : null;
              if (name && accept(':')) { const coll = parseExpr(); expect(')'); const body = parseStmt(); return { t: 'rfor', ty, isRef, name, coll, body, line }; }
              p = save; init = parseDeclStmt();
            } else { const es = [parseExpr()]; while (accept(',')) es.push(parseExpr()); expect(';', 'for 的三個部分要用分號 ; 隔開'); init = { t: 'exprs', es, line }; }
          }
          if (!accept(';')) { cond = parseExpr(); expect(';', 'for 的三個部分要用分號 ; 隔開'); }
          if (!accept(')')) { upd.push(parseExpr()); while (accept(',')) upd.push(parseExpr()); expect(')', 'for 的括號少了 )'); }
          const body = parseStmt();
          return { t: 'for', init, cond, upd, body, line };
        }
        case 'return': { p++; let e = null; if (!is(';')) e = is('{') ? parseInitList() : parseExpr(); expect(';'); return { t: 'return', e, line }; }
        case 'break': p++; expect(';'); return { t: 'break', line };
        case 'continue': p++; expect(';'); return { t: 'continue', line };
        case 'switch': {
          p++; expect('('); const e = parseExpr(); expect(')'); expect('{');
          const items = [];
          while (!accept('}')) {
            if (peek().t === 'eof') throw new CE('switch 的大括號沒有配對', line);
            if (accept('case')) { const v = parseCond(); expect(':', 'case 後面要加冒號'); items.push({ t: 'case', v, line: peek().line }); }
            else if (accept('default')) { expect(':'); items.push({ t: 'default' }); }
            else items.push(parseStmt());
          }
          return { t: 'switch', e, items, line };
        }
        case 'else': throw new CE('else 前面沒有對應的 if（是不是 if 的大括號沒寫好？）', line);
        case 'struct': case 'class': case 'template': case 'typedef': throw new CE(`請把 ${t.v} 寫在函式外面（而且本教學系統不支援 struct / class / template）`, line);
      }
      if (isTypeStart()) {
        // vector<int>(5); 這種以型態開頭的運算式很少見，一律當宣告
        return parseDeclStmt();
      }
    }
    const e = parseExpr();
    expect(';');
    return { t: 'expr', e, line };
  }

  /* ---------- 整個程式 ---------- */
  const items = [];
  while (peek().t !== 'eof') {
    const t = peek(); const line = t.line;
    if (t.t === 'pp') {
      p++;
      const m = t.v.match(/^#\s*include\s*[<"]\s*([\w./+]+)\s*[>"]/);
      if (m) { info.headers.add(m[1]); continue; }
      if (/^#\s*include/.test(t.v)) throw new CE('#include 的寫法是 #include <iostream>', line);
      if (/^#\s*define/.test(t.v)) throw new CE('本教學系統不支援 #define，請改用 const 變數或 typedef', line);
      if (/^#\s*pragma/.test(t.v)) continue;
      throw new CE(`看不懂這行：${t.v}`, line);
    }
    if (accept('using')) {
      if (accept('namespace')) { const nm = expectId(); if (nm !== 'std') throw new CE('只支援 using namespace std;', line); info.usingStd = true; expect(';'); continue; }
      const nm = expectId(); expect('=', 'using 別名的寫法：using ll = long long;'); const ty = parseType(); expect(';'); typedefs.set(nm, ty); continue;
    }
    if (accept('typedef')) { const ty = parseType(); const nm = expectId('新的型態名稱'); expect(';'); typedefs.set(nm, ty); continue; }
    if (is('struct') || is('class') || is('template')) throw new CE(`本教學系統不支援 ${t.v}`, line);
    if (accept(';')) continue;
    if (!isTypeStart()) {
      if (t.t === 'id' && is('(', 1)) throw new CE(`函式「${t.v}」前面要寫回傳型態，例如 int ${t.v}(...) 或 void ${t.v}(...)`, line);
      throw new CE(`看不懂「${show(t)}」。在函式外面只能寫 #include、using、全域變數和函式`, line);
    }
    const ty = parseType();
    const nameTok = peek();
    if (nameTok.t === 'id' && is('(', 1)) {
      p += 2;
      const name = nameTok.v; const params = [];
      if (!accept(')')) {
        if (is('void') && is(')', 1)) { p += 2; }
        else for (;;) {
          const pline = peek().line;
          const pty = parseType(); const isRef = accept('&');
          const pname = peek().t === 'id' ? next().v : null;
          const dims = []; while (accept('[')) { if (accept(']')) { dims.push(null); continue; } dims.push(parseExpr()); expect(']'); }
          if (accept('=')) throw new CE('本教學系統不支援參數預設值', pline);
          params.push({ ty: pty, isRef, name: pname, dims, line: pline });
          if (accept(')')) break; expect(',', '參數之間用逗號隔開');
        }
      }
      let body = null;
      if (!accept(';')) { if (!is('{')) throw new CE(`函式「${name}」的內容要用 { } 包起來`, peek().line); body = parseBlock(); }
      items.push({ t: 'func', ret: ty, name, params, body, line: nameTok.line });
    } else {
      const decls = parseDeclarators(ty, line);
      expect(';');
      items.push({ t: 'gdecl', ty, decls, line });
    }
  }
  return { items, info, toks };
}

/* ------------------------------ 執行時期物件 ------------------------------ */
class Loc { constructor(o, k) { this.o = o; this.k = k; } get() { return this.o[this.k]; } set(v) { this.o[this.k] = v; } }
class SLoc {
  constructor(b, i, line) { this.b = b; this.i = i; this.line = line; }
  get() { const s = this.b.get(); return s.charCodeAt(this.i); }
  set(v) { const s = this.b.get(); if (this.i < 0 || this.i >= s.length) throw new RTE(`字串索引 ${this.i} 超出範圍（長度 ${s.length}）`, this.line); this.b.set(s.slice(0, this.i) + String.fromCharCode(v & 255) + s.slice(this.i + 1)); }
}
const BRK = 1, CNT = 2, RET = 3;

function fmtDouble(x, prec, fixed) {
  if (Number.isNaN(x)) return 'nan';
  if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
  if (fixed) return x.toFixed(Math.min(prec, 100));
  if (x === 0) return '0';
  const P = prec === 0 ? 1 : prec;
  let e = Math.floor(Math.log10(Math.abs(x)));
  const r = Number(x.toPrecision(P)); e = r === 0 ? 0 : Math.floor(Math.log10(Math.abs(r)));
  if (e < -4 || e >= P) {
    let s = x.toExponential(P - 1); let [m, ex] = s.split('e');
    if (m.includes('.')) m = m.replace(/0+$/, '').replace(/\.$/, '');
    let en = parseInt(ex, 10); const sign = en < 0 ? '-' : '+'; en = Math.abs(en);
    return m + 'e' + sign + (en < 10 ? '0' + en : String(en));
  }
  let s = x.toFixed(Math.max(0, P - 1 - e));
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s;
}

/* ------------------------------ 編譯成閉包 ------------------------------ */
function compile(src, opts = {}) {
  const ast = parse(lex(src));
  const { info, toks } = ast;
  // 檢查 using namespace std 與標頭檔
  const hasAll = info.headers.has('bits/stdc++.h');
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i];
    if (tk.t !== 'id' || !STDNAMES.has(tk.v)) continue;
    if (TEMPL_NAMES.has(tk.v) && !(toks[i + 1] && toks[i + 1].v === '<')) continue;
    const qualified = i >= 2 && toks[i - 1].v === '::' && toks[i - 2].v === 'std';
    const isMember = i >= 1 && toks[i - 1].v === '.';
    if (isMember) continue;
    if (!qualified && !info.usingStd) throw new CE(`用到「${tk.v}」，但程式開頭忘了寫 using namespace std;（或寫成 std::${tk.v}）`, tk.line);
    const h = HEADER_OF[tk.v];
    if (h && !hasAll && !h.some(x => info.headers.has(x))) throw new CE(`用到「${tk.v}」，但忘了 #include <${h[0]}>`, tk.line);
  }

  const G = []; const gmap = new Map();
  const funcs = new Map();
  const ginit = [];
  const RT = { out: [], outLen: 0, fixed: false, prec: 6, inS: '', inP: 0, inOk: true, depth: 0, maxDepth: opts.maxDepth || 20000, outLimit: opts.outLimit || 2000000, steps: 0, deadline: Infinity };
  // 每跑一段就看一下時間（主執行緒執行時用來判斷超時）
  const tick = () => { if ((++RT.steps & 0x3FFF) === 0 && Date.now() > RT.deadline) throw new TLESig(); };
  const IN = { ok: true };

  function write(s) {
    RT.outLen += s.length;
    if (RT.outLen > RT.outLimit) throw new RTE('輸出太多了（是不是無窮迴圈一直輸出？）', 0);
    RT.out.push(s);
  }
  function skipWs() { const s = RT.inS; let p = RT.inP; while (p < s.length && s.charCodeAt(p) <= 32) p++; RT.inP = p; }
  const reInt = /[+-]?\d+/y, reDbl = /[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/y, reTok = /\S+/y;
  function readWith(re) {
    if (!IN.ok) return null;
    skipWs(); re.lastIndex = RT.inP; const m = re.exec(RT.inS);
    if (!m) { IN.ok = false; return null; }
    RT.inP = re.lastIndex; return m[0];
  }

  // ---------- 範圍與變數 ----------
  let ctx = null; // 目前編譯中的函式
  function declare(name, ty, isRef, line) {
    if (ctx) {
      const sc = ctx.scopes[ctx.scopes.length - 1];
      if (sc.has(name)) throw new CE(`變數「${name}」在同一個區塊裡重複宣告了`, line);
      const slot = ctx.nslots++;
      const v = { slot, ty, isRef, global: false };
      sc.set(name, v); return v;
    }
    if (gmap.has(name)) throw new CE(`全域變數「${name}」重複宣告了`, line);
    const v = { slot: G.length, ty, isRef: false, global: true };
    G.push(defaultVal(ty)); gmap.set(name, v); return v;
  }
  function lookup(name) {
    if (ctx) for (let i = ctx.scopes.length - 1; i >= 0; i--) { const v = ctx.scopes[i].get(name); if (v) return v; }
    return gmap.get(name) || null;
  }
  const pushScope = () => ctx && ctx.scopes.push(new Map());
  const popScope = () => ctx && ctx.scopes.pop();

  // ---------- 運算式 ----------
  // 每個運算式編譯成 { f: (F)=>值, t: 型態, lv?: { get, set, loc } }
  function need(cond, msg, line) { if (!cond) throw new CE(msg, line); }
  function toBool(E, line) {
    const f = E.f;
    if (E.t.k === 'istream') return F => f(F).ok;
    need(isNum(E.t), `這裡需要一個條件（數字或 true/false），但「${tname(E.t)}」不能當條件`, line);
    return F => f(F) !== 0;
  }
  function convFn(to, from, line, what) {
    if (to.k === 'auto') return x => x;
    if (from.k === 'void') throw new CE(`${what || '這裡'}需要一個值，但這個函式沒有回傳值（例如 pop() 只會移除、不會回傳；要先用 top() 或 front() 拿值）`, line);
    if (isNum(to)) {
      need(isNum(from), `型態不符：${what || '這裡'}需要數字，卻給了 ${tname(from)}`, line);
      switch (to.k) {
        case 'int': return from.k === 'int' || from.k === 'bool' || from.k === 'char' ? null : x => x | 0;
        case 'll': return from.k === 'double' ? x => Math.trunc(x) : null;
        case 'char': return from.k === 'char' ? null : x => (x << 24) >> 24;
        case 'bool': return from.k === 'bool' ? null : x => (x ? 1 : 0);
        case 'double': return null;
      }
    }
    if (to.k === 'string') {
      if (from.k === 'string' || from.k === 'cstr') return null;
      if (from.k === 'char') return x => String.fromCharCode(x & 255);
      throw new CE(`型態不符：${what || '這裡'}需要字串，卻給了 ${tname(from)}`, line);
    }
    if (to.k === 'pair' && from.k === 'pair') { const ca = convFn(to.a, from.a, line, what), cb = convFn(to.b, from.b, line, what); if (!ca && !cb) return copier(to); return v => [ca ? ca(v[0]) : v[0], cb ? cb(v[1]) : v[1]]; }
    if (sameT(to, from)) return copier(to);
    throw new CE(`型態不符：${what || '這裡'}需要 ${tname(to)}，卻給了 ${tname(from)}`, line);
  }
  function convE(to, E, line, what) {
    if (E.t.k === 'init') return initFrom(to, E.node, line);
    const c = convFn(to, E.t, line, what); const f = E.f;
    return c ? F => c(f(F)) : f;
  }
  function initFrom(ty, node, line) {
    // 大括號初始化：{1, 2, 3}
    const items = node.items;
    if (ty.k === 'vector' || ty.k === 'deque' || ty.k === 'stack') { const fs = items.map(it => valueOf(ty.e, it, line)); return F => fs.map(f => f(F)); }
    if (ty.k === 'queue') { const fs = items.map(it => valueOf(ty.e, it, line)); return F => ({ a: fs.map(f => f(F)), h: 0 }); }
    if (ty.k === 'pair') { need(items.length === 2, 'pair 要用 {第一個, 第二個} 初始化', line); const a = valueOf(ty.a, items[0], line), b = valueOf(ty.b, items[1], line); return F => [a(F), b(F)]; }
    if (isNum(ty) || ty.k === 'string') { if (items.length === 0) { const d = defaultVal(ty); return () => d; } need(items.length === 1, '這裡的大括號只能放一個值', line); return valueOf(ty, items[0], line); }
    throw new CE(`不能用大括號初始化 ${tname(ty)}`, line);
  }
  function valueOf(ty, node, line) {
    if (node.t === 'init') return initFrom(ty, node, line);
    return convE(ty, expr(node), node.line || line);
  }
  function lvOfVar(v) {
    const s = v.slot;
    if (v.global) return { get: () => G[s], set: (F, x) => { G[s] = x; }, loc: () => new Loc(G, s), slot: s, global: true };
    if (v.isRef) return { get: F => F[s].get(), set: (F, x) => F[s].set(x), loc: F => F[s] };
    return { get: F => F[s], set: (F, x) => { F[s] = x; }, loc: F => new Loc(F, s), slot: s };
  }
  function boundsMsg(i, n, what) { return `${what}索引 ${i} 超出範圍（合法範圍是 0 到 ${n - 1}）`; }

  function expr(n) {
    switch (n.t) {
      case 'lit': {
        const v = n.v;
        if (n.ty.k === 'cstr') return { f: () => v, t: T.cstr };
        return { f: () => v, t: n.ty };
      }
      case 'init': return { f: () => { throw new RTE('大括號用在不支援的地方', n.line); }, t: { k: 'init' }, node: n };
      case 'var': return varExpr(n);
      case 'idx': return idxExpr(n);
      case 'mem': return memExpr(n);
      case 'call': return callExpr(n);
      case 'mcall': return mcallExpr(n);
      case 'construct': return constructExpr(n);
      case 'cast': { const E = expr(n.e); const f = convE(n.ty, E, n.line, '轉型'); return { f, t: n.ty }; }
      case 'un': return unExpr(n);
      case 'pre': case 'post': return incExpr(n);
      case 'bin': return binExpr(n);
      case 'assign': return assignExpr(n);
      case 'cond': {
        const c = toBool(expr(n.c), n.line), A = expr(n.a), B = expr(n.b);
        let t = A.t, fa = A.f, fb = B.f;
        if (isNum(A.t) && isNum(B.t)) { t = promote(A.t, B.t); if (A.t.k === 'char' && B.t.k === 'char') t = T.char; }
        else if ((A.t.k === 'string' || A.t.k === 'cstr') && (B.t.k === 'string' || B.t.k === 'cstr')) t = T.str;
        else need(sameT(A.t, B.t), '三元運算子 ? : 兩邊的型態要一樣', n.line);
        return { f: F => (c(F) ? fa(F) : fb(F)), t };
      }
    }
    throw new CE('看不懂的運算式', n.line);
  }

  function varExpr(n) {
    const name = n.name;
    if (name === 'cout' || name === 'cerr') { const sink = name === 'cerr'; return { f: () => (sink ? NULLOS : OS), t: T.ostream, sink }; }
    if (name === 'cin') return { f: () => IN, t: T.istream };
    if (name === 'endl') return { f: () => '\n', t: T.manip, m: 'endl' };
    if (name === 'fixed') return { f: () => 0, t: T.manip, m: 'fixed' };
    if (name === 'INT_MAX') return { f: () => 2147483647, t: T.int };
    if (name === 'INT_MIN') return { f: () => -2147483648, t: T.int };
    if (name === 'LLONG_MAX') return { f: () => 9007199254740991, t: T.ll };
    if (name === 'LLONG_MIN') return { f: () => -9007199254740991, t: T.ll };
    const v = lookup(name);
    if (!v) {
      if (funcs.has(name)) throw new CE(`「${name}」是函式，呼叫時要加括號，例如 ${name}(...)`, n.line);
      throw new CE(`「${name}」沒有宣告過（是不是打錯字，或忘了先宣告變數？）`, n.line);
    }
    const lv = lvOfVar(v);
    return { f: lv.get, t: v.ty, lv };
  }

  function idxExpr(n) {
    const B = expr(n.o), X = expr(n.i);
    need(isNum(X.t), '中括號 [ ] 裡面要放整數索引', n.line);
    const bf = B.f, xf = X.f, line = n.line;
    const k = B.t.k;
    if (k === 'array' || k === 'vector' || k === 'deque') {
      const what = k === 'array' ? '陣列' : k;
      const get = F => { const o = bf(F), i = xf(F); if (!(i >= 0 && i < o.length)) throw new RTE(boundsMsg(i, o.length, what), line); return o[i]; };
      const set = (F, v) => { const o = bf(F), i = xf(F); if (!(i >= 0 && i < o.length)) throw new RTE(boundsMsg(i, o.length, what), line); o[i] = v; };
      const loc = F => { const o = bf(F), i = xf(F); if (!(i >= 0 && i < o.length)) throw new RTE(boundsMsg(i, o.length, what), line); return new Loc(o, i); };
      return { f: get, t: B.t.e, lv: { get, set, loc } };
    }
    if (k === 'string' || k === 'cstr') {
      const get = F => { const s = bf(F), i = xf(F); if (!(i >= 0 && i <= s.length)) throw new RTE(boundsMsg(i, s.length, '字串'), line); return i === s.length ? 0 : s.charCodeAt(i); };
      if (!B.lv) return { f: get, t: T.char };
      const bl = B.lv;
      const loc = F => new SLoc(bl.loc(F), xf(F), line);
      return { f: get, t: T.char, lv: { get, set: (F, v) => loc(F).set(v), loc } };
    }
    throw new CE(`${tname(B.t)} 不能用 [ ] 取值${k === 'stack' || k === 'queue' ? `（${k} 只能看 ${k === 'stack' ? 'top()' : 'front() / back()'}，不能用索引）` : ''}`, line);
  }

  function memExpr(n) {
    const B = expr(n.o);
    if (B.t.k === 'pair' && (n.name === 'first' || n.name === 'second')) {
      const k = n.name === 'first' ? 0 : 1, bf = B.f;
      const get = F => bf(F)[k];
      return { f: get, t: k ? B.t.b : B.t.a, lv: { get, set: (F, v) => { bf(F)[k] = v; }, loc: F => new Loc(bf(F), k) } };
    }
    if (['size', 'length', 'empty', 'top', 'pop', 'push', 'front', 'back', 'push_back', 'pop_back'].includes(n.name)) throw new CE(`${n.name} 是函式，要加括號：.${n.name}()`, n.line);
    throw new CE(`${tname(B.t)} 沒有「${n.name}」這個成員`, n.line);
  }

  function emptyCheck(what, op, line) { return `對空的 ${what} 做 ${op}（要先用 empty() 檢查是不是空的！）`; }

  function mcallExpr(n) {
    const B = expr(n.o); const k = B.t.k; const name = n.name; const line = n.line;
    const A = n.args.map(a => (a.t === 'init' ? { t: { k: 'init' }, node: a, f: null } : expr(a)));
    const bf = B.f;
    const argc = c => need(A.length === c, `${name}() 需要 ${c} 個參數，卻給了 ${A.length} 個`, line);
    const ok = (f, t, lv) => ({ f, t, lv });
    if (k === 'stack') {
      const et = B.t.e;
      switch (name) {
        case 'push': case 'emplace': { argc(1); const v = convE(et, A[0], line, 'push 的值'); const cp = copier(et); return ok(F => { const o = bf(F); const x = v(F); o.push(cp ? cp(x) : x); }, T.void); }
        case 'pop': argc(0); return ok(F => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck('stack', 'pop()', line), line); o.pop(); }, T.void);
        case 'top': { argc(0); const get = F => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck('stack', 'top()', line), line); return o[o.length - 1]; }; return ok(get, et, { get, set: (F, x) => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck('stack', 'top()', line), line); o[o.length - 1] = x; }, loc: F => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck('stack', 'top()', line), line); return new Loc(o, o.length - 1); } }); }
        case 'empty': argc(0); return ok(F => (bf(F).length === 0 ? 1 : 0), T.bool);
        case 'size': argc(0); return ok(F => bf(F).length, T.int);
        case 'front': case 'back': throw new CE(`stack 沒有 ${name}()，要看最上面請用 top()`, line);
      }
      throw new CE(`stack 沒有 ${name}() 這個功能（stack 只有 push、pop、top、empty、size）`, line);
    }
    if (k === 'queue') {
      const et = B.t.e;
      switch (name) {
        case 'push': case 'emplace': { argc(1); const v = convE(et, A[0], line, 'push 的值'); const cp = copier(et); return ok(F => { const o = bf(F); const x = v(F); o.a.push(cp ? cp(x) : x); }, T.void); }
        case 'pop': argc(0); return ok(F => { const o = bf(F); if (o.h >= o.a.length) throw new RTE(emptyCheck('queue', 'pop()', line), line); o.h++; if (o.h > 1024 && o.h * 2 > o.a.length) { o.a = o.a.slice(o.h); o.h = 0; } }, T.void);
        case 'front': case 'back': { argc(0); const fr = name === 'front'; const loc = F => { const o = bf(F); if (o.h >= o.a.length) throw new RTE(emptyCheck('queue', name + '()', line), line); return new Loc(o.a, fr ? o.h : o.a.length - 1); }; const get = F => loc(F).get(); return ok(get, et, { get, set: (F, x) => loc(F).set(x), loc }); }
        case 'empty': argc(0); return ok(F => { const o = bf(F); return o.h >= o.a.length ? 1 : 0; }, T.bool);
        case 'size': argc(0); return ok(F => { const o = bf(F); return o.a.length - o.h; }, T.int);
        case 'top': throw new CE('queue 沒有 top()，要看最前面請用 front()', line);
      }
      throw new CE(`queue 沒有 ${name}() 這個功能（queue 只有 push、pop、front、back、empty、size）`, line);
    }
    if (k === 'priority_queue') {
      const et = B.t.e; const cmp = comparator(et);
      switch (name) {
        case 'push': { argc(1); const v = convE(et, A[0], line); return ok(F => { const o = bf(F); o.push(v(F)); let i = o.length - 1; while (i > 0) { const pa = (i - 1) >> 1; if (cmp(o[pa], o[i]) >= 0) break; [o[pa], o[i]] = [o[i], o[pa]]; i = pa; } }, T.void); }
        case 'top': argc(0); return ok(F => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck('priority_queue', 'top()', line), line); return o[0]; }, et);
        case 'pop': argc(0); return ok(F => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck('priority_queue', 'pop()', line), line); const last = o.pop(); if (o.length) { o[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < o.length && cmp(o[l], o[m]) > 0) m = l; if (r < o.length && cmp(o[r], o[m]) > 0) m = r; if (m === i) break; [o[m], o[i]] = [o[i], o[m]]; i = m; } } }, T.void);
        case 'empty': return ok(F => (bf(F).length ? 0 : 1), T.bool);
        case 'size': return ok(F => bf(F).length, T.int);
      }
      throw new CE(`priority_queue 沒有 ${name}()`, line);
    }
    if (k === 'vector' || k === 'deque') {
      const et = B.t.e;
      switch (name) {
        case 'push_back': case 'emplace_back': { argc(1); const v = convE(et, A[0], line, 'push_back 的值'); const cp = copier(et); return ok(F => { const x = v(F); bf(F).push(cp ? cp(x) : x); }, T.void); }
        case 'push_front': { need(k === 'deque', 'vector 沒有 push_front()', line); argc(1); const v = convE(et, A[0], line); return ok(F => { bf(F).unshift(v(F)); }, T.void); }
        case 'pop_back': argc(0); return ok(F => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck(k, 'pop_back()', line), line); o.pop(); }, T.void);
        case 'pop_front': need(k === 'deque', 'vector 沒有 pop_front()', line); argc(0); return ok(F => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck(k, 'pop_front()', line), line); o.shift(); }, T.void);
        case 'size': argc(0); return ok(F => bf(F).length, T.int);
        case 'empty': argc(0); return ok(F => (bf(F).length === 0 ? 1 : 0), T.bool);
        case 'clear': argc(0); return ok(F => { bf(F).length = 0; }, T.void);
        case 'front': case 'back': { argc(0); const fr = name === 'front'; const loc = F => { const o = bf(F); if (!o.length) throw new RTE(emptyCheck(k, name + '()', line), line); return new Loc(o, fr ? 0 : o.length - 1); }; const get = F => loc(F).get(); return ok(get, et, { get, set: (F, x) => loc(F).set(x), loc }); }
        case 'at': { argc(1); const xf = A[0].f; const loc = F => { const o = bf(F), i = xf(F); if (!(i >= 0 && i < o.length)) throw new RTE(boundsMsg(i, o.length, k), line); return new Loc(o, i); }; const get = F => loc(F).get(); return ok(get, et, { get, set: (F, x) => loc(F).set(x), loc }); }
        case 'resize': { need(A.length === 1 || A.length === 2, 'resize 需要 1 或 2 個參數', line); const nf = A[0].f; const vf = A.length === 2 ? convE(et, A[1], line) : null; const cp = copier(et); return ok(F => { const o = bf(F), m = nf(F); if (m < 0) throw new RTE('resize 的大小不能是負數', line); if (m < o.length) o.length = m; else { const d = vf ? vf(F) : defaultVal(et); while (o.length < m) o.push(cp ? cp(d) : d); } }, T.void); }
        case 'begin': argc(0); return ok(F => ({ o: bf(F), i: 0 }), { k: 'iter', e: et });
        case 'end': argc(0); return ok(F => { const o = bf(F); return { o, i: o.length }; }, { k: 'iter', e: et });
        case 'erase': {
          need(A.length === 1 || A.length === 2, 'erase 需要 1 或 2 個迭代器', line);
          need(A.every(a => a.t.k === 'iter'), 'erase 的參數要是迭代器，例如 v.begin() + i', line);
          const a = A[0].f, b = A.length === 2 ? A[1].f : null;
          return ok(F => { const o = bf(F); const x = a(F); const i = x.i; const j = b ? b(F).i : i + 1; if (x.o !== o || i < 0 || j > o.length || i > j || (!b && i >= o.length)) throw new RTE('erase 的位置超出範圍', line); o.splice(i, j - i); }, T.void);
        }
        case 'insert': {
          argc(2); need(A[0].t.k === 'iter', 'insert 的第一個參數要是迭代器，例如 v.begin() + i', line);
          const a = A[0].f, v = convE(et, A[1], line);
          return ok(F => { const o = bf(F), x = a(F); if (x.o !== o || x.i < 0 || x.i > o.length) throw new RTE('insert 的位置超出範圍', line); o.splice(x.i, 0, v(F)); }, T.void);
        }
      }
      throw new CE(`${k} 沒有 ${name}() 這個功能`, line);
    }
    if (k === 'string' || k === 'cstr') {
      switch (name) {
        case 'size': case 'length': argc(0); return ok(F => bf(F).length, T.int);
        case 'empty': argc(0); return ok(F => (bf(F).length === 0 ? 1 : 0), T.bool);
        case 'substr': {
          need(A.length === 1 || A.length === 2, 'substr 需要 1 或 2 個參數', line);
          const a = A[0].f, b = A.length === 2 ? A[1].f : null;
          return ok(F => { const s = bf(F), i = a(F); if (i < 0 || i > s.length) throw new RTE(`substr 的起點 ${i} 超出字串範圍（長度 ${s.length}）`, line); return b ? s.substr(i, Math.max(0, b(F))) : s.slice(i); }, T.str);
        }
        case 'find': {
          need(A.length >= 1, 'find 需要參數', line);
          const a = A[0], st = A[1] ? A[1].f : null;
          const af = a.t.k === 'char' ? F => String.fromCharCode(a.f(F)) : a.f;
          return ok(F => bf(F).indexOf(af(F), st ? st(F) : 0), T.ll);
        }
        case 'c_str': return ok(bf, T.str);
        case 'back': case 'front': {
          argc(0); const fr = name === 'front';
          const get = F => { const s = bf(F); if (!s.length) throw new RTE(`對空字串做 ${name}()`, line); return s.charCodeAt(fr ? 0 : s.length - 1); };
          return ok(get, T.char);
        }
      }
      if (!B.lv) throw new CE(`字串的 ${name}() 只能用在變數上`, line);
      const bl = B.lv;
      switch (name) {
        case 'push_back': { argc(1); const v = A[0].f; need(isNum(A[0].t), 'push_back 要放一個字元', line); return ok(F => { bl.set(F, bl.get(F) + String.fromCharCode(v(F) & 255)); }, T.void); }
        case 'pop_back': argc(0); return ok(F => { const s = bl.get(F); if (!s.length) throw new RTE('對空字串做 pop_back()', line); bl.set(F, s.slice(0, -1)); }, T.void);
        case 'clear': argc(0); return ok(F => { bl.set(F, ''); }, T.void);
        case 'append': { argc(1); const v = convE(T.str, A[0], line); return ok(F => { bl.set(F, bl.get(F) + v(F)); }, T.void); }
      }
      throw new CE(`string 沒有 ${name}() 這個功能`, line);
    }
    if (k === 'istream') {
      if (name === 'tie' || name === 'sync_with_stdio') return ok(() => 0, T.int);
      if (name === 'ignore') return ok(() => { if (RT.inP < RT.inS.length) RT.inP++; return 0; }, T.int);
      if (name === 'eof') return ok(() => (RT.inP >= RT.inS.length ? 1 : 0), T.bool);
      throw new CE(`cin 沒有 ${name}()`, line);
    }
    if (k === 'ostream') {
      if (name === 'tie' || name === 'sync_with_stdio' || name === 'flush') return ok(() => 0, T.int);
      throw new CE(`cout 沒有 ${name}()`, line);
    }
    throw new CE(`${tname(B.t)} 沒有 ${name}() 這個功能`, line);
  }

  function constructExpr(n) {
    const ty = n.ty, line = n.line;
    if (n.brace) return { f: initFrom(ty, n.args[0], line), t: ty };
    const A = n.args.map(a => (a.t === 'init' ? { t: { k: 'init' }, node: a } : expr(a)));
    if (isNum(ty) || ty.k === 'string' && A.length === 1) {
      if (A.length === 0) { const d = defaultVal(ty); return { f: () => d, t: ty }; }
      need(A.length === 1, `${tname(ty)}(...) 只能放一個值`, line);
      return { f: convE(ty, A[0], line, '轉型'), t: ty };
    }
    if (ty.k === 'string') {
      if (A.length === 0) return { f: () => '', t: ty };
      need(A.length === 2, 'string(個數, 字元) 需要 2 個參數', line);
      const a = A[0].f, b = A[1].f;
      return { f: F => String.fromCharCode(b(F) & 255).repeat(Math.max(0, a(F))), t: ty };
    }
    if (ty.k === 'vector' || ty.k === 'deque') {
      if (A.length === 0) return { f: () => [], t: ty };
      need(A.length <= 2, `${tname(ty)}(個數, 值) 最多 2 個參數`, line);
      need(isNum(A[0].t), `${tname(ty)}(個數) 的個數要是整數`, line);
      const nf = A[0].f; const vf = A.length === 2 ? convE(ty.e, A[1], line) : null; const cp = copier(ty.e);
      return { f: F => { const m = nf(F); if (m < 0 || m > 5e7) throw new RTE(`vector 大小 ${m} 不合理`, line); const d = vf ? vf(F) : defaultVal(ty.e); const o = new Array(m); for (let i = 0; i < m; i++) o[i] = cp ? cp(d) : d; return o; }, t: ty };
    }
    if (ty.k === 'pair') {
      if (A.length === 0) return { f: () => defaultVal(ty), t: ty };
      need(A.length === 2, 'pair 需要 2 個值', line);
      const a = convE(ty.a, A[0], line), b = convE(ty.b, A[1], line);
      return { f: F => [a(F), b(F)], t: ty };
    }
    if (ty.k === 'stack' || ty.k === 'queue' || ty.k === 'priority_queue') { need(A.length === 0, `${ty.k} 不能這樣初始化`, line); return { f: () => defaultVal(ty), t: ty }; }
    if (ty.k === 'greater' || ty.k === 'less') return { f: () => ty.k, t: { k: 'cmp', which: ty.k } };
    throw new CE(`不能建立 ${tname(ty)}`, line);
  }

  function unExpr(n) {
    const E = expr(n.e), f = E.f, line = n.line;
    if (n.op === '!') { const b = toBool(E, line); return { f: F => (b(F) ? 0 : 1), t: T.bool }; }
    need(isNum(E.t), `「${n.op}」只能用在數字上`, line);
    const t = E.t.k === 'double' ? T.dbl : E.t.k === 'll' ? T.ll : T.int;
    if (n.op === '-') return t === T.int ? { f: F => -f(F) | 0, t } : { f: F => -f(F), t };
    if (n.op === '+') return { f, t };
    return { f: F => ~f(F), t: T.int };
  }

  function incExpr(n) {
    const E = expr(n.e), line = n.line;
    need(E.lv, `${n.op} 只能用在變數上`, line);
    need(isNum(E.t), `${n.op} 只能用在數字變數上`, line);
    const d = n.op === '++' ? 1 : -1;
    const wrap = E.t.k === 'int' ? x => x | 0 : E.t.k === 'char' ? x => (x << 24) >> 24 : E.t.k === 'bool' ? x => (x ? 1 : 0) : x => x;
    const lv = E.lv;
    if (lv.slot !== undefined && !lv.global && E.t.k === 'int') {
      const s = lv.slot;
      return n.t === 'pre' ? { f: F => (F[s] = (F[s] + d) | 0), t: E.t } : { f: F => { const v = F[s]; F[s] = (v + d) | 0; return v; }, t: E.t };
    }
    const loc = lv.loc;
    if (n.t === 'pre') return { f: F => { const L = loc(F); const v = wrap(L.get() + d); L.set(v); return v; }, t: E.t };
    return { f: F => { const L = loc(F); const v = L.get(); L.set(wrap(v + d)); return v; }, t: E.t };
  }

  function arith(op, t, a, b, line) {
    // a, b 是 (F)=>值；回傳 (F)=>結果
    const isInt = t.k === 'int';
    switch (op) {
      case '+': return isInt ? F => (a(F) + b(F)) | 0 : F => a(F) + b(F);
      case '-': return isInt ? F => (a(F) - b(F)) | 0 : F => a(F) - b(F);
      case '*': return isInt ? F => Math.imul(a(F), b(F)) : F => a(F) * b(F);
      case '/':
        if (t.k === 'double') return F => a(F) / b(F);
        return F => { const y = b(F); if (y === 0) throw new RTE('除以 0 了！', line); const r = Math.trunc(a(F) / y); return isInt ? r | 0 : r; };
      case '%':
        need(t.k !== 'double', '% 只能用在整數上（小數不能取餘數）', line);
        return F => { const y = b(F); if (y === 0) throw new RTE('對 0 取餘數（% 0）了！', line); return a(F) % y; };
      case '&': return F => a(F) & b(F);
      case '|': return F => a(F) | b(F);
      case '^': return F => a(F) ^ b(F);
      case '<<': return t.k === 'll' ? F => a(F) * 2 ** b(F) : F => a(F) << b(F);
      case '>>': return t.k === 'll' ? F => Math.floor(a(F) / 2 ** b(F)) : F => a(F) >> b(F);
    }
    throw new CE(`看不懂的運算 ${op}`, line);
  }
  const OUTFMT = t => {
    switch (t.k) {
      case 'char': return v => String.fromCharCode(v & 255);
      case 'double': return v => fmtDouble(v, RT.prec, RT.fixed);
      case 'string': case 'cstr': return v => v;
      case 'int': case 'll': case 'bool': return v => String(v);
    }
    return null;
  };
  const OS = { os: true }, NULLOS = { os: true, sink: true };

  function binExpr(n) {
    const op = n.op, line = n.line;
    const L = expr(n.l);
    // ---- cout << ... ----
    if (op === '<<' && L.t.k === 'ostream') {
      const R = expr(n.r); const lf = L.f;
      if (R.t.k === 'manip') {
        if (R.m === 'endl') return { f: F => { const o = lf(F); if (!o.sink) write('\n'); return o; }, t: T.ostream };
        if (R.m === 'fixed') return { f: F => { const o = lf(F); RT.fixed = true; return o; }, t: T.ostream };
        if (R.m === 'setprecision') { const pf = R.f; return { f: F => { const o = lf(F); RT.prec = pf(F); return o; }, t: T.ostream }; }
      }
      const fmt = OUTFMT(R.t);
      need(fmt, `cout 不能直接輸出 ${tname(R.t)}${R.t.k === 'void' ? '（這個函式沒有回傳值）' : CONT.has(R.t.k) || R.t.k === 'array' ? '，要用迴圈一個一個輸出' : ''}`, line);
      const rf = R.f;
      return { f: F => { const o = lf(F); const v = rf(F); if (!o.sink) write(fmt(v)); return o; }, t: T.ostream };
    }
    if (op === '>>' && L.t.k === 'istream') {
      const R = expr(n.r); const lf = L.f;
      need(R.lv, 'cin >> 後面要放變數', line);
      const set = R.lv.set; const k = R.t.k;
      let rd;
      if (k === 'int' || k === 'll' || k === 'bool') rd = F => { const s = readWith(reInt); if (s !== null) { let v = Number(s); if (k === 'int') v |= 0; if (k === 'bool') v = v ? 1 : 0; set(F, v); } };
      else if (k === 'double') rd = F => { const s = readWith(reDbl); if (s !== null) set(F, Number(s)); };
      else if (k === 'char') rd = F => { if (!IN.ok) return; skipWs(); if (RT.inP >= RT.inS.length) { IN.ok = false; return; } set(F, RT.inS.charCodeAt(RT.inP++)); };
      else if (k === 'string') rd = F => { const s = readWith(reTok); if (s !== null) set(F, s); };
      else throw new CE(`cin 不能直接讀入 ${tname(R.t)}，要讀到一般變數再放進去`, line);
      return { f: F => { const o = lf(F); rd(F); return o; }, t: T.istream };
    }
    if (op === '&&' || op === '||') {
      const a = toBool(L, line), b = toBool(expr(n.r), line);
      return op === '&&' ? { f: F => (a(F) && b(F) ? 1 : 0), t: T.bool } : { f: F => (a(F) || b(F) ? 1 : 0), t: T.bool };
    }
    const R = expr(n.r);
    const lt = L.t, rt = R.t, lf = L.f, rf = R.f;
    const isStr = t => t.k === 'string' || t.k === 'cstr';
    // ---- 迭代器 / 陣列位移：v.begin() + i、a + n ----
    if ((lt.k === 'iter' || lt.k === 'array') && (op === '+' || op === '-') && isNum(rt)) {
      const e = lt.k === 'iter' ? lt.e : lt.e; const s = op === '+' ? 1 : -1;
      if (lt.k === 'array') return { f: F => ({ o: lf(F), i: s * rf(F) }), t: { k: 'iter', e } };
      return { f: F => { const x = lf(F); return { o: x.o, i: x.i + s * rf(F) }; }, t: { k: 'iter', e } };
    }
    if (lt.k === 'iter' && rt.k === 'iter' && op === '-') return { f: F => lf(F).i - rf(F).i, t: T.int };
    // ---- 比較 ----
    if (['==', '!=', '<', '<=', '>', '>='].includes(op)) {
      let cmp;
      if (isNum(lt) && isNum(rt)) cmp = null;
      else if (isStr(lt) && isStr(rt)) cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
      else if (lt.k === 'pair' && rt.k === 'pair') cmp = comparator(lt);
      else if (lt.k === 'vector' && rt.k === 'vector') cmp = comparator(lt);
      else if (lt.k === 'iter' && rt.k === 'iter') { const g = (x, y) => x.i - y.i; cmp = g; }
      else throw new CE(`不能比較 ${tname(lt)} 和 ${tname(rt)}${(isStr(lt) && rt.k === 'char') || (isStr(rt) && lt.k === 'char') ? "（字串要跟字串比，例如 s == \"a\"；字元要跟字元比，例如 s[0] == 'a'）" : ''}`, line);
      if (!cmp) {
        switch (op) {
          case '==': return { f: F => (lf(F) === rf(F) ? 1 : 0), t: T.bool };
          case '!=': return { f: F => (lf(F) !== rf(F) ? 1 : 0), t: T.bool };
          case '<': return { f: F => (lf(F) < rf(F) ? 1 : 0), t: T.bool };
          case '<=': return { f: F => (lf(F) <= rf(F) ? 1 : 0), t: T.bool };
          case '>': return { f: F => (lf(F) > rf(F) ? 1 : 0), t: T.bool };
          case '>=': return { f: F => (lf(F) >= rf(F) ? 1 : 0), t: T.bool };
        }
      }
      const test = { '==': r => r === 0, '!=': r => r !== 0, '<': r => r < 0, '<=': r => r <= 0, '>': r => r > 0, '>=': r => r >= 0 }[op];
      return { f: F => (test(cmp(lf(F), rf(F))) ? 1 : 0), t: T.bool };
    }
    // ---- 字串相加 ----
    if (op === '+' && (isStr(lt) || isStr(rt))) {
      need(!(lt.k === 'cstr' && rt.k === 'cstr'), '兩個 "字串常數" 不能直接相加，先把其中一個放進 string 變數', line);
      const conv = t => (isStr(t) ? x => x : t.k === 'char' ? x => String.fromCharCode(x & 255) : null);
      const ca = conv(lt), cb = conv(rt);
      need(ca && cb, `字串不能跟 ${tname(isStr(lt) ? rt : lt)} 相加（要把數字變字串請用 to_string）`, line);
      return { f: F => ca(lf(F)) + cb(rf(F)), t: T.str };
    }
    need(isNum(lt) && isNum(rt), `「${op}」不能用在 ${tname(lt)} 和 ${tname(rt)} 上`, line);
    let t = promote(lt, rt);
    if ((op === '<<' || op === '>>') && lt.k !== 'll') t = T.int;
    if ((op === '<<' || op === '>>') && lt.k === 'll') t = T.ll;
    return { f: arith(op, t, lf, rf, line), t };
  }

  function assignExpr(n) {
    const L = expr(n.l), line = n.line;
    need(L.lv, '等號左邊必須是變數（不能指定給常數或運算結果）', line);
    const lv = L.lv, lt = L.t;
    if (lt.k === 'array') throw new CE('陣列不能整個用 = 指定，要用迴圈一個一個複製', line);
    if (n.op === '=') {
      const R = n.r.t === 'init' ? { t: { k: 'init' }, node: n.r } : expr(n.r);
      const vf = convE(lt, R, line, '等號右邊');
      if (lv.slot !== undefined && !lv.global) { const s = lv.slot; return { f: F => (F[s] = vf(F)), t: lt, lv }; }
      const set = lv.set;
      return { f: F => { const v = vf(F); set(F, v); return v; }, t: lt, lv };
    }
    const op = n.op.slice(0, -1);
    const R = expr(n.r);
    if (op === '+' && lt.k === 'string') {
      const c = R.t.k === 'char' ? x => String.fromCharCode(x & 255) : (R.t.k === 'string' || R.t.k === 'cstr') ? x => x : null;
      need(c, `字串 += 後面要接字串或字元，不能接 ${tname(R.t)}`, line);
      const rf = R.f, get = lv.get, set = lv.set;
      return { f: F => { const v = get(F) + c(rf(F)); set(F, v); return v; }, t: lt, lv };
    }
    need(isNum(lt) && isNum(R.t), `「${n.op}」不能用在 ${tname(lt)} 上`, line);
    const t = promote(lt, R.t);
    const back = convFn(lt, t, line) || (x => x);
    const rf = R.f;
    if (lv.slot !== undefined && !lv.global) {
      const s = lv.slot; const fn = arith(op, t, F => F[s], rf, line);
      return { f: F => (F[s] = back(fn(F))), t: lt, lv };
    }
    const loc = lv.loc;
    let cur = null; const fn = arith(op, t, () => cur, rf, line);
    return { f: F => { const Lc = loc(F); const save = cur; cur = Lc.get(); const v = back(fn(F)); cur = save; Lc.set(v); return v; }, t: lt, lv };
  }

  // ---------- 函式呼叫（含內建函式） ----------
  function iterArg(E, line) {
    if (E.t.k === 'iter') return E.f;
    if (E.t.k === 'array') { const f = E.f; return F => ({ o: f(F), i: 0 }); }
    throw new CE('這裡需要範圍，例如 v.begin(), v.end() 或 a, a + n', line);
  }
  function callExpr(n) {
    const line = n.line;
    if (n.f.t !== 'var') throw new CE('看不懂的函式呼叫', line);
    const name = n.f.name;
    const user = funcs.get(name);
    if (user) return userCall(user, n.args, line);
    if (lookup(name)) throw new CE(`「${name}」是變數，不是函式，不能加 ( ) 呼叫`, line);
    const A = () => n.args.map(a => expr(a));
    switch (name) {
      case 'max': case 'min': {
        const [a, b] = A(); need(n.args.length === 2, `${name}() 需要 2 個參數`, line);
        if (isNum(a.t) && isNum(b.t)) {
          need(a.t.k === b.t.k || (isIntT(a.t) && isIntT(b.t) && a.t.k !== 'll' && b.t.k !== 'll'), `${name}() 的兩個參數型態要一樣（${tname(a.t)} 和 ${tname(b.t)} 不一樣，可以把其中一個轉型，例如 (long long)x）`, line);
          const af = a.f, bf = b.f;
          return { f: name === 'max' ? F => { const x = af(F), y = bf(F); return x < y ? y : x; } : F => { const x = af(F), y = bf(F); return y < x ? y : x; }, t: a.t };
        }
        const cmp = comparator(a.t); need(cmp && sameT(a.t, b.t) || (a.t.k === 'string' && b.t.k === 'string'), `${name}() 的兩個參數型態要一樣`, line);
        const af = a.f, bf = b.f;
        return { f: name === 'max' ? F => { const x = af(F), y = bf(F); return cmp(x, y) < 0 ? y : x; } : F => { const x = af(F), y = bf(F); return cmp(y, x) < 0 ? y : x; }, t: a.t };
      }
      case 'abs': case 'llabs': case 'fabs': { const [a] = A(); need(a && isNum(a.t), 'abs() 需要一個數字', line); const f = a.f; return { f: F => Math.abs(f(F)), t: name === 'fabs' ? T.dbl : a.t.k === 'double' ? T.dbl : a.t.k === 'll' ? T.ll : T.int }; }
      case 'sqrt': case 'floor': case 'ceil': case 'log': case 'log2': case 'log10': case 'exp': case 'sin': case 'cos': case 'round': {
        const [a] = A(); need(a && isNum(a.t), `${name}() 需要一個數字`, line); const f = a.f; const m = Math[name === 'log' ? 'log' : name];
        return { f: F => m(f(F)), t: T.dbl };
      }
      case 'pow': { const [a, b] = A(); need(b, 'pow() 需要 2 個參數', line); const af = a.f, bf = b.f; return { f: F => Math.pow(af(F), bf(F)), t: T.dbl }; }
      case 'swap': {
        const [a, b] = A(); need(a && b && a.lv && b.lv, 'swap() 需要兩個變數', line);
        need(sameT(a.t, b.t), 'swap() 的兩個變數型態要一樣', line);
        const la = a.lv.loc, lb = b.lv.loc;
        return { f: F => { const x = la(F), y = lb(F); const t = x.get(); x.set(y.get()); y.set(t); }, t: T.void };
      }
      case 'to_string': { const [a] = A(); need(a && isNum(a.t), 'to_string() 需要一個數字', line); const f = a.f, isD = a.t.k === 'double'; return { f: F => (isD ? f(F).toFixed(6) : String(f(F))), t: T.str }; }
      case 'stoi': case 'stoll': case 'atoi': {
        const [a] = A(); need(a && (a.t.k === 'string' || a.t.k === 'cstr'), `${name}() 需要一個字串`, line); const f = a.f;
        return { f: F => { const s = f(F); const m = /^\s*[+-]?\d+/.exec(s); if (!m) throw new RTE(`${name}() 沒辦法把「${s}」變成數字`, line); return name === 'stoi' || name === 'atoi' ? Number(m[0]) | 0 : Number(m[0]); }, t: name === 'stoll' ? T.ll : T.int };
      }
      case 'getline': {
        const [a, b] = A(); need(a && a.t.k === 'istream' && b && b.lv && b.t.k === 'string', 'getline 的寫法是 getline(cin, 字串變數)', line);
        const set = b.lv.set;
        return { f: F => { if (!IN.ok) return IN; const s = RT.inS; if (RT.inP >= s.length) { IN.ok = false; return IN; } let j = s.indexOf('\n', RT.inP); if (j < 0) j = s.length; let ln = s.slice(RT.inP, j); if (ln.endsWith('\r')) ln = ln.slice(0, -1); RT.inP = j + 1; set(F, ln); return IN; }, t: T.istream };
      }
      case 'make_pair': { const [a, b] = A(); need(b, 'make_pair 需要 2 個值', line); const af = a.f, bf = b.f; const ta = a.t.k === 'cstr' ? T.str : a.t, tb = b.t.k === 'cstr' ? T.str : b.t; return { f: F => [af(F), bf(F)], t: { k: 'pair', a: ta, b: tb } }; }
      case 'sort': case 'reverse': case 'stable_sort': {
        const args = A(); need(args.length >= 2, `${name}() 需要範圍，例如 ${name}(v.begin(), v.end())`, line);
        const a = iterArg(args[0], line), b = iterArg(args[1], line);
        const et = args[0].t.e; let cmp = comparator(et);
        if (args[2]) { need(args[2].t.k === 'cmp', '本教學系統的 sort 第三個參數只支援 greater<型態>()', line); if (args[2].t.which === 'greater') { const c0 = cmp; cmp = (x, y) => c0(y, x); } }
        const rev = name === 'reverse';
        return { f: F => { const x = a(F), y = b(F); if (x.o !== y.o || x.i < 0 || y.i > x.o.length || x.i > y.i) throw new RTE(`${name} 的範圍不正確`, line); const seg = x.o.slice(x.i, y.i); if (rev) seg.reverse(); else seg.sort(cmp); for (let i = 0; i < seg.length; i++) x.o[x.i + i] = seg[i]; }, t: T.void };
      }
      case 'setprecision': { const [a] = A(); const f = a.f; return { f, t: T.manip, m: 'setprecision' }; }
      case 'exit': { const [a] = A(); const f = a ? a.f : () => 0; return { f: F => { throw new ExitSig(f(F)); }, t: T.void }; }
      case '__gcd': case 'gcd': { const [a, b] = A(); const af = a.f, bf = b.f; return { f: F => { let x = Math.abs(af(F)), y = Math.abs(bf(F)); while (y) { [x, y] = [y, x % y]; } return x; }, t: promote(a.t, b.t) }; }
      case 'ios::sync_with_stdio': case 'ios_base::sync_with_stdio': return { f: () => 0, t: T.void };
      case 'printf': case 'scanf': case 'puts': case 'gets': throw new CE(`本教學系統不支援 ${name}，請改用 cout / cin`, line);
      case 'system': throw new CE('不能用 system()', line);
    }
    throw new CE(`找不到函式「${name}」（是不是打錯字，或是函式寫在呼叫它的地方後面、卻沒有先宣告？）`, line);
  }

  function userCall(fn, args, line) {
    need(args.length === fn.params.length, `函式 ${fn.name}() 需要 ${fn.params.length} 個參數，卻給了 ${args.length} 個`, line);
    const prep = fn.params.map((p, i) => {
      const a = args[i];
      if (p.isRef) {
        const E = expr(a);
        need(E.lv, `函式 ${fn.name}() 的第 ${i + 1} 個參數是參考（&），要傳變數進去`, line);
        need(sameT(E.t, p.ty) || (isNum(E.t) && E.t.k === p.ty.k), `函式 ${fn.name}() 的第 ${i + 1} 個參數型態要是 ${tname(p.ty)}`, line);
        return E.lv.loc;
      }
      if (p.ty.k === 'array') {
        const E = expr(a);
        need(E.t.k === 'array', `函式 ${fn.name}() 的第 ${i + 1} 個參數要傳陣列`, line);
        return E.f;
      }
      return valueOf(p.ty, a, line);
    });
    const np = prep.length, ret = fn.ret, maxD = RT.maxDepth;
    const dflt = defaultVal(ret);
    return {
      f: F => {
        const NF = new Array(fn.nslots);
        for (let i = 0; i < np; i++) NF[i + 1] = prep[i](F);
        if (++RT.depth > maxD) throw new RTE(`遞迴太深了（超過 ${maxD} 層）——是不是忘了寫終止條件？`, line);
        tick();
        fn.body(NF);
        RT.depth--;
        const r = NF[0];
        return r === undefined ? dflt : r;
      },
      t: ret,
    };
  }

  // ---------- 敘述 ----------
  function stmt(n) {
    switch (n.t) {
      case 'empty': return () => 0;
      case 'block': { pushScope(); const fs = n.body.map(stmt); popScope(); return blockFn(fs); }
      case 'expr': { const f = expr(n.e).f; return F => { f(F); return 0; }; }
      case 'exprs': { const fs = n.es.map(e => expr(e).f); return F => { for (const f of fs) f(F); return 0; }; }
      case 'decl': return declStmt(n, false);
      case 'if': {
        const c = toBool(expr(n.c), n.line);
        pushScope(); const a = stmt(n.a); popScope();
        let b = null; if (n.b) { pushScope(); b = stmt(n.b); popScope(); }
        return b ? F => (c(F) ? a(F) : b(F)) : F => (c(F) ? a(F) : 0);
      }
      case 'while': {
        const c = toBool(expr(n.c), n.line); ctx.loops++; pushScope(); const b = stmt(n.b); popScope(); ctx.loops--;
        return F => { while (c(F)) { tick(); const r = b(F); if (r === BRK) break; if (r === RET) return RET; } return 0; };
      }
      case 'do': {
        ctx.loops++; pushScope(); const b = stmt(n.b); popScope(); ctx.loops--; const c = toBool(expr(n.c), n.line);
        return F => { do { tick(); const r = b(F); if (r === BRK) break; if (r === RET) return RET; } while (c(F)); return 0; };
      }
      case 'for': {
        pushScope();
        const init = n.init ? stmt(n.init) : null;
        const c = n.cond ? toBool(expr(n.cond), n.line) : null;
        const ups = n.upd.map(e => expr(e).f);
        ctx.loops++; pushScope(); const b = stmt(n.body); popScope(); ctx.loops--;
        popScope();
        const up = ups.length === 0 ? null : ups.length === 1 ? ups[0] : F => { for (const u of ups) u(F); };
        return F => {
          if (init) init(F);
          for (; c ? c(F) : true; up && up(F)) { tick(); const r = b(F); if (r === BRK) break; if (r === RET) return RET; }
          return 0;
        };
      }
      case 'rfor': {
        const C = expr(n.coll); const ck = C.t.k;
        need(ck === 'vector' || ck === 'array' || ck === 'deque' || ck === 'string' || ck === 'cstr', `${tname(C.t)} 不能用 for (x : ...) 走訪${ck === 'stack' || ck === 'queue' ? `（${ck} 只能一個一個 pop 出來）` : ''}`, n.line);
        const et = ck === 'string' || ck === 'cstr' ? T.char : C.t.e;
        pushScope();
        const ty = n.ty.k === 'auto' ? et : n.ty;
        if (n.isRef) need(ck !== 'string' && ck !== 'cstr', '本教學系統不支援用參考走訪字串的字元，請改用 for (int i = 0; ...) 和 s[i]', n.line);
        const v = declare(n.name, ty, n.isRef, n.line);
        const conv = n.isRef ? null : convFn(ty, et, n.line);
        ctx.loops++; pushScope(); const b = stmt(n.body); popScope(); ctx.loops--;
        popScope();
        const cf = C.f, s = v.slot, isS = ck === 'string' || ck === 'cstr', ref = n.isRef;
        return F => {
          const o = cf(F); const len = o.length;
          for (let i = 0; i < len; i++) {
            if (ref) F[s] = new Loc(o, i); else { const x = isS ? o.charCodeAt(i) : o[i]; F[s] = conv ? conv(x) : x; }
            const r = b(F); if (r === BRK) break; if (r === RET) return RET;
          }
          return 0;
        };
      }
      case 'return': {
        const rt = ctx.ret;
        if (!n.e) { need(rt.k === 'void', `函式 ${ctx.name}() 要回傳一個 ${tname(rt)} 的值`, n.line); return () => RET; }
        need(rt.k !== 'void', `函式 ${ctx.name}() 是 void，不能 return 一個值`, n.line);
        const v = valueOf(rt, n.e, n.line);
        return F => { F[0] = v(F); return RET; };
      }
      case 'break': need(ctx.loops > 0 || ctx.sw > 0, 'break 只能用在迴圈或 switch 裡面', n.line); return () => BRK;
      case 'continue': need(ctx.loops > 0, 'continue 只能用在迴圈裡面', n.line); return () => CNT;
      case 'switch': {
        const E = expr(n.e); need(isIntT(E.t), 'switch 只能用整數或字元', n.line);
        const ef = E.f; const fs = []; const cases = new Map(); let dflt = -1;
        ctx.sw++; pushScope();
        for (const it of n.items) {
          if (it.t === 'case') { const V = expr(it.v); const val = V.f(null); cases.set(val, fs.length); }
          else if (it.t === 'default') dflt = fs.length;
          else fs.push(stmt(it));
        }
        popScope(); ctx.sw--;
        return F => {
          const v = ef(F); let i = cases.has(v) ? cases.get(v) : dflt; if (i < 0) return 0;
          for (; i < fs.length; i++) { const r = fs[i](F); if (r === BRK) return 0; if (r) return r; }
          return 0;
        };
      }
    }
    throw new CE('看不懂的敘述', n.line);
  }
  function blockFn(fs) {
    const n = fs.length;
    if (n === 0) return () => 0;
    if (n === 1) return fs[0];
    if (n === 2) { const [a, b] = fs; return F => a(F) || b(F); }
    return F => { for (let i = 0; i < n; i++) { const r = fs[i](F); if (r) return r; } return 0; };
  }

  function arrayType(base, dims) { let t = base; for (let i = dims.length - 1; i >= 0; i--) t = { k: 'array', e: t }; return t; }
  function makeArray(dimsV, base, line) {
    const d = defaultVal(base); const cp = copier(base);
    const mk = lv => { const m = dimsV[lv]; if (!(m >= 0) || m > 5e7) throw new RTE(`陣列大小 ${m} 不合理`, line); const a = new Array(m); if (lv === dimsV.length - 1) { for (let i = 0; i < m; i++) a[i] = cp ? cp(d) : d; } else for (let i = 0; i < m; i++) a[i] = mk(lv + 1); return a; };
    return mk(0);
  }
  function declStmt(n, isGlobal) {
    const base = n.ty;
    const parts = [];
    for (const d of n.decls) {
      const line = d.line;
      if (d.dims.length) {
        // ---------- 陣列 ----------
        need(!d.isRef, '本教學系統不支援陣列的參考', line);
        need(base.k !== 'auto', '陣列不能用 auto', line);
        const dimFs = d.dims.map((e, i) => { if (!e) { need(i === 0 && d.init, '陣列大小不能空白', line); return null; } const E = expr(e); need(isIntT(E.t), '陣列大小要是整數', line); return E.f; });
        const ty = arrayType(base, d.dims);
        let initF = null;
        if (d.init) {
          need(d.init.t === 'init', '陣列要用大括號初始化，例如 int a[3] = {1, 2, 3};', line);
          if (d.init.t === 'init') {
            const flat = [];
            const walk = (node, depth) => node.items.map(it => (it.t === 'init' ? walk(it, depth + 1) : valueOf(base, it, line)));
            const tree = walk(d.init, 0);
            if (!dimFs[0]) { const m = tree.length; dimFs[0] = () => m; }
            initF = (arr, F) => {
              // 依序填入；多維陣列可以省略內層大括號（例如 int g[3][3] = {0};）
              const fill = (a, items, pos) => {
                for (let i = 0; i < a.length && pos < items.length; i++) {
                  if (Array.isArray(a[i])) { if (Array.isArray(items[pos])) { const q = fill(a[i], items[pos], 0); if (q < items[pos].length) throw new RTE('大括號裡的值比陣列大小還多', line); pos++; } else pos = fill(a[i], items, pos); }
                  else { if (Array.isArray(items[pos])) throw new RTE('初始化的大括號層數不對', line); a[i] = items[pos](F); pos++; }
                }
                return pos;
              };
              if (fill(arr, tree, 0) < tree.length) throw new RTE('大括號裡的值比陣列大小還多', line);
            };
            void flat;
          }
        }
        const v = declare(d.name, ty, false, line);
        const s = v.slot;
        const build = F => { const dims = dimFs.map(f => f(F)); const a = makeArray(dims, base, line); if (initF) initF(a, F); return a; };
        if (isGlobal) parts.push(() => { G[s] = build(null); });
        else parts.push(F => { F[s] = build(F); });
        continue;
      }
      // ---------- 一般變數 ----------
      let ty = base; let initF = null;
      if (d.isRef) {
        need(d.init && d.init.t !== 'init', `參考變數「${d.name}」宣告時一定要給一個變數，例如 int &r = x;`, line);
        const E = expr(d.init);
        need(E.lv, '參考（&）一定要綁在變數上', line);
        if (ty.k === 'auto') ty = E.t;
        need(sameT(ty, E.t), `參考的型態要一樣：${tname(ty)} 和 ${tname(E.t)}`, line);
        const loc = E.lv.loc;
        const v = declare(d.name, ty, true, line);
        need(!isGlobal, '本教學系統不支援全域的參考變數', line);
        const s = v.slot; parts.push(F => { F[s] = loc(F); });
        continue;
      }
      if (d.init) {
        if (ty.k === 'auto') { need(d.init.t !== 'init', 'auto 不能搭配大括號', line); const E = expr(d.init); ty = E.t.k === 'cstr' ? T.str : E.t; need(ty.k !== 'void', `不能把沒有回傳值的函式結果存起來`, line); initF = convE(ty, E, line); }
        else initF = valueOf(ty, d.init, line);
      } else if (d.ctor) {
        need(ty.k !== 'auto', 'auto 一定要給初始值', line);
        initF = constructExpr({ ty, args: d.ctor, line }).f;
      } else {
        need(ty.k !== 'auto', 'auto 一定要給初始值', line);
        need(ty.k !== 'void', '變數不能是 void', line);
      }
      const v = declare(d.name, ty, false, line);
      const s = v.slot;
      if (isGlobal) { if (initF) parts.push(() => { G[s] = initF(null); }); continue; }
      if (initF) parts.push(F => { F[s] = initF(F); });
      else { const dv = defaultVal(ty), cp = copier(ty); parts.push(cp ? F => { F[s] = cp(dv); } : F => { F[s] = dv; }); }
    }
    if (parts.length === 1) { const p0 = parts[0]; return F => { p0(F); return 0; }; }
    return F => { for (const p of parts) p(F); return 0; };
  }

  // ---------- 全部項目 ----------
  for (const it of ast.items) {
    if (it.t === 'gdecl') { ctx = null; ginit.push(declStmt(it, true)); continue; }
    // 函式
    const fn0 = funcs.get(it.name);
    const params = it.params.map(p => ({ ty: p.dims.length ? arrayType(p.ty, p.dims) : p.ty, isRef: p.isRef, name: p.name, line: p.line }));
    let fn = fn0;
    if (fn0) {
      need(fn0.params.length === params.length && fn0.params.every((p, i) => sameT(p.ty, params[i].ty) && p.isRef === params[i].isRef) && sameT(fn0.ret, it.ret), `函式「${it.name}」的宣告和定義不一致（本教學系統不支援同名的多載函式）`, it.line);
      need(!(fn0.defined && it.body), `函式「${it.name}」重複定義了`, it.line);
    } else {
      need(!gmap.has(it.name), `「${it.name}」已經是全域變數的名字了`, it.line);
      fn = { name: it.name, ret: it.ret, params, nslots: 1, body: () => { throw new RTE(`函式 ${it.name}() 只有宣告、沒有寫內容`, it.line); }, defined: false, line: it.line };
      funcs.set(it.name, fn);
    }
    if (!it.body) continue;
    fn.defined = true;
    ctx = { name: it.name, ret: it.ret, scopes: [new Map()], nslots: 1, loops: 0, sw: 0 };
    for (const p of params) { need(p.name, `函式 ${it.name}() 的參數要有名字`, p.line); declare(p.name, p.ty, p.isRef, p.line); }
    const body = stmt(it.body);
    fn.nslots = ctx.nslots;
    fn.body = body;
    ctx = null;
  }
  const main = funcs.get('main');
  if (!main || !main.defined) throw new CE('找不到 main 函式（程式要有 int main() { ... }）', 1);
  need(main.params.length === 0, 'main() 不需要參數', main.line);

  function run(input, limitMs) {
    RT.deadline = limitMs ? Date.now() + limitMs : Infinity; RT.steps = 0;
    RT.out = []; RT.outLen = 0; RT.fixed = false; RT.prec = 6; RT.inS = input || ''; RT.inP = 0; RT.depth = 0; IN.ok = true;
    for (let i = 0; i < G.length; i++) G[i] = 0;
    // 重新初始化全域變數（預設值）
    for (const [, v] of gmap) { const c = copier(v.ty); const d = defaultVal(v.ty); G[v.slot] = c ? c(d) : d; }
    let code = 0;
    try {
      for (const g of ginit) g(null);
      const NF = new Array(main.nslots);
      main.body(NF);
      code = NF[0] === undefined ? 0 : NF[0];
    } catch (e) {
      if (e instanceof ExitSig) code = e.code;
      else if (e instanceof TLESig) return { out: RT.out.join(''), error: { kind: 'TLE', msg: '超過時間', line: 0 } };
      else if (e instanceof RangeError) return { out: RT.out.join(''), error: { kind: 'RE', so: true, msg: '遞迴太深或程式用了太多記憶體（stack overflow）——是不是忘了寫終止條件？', line: 0 } };
      else if (e instanceof RTE) return { out: RT.out.join(''), error: { kind: 'RE', msg: e.message, line: e.line } };
      else throw e;
    }
    if (code !== 0) return { out: RT.out.join(''), error: { kind: 'RE', msg: `main 回傳了 ${code}（正常結束要 return 0）`, line: 0 } };
    return { out: RT.out.join('') };
  }
  return { run };
}

function check(src) {
  try { compile(src); return null; } catch (e) { if (e instanceof CE) return { kind: 'CE', msg: e.message, line: e.line }; throw e; }
}
function runOnce(src, input, opts) {
  let prog;
  try { prog = compile(src, opts); } catch (e) { if (e instanceof CE) return { error: { kind: 'CE', msg: e.message, line: e.line }, out: '' }; return { error: { kind: 'CE', msg: '編譯器內部錯誤：' + e.message, line: 0 }, out: '' }; }
  try { return prog.run(input, opts && opts.timeLimit); } catch (e) { return { out: '', error: { kind: 'RE', msg: '執行時發生錯誤：' + (e && e.message), line: 0 } }; }
}
return { compile, check, runOnce, CE, RTE, fmtDouble };
}
if (typeof module !== 'undefined') module.exports = CPPLIB;
