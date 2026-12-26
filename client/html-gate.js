#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium — the gate for HTML that is built from strings (client v2.6.200; the security plan's item 3)
   ------------------------------------------------------------
   THE RULE. Whatever becomes HTML is made of four things: a string that stands in the script, a number, a value that went through an escaper
   (ESCAPERS below), or a piece that is made of these. A value that is none of them fails the gate, wherever it comes from: another player, the
   server, a saved file, a deck's text, KRCG's data, or a place this script cannot see into. It does not ask whether a value is dangerous.
   One slip of this kind has shipped (v2.6.162: a quote in another player's clan ended an attribute, and the rest of it ran in every other tab).

   HOW IT LOOKS. It reads the page's script with a small parser of its own (no dependency), finds every place where a string becomes HTML, an
   address, a style or code, and follows what is put there backwards: through + and `${}`, both arms of a ?:, variables and every assignment to
   them, tables of constants, lists and join(), the functions that build a piece and the arguments they get. A function that puts its own argument
   into HTML is such a place itself, wherever it is called: log(x) is one, so every line of the log is looked at where it is written. A property
   (p.name, pub.pool) is judged where it is put in, not where it was made: escape it there, or make it a number there.
   While it follows, it reads the HTML that comes out, so it knows where a value lands: an escaped value is fine as text and inside a quoted
   attribute, and is not enough in an unquoted one, at the beginning of an address (javascript:) or in a style. An inline handler (onclick="...")
   fails always: the page's policy is to forbid them. So does a page of somebody else that is opened without 'noopener': it could send ours elsewhere.

   WHAT TO DO WHEN IT FAILS. esc(x) for a word, (x|0) or +x for a number. If the value is right as it is, say why: a line in EXCUSED below (by
   function and expression, so it holds when the line moves), or a comment right before or after it in the page, saying html-ok: and the reason.
   When the gate cannot follow what is right (it says so), write it in a plainer way or excuse it: it prefers a false alarm to silence.

   WHAT IT DOES NOT SEE. It is no proof. A property that has a constant value under one name and a foreign one under another (const b=a; b.x=...)
   passes as the constant. An object from outside that is laid over an element (Object.assign(el, x)), and el[k]=... where k is worked out, are not
   found. A <style> element's text is not looked at, a <script>'s is. It takes .length for a number and what the browser itself has written out (reading .innerHTML) for clean. textContent, title, alt and the
   like are safe and not looked at, and so is an element's style, but for its background and its whole text. It looks at the page, not at the server.
   That the escapers escape is tried on the spot, with a list of nasty strings.

   Run:  node html-gate.js [client.html]      --list: every place it looks at      --control: slips planted in a copy, each must be found
   ============================================================ */
const fs = require('fs'), path = require('path');

/* ---------- what is allowed ---------- */
const ESCAPERS = {                                                     // name -> what comes out: 'word' = escaped text, fit for text and for a quoted attribute; 'html' = tags of ours around escaped text, fit for text alone
  escapeHtml: 'word', esc: 'word', sanRemote: 'html', logClean: 'html'
};
const REWORDS = {                                                      // a function of ours that gives back the HTML it was given with words of its text changed: what goes in is what is looked at
  youRead: 'it writes You, you, Your, your, Seat and its number, or a verb where a You stood, and no other character'
};
const EXCUSED = [                                                      // [function, expression, why]
  ['undoTo', 's.label', 'a line of our own log: log() keeps the line it was given, and what log() is given is looked at wherever it is called'],
  ['undoTo', 'x.html', 'the lines of the step that is taken back, as log() kept them: the same as s.label, one for each play'],
  ['useUnowe', 'o.html', 'the line that useOwe() has written, where it is looked at'],
  ['useUnaside', 'o', 'the line that useOpDo() has written of a vampire that goes to the uncontrolled region, where it is looked at'],
  ['stgArms', 'k.id', 'the number of the card a strike is made with, on a plain object: no picture\u2019s address'],
  ['stgTermSay', 'RULES.termSays(x, own)', 'the rules engine writes this line (elysium-rules.js), and what a card\u2019s text gives it is escaped right before'],
  ['helpStandalone', 'css', 'a block of this page itself (#helpCss): nothing writes to it'],
  ['helpStandalone', 'nav', 'a block of this page itself (#helpNavJs): nothing writes to it'],
  ['makeCard', 'this.src', 'the address this picture already has, with .jpg for .webp'],
  ['addRCard', 'fEl.src', 'the address this picture already has, with .jpg for .webp'],
  ['signIcon', '_sign.icon', 'this page\u2019s own icon (#favIcon), as it was when the page was loaded: nothing else writes to it'],
  ['signIcon', 'h', 'the same icon, with our own dot in it'],
  ['accHtml', 'I', 'accLines() writes these lines, and it escapes every name and card in them'],
  ['attrSet', 'k', 'it writes an attribute only when it changes; the few that call it name the attribute in our own words'],
  ['phList', 'a', 'the attributes of a piece of the phone\u2019s view: phChipItem(), phTile() and their like name them in our own words'],
  ['phList', 'p[1]', 'a piece of the phone\u2019s view: phModel() makes every number a number, and what builds the pieces escapes every word (a test sends HTML in every field of the server\u2019s messages through it)'],
  ['phPaint', 'V.mini', 'phView() escapes each of these lines'],
  ['phWire', 'i.src', 'the address this picture already has, with .jpg for .webp'],
  ['phBig', 'im.src', 'the address this picture already has, with .jpg for .webp']
];
const TAGS = /<\/?[bi]>|<b class="clog" data-(?:cid|name)="[^"<>]*"(?: data-from-seat="\d{1,2}")?>|<span class="(?:sysline|rwho)">|<span style="opacity:\.68">|<\/span>/gi;   // all that an 'html' escaper may let through

/* ---------- 1. the words of the script ---------- */
const KEYWORDS_BEFORE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'await', 'yield']);
const PUNCT = ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '**'];
const ID0 = /[A-Za-z_$\u0080-\uffff]/, ID1 = /[A-Za-z0-9_$\u0080-\uffff]/;
class Unreadable extends Error { constructor(msg, at){ super(msg); this.at = at; } }
function words(src){                                                   // -> { T: [{ t: id | num | str | tpl | re | p | eof, v, s, e, nl, m }], notes: comments that say html-ok }
  const T = [], notes = [], open = []; let i = 0, nl = false; const N = src.length, stop = (msg, at) => { throw new Unreadable(msg, at); };
  const push = (t, v, s, e, more) => { const k = Object.assign({ t, v, s, e, nl }, more); T.push(k); nl = false; return k; };
  const esc1 = j => {                                                  // the character after a backslash at j - 1 -> [text, next]
    const c = src[j]; if(c === 'u'){ if(src[j + 1] === '{'){ const z = src.indexOf('}', j); return [String.fromCodePoint(parseInt(src.slice(j + 2, z), 16)), z + 1]; } return [String.fromCharCode(parseInt(src.slice(j + 1, j + 5), 16)), j + 5]; }
    if(c === 'x') return [String.fromCharCode(parseInt(src.slice(j + 1, j + 3), 16)), j + 3]; if(c === '\r' && src[j + 1] === '\n') return ['', j + 2]; if(c === '\n' || c === '\u2028' || c === '\u2029') return ['', j + 1];
    const k = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' }[c]; return [k === undefined ? c : k, j + 1]; };
  const chunk = (j, s, head) => { let v = ''; for(;;){ if(j >= N) stop('a template that does not end', s); const c = src[j]; if(c === '`'){ push('tpl', v, s, j + 1, { tail: true, head }); return j + 1; } if(c === '$' && src[j + 1] === '{'){ push('tpl', v, s, j + 2, { tail: false, head }); open.push({ tpl: true }); return j + 2; } if(c === '\\'){ const [x, k] = esc1(j + 1); v += x; j = k; } else { v += c; j++; } } };
  const regexNow = () => { const p = T[T.length - 1]; if(!p) return true; if(p.t === 'id') return KEYWORDS_BEFORE_REGEX.has(p.v) && !(T[T.length - 2] && T[T.length - 2].v === '.'); if(p.t !== 'p') return p.t === 'tpl' ? !p.tail : false; if(p.v === ')') return !!p.ctl; if(p.v === '}') return !p.obj; return p.v !== ']' && p.v !== '++' && p.v !== '--'; };
  while(i < N){
    const c = src[i], d = src[i + 1];
    if(c === '\n' || c === '\u2028' || c === '\u2029'){ nl = true; i++; continue; } if(c === ' ' || c === '\t' || c === '\r' || c === '\u00a0' || c === '\ufeff' || c === '\f' || c === '\v'){ i++; continue; }
    if(c === '/' && d === '/'){ let e = src.indexOf('\n', i); if(e < 0) e = N; const x = src.slice(i, e); if(/html-ok:/.test(x)) notes.push({ s: i, e, x }); i = e; continue; }
    if(c === '/' && d === '*'){ const e = src.indexOf('*/', i + 2); if(e < 0) stop('a comment that does not end', i); const x = src.slice(i, e + 2); if(x.includes('\n')) nl = true; if(/html-ok:/.test(x)) notes.push({ s: i, e: e + 2, x }); i = e + 2; continue; }
    if(c === '"' || c === "'"){ let j = i + 1, v = ''; for(;;){ if(j >= N || src[j] === '\n') stop('a string that does not end', i); if(src[j] === c) break; if(src[j] === '\\'){ const [x, k] = esc1(j + 1); v += x; j = k; } else v += src[j++]; } push('str', v, i, j + 1); i = j + 1; continue; }
    if(c === '`'){ i = chunk(i + 1, i, true); continue; }
    if((c >= '0' && c <= '9') || (c === '.' && d >= '0' && d <= '9')){ const m = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*)?\.?\d*(?:[eE][+-]?\d+)?)n?/.exec(src.slice(i, i + 64)); push('num', m[0], i, i + m[0].length); i += m[0].length; continue; }
    if(ID0.test(c) || c === '\\' || (c === '#' && ID0.test(d))){ let j = i + 1; while(j < N && ID1.test(src[j])) j++; push('id', src.slice(i, j), i, j); i = j; continue; }
    if(c === '/' && regexNow()){ let j = i + 1, cls = false; for(;; j++){ if(j >= N || src[j] === '\n') stop('a regular expression that does not end', i); if(src[j] === '\\') j++; else if(src[j] === '[') cls = true; else if(src[j] === ']') cls = false; else if(src[j] === '/' && !cls) break; } let k = j + 1; while(k < N && ID1.test(src[k])) k++; push('re', src.slice(i + 1, j), i, k, { flags: src.slice(j + 1, k) }); i = k; continue; }
    let v = PUNCT.find(p => src.startsWith(p, i)) || c; if(v === '?.' && src[i + 2] >= '0' && src[i + 2] <= '9') v = '?'; if(v.length === 1 && !'{}()[];,<>+-*/%&|^!~?:=.@'.includes(v)) stop('an unknown character ' + JSON.stringify(v), i);
    if(v === '}' && open.length && open[open.length - 1].tpl){ open.pop(); i = chunk(i + 1, i); continue; }
    const p = T[T.length - 1], k = push('p', v, i, i + v.length); i += v.length;
    if(v === '(' || v === '[' || v === '{'){ const o = { k, at: T.length - 1, ctl: v === '(' && !!p && p.t === 'id' && /^(if|while|for|with)$/.test(p.v), obj: v === '{' && !!p && ((p.t === 'p' && !/^(\)|\}|;|\{|=>)$/.test(p.v)) || (p.t === 'id' && KEYWORDS_BEFORE_REGEX.has(p.v) && p.v !== 'do' && p.v !== 'else') || (p.t === 'tpl' && !p.tail)) }; open.push(o); }
    if(v === ')' || v === ']' || v === '}'){ const o = open.pop(); if(!o || o.tpl) stop('a bracket that nothing opened', k.s); o.k.m = T.length - 1; k.ctl = o.ctl; k.obj = o.obj; }
  }
  if(open.length) stop('a bracket that is not closed', open[open.length - 1].k ? open[open.length - 1].k.s : N); push('eof', '', N, N); return { T, notes };
}

