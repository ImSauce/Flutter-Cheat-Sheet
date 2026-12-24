/* Spark Lab – a tiny Arduino (C++ subset) compiler + virtual board.
   It turns Arduino sketches into JavaScript generator functions so that
   delay() can pause the program without freezing the page.            */
(function (root) {
'use strict';

const QUALS = new Set(['const','static','unsigned','signed','volatile','long','short']);
const TYPES = new Set(['int','long','float','double','bool','boolean','byte','char','short','word','size_t',
  'uint8_t','uint16_t','uint32_t','int8_t','int16_t','int32_t','unsigned','signed','void','String','Servo',
  'const','static','volatile']);
const CLASS_TYPES = new Set(['Servo']);
const KEYWORDS = new Set(['if','else','for','while','do','return','break','continue','switch','case','default',
  'true','false','new','NULL','HIGH','LOW']);
const OPS3 = ['<<=','>>='];
const OPS2 = ['==','!=','<=','>=','&&','||','++','--','+=','-=','*=','/=','%=','&=','|=','^=','<<','>>','->','::'];

class CompileError extends Error {
  constructor(msg, line) { super(msg); this.line = line || 0; this.isCompile = true; }
}

/* ---------------------------------------------------------- lexer */
function lex(src) {
  const toks = []; let i = 0, line = 1;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
      if (i >= n) throw new CompileError("unterminated comment", line);
      i += 2; continue;
    }
    if (c === '#') { let j = i; while (j < n && src[j] !== '\n') j++; toks.push({ t: 'pp', v: src.slice(i, j).trim(), line }); i = j; continue; }
    if (c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== '"' && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
      if (src[j] !== '"') throw new CompileError('missing terminating " character', line);
      toks.push({ t: 'str', v: src.slice(i, j + 1), line }); i = j + 1; continue;
    }
    if (c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== "'" && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
      if (src[j] !== "'") throw new CompileError("missing terminating ' character", line);
      let body = src.slice(i + 1, j);
      let code = body.length === 1 ? body.charCodeAt(0) : ({ '\\n': 10, '\\t': 9, '\\r': 13, '\\0': 0, "\\'": 39, '\\\\': 92 }[body] || 63);
      toks.push({ t: 'num', v: String(code), line, ch: code }); i = j + 1; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i;
      if (c === '0' && /[xXbB]/.test(src[i + 1] || '')) { j += 2; while (/[0-9a-fA-F]/.test(src[j] || '')) j++; }
      else { while (/[0-9.]/.test(src[j] || '')) j++; if (/[eE]/.test(src[j] || '') && /[-+0-9]/.test(src[j + 1] || '')) { j += 2; while (/[0-9]/.test(src[j] || '')) j++; } }
      const v = src.slice(i, j);
      while (/[uUlLfF]/.test(src[j] || '')) j++;
      toks.push({ t: 'num', v, line, f: /[.eE]/.test(v) && !/^0[xX]/.test(v) }); i = j; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i; while (/[A-Za-z0-9_]/.test(src[j] || '')) j++;
      toks.push({ t: 'id', v: src.slice(i, j), line }); i = j; continue;
    }
    let op = src.substr(i, 3);
    if (!OPS3.includes(op)) { op = src.substr(i, 2); if (!OPS2.includes(op)) op = c; }
    if (!/[-+*/%=<>!&|^~?:;,.(){}\[\]]/.test(op[0])) throw new CompileError("stray '" + c + "' in program", line);
    toks.push({ t: 'op', v: op, line }); i += op.length;
  }
  return toks;
}

/* ---------------------------------------------------- the runtime names */
const RUNTIME_NAMES = ['pinMode','digitalWrite','digitalRead','analogWrite','analogRead','millis','micros',
  'Serial','Servo','tone','noTone','pulseIn','map','constrain','min','max','abs','pow','sqrt','sq','sin','cos','tan',
  'random','randomSeed','round','floor','ceil','PI','TWO_PI','HALF_PI','HIGH','LOW','INPUT','OUTPUT','INPUT_PULLUP',
  'LED_BUILTIN','A0','A1','A2','A3','A4','A5','A6','A7','sizeof','F','DEC','HEX','BIN','OCT','String','Math','isnan',
  'WiFi','Cloud','WL_CONNECTED','WL_DISCONNECTED','WL_NO_SSID_AVAIL','WL_CONNECT_FAILED','analogReadResolution',
  'delay','delayMicroseconds','bitRead','bitWrite','lowByte','highByte','noInterrupts','interrupts','digitalPinToInterrupt',
  'isDigit','isAlpha','toInt','__L','__ch','__delay','__delayUs','__div','NULL','SparkCloud'];
const RT_SET = new Set(RUNTIME_NAMES);