/* ---------- 2. the sentences: a parser for the JavaScript this page is written in. What it cannot read it says, and the gate fails ---------- */
const BINARY = { '??': 1, '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '===': 6, '!==': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, instanceof: 7, in: 7, '<<': 8, '>>': 8, '>>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, '**': 11 };
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=']);
function sentences(T){
  let i = 0; const at = () => T[i], is = v => T[i].v === v && (T[i].t === 'p' || T[i].t === 'id'), eat = v => is(v) ? T[i++] : null, bad = what => { throw new Unreadable('expected ' + what + ', found ' + JSON.stringify(String(T[i].v).slice(0, 30)), T[i].s); }, need = v => eat(v) || bad(v);
  const mk = (type, s, o) => Object.assign({ type, s, e: T[i - 1] ? T[i - 1].e : s }, o), semi = () => { if(eat(';')) return; if(is('}') || at().t === 'eof' || at().nl) return; bad(';'); };
  const name = () => at().t === 'id' ? T[i++].v : bad('a name'), id = () => { const k = at(); return mk('Id', k.s, { name: name() }); };
  const fn = (s, o) => { const params = args1(); const body = block(); return mk('Fn', s, Object.assign({ params, body }, o)); };
  const args1 = () => { need('('); const L = []; while(!is(')')){ L.push(is('...') ? spread() : pattern()); if(!eat(',')) break; } need(')'); return L; };
  const spread = () => { const s = need('...').s, a = assign(); return mk('Spread', s, { a }); };
  const pattern = () => { const s = at().s, l = is('[') || is('{') ? primary() : id(); if(eat('=')){ const r = assign(); return mk('Asg', s, { op: '=', l, r }); } return l; };
  const block = () => { const s = need('{').s, L = []; while(!is('}')){ if(at().t === 'eof') bad('}'); L.push(statement()); } i++; return mk('Block', s, { L }); };
  const vars = (kind, noIn) => { const s = T[i - 1].s, L = []; do { const t = at().s, l = is('[') || is('{') ? primary() : id(), r = eat('=') ? assign(noIn) : null; L.push(mk('Dec', t, { l, r })); } while(eat(',')); return mk('Var', s, { kind, L }); };
  function statement(){
    const k = at(), s = k.s, nx = T[i + 1];
    if(k.t === 'p'){ if(k.v === '{') return block(); if(eat(';')) return mk('Empty', s); }
    if(k.t === 'id' && !(nx.v === ':' && nx.t === 'p')) switch(k.v){
      case 'let': if(!(nx.t === 'id' || nx.v === '[' || nx.v === '{')) break; /* falls through */
      case 'var': case 'const': { i++; const v = vars(k.v); semi(); return v; }
      case 'async': if(nx.v !== 'function' || nx.nl) break; i++; /* falls through */
      case 'function': { i++; eat('*'); const l = id(); return fn(s, { decl: l, name: l.name }); }
      case 'class': return classy();
      case 'if': { i++; need('('); const t = expr(); need(')'); const a = statement(), b = eat('else') ? statement() : null; return mk('If', s, { t, a, b }); }
      case 'while': { i++; need('('); const t = expr(); need(')'); const a = statement(); return mk('While', s, { t, a }); }
      case 'do': { i++; const a = statement(); need('while'); need('('); const t = expr(); need(')'); eat(';'); return mk('While', s, { t, a }); }
      case 'for': { i++; eat('await'); need('('); let init = null; if(is('var') || is('let') || is('const')){ const kind = T[i++].v; init = vars(kind, true); } else if(!is(';')) init = expr(true);
        if(is('of') || is('in')){ const of = T[i++].v === 'of', r = of ? assign() : expr(); need(')'); const a = statement(); return mk('Each', s, { l: init, r, of, a }); }
        need(';'); const t = is(';') ? null : expr(); need(';'); const u = is(')') ? null : expr(); need(')'); const a = statement(); return mk('For', s, { init, t, u, a }); }
      case 'return': case 'throw': { i++; const a = is(';') || is('}') || at().t === 'eof' || at().nl ? null : expr(); semi(); return mk(k.v === 'return' ? 'Return' : 'Throw', s, { a }); }
      case 'break': case 'continue': { i++; if(at().t === 'id' && !at().nl) i++; semi(); return mk('Jump', s); }
      case 'switch': { i++; need('('); const t = expr(); need(')'); need('{'); const L = []; while(!eat('}')){ if(eat('default')); else { need('case'); L.push(expr()); } need(':'); while(!is('case') && !is('default') && !is('}')) L.push(statement()); } return mk('Switch', s, { t, L }); }
      case 'try': { i++; const a = block(); let p = null, c = null, f = null; if(eat('catch')){ if(eat('(')){ p = pattern(); need(')'); } c = block(); } if(eat('finally')) f = block(); return mk('Try', s, { a, p, c, f }); }
      case 'debugger': i++; semi(); return mk('Empty', s);
    }
    if(k.t === 'id' && nx.v === ':' && nx.t === 'p'){ i += 2; const a = statement(); return mk('Label', s, { a }); }
    const a = expr(); semi(); return mk('Exp', s, { a });
  }
  const expr = noIn => { const s = at().s, a = assign(noIn); if(!is(',')) return a; const L = [a]; while(eat(',')) L.push(assign(noIn)); return mk('Seq', s, { L }); };
  const arrowBody = noIn => is('{') ? block() : assign(noIn);
  function assign(noIn){
    const k = at(), s = k.s, nx = T[i + 1];
    if(k.t === 'id' && nx.v === '=>' && nx.t === 'p' && !nx.nl){ const p = id(); i++; const body = arrowBody(noIn); return mk('Fn', s, { params: [p], body, arrow: true }); }
    if(k.v === 'async' && k.t === 'id' && !nx.nl){ if(nx.t === 'id' && nx.v !== 'function' && T[i + 2].v === '=>'){ i++; const p = id(); i++; const body = arrowBody(noIn); return mk('Fn', s, { params: [p], body, arrow: true }); } if(nx.v === '(' && nx.t === 'p' && T[nx.m + 1].v === '=>'){ i++; const params = args1(); need('=>'); const body = arrowBody(noIn); return mk('Fn', s, { params, body, arrow: true }); } }
    if(k.v === '(' && k.t === 'p' && T[k.m + 1].v === '=>' && T[k.m + 1].t === 'p'){ const params = args1(); need('=>'); const body = arrowBody(noIn); return mk('Fn', s, { params, body, arrow: true }); }
    if(k.v === 'yield' && k.t === 'id'){ i++; eat('*'); const a = is(')') || is(']') || is('}') || is(',') || is(';') || at().nl ? null : assign(noIn); return mk('Await', s, { a }); }
    const l = cond(noIn); if(at().t === 'p' && ASSIGN.has(at().v)){ const op = T[i++].v, r = assign(noIn); return mk('Asg', s, { op, l, r }); } return l;
  }
  const cond = noIn => { const s = at().s, t = binary(0, noIn); if(!eat('?')) return t; const a = assign(); need(':'); const b = assign(noIn); return mk('Cond', s, { t, a, b }); };
  function binary(min, noIn){ const s = at().s; let a = unary(); for(;;){ const k = at(), p = k.t === 'p' || (k.t === 'id' && (k.v === 'in' || k.v === 'instanceof')) ? BINARY[k.v] : 0; if(!p || !own(BINARY, k.v) || p <= min || (noIn && k.v === 'in')) return a; i++; const b = binary(k.v === '**' ? p - 1 : p, noIn); a = mk(k.v === '&&' || k.v === '||' || k.v === '??' ? 'Log' : 'Bin', s, { op: k.v, a, b }); } }
  function unary(){
    const k = at(), s = k.s; if((k.t === 'p' && /^(!|~|\+|-)$/.test(k.v)) || (k.t === 'id' && /^(typeof|void|delete)$/.test(k.v))){ i++; const a = unary(); return mk('Un', s, { op: k.v, a }); }
    if(k.t === 'p' && (k.v === '++' || k.v === '--')){ i++; const a = unary(); return mk('Up', s, { a }); } if(k.t === 'id' && k.v === 'await'){ i++; const a = unary(); return mk('Await', s, { a }); }
    const a = tail(primary(), s, false); if(at().t === 'p' && (is('++') || is('--')) && !at().nl){ i++; return mk('Up', s, { a }); } return a;
  }
  const given = () => { need('('); const L = []; while(!is(')')){ L.push(is('...') ? spread() : assign()); if(!eat(',')) break; } need(')'); return L; };
  function tail(a, s, noCall){ for(;;){ const k = at(); if(k.t === 'tpl' && k.head){ const q = template(); a = mk('Tagged', s, { f: a, q }); continue; } if(k.t !== 'p') return a;
    if(k.v === '.'){ i++; const p = name(); a = mk('Mem', s, { o: a, p }); } else if(k.v === '?.'){ i++; if(is('(')){ const L = given(); a = mk('Call', s, { f: a, L }); } else if(eat('[')){ const x = expr(); need(']'); a = mk('Mem', s, { o: a, x }); } else { const p = name(); a = mk('Mem', s, { o: a, p }); } }
    else if(k.v === '['){ i++; const x = expr(); need(']'); a = mk('Mem', s, { o: a, x }); } else if(k.v === '(' && !noCall){ const L = given(); a = mk('Call', s, { f: a, L }); } else return a; } }
  const template = () => { const s = at().s, Q = [], L = []; for(;;){ const k = T[i++]; Q.push(k.v); if(k.tail) break; L.push(expr()); if(at().t !== 'tpl') bad('the rest of the template'); } return mk('Tpl', s, { Q, L }); };
  function primary(){
    const k = at(), s = k.s;
    if(k.t === 'str'){ i++; return mk('Str', s, { v: k.v }); } if(k.t === 'num'){ i++; return mk('Num', s, { v: k.v }); } if(k.t === 're'){ i++; return mk('Re', s, { v: k.v, flags: k.flags }); } if(k.t === 'tpl') return template();
    if(k.t === 'p'){ if(eat('(')){ const a = expr(); need(')'); return a; } if(eat('[')){ const L = []; while(!is(']')){ if(eat(',')){ L.push(null); continue; } L.push(is('...') ? spread() : assign()); if(!eat(',')) break; } need(']'); return mk('Arr', s, { L }); } if(k.v === '{') return objecty(); bad('a value'); }
    if(k.t !== 'id') bad('a value');
    switch(k.v){ case 'function': { i++; eat('*'); const l = is('(') ? null : id(); return fn(s, { self: l, name: l && l.name }); } case 'async': if(T[i + 1].v === 'function' && !T[i + 1].nl){ i += 2; eat('*'); const l = is('(') ? null : id(); return fn(s, { self: l, name: l && l.name }); } break;
      case 'class': return classy(); case 'this': case 'super': i++; return mk('This', s); case 'null': case 'true': case 'false': i++; return mk('Num', s, { v: k.v });
      case 'new': { i++; if(eat('.')){ name(); return mk('This', s); } const t = at().s, f = tail(primary(), t, true), L = is('(') ? given() : []; return mk('New', s, { f, L }); } }
    return id();
  }
  const key = () => { const k = at(); if(k.t === 'str' || k.t === 'num'){ i++; return { key: String(k.v) }; } if(eat('[')){ const x = assign(); need(']'); return { x }; } return { key: name() }; };
  function member(cls){                                                // one entry of an object or a class
    const s = at().s; if(is('...')) return spread(); if(cls && eat(';')) return null; if(cls && is('static') && T[i + 1].v !== '(' && T[i + 1].v !== '='){ i++; if(is('{')) return block(); }
    let get = false; if((is('get') || is('set') || is('async')) && at().t === 'id' && !/^(,|:|\(|\}|=|;)$/.test(T[i + 1].v)){ get = T[i].v === 'get'; i++; } eat('*');
    const kk = at(), K = key(); if(is('(')){ const v = fn(s, { name: K.key, method: true }); return mk('Prop', s, Object.assign(K, { v, get })); }
    if(cls){ const v = eat('=') ? assign() : null; semi(); return mk('Prop', s, Object.assign(K, { v })); } if(eat(':')){ const v = assign(); return mk('Prop', s, Object.assign(K, { v })); }
    let v = mk('Id', kk.s, { name: K.key }); if(eat('=')){ const r = assign(); v = mk('Asg', kk.s, { op: '=', l: v, r }); } return mk('Prop', s, Object.assign(K, { v, short: true }));
  }
  const objecty = () => { const s = need('{').s, L = []; while(!is('}')){ L.push(member(false)); if(!eat(',')) break; } need('}'); return mk('Obj', s, { L }); };
  const classy = () => { const s = need('class').s, l = is('{') || is('extends') ? null : id(), up = eat('extends') ? tail(primary(), at().s, false) : null; need('{'); const L = []; while(!eat('}')){ const m = member(true); if(m) L.push(m); } return mk('Class', s, { l, sup: up, L }); };
  const L = []; while(at().t !== 'eof') L.push(statement()); return mk('Program', 0, { L });
}
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const SKIP = new Set(['type', 's', 'e', 'up', 'to', 'scope', 'name', 'n']);
function kids(n, f){ for(const k of Object.keys(n)){ if(SKIP.has(k)) continue; const v = n[k]; if(Array.isArray(v)){ for(const x of v) if(x && x.type) f(x, k); } else if(v && v.type) f(v, k); } }

/* ---------- 3. who is who: every name to its declaration, every declaration to all that is ever put into it ---------- */
function names(root){
  const refs = [], calls = []; let n = 0;
  const scope = (up, fn) => ({ up, fn, M: new Map() }), put = (S, name, kind, node, more) => { let b = S.M.get(name); if(!b || kind === 'param'){ b = { name, kind, node, W: [], P: [], refs: [], fn: S.fn }; S.M.set(name, b); } return Object.assign(b, more); };
  const pat = (p, each, path) => { path = path || []; if(!p) return; if(p.type === 'Id') return each(p, path, null); if(p.type === 'Asg'){ if(p.l.type === 'Id') return each(p.l, path, p.r); return pat(p.l, each, path); } if(p.type === 'Spread') return pat(p.a, each, path.concat('...')); if(p.type === 'Arr') return p.L.forEach((x, k) => pat(x, each, path.concat(x && x.type === 'Spread' ? [] : [String(k)]))); if(p.type === 'Obj') return p.L.forEach(q => q.type === 'Spread' ? pat(q.a, each, path.concat('...')) : pat(q.v, each, path.concat(q.x ? '*' : q.key))); if(p.type === 'Mem') return each(p, path, null); };
  const varsIn = (node, f) => kids(node, (x) => { if(x.type === 'Fn' || x.type === 'Class') return; if(x.type === 'Var' && x.kind === 'var') x.L.forEach(d => pat(d.l, f)); varsIn(x, f); });
  const declare = (S, L) => { for(const x of L) if(x) { if(x.type === 'Fn' && x.decl) put(S, x.name, 'function', x, { value: x }); if(x.type === 'Class' && x.l) put(S, x.l.name, 'class', x); if(x.type === 'Var' && x.kind !== 'var') x.L.forEach(d => pat(d.l, p => { if(p.type === 'Id') put(S, p.name, x.kind, p); })); } };
  const bind = (id, S) => { for(let q = S; q; q = q.up){ const b = q.M.get(id.name); if(b){ id.to = b; b.refs.push(id); return b; } } id.to = null; return null; };
  const write = (l, S, w) => pat(l, (p, path, dflt) => { if(p.type === 'Id'){ const b = bind(p, S); if(b) b.W.push(Object.assign({ path }, w)); if(b && dflt) b.W.push({ x: dflt, path: [], op: '=' }); } else { walk(p, S, p.up || null); if(!path.length) member(p, w); } });
  const chain = m => { const L = []; let o = m; while(o.type === 'Mem'){ L.unshift(o.x ? (o.x.type === 'Str' ? o.x.v : o.x.type === 'Num' ? o.x.v : '*') : o.p); o = o.o; } return o.type === 'Id' ? { b: o.to, L } : null; };
  const member = (m, w) => { const c = chain(m); if(c && c.b) c.b.P.push(Object.assign({ at: c.L }, w)); };
  function walk(x, S, up){
    if(!x) return; x.up = up; x.n = ++n;
    switch(x.type){
      case 'Program': { const q = scope(null, null); varsIn(x, p => put(q, p.name, 'var', p)); declare(q, x.L); x.scope = q; x.L.forEach(y => walk(y, q, x)); return; }
      case 'Fn': { const q = scope(S, x); if(x.self) put(q, x.self.name, 'function', x, { value: x }); x.params.forEach((p, k) => pat(p.type === 'Spread' ? p.a : p, (z, path, dflt) => { if(z.type === 'Id'){ put(q, z.name, 'param', z, { of: x, k, path, dflt, rest: p.type === 'Spread' }); } })); x.scope = q;
        x.params.forEach(p => { p.up = x; pat(p.type === 'Spread' ? p.a : p, (z, path, dflt) => { z.up = x; if(dflt) walk(dflt, q, x); }); });
        if(x.body.type === 'Block'){ varsIn(x.body, p => { if(!q.M.has(p.name)) put(q, p.name, 'var', p); }); declare(q, x.body.L); x.body.up = x; x.body.scope = q; x.body.n = ++n; x.body.L.forEach(y => walk(y, q, x.body)); } else walk(x.body, q, x); return; }
      case 'Block': { const q = scope(S, S.fn); declare(q, x.L); x.L.forEach(y => walk(y, q, x)); return; }
      case 'Switch': { const q = scope(S, S.fn); declare(q, x.L); walk(x.t, S, x); x.L.forEach(y => walk(y, q, x)); return; }
      case 'For': { const q = scope(S, S.fn); if(x.init) declare(q, [x.init]); walk(x.init, q, x); walk(x.t, q, x); walk(x.u, q, x); walk(x.a, q, x); return; }
      case 'Each': { const q = scope(S, S.fn); walk(x.r, S, x); if(x.l.type === 'Var'){ declare(q, [x.l]); x.l.up = x; const l = x.l.L[0].l; mark(l, x); write(l, q, { x: x.r, of: x.of, each: true, op: '=' }); } else write(x.l, S, { x: x.r, of: x.of, each: true, op: '=' }); walk(x.a, q, x); return; }
      case 'Try': { walk(x.a, S, x); if(x.c){ const q = scope(S, S.fn); pat(x.p, p => { if(p.type === 'Id') put(q, p.name, 'catch', p); }); walk(x.c, q, x); } walk(x.f, S, x); return; }
      case 'Var': x.L.forEach(d => { d.up = x; mark(d.l, d); if(d.r) walk(d.r, S, d); write(d.l, S, { x: d.r, op: '=' }); }); return;
      case 'Class': if(x.sup) walk(x.sup, S, x); x.L.forEach(y => { y.up = x; if(y.v) walk(y.v, S, y); else if(y.type === 'Block') walk(y, S, x); }); return;
      case 'Asg': walk(x.r, S, x); if(x.l.type === 'Id'){ x.l.up = x; const b = bind(x.l, S); if(b) b.W.push({ x: x.r, path: [], op: x.op, n: x }); } else if(x.l.type === 'Mem'){ walk(x.l, S, x); member(x.l, { x: x.r, path: [], op: x.op }); } else { mark(x.l, x); write(x.l, S, { x: x.r, op: '=' }); } return;
      case 'Id': bind(x, S); refs.push(x); return;
      case 'Obj': x.L.forEach(p => { p.up = x; if(p.x) walk(p.x, S, p); if(p.type === 'Spread') walk(p.a, S, p); else walk(p.v, S, p); }); return;
      case 'Call': kids(x, y => walk(y, S, x)); calls.push(x); if(x.f.type === 'Mem' && !x.f.x && /^(push|unshift|splice|add|set|assign)$/.test(x.f.p)){ const m = x.f.p, c = chain(x.f), L = x.L; if(m === 'assign' && x.f.o.type === 'Id' && x.f.o.name === 'Object' && L[0]){ const d = L[0].type === 'Id' ? { b: L[0].to, L: [] } : L[0].type === 'Mem' ? chain(L[0]) : null; if(d && d.b) L.slice(1).forEach(y => d.b.P.push({ at: d.L, x: y, path: [], op: '=' })); }
          else if(c && c.b) (m === 'splice' ? L.slice(2) : m === 'set' ? L.slice(1, 2) : L).forEach(y => c.b.P.push({ at: c.L.slice(0, -1).concat(y.type === 'Spread' ? [] : ['*']), x: y.type === 'Spread' ? y.a : y, path: [], op: '=' })); } return;
      default: kids(x, y => walk(y, S, x));
    }
  }
  const mark = (p, up) => { if(!p) return; p.up = up; kids(p, y => mark(y, p)); };
  walk(root, null, null); return { refs, calls };
}