/* ---------------------------------------------------------- compiler */
function compile(src, opts) {
  opts = opts || {};
  const T = lex(src);
  const userFuncs = new Set(), floatVars = new Set(), declared = new Set(), defines = new Set();
  const includes = new Set();
  let p = 0, gen = false;

  const isId = (t, v) => t && t.t === 'id' && (v === undefined || t.v === v);
  const isOp = (t, v) => t && t.t === 'op' && t.v === v;
  const err = (m, line) => { throw new CompileError(m, line || (T[Math.min(p, T.length - 1)] || {}).line || 1); };

  function matchFwd(arr, i) { // arr[i] is an opening bracket
    const open = arr[i].v, close = open === '(' ? ')' : open === '[' ? ']' : '}';
    let d = 0;
    for (let j = i; j < arr.length; j++) {
      if (arr[j].t !== 'op') continue;
      if (arr[j].v === open) d++;
      else if (arr[j].v === close) { d--; if (d === 0) return j; }
    }
    err("expected '" + close + "' before end of input", arr[i].line);
  }
  function matchBack(arr, i) {
    const close = arr[i].v, open = close === ')' ? '(' : close === ']' ? '[' : '{';
    let d = 0;
    for (let j = i; j >= 0; j--) {
      if (arr[j].t !== 'op') continue;
      if (arr[j].v === close) d++;
      else if (arr[j].v === open) { d--; if (d === 0) return j; }
    }
    err("unbalanced '" + close + "'", arr[i].line);
  }

  /* ---- pre-scan: user function names, float variables, includes ---- */
  for (let i = 0; i < T.length; i++) {
    const t = T[i];
    if (t.t === 'pp') {
      let m = /^#\s*include\s*[<"]([^>"]+)[>"]/.exec(t.v); if (m) includes.add(m[1]);
      m = /^#\s*define\s+([A-Za-z_]\w*)/.exec(t.v); if (m) { defines.add(m[1]); declared.add(m[1]); }
      continue;
    }
    if (t.t === 'id' && (t.v === 'float' || t.v === 'double') && T[i + 1] && T[i + 1].t === 'id') {
      floatVars.add(T[i + 1].v);
      // float a, b, c;
      let j = i + 2, d = 0;
      while (j < T.length && !(d === 0 && (isOp(T[j], ';') || isOp(T[j], '{') || isOp(T[j], ')')))) {
        if (isOp(T[j], '(') || isOp(T[j], '[')) d++; else if (isOp(T[j], ')') || isOp(T[j], ']')) d--;
        if (d === 0 && isOp(T[j], ',') && T[j + 1] && T[j + 1].t === 'id') floatVars.add(T[j + 1].v);
        j++;
      }
    }
  }
  // function definitions (top level only)
  (function () {
    let depth = 0;
    for (let i = 0; i < T.length; i++) {
      const t = T[i];
      if (t.t === 'op') { if (t.v === '{') depth++; else if (t.v === '}') depth--; }
      if (depth === 0 && t.t === 'id' && TYPES.has(t.v)) {
        let k = i; while (isId(T[k]) && TYPES.has(T[k].v)) k++;
        if (isId(T[k]) && !TYPES.has(T[k].v) && isOp(T[k + 1], '(')) {
          const close = matchFwd(T, k + 1);
          if (isOp(T[close + 1], '{')) {
            userFuncs.add(T[k].v); declared.add(T[k].v);
            if (T[i].v === 'float' || T[i].v === 'double') floatVars.add(T[k].v);
            i = k;
          }
        }
      }
    }
  })();

  /* ------------------------------ expression translation (token list) */
  function leftPrimaryStart(a, i) { // index of op; returns start index of the left "term"
    let j = i - 1;
    for (;;) {
      if (j < 0) err("expected expression before '/'", a[i].line);
      const t = a[j];
      if (isOp(t, ')') || isOp(t, ']')) {
        j = matchBack(a, j) - 1;
        while (j >= 0 && (isOp(a[j], ')') || isOp(a[j], ']'))) j = matchBack(a, j) - 1; // chained calls/indices
        if (j >= 0 && a[j].t === 'id') j--;
      } else if (t.t === 'id' || t.t === 'num' || t.t === 'str') j--;
      else err("expected expression before '/'", t.line);
      while (j >= 1 && isOp(a[j], '.') && (a[j - 1].t === 'id' || isOp(a[j - 1], ')') || isOp(a[j - 1], ']'))) {
        j--; // skip '.', continue with object part
        if (isOp(a[j], '.')) j--;
        const tt = a[j];
        if (isOp(tt, ')') || isOp(tt, ']')) { j = matchBack(a, j) - 1; if (j >= 0 && a[j].t === 'id') j--; }
        else j--;
      }
      if (j >= 0 && a[j].t === 'op' && (a[j].v === '*' || a[j].v === '%') && j >= 1) { j--; continue; }
      break;
    }
    return j + 1;
  }
  function rightPrimaryEnd(a, i) {
    let j = i + 1;
    while (a[j] && a[j].t === 'op' && (a[j].v === '-' || a[j].v === '+' || a[j].v === '!')) j++;
    if (!a[j]) err("expected expression after '/'", a[i].line);
    if (isOp(a[j], '(')) j = matchFwd(a, j) + 1;
    else if (a[j].t === 'id' || a[j].t === 'num' || a[j].t === 'str') j++;
    else err("expected expression after '/'", a[j].line);
    for (;;) {
      if (isOp(a[j], '.') && a[j + 1] && a[j + 1].t === 'id') { j += 2; continue; }
      if (isOp(a[j], '(') || isOp(a[j], '[')) { j = matchFwd(a, j) + 1; continue; }
      break;
    }
    return j - 1;
  }

  function ex(arr0, plain) {
    let a = arr0.map(t => Object.assign({}, t));
    if (!plain) a.forEach(t => { if (t.t === 'num' && t.ch !== undefined) { t.t = 'raw'; t.v = '__ch(' + t.v + ')'; } });
    /* char literals / .length() / casts / function-like casts */
    const r = [];
    for (let i = 0; i < a.length; i++) {
      const t = a[i];
      if (isOp(t, '.') && isId(a[i + 1], 'length') && isOp(a[i + 2], '(') && isOp(a[i + 3], ')')) {
        r.push(t, a[i + 1]); i += 3; continue;
      }
      if (isOp(t, '.') && isId(a[i + 1], 'toInt') && isOp(a[i + 2], '(') && isOp(a[i + 3], ')')) {
        r.push(t, a[i + 1], a[i + 2], a[i + 3]); i += 3; continue;
      }
      if (isOp(t, '(') && isId(a[i + 1]) && TYPES.has(a[i + 1].v)) {
        let k = i + 1; const names = [];
        while (isId(a[k]) && TYPES.has(a[k].v)) { names.push(a[k].v); k++; }
        if (isOp(a[k], ')') && a[k + 1] && (a[k + 1].t === 'id' || a[k + 1].t === 'num' || isOp(a[k + 1], '('))) {
          r.push({ t: 'cast', to: (names.includes('float') || names.includes('double')) ? 'float' : 'int', line: t.line });
          i = k; continue;
        }
      }
      if (t.t === 'id' && isOp(a[i + 1], '(') && !(r.length && isOp(r[r.length - 1], '.'))) {
        if (['int','long','short','word'].includes(t.v)) { r.push({ t: 'id', v: 'Math.trunc', line: t.line }); continue; }
        if (['float','double','byte','unsigned'].includes(t.v)) { r.push({ t: 'id', v: 'Number', line: t.line }); continue; }
        if (t.v === 'char') { r.push({ t: 'id', v: 'String.fromCharCode', line: t.line }); continue; }
      }
      r.push(t);
    }
    a = r;
    /* casts: wrap right-hand primary */
    for (let i = 0; i < a.length; i++) {
      if (a[i].t !== 'cast') continue;
      let j = i + 1;
      while (isOp(a[j], '-') || isOp(a[j], '+') || isOp(a[j], '!')) j++;
      let e;
      if (isOp(a[j], '(')) e = matchFwd(a, j);
      else { e = j; while (true) {
        if (isOp(a[e + 1], '(') || isOp(a[e + 1], '[')) { e = matchFwd(a, e + 1); continue; }
        if (isOp(a[e + 1], '.') && a[e + 2]) { e += 2; continue; }
        break; } }
      const inner = a.slice(i + 1, e + 1);
      const open = a[i].to === 'int' ? 'Math.trunc(' : '(';
      a.splice(i, e - i + 1, { t: 'raw', v: open, line: a[i].line }, ...inner, { t: 'raw', v: ')', line: a[i].line });
    }
    /* division (integer vs float) */
    for (let guard = 0; guard < 500; guard++) {
      let idx = -1;
      for (let i = 0; i < a.length; i++) if (isOp(a[i], '/')) { idx = i; break; }
      if (idx < 0) break;
      const ls = leftPrimaryStart(a, idx), re = rightPrimaryEnd(a, idx);
      const L = a.slice(ls, idx), Rr = a.slice(idx + 1, re + 1);
      const isF = [...L, ...Rr].some(t => (t.t === 'num' && t.f) || (t.t === 'id' && floatVars.has(t.v)) || t.t === 'cast' || (t.t === 'raw' && t.v === '(' ));
      const line = a[idx].line;
      a.splice(ls, re - ls + 1,
        { t: 'id', v: '__div', line, done: true }, { t: 'op', v: '(', line }, ...L, { t: 'op', v: ',', line }, ...Rr,
        { t: 'op', v: ',', line }, { t: 'num', v: isF ? '1' : '0', line }, { t: 'op', v: ')', line });
    }
    /* user function calls / delay */
    for (let i = a.length - 1; i >= 0; i--) {
      const t = a[i];
      if (t.t !== 'id' || !isOp(a[i + 1], '(')) continue;
      if (i > 0 && isOp(a[i - 1], '.')) continue;
      if (userFuncs.has(t.v)) {
        const c = matchFwd(a, i + 1);
        a.splice(c + 1, 0, { t: 'raw', v: ')', line: t.line });
        a.splice(i, 0, { t: 'raw', v: '(yield*', line: t.line });
      } else if (t.v === 'delay' || t.v === 'delayMicroseconds') {
        if (!gen) err("delay() can only be used inside a function", t.line);
        const c = matchFwd(a, i + 1);
        a.splice(c + 1, 0, { t: 'raw', v: ')', line: t.line });
        a[i] = { t: 'raw', v: '(yield ' + (t.v === 'delay' ? '__delay' : '__delayUs'), line: t.line };
      }
    }
    return a.map(t => {
      if (t.t === 'op') return t.v === '{' ? '[' : t.v === '}' ? ']' : t.v;
      return t.v;
    }).join(' ');
  }

  /* ----------------------------------------------------- declarations */
  function splitTop(arr, sep) {
    const parts = []; let cur = [], d = 0;
    for (const t of arr) {
      if (t.t === 'op') {
        if (t.v === '(' || t.v === '[' || t.v === '{') d++;
        else if (t.v === ')' || t.v === ']' || t.v === '}') d--;
        else if (t.v === sep && d === 0) { parts.push(cur); cur = []; continue; }
      }
      cur.push(t);
    }
    parts.push(cur);
    return parts;
  }
  function isDecl(arr) {
    let k = 0;
    while (arr[k] && ((arr[k].t === 'id' && TYPES.has(arr[k].v)) || (k > 0 && isOp(arr[k], '*')))) k++;
    return k > 0 && arr[k] && arr[k].t === 'id' && !isOp(arr[k + 1], '(') ? k : -1;
  }
  function decl(arr, k) {
    const typeNames = arr.slice(0, k).filter(t => t.t === 'id').map(t => t.v);
    const base = typeNames.filter(v => !QUALS.has(v)).pop() || typeNames[typeNames.length - 1];
    const defVal = CLASS_TYPES.has(base) ? 'new ' + base + '()' : base === 'String' ? '""' : (base === 'bool' || base === 'boolean') ? 'false' : '0';
    const parts = splitTop(arr.slice(k), ',').map(d => {
      if (!d.length || d[0].t !== 'id') err("expected unqualified-id", (d[0] || arr[0]).line);
      const name = d[0].v; declared.add(name);
      let i = 1, size = null;
      if (isOp(d[i], '[')) { const c = matchFwd(d, i); size = d.slice(i + 1, c); i = c + 1; }
      if (isOp(d[i], '=')) return name + ' = ' + ex(d.slice(i + 1));
      if (isOp(d[i], '(') && CLASS_TYPES.has(base)) return name + ' = new ' + base + '()';
      if (i < d.length) err("expected ';' before '" + d[i].v + "' token", d[i].line);
      if (size) return name + ' = new Array(' + (size.length ? ex(size) : 1) + ').fill(' + (base === 'String' ? '""' : '0') + ')';
      return name + ' = ' + defVal;
    });
    return 'let ' + parts.join(', ');
  }

  /* ------------------------------------------------------- statements */
  const LP = t => gen ? 'yield __L(' + t.line + '); ' : '';

  function grabSimple() { // collect tokens until ';'
    const start = p; let d = 0; const arr = [];
    for (; p < T.length; p++) {
      const t = T[p];
      if (t.t === 'pp') err("preprocessor line inside a function", t.line);
      if (t.t === 'op') {
        if (d === 0 && t.v === ';') { p++; return arr; }
        if (t.v === '(' || t.v === '[' || t.v === '{') d++;
        else if (t.v === ')' || t.v === ']' || t.v === '}') {
          if (d === 0) err("expected ';' before '" + t.v + "' token", (arr[arr.length - 1] || t).line);
          d--;
        }
      }
      if (d === 0 && arr.length) {
        const prev = arr[arr.length - 1];
        const endsOperand = prev.t === 'num' || prev.t === 'str' || isOp(prev, ')') || isOp(prev, ']') || isOp(prev, '++') || isOp(prev, '--') ||
          (prev.t === 'id' && !TYPES.has(prev.v) && !['return','new','case','else','do'].includes(prev.v));
        const startsOperand = t.t === 'num' || t.t === 'str' || (t.t === 'id' && !['else'].includes(t.v));
        if (endsOperand && startsOperand && t.line !== prev.line) err("expected ';' before '" + t.v + "'", prev.line);
        if (endsOperand && startsOperand && prev.t !== 'id' && t.t !== 'id') err("expected ';' before '" + t.v + "'", prev.line);
      }
      arr.push(t);
    }
    err("expected ';' at end of input", (arr[arr.length - 1] || T[T.length - 1]).line);
  }

  function parens() { // at '(' ; returns inner token array and moves p past ')'
    if (!isOp(T[p], '(')) err("expected '(' before '" + (T[p] ? T[p].v : 'end of input') + "'", (T[p] || T[p - 1]).line);
    const c = matchFwd(T, p);
    const inner = T.slice(p + 1, c); p = c + 1; return inner;
  }
  function innerStatements() { // either { ... } or a single statement; returns text without braces
    if (isOp(T[p], '{')) {
      p++; let s = '';
      while (p < T.length && !isOp(T[p], '}')) s += stmt() + ' ';
      if (p >= T.length) err("expected '}' at end of input", T[T.length - 1].line);
      p++; return s;
    }
    return stmt();
  }
  function stmt() {
    const t = T[p];
    if (!t) err("expected statement at end of input", (T[T.length - 1] || {}).line);
    if (t.t === 'op' && t.v === '{') return '{ ' + innerStatements() + '}';
    if (t.t === 'op' && t.v === ';') { p++; return ';'; }
    if (t.t === 'op' && t.v === '}') err("unexpected '}'", t.line);
    if (t.t === 'pp') err("preprocessor line inside a function", t.line);
    if (t.t === 'id') {
      switch (t.v) {
        case 'if': {
          p++; const c = parens();
          if (!c.length) err("expected expression before ')' token", t.line);
          let s = LP(t) + 'if (' + ex(c) + ') { ' + innerStatements() + '}';
          if (isId(T[p], 'else')) { p++; s += ' else { ' + innerStatements() + '}'; }
          return s;
        }
        case 'else': err("'else' without a previous 'if'", t.line); break;
        case 'while': {
          p++; const c = parens();
          if (isOp(T[p], ';')) { p++; return 'while (' + ex(c) + ') { ' + LP(t) + '}'; }
          return 'while (' + ex(c) + ') { ' + LP(t) + innerStatements() + '}';
        }
        case 'do': {
          p++; const body = innerStatements();
          if (!isId(T[p], 'while')) err("expected 'while' before '" + (T[p] ? T[p].v : 'end') + "'", t.line);
          p++; const c = parens(); if (isOp(T[p], ';')) p++;
          return 'do { ' + LP(t) + body + '} while (' + ex(c) + ');';
        }
        case 'for': {
          p++; const c = parens();
          const parts = splitTop(c, ';');
          if (parts.length !== 3) err("expected ';' in 'for' header", t.line);
          const init = parts[0].length ? (isDecl(parts[0]) > 0 ? decl(parts[0], isDecl(parts[0])) : ex(parts[0])) : '';
          return 'for (' + init + '; ' + (parts[1].length ? ex(parts[1]) : '') + '; ' + (parts[2].length ? ex(parts[2]) : '') + ') { ' + LP(t) + innerStatements() + '}';
        }
        case 'switch': {
          p++; const c = parens();
          if (!isOp(T[p], '{')) err("expected '{' after switch", t.line);
          p++; let s = 'switch (' + ex(c) + ') { ';
          while (p < T.length && !isOp(T[p], '}')) {
            if (isId(T[p], 'case')) {
              p++; const st = p; let d = 0;
              while (p < T.length && !(d === 0 && isOp(T[p], ':'))) { if (isOp(T[p], '(')) d++; if (isOp(T[p], ')')) d--; p++; }
              s += 'case ' + ex(T.slice(st, p), true) + ': '; p++;
            } else if (isId(T[p], 'default')) { p += 2; s += 'default: '; }
            else s += stmt() + ' ';
          }
          p++; return s + '}';
        }
        case 'return': {
          p++; const a = grabSimple();
          return LP(t) + 'return' + (a.length ? ' ' + ex(a) : '') + ';';
        }
        case 'break': case 'continue': {
          p++; if (isOp(T[p], ';')) p++; else err("expected ';' before '" + (T[p] ? T[p].v : 'end') + "'", t.line);
          return t.v + ';';
        }
      }
    }
    const arr = grabSimple();
    if (!arr.length) return ';';
    const k = isDecl(arr);
    if (k > 0) return LP(t) + decl(arr, k) + ';';
    return LP(t) + ex(arr) + ';';
  }

  /* ------------------------------------------------------- top level */
  const out = [];
  let hasSetup = false, hasLoop = false;
  while (p < T.length) {
    const t = T[p];
    if (t.t === 'pp') {
      p++;
      let m = /^#\s*define\s+([A-Za-z_]\w*)\s+(.*)$/.exec(t.v);
      if (m) { const vt = lex(m[2]); out.push('const ' + m[1] + ' = ' + (vt.length ? ex(vt) : '1') + ';'); continue; }
      m = /^#\s*define\s+([A-Za-z_]\w*)\s*$/.exec(t.v);
      if (m) { out.push('const ' + m[1] + ' = 1;'); continue; }
      if (/^#\s*include/.test(t.v)) {
        if (!/^#\s*include\s*[<"][^>"]+[>"]/.test(t.v)) err("#include expects \"FILENAME\" or <FILENAME>", t.line);
        continue;
      }
      continue;
    }
    // function definition?
    let k = p; while ((isId(T[k]) && TYPES.has(T[k].v)) || (k > p && isOp(T[k], '*'))) k++;
    if (k > p && isId(T[k]) && isOp(T[k + 1], '(')) {
      const name = T[k].v;
      const pc = matchFwd(T, k + 1);
      if (!isOp(T[pc + 1], '{')) err("expected '{' before '" + (T[pc + 1] ? T[pc + 1].v : 'end of input') + "' token", T[pc].line);
      const params = splitTop(T.slice(k + 2, pc), ',').filter(x => x.length).map(x => {
        const ids = x.filter(q => q.t === 'id' && !TYPES.has(q.v));
        const nm = ids.length ? ids[ids.length - 1].v : 'p_';
        declared.add(nm); return nm;
      });
      p = pc + 1; gen = true;
      const body = innerStatements();
      gen = false;
      if (name === 'setup') hasSetup = true; if (name === 'loop') hasLoop = true;
      out.push('function* ' + name + '(' + params.join(', ') + ') { ' + body + '}');
      continue;
    }
    // global declaration
    const arr = grabSimple();
    const kk = isDecl(arr);
    if (kk > 0) out.push(decl(arr, kk) + ';');
    else err("'" + arr[0].v + "' does not name a type", arr[0].line);
  }
  if (!hasSetup) throw new CompileError("undefined reference to `setup'", 1);
  if (!hasLoop) throw new CompileError("undefined reference to `loop'", 1);

  /* ---- library includes the sketch needs ---- */
  const usesIdent = n => T.some(t => t.t === 'id' && t.v === n);
  const needs = [['Servo', 'Servo.h', "'Servo' does not name a type"], ['WiFi', 'WiFi.h', "'WiFi' was not declared in this scope"], ['Cloud', 'SparkCloud.h', "'Cloud' was not declared in this scope"]];
  for (const [id, inc, msg] of needs) {
    if (usesIdent(id) && !includes.has(inc)) {
      const tk = T.find(t => t.t === 'id' && t.v === id);
      throw new CompileError(msg + "\n  (did you forget  #include <" + inc + ">  at the top?)", tk.line);
    }
  }
  /* ---- unknown names (typos!) ---- */
  const fnNames = new Set([...userFuncs]);
  for (let i = 0; i < T.length; i++) {
    const t = T[i];
    if (t.t !== 'id') continue;
    if (i > 0 && isOp(T[i - 1], '.')) continue;
    const v = t.v;
    if (KEYWORDS.has(v) || TYPES.has(v) || RT_SET.has(v) || declared.has(v) || defines.has(v) || ['int','float'].includes(v)) continue;
    if (T[i - 1] && isId(T[i - 1], 'case')) continue;
    throw new CompileError("'" + v + "' was not declared in this scope", t.line);
  }
  void fnNames;

  const body = out.join('\n');
  const code = '"use strict"; return (function(){\n' + body + '\nreturn { setup: setup, loop: loop };\n})();';
  const bytes = 450 + T.length * 7;
  return { code, tokens: T.length, bytes, ram: 9 + Math.min(60, T.filter(t => isId(t) && TYPES.has(t.v)).length * 2), body };
}

/* --------------------------------------------------------- the board */
class Sim {
  constructor(cfg) {
    this.cfg = Object.assign({ adcMax: 1023, vref: 5, board: 'uno', ledPin: 13 }, cfg || {});
    this.onSerial = null; this.onLine = null; this.onStop = null; this.onError = null; this.onEvent = null;
    this.inputs = {};      // pin -> function() returning {n: 0..1, d: 0/1, us: microseconds}
    this.reset();
  }
  reset() {
    this.stop(true);
    this.mode = {}; this.out = {}; this.isPwm = {}; this.toneF = {}; this.toneEnd = {}; this.servoA = {};
    this.vt = 0; this.line = 0; this.running = false;
    this.serialBuf = []; this.serialLog = '';
    this.stat = { high: {}, toggles: {}, pwm: {}, press: {}, serial: 0, tone: 0, servo: {}, wifi: 0, cloud: 0, text: '' };
    this.wifi = { state: 6, ssid: '' }; this.cloudOut = {}; this.cloudIn = {};
    this.gen = null; this.wakeAt = 0; this.prog = null; this.rng = Math.random;
    this.speed = 1;
  }
  get ledBuiltin() { return this.cfg.ledPin; }
  /* ---- pins ---- */
  pinNum(p) { if (typeof p === 'string') { if (/^A\d$/.test(p)) return 14 + +p[1]; return +p; } return p; }
  _setOut(pin, level, pwm) {
    pin = this.pinNum(pin);
    const prev = this.out[pin] || 0;
    this.out[pin] = level; this.isPwm[pin] = !!pwm;
    if (level > 0) this.stat.high[pin] = true;
    if ((prev > 0) !== (level > 0)) this.stat.toggles[pin] = (this.stat.toggles[pin] || 0) + 1;
    if (pwm) { const s = this.stat.pwm[pin] || (this.stat.pwm[pin] = new Set()); s.add(Math.round(level * 16)); }
  }
  readDigital(pin) {
    pin = this.pinNum(pin);
    const pv = this.inputs[pin];
    if (pv) { const v = pv(); if (v) { if (v.d !== undefined) return v.d ? 1 : 0; if (v.n !== undefined) return v.n > 0.5 ? 1 : 0; } }
    return this.mode[pin] === 'pullup' ? 1 : 0;
  }
  readAnalog(pin) {
    pin = this.pinNum(pin);
    const pv = this.inputs[pin];
    if (pv) { const v = pv(); if (v && v.n !== undefined) return Math.round(Math.max(0, Math.min(1, v.n)) * this.cfg.adcMax); }
    return 0;
  }
  /* ---- compile & run ---- */
  load(src) {
    const res = compile(src);
    const rt = this._runtime();
    const names = Object.keys(rt);
    let prog;
    try { prog = new Function(...names, res.code)(...names.map(k => rt[k])); }
    catch (e) { throw new CompileError('syntax error – check your ; ( ) { } and spelling', 0); }
    this.prog = prog; this.compiled = res;
    return res;
  }
  start() {
    this.vt = 0; this.wakeAt = 0; this.running = true; this.line = 0;
    const prog = this.prog, self = this;
    this.gen = (function* () {
      yield* prog.setup();
      for (;;) { yield* prog.loop(); yield 0; }
    })();
  }
  stop(silent) {
    const was = this.running; this.running = false; this.gen = null;
    if (!silent && was && this.onStop) this.onStop();
  }
  /* advance by real dt (ms). Called every animation frame */
  advance(dt) {
    if (!this.running) return;
    this.vt += Math.min(dt, 100) * this.speed;
    for (const k in this.toneEnd) if (this.toneEnd[k] && this.vt >= this.toneEnd[k]) { delete this.toneF[k]; this.toneEnd[k] = 0; }
    if (this.wifi.pending && this.vt >= this.wifi.pending) { this.wifi.pending = 0; this.wifi.state = this.wifi.willOk ? 3 : 4; this.stat.wifi = this.wifi.willOk ? 1 : 0; this.onEvent && this.onEvent('wifi', this.wifi.state); }
    if (this.vt < this.wakeAt) return;
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    let steps = 0;
    try {
      while (this.running && this.gen) {
        const r = this.gen.next();
        if (r.done) { this.stop(); return; }
        const v = r.value;
        if (v && typeof v === 'object' && v.d !== undefined) { this.wakeAt = this.vt + v.d; if (v.d > 0) return; }
        if (++steps % 256 === 0 && (typeof performance !== 'undefined' ? performance : Date).now() - t0 > 6) return;
        if (steps > 200000) return;
      }
    } catch (e) {
      this.running = false; this.gen = null;
      let msg = e && e.message || String(e);
      const m = /^(\w+) is not defined/.exec(msg);
      if (m) msg = "'" + m[1] + "' was not declared in this scope";
      if (this.onError) this.onError(msg, this.line);
    }
  }
  check(spec) {
    if (!spec) return false;
    const s = this.stat;
    return String(spec).split(',').every(c => {
      const [k, v] = c.trim().split(':');
      switch (k) {
        case 'high': return !!s.high[v];
        case 'toggle': return (s.toggles[v] || 0) >= 2;
        case 'pwm': return s.pwm[v] && s.pwm[v].size >= 4;
        case 'serial': return s.serial > 0;
        case 'text': return s.text.indexOf(v) >= 0;
        case 'tone': return s.tone > 0;
        case 'servo': return s.servo[v] && s.servo[v].size >= 2;
        case 'press': return (s.press[v] || 0) >= 1;
        case 'wifi': return s.wifi > 0;
        case 'cloud': return s.cloud > 0;
        case 'ran': return this.vt > 400;
        default: return false;
      }
    });
  }
  _serialPrint(v, f, nl) {
    let s;
    if (v instanceof Number && v.isChar) s = String.fromCharCode(+v);
    else if (typeof v === 'boolean') s = v ? '1' : '0';
    else if (typeof v === 'number') {
      if (Number.isInteger(v)) s = (f === 16 || f === 2 || f === 8) ? Math.round(v).toString(f).toUpperCase() : String(v);
      else s = isFinite(v) ? v.toFixed(typeof f === 'number' && f !== 16 && f !== 2 && f !== 8 ? f : 2) : 'nan';
    } else s = String(v === undefined ? '' : v);
    if (nl) s += '\n';
    this.stat.serial++; this.stat.text = (this.stat.text + s).slice(-600);
    if (this.onSerial) this.onSerial(s);
  }
  _runtime() {
    const sim = this, R = {};
    const LOWQ = 0, HIGHQ = 1;
    R.HIGH = 1; R.LOW = 0; R.INPUT = 'in'; R.OUTPUT = 'out'; R.INPUT_PULLUP = 'pullup';
    R.LED_BUILTIN = this.cfg.ledPin; R.PI = Math.PI; R.TWO_PI = Math.PI * 2; R.HALF_PI = Math.PI / 2;
    ['A0','A1','A2','A3','A4','A5','A6','A7'].forEach((n, i) => R[n] = 14 + i);
    R.DEC = 10; R.HEX = 16; R.BIN = 2; R.OCT = 8; R.NULL = 0;
    R.WL_CONNECTED = 3; R.WL_DISCONNECTED = 6; R.WL_NO_SSID_AVAIL = 1; R.WL_CONNECT_FAILED = 4;
    R.String = String; R.Math = Math;
    if (!String.prototype.toInt) String.prototype.toInt = function () { return parseInt(this, 10) || 0; };
    if (!String.prototype.toFloat) String.prototype.toFloat = function () { return parseFloat(this) || 0; };
    R.pinMode = (p, m) => { p = sim.pinNum(p); sim.mode[p] = m; if (m === 'out' && sim.out[p] === undefined) sim.out[p] = 0; };
    R.digitalWrite = (p, v) => { p = sim.pinNum(p); sim._setOut(p, v ? 1 : 0, false); };
    R.analogWrite = (p, v) => { p = sim.pinNum(p); v = Math.max(0, Math.min(255, Math.round(v))); sim._setOut(p, v / 255, true); };
    R.digitalRead = p => sim.readDigital(p);
    R.analogRead = p => sim.readAnalog(p);
    R.analogReadResolution = () => {};
    R.millis = () => Math.floor(sim.vt);
    R.micros = () => Math.floor(sim.vt * 1000);
    R.__L = n => { sim.line = n; };
    R.__ch = n => Object.assign(new Number(n), { isChar: true });
    R.__delay = ms => ({ d: Math.max(0, +ms || 0) });
    R.__delayUs = us => ({ d: Math.max(0, (+us || 0) / 1000) });
    R.__div = (a, b, f) => { if (b === 0) return f ? Infinity : 0; const q = a / b; return f ? q : Math.trunc(q); };
    R.delay = ms => ({ d: ms }); R.delayMicroseconds = us => ({ d: us / 1000 });
    R.noInterrupts = () => {}; R.interrupts = () => {}; R.digitalPinToInterrupt = p => p;
    R.F = x => x; R.isnan = x => isNaN(x);
    R.sizeof = x => Array.isArray(x) ? x.length : 1;
    R.map = (x, a, b, c, d) => Math.trunc((x - a) * (d - c) / (b - a) + c);
    R.constrain = (x, a, b) => Math.min(b, Math.max(a, x));
    R.min = Math.min; R.max = Math.max; R.abs = Math.abs; R.pow = Math.pow; R.sqrt = Math.sqrt; R.sq = x => x * x;
    R.sin = Math.sin; R.cos = Math.cos; R.tan = Math.tan; R.round = Math.round; R.floor = Math.floor; R.ceil = Math.ceil;
    R.random = (a, b) => { if (b === undefined) { b = a; a = 0; } return Math.floor(sim.rng() * (b - a)) + a; };
    R.randomSeed = () => {};
    R.bitRead = (x, n) => (x >> n) & 1; R.bitWrite = (x, n, b) => b ? (x | (1 << n)) : (x & ~(1 << n));
    R.lowByte = x => x & 255; R.highByte = x => (x >> 8) & 255;
    R.isDigit = c => /[0-9]/.test(c); R.isAlpha = c => /[A-Za-z]/.test(c); R.toInt = x => Number(x);
    R.tone = (p, f, d) => { p = sim.pinNum(p); sim.toneF[p] = f; sim.stat.tone++; sim.toneEnd[p] = d ? sim.vt + d : 0; };
    R.noTone = p => { p = sim.pinNum(p); delete sim.toneF[p]; sim.toneEnd[p] = 0; };
    R.pulseIn = (p) => { p = sim.pinNum(p); const pv = sim.inputs[p]; if (pv) { const v = pv(); if (v && v.us !== undefined) return Math.round(v.us); } return 0; };
    R.Serial = {
      begin() {}, end() {}, flush() {}, setTimeout() {},
      print: (v, f) => sim._serialPrint(v, f, false),
      println: (v, f) => sim._serialPrint(v === undefined ? '' : v, f, true),
      write: v => sim._serialPrint(typeof v === 'number' ? String.fromCharCode(v) : v, 0, false),
      available: () => sim.serialBuf.length,
      read: () => sim.serialBuf.length ? sim.serialBuf.shift().charCodeAt(0) : -1,
      parseInt: () => { let s = ''; while (sim.serialBuf.length && /[-0-9]/.test(sim.serialBuf[0])) s += sim.serialBuf.shift(); while (sim.serialBuf.length && /\s/.test(sim.serialBuf[0])) sim.serialBuf.shift(); return parseInt(s, 10) || 0; },
      readString: () => { const s = sim.serialBuf.join(''); sim.serialBuf.length = 0; return s; },
      readStringUntil: () => { const s = sim.serialBuf.join('').split('\n')[0]; sim.serialBuf.splice(0, s.length + 1); return s; },
    };
    R.Servo = class {
      constructor() { this.pin = null; this.a = 0; }
      attach(p) { this.pin = sim.pinNum(p); sim.mode[this.pin] = 'servo'; return 1; }
      detach() { if (this.pin !== null) delete sim.servoA[this.pin]; }
      write(a) { a = Math.max(0, Math.min(180, a)); this.a = a; if (this.pin !== null) { sim.servoA[this.pin] = a; (sim.stat.servo[this.pin] || (sim.stat.servo[this.pin] = new Set())).add(Math.round(a / 5)); } }
      writeMicroseconds(us) { this.write((us - 544) / (2400 - 544) * 180); }
      read() { return Math.round(this.a); }
      attached() { return this.pin !== null; }
    };
    R.WiFi = {
      begin(ssid, pass) {
        sim.wifi.ssid = ssid; sim.wifi.state = 6;
        const net = (sim.cfg.networks || { 'HomeWiFi': 'sparklab123' });
        sim.wifi.willOk = net[ssid] !== undefined && net[ssid] === pass;
        sim.wifi.reason = net[ssid] === undefined ? 'no network called "' + ssid + '" found' : (net[ssid] !== pass ? 'wrong password' : '');
        sim.wifi.pending = sim.vt + 2200; sim.onEvent && sim.onEvent('wifi', 0);
      },
      status: () => sim.wifi.state, mode() {}, disconnect() { sim.wifi.state = 6; },
      localIP: () => sim.wifi.state === 3 ? '192.168.1.42' : '0.0.0.0',
      RSSI: () => sim.wifi.state === 3 ? -52 : 0, SSID: () => sim.wifi.ssid,
    };
    R.Cloud = {
      begin() { },
      connected: () => sim.wifi.state === 3,
      send(k, v) { if (sim.wifi.state !== 3) return 0; sim.cloudOut[k] = v; sim.stat.cloud++; sim.onEvent && sim.onEvent('cloudSend', { k, v }); return 1; },
      get(k) { return sim.cloudIn[k] !== undefined ? sim.cloudIn[k] : 0; },
    };
    R.SparkCloud = R.Cloud;
    return R;
  }
}

root.SparkSim = { Sim, compile, lex, CompileError, RUNTIME_NAMES };
if (typeof module !== 'undefined') module.exports = root.SparkSim;
})(typeof window !== 'undefined' ? window : globalThis);