/* ---------- 4. where in the HTML a value stands ---------- */
const URLS = /^(href|src|action|formaction|poster|background|xlink:href|data)$/, SAFE_URL = /^(https?:\/\/|[^:\/?#]*[\/?#]|data:image\/|blob:)/;
const after = tag => /^(script|style)$/i.test(tag) ? 'code' : 'text';
function read(st, text){                                               // one state and a constant piece of HTML -> the state after it
  for(const c of text){
    const k = st.split(':'); switch(k[0]){
      case 'url': if(k[1] !== '!'){ const h = k[1] + c; st = 'url:' + (SAFE_URL.test(h.replace(/\u0001/g, ':')) ? '!' : h.replace(/:/g, '\u0001').slice(0, 14)); } break;
      case 'text': if(c === '<') st = 'lt'; break;
      case 'lt': st = c === '!' ? 'note' : c === '/' ? 'end' : /[a-z]/i.test(c) ? 'tn:' + c.toLowerCase() : 'text'; break;
      case 'note': case 'end': if(c === '>') st = 'text'; break;
      case 'code': if(c === '<') st = 'lt'; break;
      case 'tn': st = /[\s/]/.test(c) ? 'tag:' + k[1] : c === '>' ? after(k[1]) : st + c.toLowerCase(); break;
      case 'tag': st = /[\s/]/.test(c) ? st : c === '>' ? after(k[1]) : 'an:' + k[1] + ':' + c.toLowerCase(); break;
      case 'an': st = c === '=' ? 'eq:' + k.slice(1).join(':') : /\s/.test(c) ? 'tag:' + k[1] : c === '>' ? after(k[1]) : st + c.toLowerCase(); break;
      case 'eq': st = c === '"' ? 'dq:' + k.slice(1).join(':') + ':' : c === "'" ? 'sq:' + k.slice(1).join(':') + ':' : /\s/.test(c) ? st : c === '>' ? after(k[1]) : 'uq:' + k.slice(1).join(':'); break;
      case 'dq': case 'sq': if(c === (k[0] === 'dq' ? '"' : "'")){ st = 'tag:' + k[1]; break; } { const a = attr(st); if(URLS.test(a.name) && a.has !== '!'){ const h = a.has + c; st = a.head + (SAFE_URL.test(h.replace(/\u0001/g, ':')) ? '!' : h.replace(/:/g, '\u0001').slice(0, 14)); } else if(!a.has) st += '!'; } break;
      case 'uq': st = /\s/.test(c) ? 'tag:' + k[1] : c === '>' ? after(k[1]) : st; break;
    } }
  return st;
}
function attr(st){ const m = /^(dq|sq):([^:]*):(.*):([^:]*)$/.exec(st); return m ? { name: m[3], has: m[4], head: m[1] + ':' + m[2] + ':' + m[3] + ':' } : { name: '', has: '!', head: st }; }   // has: what the value begins with, '!' once its beginning is safe
function fits(kind, st){                                               // may a value of this kind stand here? -> '' or why not
  const k = st.split(':')[0]; if(k === 'plain' || st === 'url:!') return ''; if(k === 'url' && kind !== 'num') return 'at the beginning of an address, where it could be javascript:'; if(kind === 'num') return k === 'code' ? 'inside a <script> or <style>' : '';
  if(k === 'text') return ''; if(k === 'code') return 'inside a <script> or <style>'; if(k === 'dq' || k === 'sq'){ if(kind === 'html') return 'tags inside an attribute'; const a = attr(st); if(/^on/.test(a.name)) return 'an inline handler'; if(a.name === 'style') return 'in a style, where escaping does not help'; if(URLS.test(a.name) && a.has !== '!') return 'at the beginning of an address (' + a.name + '), where it could be javascript:'; return ''; }
  if(k === 'uq' || k === 'eq') return 'in an attribute without quotes'; return 'inside a tag, outside every quoted value';
}

/* ---------- 5. following a value back ---------- */
const NUMBERS = new Set(['Number', 'parseInt', 'parseFloat', 'Boolean', 'isNaN', 'isFinite']), NUM_METHODS = new Set(['indexOf', 'lastIndexOf', 'charCodeAt', 'codePointAt', 'getTime', 'localeCompare', 'test', 'includes', 'startsWith', 'endsWith', 'some', 'every', 'has', 'findIndex', 'toFixed', 'toPrecision', 'getHours', 'getMinutes', 'getSeconds', 'getFullYear', 'now', 'contains', 'toLocaleTimeString', 'toLocaleDateString', 'toISOString', 'search']);
const SAME_LIST = new Set(['filter', 'slice', 'sort', 'reverse', 'concat', 'splice', 'flat']), ONE_OF = new Set(['find', 'pop', 'shift', 'at']), SAME_TEXT = new Set(['trim', 'toUpperCase', 'toLowerCase', 'slice', 'substring', 'substr', 'normalize', 'charAt', 'toString', 'trimEnd', 'trimStart', 'split']), WALKS = new Set(['map', 'forEach', 'filter', 'some', 'every', 'find', 'findIndex', 'flatMap', 'sort', 'reduce']);
const OUR_ADDRESS = new Set(['URL.createObjectURL']);
function follow(src, root, notes){
  const line = at => { let lo = 0, hi = lines.length; while(lo < hi){ const m = (lo + hi) >> 1; if(lines[m] <= at) lo = m + 1; else hi = m; } return lo; }, lines = [0]; for(let i = src.indexOf('\n'); i >= 0; i = src.indexOf('\n', i + 1)) lines.push(i + 1);
  const text = n => src.slice(n.s, n.e).replace(/\s+/g, ' '), rets = new Map(), sums = new Map(), builtin = (n, name) => n.type === 'Id' && !n.to && n.name === name, dotted = n => n.type === 'Id' ? n.name : n.type === 'Mem' && !n.x ? dotted(n.o) + '.' + n.p : '?';
  const returns = f => { let L = rets.get(f); if(L) return L; rets.set(f, L = []); if(f.body.type !== 'Block') L.push(f.body); else (function go(n){ kids(n, x => { if(x.type === 'Fn' || x.type === 'Class') return; if(x.type === 'Return'){ if(x.a) L.push(x.a); } go(x); }); })(f.body); return L; };
  const fnOf = n => n.type === 'Fn' ? n : n.type === 'Id' && n.to ? (n.to.value && !n.to.W.length ? n.to.value : n.to.W.length === 1 && n.to.W[0].x && n.to.W[0].x.type === 'Fn' && !n.to.W[0].path.length && !n.to.W[0].each ? n.to.W[0].x : null) : null;
  const union = LL => [].concat(...LL), RAW = (n, why) => [{ k: 'raw', n, why, org: n }], NUM = [{ k: 'num' }];

  const trusted = id => !!id && id.type === 'Id' && own(ESCAPERS, id.name) && !!id.to && id.to.kind === 'function' && !id.to.W.length && id.to.fn === null;   // the page's own function of that name, not a local one that is only called so

  const rewords = id => !!id && id.type === 'Id' && own(REWORDS, id.name) && !!id.to && id.to.kind === 'function' && !id.to.W.length && id.to.fn === null;

  /* what an expression stands for, and what stands at a path inside it ('*' = any entry) -> [{ k: 'node' | 'num' | 'param' | 'sum' | 'dom' | 'raw' }] */
  let deep = 0;
  function find(n, P, seen){ if(deep > 120 || P.length > 8 || seen.size > 1500) return RAW(n, 'too long to follow');   // the longest way on the page today: some 430 steps
    deep++; try{ return look(n, P, seen); } finally{ deep--; } }
  function look(n, P, seen){
    const key = n.n + '|' + P.join('\u0001'); if(seen.has(key)) return []; seen.add(key);
    switch(n.type){
      case 'Id': return n.to ? inside(n.to, P, n, seen) : /^(undefined|NaN|Infinity)$/.test(n.name) ? NUM : RAW(n, 'a name from outside the script');
      case 'Obj': { if(!P.length) return [{ k: 'node', n }]; const R = []; for(const p of n.L){ if(p.type === 'Spread') R.push(find(p.a, P, seen)); else if(p.x || P[0] === '*' || p.key === P[0]) R.push(p.get ? union(returns(p.v).map(x => find(x, P.slice(1), seen))) : find(p.v, P.slice(1), seen)); } return union(R); }
      case 'Arr': { if(!P.length) return [{ k: 'node', n }]; const k = /^\d+$/.test(P[0]) && !n.L.slice(0, +P[0] + 1).some(x => x && x.type === 'Spread') ? [n.L[+P[0]]] : n.L; return union(k.filter(Boolean).map(x => x.type === 'Spread' ? find(x.a, P, seen) : find(x, P.slice(1), seen))); }
      case 'Cond': return find(n.a, P, seen).concat(find(n.b, P, seen));
      case 'Log': return n.op === '&&' ? find(n.b, P, seen) : find(n.a, P, seen).concat(find(n.b, P, seen));
      case 'Seq': return find(n.L[n.L.length - 1], P, seen); case 'Await': return n.a ? find(n.a, P, seen) : [];
      case 'Asg': return n.op === '=' ? find(n.r, P, seen) : [{ k: 'node', n }];
      case 'Mem': { const p = n.x ? (n.x.type === 'Str' ? n.x.v : n.x.type === 'Num' ? n.x.v : '*') : n.p; if(p === 'length') return NUM; if(!P.length && (p === 'innerHTML' || p === 'outerHTML')) return [{ k: 'dom', n }]; if(builtin(n.o, 'Math')) return NUM; return find(n.o, [p].concat(P), seen).map(v => v.k === 'raw' && v.n !== n && !P.length ? { k: 'raw', n, why: DATA, org: v.org } : v); }
      case 'Call': return called(n, P, seen);
      case 'Str': case 'Num': case 'Tpl': case 'Bin': case 'Un': case 'Up': case 'Re': return [{ k: 'node', n }];
      case 'Fn': return P.length ? RAW(n, 'a property of a function') : [{ k: 'node', n }];
      case 'New': if(P.length && n.f.type === 'Id' && !n.f.to && /^(Weak)?(Map|Set)$|^Array$/.test(n.f.name)){ const a = n.L[0], w = n.f.name; if(!a || (w === 'Array' && a.type === 'Num')) return []; return find(a, w.endsWith('Map') ? ['*', '1'].concat(P.slice(1)) : P, seen); } return RAW(n, 'made with new');
      default: return RAW(n, 'this');
    }
  }
  function matches(at, P){ for(let i = 0; i < at.length; i++) if(at[i] !== P[i] && at[i] !== '*' && P[i] !== '*') return false; return at.length <= P.length; }
  function inside(b, P, n, seen){
    if(b.kind === 'function' && !b.W.length) return P.length ? union(b.P.filter(w => matches(w.at, P)).map(w => find(w.x, P.slice(w.at.length), seen))) : [{ k: 'node', n: b.value }];
    if(b.kind === 'catch') return RAW(n, 'what an error says'); if(b.kind === 'class') return RAW(n, 'a class');
    const over = b.kind === 'param' ? b.W.filter(w => w.op === '=' && w.n && w.n.up.type === 'Exp' && w.n.up.up === b.of.body && n.s > w.n.e).pop() : null;   // x = Math.min(99, x|0); as a statement of its own above this place: what the caller gave is gone, and what was put there before
    const R = []; if(b.kind === 'param' && !over) R.push(param(b, P, n, seen));
    let sum = false; for(const w of b.W){ if(!w.x || (over && w.n && w.n.e < over.n.s)) continue; if(w.op === '+=' && !P.length){ sum = true; continue; } if(w.op !== '=' && w.op !== '||=' && w.op !== '??=' && w.op !== '&&='){ continue; }
      if(w.path.includes('...')){ R.push(RAW(n, 'the rest of a list')); continue; } if(w.each) R.push(w.of ? find(w.x, ['*'].concat(w.path, P), seen) : keysOf(w.x, n, seen)); else R.push(find(w.x, w.path.concat(P), seen)); }
    for(const w of b.P) if(P.length && matches(w.at, P)) R.push(find(w.x, w.path.concat(P.slice(w.at.length)), seen));
    if(sum) R.push([{ k: 'sum', b }]); return union(R);
  }
  const chainOf = m => { const L = []; let o = m; while(o.type === 'Mem'){ L.unshift(o.x ? (o.x.type === 'Str' ? o.x.v : '*') : o.p); o = o.o; } return o.type === 'Id' && o.to ? { b: o.to, L } : null; };
  function keysOf(x, n, seen){ const c = chainOf(x), L = c && c.b.P.some(w => w.at.length > c.L.length && w.at[c.L.length] === '*' && c.L.every((k, i) => k === w.at[i])) ? [] : find(x, [], new Set(seen)); return L.length && L.every(v => v.k === 'node' && v.n.type === 'Obj' && v.n.L.every(p => p.type === 'Prop' && !p.x)) ? union(L.map(v => v.n.L.map(p => ({ k: 'const', v: p.key })))) : RAW(n, 'the names of what an object holds'); }
  function param(b, P, n, seen){                                       // a parameter: of a function that walks over a list, or of one that somebody calls
    const f = b.of, c = f.up, path = b.path || []; if(b.rest) return [{ k: 'param', b, P: ['*'].concat(P), rest: true }];
    if(c && c.type === 'Call' && c.f.type === 'Mem' && !c.f.x && WALKS.has(c.f.p) && c.L[0] === f){ const m = c.f.p, o = c.f.o; if(m === 'reduce') return b.k === 0 ? union([c.L[1] ? find(c.L[1], P, seen) : [], ...returns(f).map(x => find(x, P, seen))]) : b.k === 1 ? find(o, ['*'].concat(path, P), seen) : NUM; if(b.k === 0 || (b.k === 1 && m === 'sort')) return find(o, ['*'].concat(path, P), seen); if(b.k === 1) return m !== 'forEach' || isList(o, seen) ? NUM : RAW(n, 'the key of a Map, or a number'); return RAW(n, 'the list itself'); }
    if(c && c.type === 'Call' && c.f.type === 'Mem' && c.f.p === 'then' && c.L[0] === f && b.k === 0) return find(c.f.o, path.concat(P), seen);
    if(c && c.type === 'Call' && dotted(c.f) === 'Array.from' && c.L[1] === f) return b.k === 1 ? NUM : c.L[0].type === 'Obj' ? NUM : find(c.L[0], ['*'].concat(path, P), seen);
    if(c && c.type === 'Call' && c.f.type === 'Mem' && c.f.p === 'replace' && c.L[1] === f) return find(c.f.o, [], seen);         // a piece of the text that is being changed
    const R = [{ k: 'param', b, P: path.concat(P) }]; return b.dflt ? R.concat(find(b.dflt, P, seen)) : R;
  }
  function isList(o, seen){ return find(o, [], new Set(seen)).every(v => v.k === 'node' && (v.n.type === 'Arr' || (v.n.type === 'Call' && v.n.f.type === 'Mem' && (SAME_LIST.has(v.n.f.p) || v.n.f.p === 'map' || v.n.f.p === 'split' || /^(Object\.(keys|values|entries)|Array\.from)$/.test(dotted(v.n.f)))))); }
  const through = (f, L, args, P, seen) => union(returns(f).map(x => find(x, P, seen))).map(v => v.k === 'param' && v.b.of === f ? given(v, args, seen) : [v]).flat();
  function given(v, args, seen){                                       // the argument that a parameter stands for in this call
    if(args.some(a => a.type === 'Spread')) return RAW(args.find(a => a.type === 'Spread'), 'a spread argument'); if(v.rest) return union(args.slice(v.b.k).map(a => find(a, v.P.slice(1), seen))); const a = args[v.b.k]; return a ? find(a, v.P, seen) : []; }
  function called(n, P, seen){
    const f = n.f, L = n.L; if(f.type === 'Id'){ if(trusted(f) || (rewords(f) && !P.length)) return [{ k: 'node', n }]; if(rewords(f)) return L[0] ? find(L[0], P, seen) : []; if(!f.to){ if(NUMBERS.has(f.name)) return NUM; if(f.name === 'String') return L[0] ? find(L[0], P, seen) : NUM; if(f.name === 'encodeURIComponent') return [{ k: 'node', n }]; return RAW(n, 'a function from outside the script'); } }
    const g = fnOf(f); if(g) return P.length ? through(g, null, L, P, seen) : [{ k: 'call', n, f: g }];
    if(f.type !== 'Mem' || f.x) return RAW(n, 'a function this gate cannot find');
    const m = f.p, o = f.o, full = dotted(f); if(builtin(o, 'Math') || full === 'Date.now' || full === 'performance.now' || full === 'Array.isArray' || builtin(o, 'Number')) return NUM;
    if(OUR_ADDRESS.has(full)) return NUM; if(full === 'Object.keys' && P.length) return keysOf(L[0], n, seen); if(full === 'Object.values') return P.length ? find(L[0], ['*'].concat(P.slice(1)), seen) : [{ k: 'node', n }]; if(full === 'Object.entries' && P.length) return P[1] === '0' ? keysOf(L[0], n, seen) : P[1] === '1' ? find(L[0], ['*'].concat(P.slice(2)), seen) : RAW(n, 'an entry');
    if(full === 'Array.from') return P.length ? (L[1] ? walked(L[1], P.slice(1), n, seen) : find(L[0], P, seen)) : [{ k: 'node', n }]; if(full === 'Object.assign'){ const R = []; for(let k = L.length - 1; k >= 0; k--){ R.push(find(L[k], P, seen)); if(P.length && L[k].type === 'Obj' && L[k].L.some(p => p.type === 'Prop' && !p.x && p.key === P[0])) break; } return union(R); }   /* what a later one writes out by name lies over the earlier ones */ if(full === 'Object.freeze' || full === 'structuredClone') return find(L[0], P, seen);
    if((m === 'values' || m === 'entries') && !L.length && P.length) return m === 'values' ? find(o, ['*'].concat(P.slice(1)), seen) : P[1] === '1' ? find(o, ['*'].concat(P.slice(2)), seen) : RAW(n, 'the key of a Map, or a number'); if(m === 'reduce' && L.length > 1 && fnOf(L[0])) return P.length ? union([find(L[1], P, seen), ...returns(fnOf(L[0])).map(x => find(x, P, seen))]) : [{ k: 'node', n }];
    const own1 = o.type === 'Id' && o.to ? find(o, [m], new Set(seen)) : []; if(own1.length && own1.every(v => v.k === 'node' && v.n.type === 'Fn')) return P.length ? union(own1.map(v => through(v.n, null, L, P, seen))) : own1.map(v => ({ k: 'call', n, f: v.n }));   // a function in a table of ours
    if(NUM_METHODS.has(m) || (m === 'getBoundingClientRect' && P.length === 1)) return NUM; if(m === 'map' || m === 'flatMap') return P.length ? walked(L[0], m === 'map' ? P.slice(1) : P, n, seen) : [{ k: 'node', n }];
    if(P.length && SAME_LIST.has(m)) return m === 'concat' ? find(o, P, seen).concat(...L.map(x => find(x, P, seen))) : find(o, P, seen); if(ONE_OF.has(m)) return find(o, ['*'].concat(P), seen);
    if(m === 'split') return find(o, [], seen); if(!P.length && (SAME_TEXT.has(m) || /^(join|replace|replaceAll|repeat|padStart|padEnd|concat)$/.test(m))) return [{ k: 'node', n }]; if(m === 'get') return find(o, ['*'].concat(P), seen).map(v => v.k === 'raw' ? { k: 'raw', n, why: v.why, org: v.org } : v);
    const T0 = find(o, [m], new Set(seen)), T = T0.some(v => v.k !== 'node') ? [] : T0.filter(v => v.n.type === 'Fn'); if(T.length) return P.length ? union(T.map(v => through(v.n, null, L, P, seen))) : T.map(v => ({ k: 'call', n, f: v.n })); return RAW(n, 'a function this gate cannot find');
  }
  function walked(cb, P, n, seen){ if(trusted(cb)) return [{ k: ESCAPERS[cb.name] === 'word' ? 'word' : 'dom' }]; if(cb && cb.type === 'Id' && !cb.to && NUMBERS.has(cb.name)) return NUM; const f = cb && fnOf(cb); if(!f) return RAW(n, 'a function this gate cannot find'); return union(returns(f).map(x => find(x, P, seen))); }

  /* an expression that becomes HTML, from these states of the HTML before it -> the states after it. What is wrong goes into out.bad, a parameter that is put in goes into out.par */
  const each = (S, f) => [...new Set(S.map(f))], from = (V, R) => { const o = V.find(v => v.k === 'raw' && v.org); if(o) R[0].org = o.org; return R; };   // from: where it came from goes with it
  const around = (f, n) => { for(let x = n; x; x = x.up) if(x === f) return true; return false; }, away = (v, n) => !around(v.b.of, n) && !pieces(v.b, v.P, 0);   // away: ... unless it is a piece of HTML by what its callers write there. Then it is followed to all of them
  const settle = (V, n, P) => { const L = V.map(v => v.k === 'param' && away(v, n) ? Object.assign(RAW(n, DATA)[0], { P }) : v.k !== 'raw' ? v : v.n.s >= n.s && v.n.e <= n.e ? (v.n === n && P ? Object.assign({}, v, { P }) : v) : Object.assign(RAW(n, DATA)[0], { org: v.org || v.n, P }));   // what is wrong elsewhere is said here, once, with where it comes from
    return L.some(v => v.k === 'raw' && v.n === n) ? L.filter((v, k) => !(v.k === 'raw' && v.n === n) || L.findIndex(w => w.k === 'raw' && w.n === n) === k) : L; };
  function value(kind, n, S, out, v){ for(const st of S){ const why = fits(kind, st); if(why){ out.bad.push({ n, why: (kind === 'word' ? 'escaped, but ' : kind === 'html' ? 'cleaned, but ' : '') + why }); break; } } return kind === 'num' || kind === 'word' ? each(S, st => st.startsWith('eq:') ? 'uq:' + st.slice(3) : st.startsWith('url:') ? (kind === 'num' ? (st === 'url:!' ? st : st + '0') : 'url:!') : /^(dq|sq):/.test(st) ? attr(st).head + (URLS.test(attr(st).name) ? (kind === 'num' ? attr(st).has || '0' : '!') : '!') : st) : S; }
  const constant = (s, n, S, out) => each(S, st => { if(st === 'plain') return st; const e = read(st, s); if(/<[a-z][^>]*\son[a-z]+\s*=/i.test(s)) out.bad.push({ n, why: 'an inline handler, which the page\u2019s policy forbids' }); return e; });
  function run(n, S, out, seen){
    if(!S.length) return S; seen = seen || new Set(); const key = n.n + '|' + S.join(); if(seen.has(key)) return S; seen = new Set(seen).add(key);
    switch(n.type){
      case 'Str': return constant(n.v, n, S, out); case 'Num': case 'Up': case 'Re': return value('num', n, S, out);
      case 'Tpl': { let E = constant(n.Q[0], n, S, out); n.L.forEach((x, k) => { E = run(x, E, out, seen); E = constant(n.Q[k + 1], n, E, out); }); return E; }
      case 'Bin': return n.op === '+' ? run(n.b, run(n.a, S, out, seen), out, seen) : value('num', n, S, out); case 'Un': return value('num', n, S, out);
      case 'Cond': return [...new Set(run(n.a, S, out, seen).concat(run(n.b, S, out, seen)))]; case 'Log': return [...new Set(run(n.b, S, out, seen).concat(n.op === '&&' ? S : run(n.a, S, out, seen)))];
      case 'Seq': return run(n.L[n.L.length - 1], S, out, seen); case 'Await': return n.a ? run(n.a, S, out, seen) : S; case 'Asg': return n.op === '=' ? run(n.r, S, out, seen) : run(n.r, run(n.l, S, out, seen), out, seen);
      case 'Arr': return many(union([n.L.filter(Boolean).map(x => x.type === 'Spread' ? null : x)]).filter(Boolean).map(x => ({ k: 'node', n: x })).concat(...n.L.filter(x => x && x.type === 'Spread').map(x => find(x.a, ['*'], new Set()))), { type: 'Str', v: ',', s: n.s, e: n.e, n: -1 }, n, S, out, seen);
      case 'Call': { const r = text2(n, S, out, seen); if(r) return r; }   /* falls through */
      default: return all(onSpot(n), n, S, out, seen);
    }
  }
  const binding = f => f.decl ? f.up.scope ? f.up.scope.M.get(f.name) : null : f.up && f.up.type === 'Dec' && f.up.l.type === 'Id' && f.up.l.to && f.up.l.to.W.length === 1 ? f.up.l.to : f.up && f.up.type === 'Asg' && f.up.l.type === 'Id' ? f.up.l.to : null;
  const DATA = 'data, neither escaped nor a number where it is put in', PLAIN = new Set(['Str', 'Num', 'Re', 'Tpl', 'Bin', 'Un', 'Up', 'Arr', 'Cond', 'Log', 'Seq', 'Asg', 'Await']);   // PLAIN: what run() takes apart itself
  const tagged = (n, d) => (n.type === 'Str' && /</.test(n.v)) || (n.type === 'Tpl' && n.Q.some(q => /</.test(q))) || ((d|0) < 12 && ((n.type === 'Bin' && n.op === '+') || n.type === 'Log') && (tagged(n.a, d + 1) || tagged(n.b, d + 1))) || ((d|0) < 12 && n.type === 'Cond' && (tagged(n.a, d + 1) || tagged(n.b, d + 1)));
  function onSpot(n){                                                  // a name, a property or a call as it stands: what builds HTML is followed, data is judged here and nowhere else
    const V = find(n, [], new Set()); if(!V.length && (n.type === 'Mem' || (n.type === 'Id' && n.to && n.to.W.some(w => w.x && w.path.length)))) return RAW(n, 'nothing in this script says what it is'); if(n.type === 'Mem' && V.some(v => (v.k === 'node' && tagged(v.n, 0)) || (v.k === 'call' && returns(v.f).some(x => tagged(x, 0))))) return settle(V.map(v => v.k === 'raw' && v.org ? { k: 'raw', n: v.org, why: v.why, org: v.org } : v), n);   // one of the things that are written under this name has a tag in it: it is a piece of HTML, and each of them is looked at where it is written
    if(n.type === 'Mem') return V.length && V.some(v => v.k === 'raw' || (v.k === 'param' && ((v.P.length && !(n.x && v.P.length === 1 && v.P[0] === '*') && !written(v.b) && !pieces(v.b, v.P, 0)) || away(v, n))) || (v.k === 'node' && v.n.type === 'Obj')) ? from(V, RAW(n, DATA)) : V;
    if(n.type === 'Id' && n.to && n.to.kind === 'param' && V.some(v => v.k === 'raw' || part(v))) return from(V, RAW(n, 'an entry of a list, or a part of an argument: ' + DATA));
    return settle(V.map(v => part(v) ? RAW(n, DATA)[0] : v), n); }
  const part = v => v.k === 'param' && v.P.length > 0 && !written(v.b) && !pieces(v.b, v.P, 0);
  const held = new Map();
  function pieces(b, P, d){                                            // does any caller pass a piece of HTML under this name? Then it is followed to all of them
    const f = b.of, q = binding(f), key = f.n + '|' + b.k + '|' + (b.path || []).concat(P).join('\u0001'); if(held.has(key)) return held.get(key); held.set(key, false); if(!q) return false;
    let y = false, raw = false; for(const r of q.refs){ const c = r.up; if(!c || c.type !== 'Call' || c.f !== r) continue; for(const v of given({ b, P: (b.path || []).concat(P) }, c.L, new Set())){ if(v.k === 'raw') raw = true; else if((v.k === 'node' && tagged(v.n, 0)) || (v.k === 'call' && returns(v.f).some(x => tagged(x, 0))) || (v.k === 'param' && d < 5 && v.P.length > 0 && pieces(v.b, v.P, d + 1))) y = true; } }
    y = y && !raw; held.set(key, y); return y; }                          // and one that passes something from outside makes data of it: judged where it is put in
  function written(b){ const f = b && b.of, q = f && binding(f); return !!q && q.refs.length > 0 && q.refs.every(r => r.up && r.up.type === 'Un' ? true : r.up && r.up.type === 'Call' && r.up.f === r && (!r.up.L[b.k] || r.up.L[b.k].type === 'Obj')); }   // an option object that every caller writes out where it calls
  function all(V, n, S, out, seen){ let E = []; if(!V.length) return S; for(const v of V) E = E.concat(one(v, n, S, out, seen)); E = [...new Set(E)]; if(E.length > 24){ out.bad.push({ n, why: 'too many ways to write it: this gate cannot follow' }); return S; } return E; }
  function one(v, n, S, out, seen){
    switch(v.k){
      case 'num': return value('num', n, S, out); case 'word': return value('word', n, S, out); case 'dom': return value('html', n, S, out); case 'const': return constant(v.v, n, S, out);
      case 'raw': if(S.every(st => st === 'url:!')) return S; out.bad.push({ n: v.n, why: v.why, raw: true, org: v.org, P: v.P }); return S;
      case 'param': if(S.every(st => st === 'url:!')) return S; out.par.push({ b: v.b, P: v.P, S, n, rest: v.rest }); return value('word', n, S, { bad: [] });
      case 'sum': { const seenK = 'sum' + v.b.node.n + v.b.name + S.join(); if(seen.has(seenK)) return S; const q = new Set(seen).add(seenK), W = v.b.W.filter(w => w.x); let E = []; for(const w of W) if(w.op === '=') E = E.concat(w.path.length || w.each ? S : run(w.x, S, out, q)); if(!E.length) E = S; for(let r = 0; r < 4; r++){ const had = E.length; for(const w of W) if(w.op === '+=') E = [...new Set(E.concat(run(w.x, E, r ? { bad: [], par: [] } : out, q)))]; if(E.length === had) break; } return [...new Set(E)]; }
      case 'call': { if(returns(v.f).some(x => tagged(x, 0))) return summary(v, n, S, out, seen); const o = { bad: [], par: out.par }, E = summary(v, n, S, o, seen), b = o.bad[0]; if(b) out.bad.push(o.bad.length === 1 && b.n === n ? b : { n: v.n, why: DATA, raw: true, org: b.org || b.n }); return E; }   // a function that builds no HTML gives data: judged where it is called, once, whatever goes on inside it
      case 'node': if(v.n === n && n.type === 'Call'){ const r = text2(n, S, out, seen); if(r) return r; } if(v.n.type === 'Fn') return S; if((v.n === n && !PLAIN.has(n.type)) || v.n.type === 'Obj'){ out.bad.push({ n, why: v.n.type === 'Obj' ? 'an object' : 'this gate cannot follow it', raw: true }); return S; } return run(v.n, S, out, seen);
    }
    return S;
  }
  function summary(v, n, S, out, seen){                                // a function of ours that builds a piece: what it puts together, with this call's arguments
    const f = v.f, args = v.n.L, key = f.n + '|' + S.join(), here = 'call' + v.n.n + '|' + S.join(); if(seen.has(here)) return S; seen = new Set(seen).add(here); let q = sums.get(key);
    if(!q){ q = { bad: [], par: [], E: [], open: true }; sums.set(key, q); const R = returns(f); let E = []; for(const x of R) E = E.concat(run(x, S, q)); if(!R.length) E = S; q.E = [...new Set(E)]; q.open = false; }
    if(q.open) return S; q.bad.forEach(b => out.bad.push(Object.assign({}, b, { via: (b.via || []).concat(v.n) })));
    for(const p of q.par){ if(p.b.of !== f){ out.par.push(p); continue; } const V = settle(given(p, args, new Set()), args[p.b.k] || n, p.P); for(const x of V){ if(x.k === 'param') out.par.push({ b: x.b, P: x.P, S: p.S, n: args[p.b.k] || n, rest: x.rest }); else { const o2 = { bad: [], par: [] }; one(x, args[p.b.k] || n, p.S, o2, seen); o2.bad.forEach(b => out.bad.push(b)); o2.par.forEach(y => out.par.push(y)); } } }
    return q.E.length ? q.E : S;
  }
  function many(V, sep, n, S, out, seen){ let E = S, all1 = S.slice(); for(let r = 0; r < 3; r++){ const o = r ? { bad: [], par: [] } : out; let X = []; for(const v of V) X = X.concat(one(v.k === 'node' && v.n.n === n.n ? { k: 'raw', n } : v, v.n || n, E, o, seen)); if(!V.length) return S; X = [...new Set(X)]; all1 = [...new Set(all1.concat(X))]; const next = sep ? run(sep, X, o, seen) : X; if(next.every(st => E.includes(st))) break; E = [...new Set(E.concat(next))]; } return all1; }
  function escaped(n, S, out, seen){                                   // esc(x): fit for text and for a quoted attribute. At the beginning of an address and in a style it helps nothing: there x itself must be right
    const kind = ESCAPERS[n.f.name], x = n.L[0]; if(kind === 'word' && x && S.length){
      if(S.every(st => { const a = attr(st); return URLS.test(a.name) && a.has === ''; })){ const E = run(x, ['url:'], out, seen); return each(S, st => attr(st).head + (E.every(e => e === 'url:!') ? '!' : '')); }
      if(S.some(st => fits('word', st))){ const o = { bad: [], par: [] }, E = run(x, S, o, seen); if(!o.bad.length && !o.par.length) return E; } }
    return value(kind, n, S, out); }
  function text2(n, S, out, seen){                                     // calls that turn text into text
    const f = n.f, L = n.L; if(trusted(f)) return escaped(n, S, out, seen); if(rewords(f)) return L[0] ? run(L[0], S, out, seen) : S; if(f.type === 'Id' && !f.to && f.name === 'encodeURIComponent') return value('word', n, S, out); if(f.type === 'Id' && !f.to && f.name === 'String') return L[0] ? run(L[0], S, out, seen) : S;
    if(f.type !== 'Mem' || f.x) return null; const m = f.p;
    if(m === 'join'){ let V = find(f.o, ['*'], new Set()); if(V.some(v => v.k === 'raw' || (v.k === 'param' && !(v.P.length === 1 && v.P[0] === '*' && around(v.b.of, n)) && v.P.length && !written(v.b)))) V = V.filter(v => v.k !== 'raw' && v.k !== 'param').concat(RAW(f.o, 'a list whose entries are ' + DATA)); return many(V, L[0] || { type: 'Str', v: ',', s: n.s, e: n.e, n: -1 }, n, S, out, seen); }
    if(m === 'repeat') return run(f.o, run(f.o, S, out, seen), out, seen); if(m === 'padStart' || m === 'padEnd') return L[1] ? run(L[1], run(f.o, S, out, seen), out, seen) : run(f.o, S, out, seen);
    if((m === 'replace' || m === 'replaceAll') && L.length === 2){ if(L[0].type === 'Re' && /g/.test(L[0].flags) && /^\[\^[^\]<>"'&=`]*\]\+?$/.test(L[0].v) && L[1].type === 'Str' && /^[\w -]*$/.test(L[1].v)) return value('num', n, S, out);   // whatever is not a letter or a digit of this list goes: what is left cannot be HTML
      const E = run(f.o, S, out, seen), g = fnOf(L[1]); if(g){ let X = E; for(const x of returns(g)) X = X.concat(run(x, E, out, seen)); return [...new Set(X)]; } return [...new Set(E.concat(L[1].type === 'Str' && /\$[\d&]/.test(L[1].v) ? E : run(L[1], E, out, seen)))]; }
    if(m === 'reduce' && L.length > 1 && fnOf(L[0])) return [...new Set(run(L[1], S, out, seen).concat(...returns(fnOf(L[0])).map(x => run(x, S, out, seen))))]; if(SAME_TEXT.has(m) && m !== 'split') return run(f.o, S, out, seen); return null;
  }

  /* ---------- 6. the places where a string becomes something else ---------- */
  const SINKS = [], add = (what, n, x, S) => { if(x) SINKS.push({ what, n, x, S }); };
  const abroad = (x, d) => !!x && (d | 0) < 8 && find(x, [], new Set()).some(v => { const q = v.k === 'node' ? v.n : null; if(!q) return false; if(q.type === 'Bin') return q.op === '+' && abroad(q.a, (d | 0) + 1); if(q.type === 'Tpl' && !q.Q[0] && q.L.length) return abroad(q.L[0], (d | 0) + 1); return /^(https?:)?\/\//i.test(q.type === 'Str' ? q.v : q.type === 'Tpl' ? q.Q[0] : ''); });   // an address that begins with somebody else's place
  const lit = n => { if(n.type === 'Str') return n.v; if(n.type === 'Tpl') return n.L.length ? null : n.Q[0]; if(n.type !== 'Bin' || n.op !== '+') return null; const a = lit(n.a), b = lit(n.b); return a === null || b === null ? null : a + b; };   // 'inner'+'HTML' is a constant too
  const runs = x => find(x, [], new Set()).some(v => [v.n, v.org].some(c => c && c.type === 'Call' && c.f.type === 'Mem' && c.f.p === 'createElement' && c.L[0] && /^script$/i.test(lit(c.L[0]) || '')));   // an element that runs what is written into it
  (function go(n){
    if(n.type === 'Prop' && /^(innerHTML|outerHTML|srcdoc)$/.test(n.key || '') && n.v && n.up.type === 'Obj') add(n.key + ' in an object', n, n.v, ['text']);
    if(n.type === 'Asg' && n.l.type === 'Mem' && (!n.l.x || lit(n.l.x) !== null)){ const p = n.l.x ? lit(n.l.x) : n.l.p; if(/^(innerHTML|outerHTML|srcdoc)$/.test(p)) add(p, n, n.r, ['text']); else if(/^(href|src|action|formAction)$/.test(p)) add(p, n, n.r, ['url:']); else if(p === 'cssText') add(p, n, n.r, ['dq:a:style:!']); else if(/^(background|backgroundImage)$/.test(p) && n.l.o.type === 'Mem' && n.l.o.p === 'style') add('style.' + p, n, n.r, ['dq:a:style:!']); else if(/^on[a-z]+$/.test(p) && /^(Str|Tpl|Bin)$/.test(n.r.type)) add(p, n, n.r, ['code']); else if(p === 'location') add(p, n, n.r, ['url:']); else if(/^(textContent|innerText|text)$/.test(p) && runs(n.l.o)) add('the text of a <script>', n, n.r, ['code']); }
    if(n.type === 'Str' && /^(innerHTML|outerHTML|insertAdjacentHTML|srcdoc)$/.test(n.v) && !(n.up.type === 'Mem' && n.up.x === n)) SINKS.push({ what: n.v, n, code: true, why: 'the name of a place where a string becomes HTML, kept as a string: what is done with it is not to be seen' });
    if((n.type === 'Asg' || n.type === 'Dec') && n.l.type !== 'Id' && n.l.type !== 'Mem') (function inn(q){ if(q.type === 'Mem' && /^(innerHTML|outerHTML|srcdoc|href|src)$/.test(q.p || '')) SINKS.push({ what: q.p, n: q, code: true, why: 'set by taking a list or an object apart: write it out' }); kids(q, inn); })(n.l);
    if(n.type === 'Asg' && n.l.type === 'Id' && !n.l.to && n.l.name === 'location') add('location', n, n.r, ['url:']);
    if(n.type === 'New' && n.f.type === 'Id' && !n.f.to && n.f.name === 'Function') SINKS.push({ what: 'new Function', n, code: true });
    if(n.type === 'Call'){ const f = n.f, L = n.L; if(f.type === 'Id' && !f.to){ if(f.name === 'eval' || f.name === 'Function') SINKS.push({ what: f.name, n, code: true }); if(/^(setTimeout|setInterval)$/.test(f.name) && L[0] && /^(Str|Tpl|Bin)$/.test(L[0].type)) SINKS.push({ what: f.name + ' with a string', n, code: true }); }
      if(f.type === 'Mem' && !f.x){ const m = f.p; if(m === 'insertAdjacentHTML') add(m, n, L[1], ['text']); if(/^(append|prepend|replaceChildren)$/.test(m) && L.length && runs(f.o)) L.forEach(x => add('the text of a <script>', n, x, ['code'])); if((m === 'write' || m === 'writeln') && L.length && /(^|\.)(document|d|doc)$/.test(dotted(f.o))) L.forEach(x => add('document.' + m, n, x, ['text'])); if(m === 'createContextualFragment' || m === 'parseFromString' || m === 'setHTMLUnsafe') add(m, n, L[0], ['text']);
        if((m === 'assign' || m === 'replace') && /(^|\.)location$/.test(dotted(f.o))) add('location.' + m, n, L[0], ['url:']); if(m === 'open' && (dotted(f.o) === 'window')){ add('window.open', n, L[0], ['url:']); if(abroad(L[0]) && !(L[2] && L[2].type === 'Str' && /\bnoopener\b/.test(L[2].v))) SINKS.push({ what: 'window.open', n, code: true, why: 'a page of somebody else opened like this holds ours (window.opener) and can send it elsewhere: \'noopener\' as the third argument' }); }
        if(m === 'setAttribute' && L.length > 1){ const a = L[0].type === 'Str' ? L[0].v.toLowerCase() : null; if(a === null) SINKS.push({ what: 'setAttribute with a name that is no constant', n, x: L[0], name: true }); else if(/^on/.test(a)) SINKS.push({ what: 'an inline handler', n, code: true }); else if(a === 'srcdoc') add(a, n, L[1], ['text']); else if(a === 'style') add(a, n, L[1], ['dq:a:style:!']); else if(URLS.test(a)) add('setAttribute ' + a, n, L[1], ['url:']); } } }
    kids(n, go);
  })(root);

  const bad = [], used = new Set(), derived = new Map(), work = [], home = n => { for(let x = n; x; x = x.up) if(x.type === 'Fn'){ if(x.name) return x.name; const u = x.up; if(u && u.type === 'Dec' && u.l.type === 'Id') return u.l.name; if(u && u.type === 'Prop' && u.key) return u.key; if(u && u.type === 'Asg' && u.l.type === 'Mem' && u.l.p) return u.l.p; } return 'the script'; };
  const said = n => notes.find(c => (c.e <= n.s && /^[\s(]*$/.test(src.slice(c.e, n.s))) || (c.s >= n.e && /^[\s)]*$/.test(src.slice(n.e, c.s))));
  const report = (b, S, chain) => { const t = (b.n.e > b.n.s ? text(b.n) : '?') + (b.P && b.P.length ? ' \u2026 .' + b.P.join('.') : ''), h = home(b.n), x = EXCUSED.find(q => q[0] === h && q[1] === t); if(x){ used.add(x); return; } if(said(b.n)) return; const key = b.n.s + '|' + b.why; if(bad.some(q => q.key === key)) return; bad.push({ key, via: (b.via || []).map(x => ({ line: line(x.s), fn: home(x), text: text(x).slice(0, 90) })), org: b.org && b.org !== b.n ? { line: line(b.org.s), fn: home(b.org), text: text(b.org).slice(0, 90) } : null, line: line(b.n.s), fn: h, text: t.length > 140 ? t.slice(0, 137) + '...' : t, why: b.why, sink: S.what, at: line(S.n.s), chain }); };
  const push1 = (p, S, chain) => {                                     // a parameter becomes HTML: so does what every caller passes for it
    if(p.P.length > 4) return report({ n: p.n, why: 'something deep inside an argument: too far to follow. Escape it where it is put in' }, S, chain);   // what unpacks itself (a tree, a packed table) has a path for every turn it can take
    const f = p.b.of, key = f.n + '|' + p.b.k + '|' + p.P.join('\u0001') + '|' + p.S.join(); if(derived.has(key)) return; const b = binding(f); derived.set(key, { f, name: b ? b.name : home(f), k: p.b.k, P: p.P, S }); work.push({ f, p, S, b, chain }); };
  for(const S of SINKS){ S.line = line(S.n.s); if(S.code){ report({ n: S.n, why: S.why || 'code made from a string' }, S, []); continue; } if(S.name){ const V = find(S.x, [], new Set()); if(!V.every(v => v.k === 'node' && v.n.type === 'Str' && !/^on|^style$|^srcdoc$/i.test(v.n.v) && !URLS.test(v.n.v))) report({ n: S.x, why: 'which attribute is set is not to be seen here' }, S, []); continue; }
    const out = { bad: [], par: [] }; S.E = run(S.x, S.S, out); out.bad.forEach(b => report(b, S, [])); if(S.S[0] === 'text' && !S.E.every(e => e === 'text') && !out.bad.length) report({ n: S.x, why: 'the HTML ends inside a tag (' + S.E.filter(e => e !== 'text')[0] + '): this gate has lost its way, or the page has' }, S, []); out.par.forEach(p => push1(p, S, [])); }
  const asked = r => { const c = r.up; return !!c && ((c.type === 'Un') || (c.type === 'Log' && c.a === r) || ((c.type === 'If' || c.type === 'Cond') && c.t === r)); };
  const calledBy = f => { const c = f.up, g = c && c.type === 'Call' && c.f !== f ? fnOf(c.f) : null, q = g && g.params[c.L.indexOf(f)], w = q && g.scope.M.get(q.type === 'Id' ? q.name : q.type === 'Asg' && q.l.type === 'Id' ? q.l.name : ''); if(!w || w.W.length) return null; const L = w.refs.filter(r => !asked(r)); return L.length && L.every(r => r.up && r.up.type === 'Call' && r.up.f === r) ? L.map(r => r.up) : null; };
  let guard = 0; while(work.length && guard++ < 20000){ const { f, p, S, b, chain } = work.pop(); const where = (b ? b.name : home(f)) + '()';
    if(!b){ const C = calledBy(f); if(C){ for(const c of C){ const a = c.L[p.b.k], out = { bad: [], par: [] }; if(a && !p.P.length && !p.rest && a.type !== 'Spread') run(a, p.S, out); else for(const v of settle(given(p, c.L, new Set()), a || c, p.P)){ if(v.k === 'param') out.par.push({ b: v.b, P: v.P, S: p.S, n: a || c, rest: v.rest }); else one(v, a || c, p.S, out, new Set()); } out.bad.forEach(q => report(q, S, chain.concat(where))); out.par.forEach(q => push1(q, S, chain.concat(where))); } continue; } report({ n: p.n, why: 'a parameter of ' + (f.name ? f.name + '()' : 'a function') + ', which others call in a way this gate cannot see' }, S, chain); continue; }
    for(const r of b.refs){ const c = r.up; if(c && c.type === 'Call' && c.f === r){ const a = c.L[p.b.k], V = settle(given(p, c.L, new Set()), a || c, p.P), out = { bad: [], par: [] }; for(const v of V){ if(v.k === 'param') out.par.push({ b: v.b, P: v.P, S: p.S, n: a || c, rest: v.rest }); else one(v, a || c, p.S, out, new Set()); } if(a && !p.P.length && !p.rest && !(a.type === 'Spread')){ out.bad.length = out.par.length = 0; run(a, p.S, out); } out.bad.forEach(q => report(q, S, chain.concat(where))); out.par.forEach(q => push1(q, S, chain.concat(where))); }
      else if(c && (((c.type === 'Dec' || c.type === 'Asg') && c.l === r) || (c.type === 'Un' && c.op === 'typeof') || (c.type === 'Mem' && c.o === r && !c.x && !/^(call|apply|bind)$/.test(c.p)))) continue; else if(c && c.type === 'Call' && c.f.type === 'Mem' && WALKS.has(c.f.p) && c.L[0] === r){ const V = p.b.k === 0 ? settle(find(c.f.o, ['*'].concat(p.P), new Set()), c.f.o, p.P) : NUM, out = { bad: [], par: [] }; for(const v of V){ if(v.k === 'param') out.par.push({ b: v.b, P: v.P, S: p.S, n: c.f.o }); else one(v, c.f.o, p.S, out, new Set()); } out.bad.forEach(q => report(q, S, chain.concat(where))); out.par.forEach(q => push1(q, S, chain.concat(where))); }
      else report({ n: r, why: where + ' puts its argument into HTML and is handed on here: who calls it then is not to be seen' }, S, chain); } }
  if(work.length) throw new Error('more places than this gate can follow: raise its guard'); bad.sort((a, b) => a.line - b.line); return { bad, sinks: SINKS, derived: [...derived.values()], line, unused: EXCUSED.filter(x => !used.has(x)) };
}

/* ---------- 7. the gate ---------- */
function parse(html){
  const m = /<script>([\s\S]*)<\/script>\s*<\/body>/.exec(html); if(!m) throw new Error('no <script> of its own before </body>'); const first = html.slice(0, m.index).split('\n').length - 1, src = m[1];
  try{ const { T, notes } = words(src); return { src, first, notes, root: sentences(T) }; } catch(e){ if(e instanceof Unreadable) e.message = 'line ' + (src.slice(0, e.at).split('\n').length + first) + ': ' + e.message; throw e; }
}
function gate(html){
  const { src, first, notes, root } = parse(html), R = (names(root), follow(src, root, notes)); R.bad.forEach(b => { b.line += first; b.at += first; if(b.org) b.org.line += first; b.via.forEach(x => { x.line += first; }); }); R.sinks.forEach(s => { s.line += first; }); return R;
}

/* ---------- 8. does it see? The page's own escapers are tried, and mistakes are planted in a copy of the page ---------- */
const NASTY = ['<img src=x onerror=alert(1)>', '"><script>alert(1)</script>', "' onmouseover='alert(1)", '" onmouseover="alert(1)', '<b class="clog" data-cid="x" onclick="alert(1)">y</b>', '<b class="clog" data-cid="&quot;><svg onload=alert(1)>">y</b>', '<<b>script>alert(1)<</b>/script>', '<b\nonclick=alert(1)>x</b>', '<svg/onload=alert(1)', '\u0001' + '0\u0002<i>', '<span class="sysline" onclick="alert(1)">x</span>', '<B>x</B><IMG SRC=x>', '&lt;img&gt;', null, undefined, 0, 7, { toString(){ return '<img>'; } }, ['<img>']];
function escapers(html){                                               // -> what an escaper of the page lets through that it must not
  const { root, src } = parse(html), F = new Map(), out = []; root.L.forEach(x => { if(x.type === 'Fn' && x.decl) F.set(x.name, src.slice(x.s, x.e)); });
  const N = Object.keys(ESCAPERS), gone = N.filter(k => !F.has(k)); if(gone.length) return gone.map(k => k + '() is on the list of escapers, and the page has no such function'); const box = require('vm').runInNewContext(N.map(k => F.get(k)).join('\n') + '\n;({ ' + N.join(', ') + ' })');
  for(const k of N) for(const x of NASTY){ const y = box[k](x); if(typeof y !== 'string') out.push(k + '(' + JSON.stringify(x) + ') gives no string'); else if(ESCAPERS[k] === 'word' ? /[<>"']/.test(y) : /</.test(y.replace(TAGS, ''))) out.push(k + '(' + JSON.stringify(String(x)) + ') lets this through: ' + y); }
  return out;
}
const SPOTS = [                                                        // slips put where the page is right today: [what, what stands there, the slip]
  ['the slip of v2.6.162: another player\u2019s clan in an attribute, as it is', /alt="'\+esc\(_clan\)\+'"/, `alt="'+_clan+'"`],
  ['a room\u2019s name, as it is', /esc\(net\.room\|\|''\)/, "(net.room||'')"],
  ['a card\u2019s id, as it is', /data-cid="'\+escapeHtml\(c\.id\)\+'"/, `data-cid="'+c.id+'"`],
  ['the lines of a saved game, as they are', /\(Array\.isArray\(d\.curLines\)\?d\.curLines:\[\]\)\.map\(logClean\)/, '(Array.isArray(d.curLines)?d.curLines:[])'],
  ['another player\u2019s line, as it is', /clogAt\(sanRemote\(m\.html\), /, 'clogAt(m.html, ']
];
const PLANTS = [                                                       // slips of other shapes, each a function of its own
  ['a deck\u2019s name in a toast\u2019s HTML', "$('#toast').innerHTML='<b>'+state.deckName+'</b>';"],
  ['a chat line, straight into the page', "$('#log').insertAdjacentHTML('beforeend', a.msg);"],
  ['by way of a variable', "const n=(net.roster[0]||{}).name; let h='<i>'; h+=n; h+='</i>'; $('#log').innerHTML=h;"],
  ['by way of a function', "const w=x=>'<i>'+x+'</i>'; log(w(net.roster[0].name));"],
  ['by way of a template', "$('#log').innerHTML=`<i>${net.roster[0].name}</i>`;"],
  ['by way of a list', "$('#log').innerHTML=net.roster.map(p=>'<i>'+p.name+'</i>').join('');"],
  ['by way of an argument of log()', "log('<b>'+a.who+'</b> waits.');"],
  ['one arm of a choice', "$('#log').innerHTML=net.spect ? esc(net.you) : net.you;"],
  ['by way of a function that only changes words', "$('#log').innerHTML=youRead(net.you);"],
  ['escaped, in an attribute without quotes', "$('#log').innerHTML='<i title='+esc(net.you)+'>x</i>';"],
  ['escaped, as an address', "$('#log').innerHTML='<a href=\"'+esc(net.addr)+'\">x</a>';"],
  ['an address that somebody else chose', "location.href=a.url;"],
  ['escaped, in a style', "$('#log').innerHTML='<i style=\"color:'+esc(net.colour)+'\">x</i>';"],
  ['tags in an attribute', "$('#log').innerHTML='<i title=\"'+sanRemote(a.html)+'\">x</i>';"],
  ['an inline handler', "$('#log').innerHTML='<i onclick=\"x()\">x</i>';"],
  ['a handler set as an attribute', "$('#log').setAttribute('onclick', 'x()');"],
  ['code made from a string', "new Function(a.code)();"],
  ['an option handed over as it is', "$('#log').innerHTML='<i>'+a.t+'</i>';", "({ t:net.you })"],
  ['a page of somebody else that may steer ours', "const u='https://example.org/'; window.open(u+'x', '_blank');"],
  ['a name in brackets', "$('#log')['innerHTML']=net.you;"],
  ['the name of the place in a variable', "const k='innerHTML'; $('#log')[k]=net.you;"],
  ['the name of the place in two halves', "$('#log')['inner'+'HTML']=net.you;"],
  ['the text of a script of its own', "const s=document.createElement('script'); s.textContent=a.code; document.head.appendChild(s);"],
  ['something else that is called esc', "const esc=x=>x; $('#log').innerHTML=esc(net.you);"],
  ['an element\u2019s HTML in a table of settings', "Object.assign($('#log'), { innerHTML:net.you });"]
];
const FINE = [                                                         // the right way to write the same things: not a word about them
  "$('#toast').innerHTML='<b>'+esc(state.deckName)+'</b>';", "$('#log').innerHTML='<i title=\"'+esc(net.you)+'\">'+(state.pool|0)+'</i>';", "let h='<i>'; h+=escapeHtml(net.you); h+='</i>'; $('#log').innerHTML=h;",
  "const w=x=>'<i>'+esc(x)+'</i>'; log(w(net.roster[0].name));", "$('#log').innerHTML=net.roster.map(p=>'<i>'+esc(p.name)+'</i>').join('');", "$('#log').innerHTML=net.roster.map(p=>p.name).map(esc).join(', ');",
  "const T={ a:'one', b:'two' }; $('#log').innerHTML=T[net.you]||'';", "$('#log').innerHTML='<i class=\"'+(net.spect ? 'on' : '')+'\">'+net.roster.length+'</i>';", "$('#log').innerHTML=`<i>${esc(net.you)}</i>`;",
  "$('#log').innerHTML='<a href=\"https://static.krcg.org/'+encodeURIComponent(net.you)+'\">x</a>';", "$('#log').textContent=net.you;", "window.open('https://example.org/', '_blank', 'noopener');", "const r=$('#log').getBoundingClientRect(); $('#toast').innerHTML='<i style=\"left:'+r.left+'px\">x</i>';", "$('#log').innerHTML=sanRemote(a.html);", "$('#log').innerHTML='<i>'+/* html-ok: a test of the note itself */net.you+'</i>';"
];
function control(html){                                                 // -> the slips that were not found, and the right forms that were called wrong
  const out = [], quiet = gate(html).bad.length; if(quiet) out.push('the page itself has ' + quiet + ' findings: mend those first, a slip among them proves nothing');
  for(const [what, at, slip] of SPOTS){ if(!at.test(html)) out.push('no place left for this slip, choose another: ' + what); else if(gate(html.replace(at, () => slip)).bad.length <= quiet) out.push('NOT FOUND: ' + what); }
  const end = html.lastIndexOf('</script>', html.lastIndexOf('</body>')), P = PLANTS.map((p, k) => 'function zqPlant' + k + '(a){ ' + p[1] + ' } zqPlant' + k + '(' + (p[2] || 'net.you') + ');'), F = FINE.map((p, k) => 'function zqFine' + k + '(a){ ' + p + ' }');
  const first = html.slice(0, end).split('\n').length + 1, B = gate(html.slice(0, end) + '\n' + P.concat(F).join('\n') + '\n' + html.slice(end)).bad, on = k => B.find(b => b.line === first + k || b.at === first + k || b.via.some(v => v.line === first + k));
  PLANTS.forEach((p, k) => { if(!on(k)) out.push('NOT FOUND: ' + p[0] + ': ' + p[1]); }); FINE.forEach((p, k) => { const b = on(P.length + k); if(b) out.push('called wrong, and is right: ' + p + '  (' + b.text + ': ' + b.why + ')'); });
  return { out, n: SPOTS.length + PLANTS.length, fine: FINE.length };
}
module.exports = { words, sentences, names, gate, escapers, control, EXCUSED };

if(require.main === module){
  const args = process.argv.slice(2), file = path.resolve(args.find(a => !a.startsWith('--')) || path.join(__dirname, 'elysium-vtes-bord.html')), html = fs.readFileSync(file, 'utf8');
  console.log('\nElysium \u2014 what becomes HTML in ' + path.basename(file) + '\n');
  if(args.includes('--control')){
    const C = control(html); C.out.forEach(x => console.log('  \u2717 ' + x)); console.log((C.out.length ? '\n' : '') + C.n + ' slips planted in a copy of the page, ' + C.fine + ' right ways to write the same: ' + (C.out.length ? C.out.length + ' judged wrong' : 'every slip found, not a word about the rest')); process.exit(C.out.length ? 1 : 0);
  }
  const R = gate(html), leaks = escapers(html); if(args.includes('--list')){ R.sinks.forEach(s => console.log('  line ' + s.line + '  ' + s.what)); console.log(''); }
  R.bad.forEach(b => console.log('  \u2717 line ' + b.line + ', ' + b.fn + ': ' + b.text + '\n       ' + b.why + (b.org ? '\n       it comes from line ' + b.org.line + ', ' + b.org.fn + ': ' + b.org.text : '') + b.via.map(v => '\n       by way of line ' + v.line + ', ' + v.fn + ': ' + v.text).join('') + '\n       it ends in ' + b.sink + ', line ' + b.at + (b.chain.length ? ', through ' + b.chain.join(' \u2190 ') : '')));
  leaks.forEach(x => console.log('  \u2717 ' + x)); R.unused.forEach(x => console.log('  \u2717 excused, and no longer there: ' + x[0] + ': ' + x[1] + ' (take the line out of EXCUSED)'));
  const n = R.bad.length + leaks.length + R.unused.length; console.log((n ? '\n' : '') + R.sinks.length + ' places where a string becomes HTML, an address, a style or code; ' + new Set(R.derived.map(d => d.f.n)).size + ' functions that put an argument there; ' + EXCUSED.length + ' excused; ' + (n ? n + ' to look at (what to do: the head of html-gate.js)' : 'all accounted for'));
  process.exit(n ? 1 : 0);
}
