#!/usr/bin/env node
'use strict';
/* zero-defs.js v1.0.0 (22 Dec 2026) -- zero-vtes's card definitions, read from the JSON it exports (`data/defs.json`, schema 1: since
   zero-vtes 3.x every non-banned card, its shared items and macros already resolved). A development-time reader for gen-review-sheet.js,
   gen-cross-check.js and gen-v5-witness.js: a witness outside the repository, never at run time, never copied into git (RULINGS D-125,
   D-140; spec-card-sweep §5). It replaces the parser of their Rust source (gen-review-sheet.js's parseDefs stays for its self-test and for a
   checkout older than the export).

   readDefs(zeroDir) -> { defs, effUse, ctx, commit, schema, n }: defs is a Map by normName(card name) (and `byId` by KRCG id) of
     { id, name, card, macro: null, static: null, modes: [M], abilities: [M], riders: [M], argEffects: [], effects: [tokens], windows, reqs, actors, lines }
     M = { windows, actor, reqs, effects, text, raw }: `text` renders the definition in the notation the pairing's tokens match
     (`Effect::Name(3)`, `Effect::Name { n: 3, limited: true }`, `Requirement::Name`, `stat: Stat::Bleed, n: 1`), `raw` is their JSON.
   Usage as a tool: node zero-defs.js --zero DIR --card NAME   (prints one definition)   ·   node zero-defs.js --self-test               */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ZERO_DEFS_VERSION = '1.0.0';

function normName(s){   // gen-review-sheet.js's, kept identical (its self-test compares them)
  let t = String(s || '').replace(/™/g, '').replace(/\(TM\)/gi, '').normalize('NFKD').replace(/[̀-ͯ]/g, '');
  const m = /^(.*), (The|An|A)$/.exec(t); if (m) t = m[2] + ' ' + m[1];
  return t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
/* A JSON value of the export in the notation of their source: an enum variant is a string ("LockSelf"), or an object with one capitalised
   key; its payload a number, a list, a struct or another variant. `head` names the enum where the notation needs it. */
const isVariant = o => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === 1 && /^[A-Z]/.test(Object.keys(o)[0]);
const HEAD = { stat: 'Stat', requires: 'Requirement', then: 'Effect', otherwise: 'Effect', effects: 'Effect', kind: 'Kind', filter: 'Requirement', who: 'Who', on: 'On', target: 'Target' };
function render(v, head){
  const h = head ? head + '::' : '';
  if (v === null || v === undefined) return 'None';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return /^[A-Z]\w*$/.test(v) ? h + v : JSON.stringify(v);
  if (Array.isArray(v)) return '&[' + v.map(x => render(x, head)).join(', ') + ']';
  if (isVariant(v)){ const k = Object.keys(v)[0], p = v[k], sub = k === 'Layer' ? 'Modifier' : k === 'Strike' ? 'Strike' : null;
    if (p && typeof p === 'object' && !Array.isArray(p) && !isVariant(p)) return h + k + ' ' + fields(p);
    return h + k + '(' + render(p, sub) + ')'; }
  return fields(v);
}
const fields = o => '{ ' + Object.entries(o).map(([k, v]) => k + ': ' + render(v, HEAD[k] || null)).join(', ') + ' }';
/* The tokens of a rendering, as gen-review-sheet.js counts them: a name, split by its first argument when that is a variant. */
const TOK = /\b(Window|Actor|Requirement|Effect|Terms)::(\w+)(?:\(\s*(?:\w+::)(\w+))?/g;
function tokens(text){ const r = { Window: new Set(), Actor: new Set(), Requirement: new Set(), Effect: new Set() };
  for (const m of text.matchAll(TOK)){ const name = m[2] + (m[3] && (m[1] === 'Effect') ? '(' + m[3] + ')' : ''); if (m[1] === 'Terms') r.Effect.add('Terms:' + m[2]); else r[m[1]].add(name); }
  return r; }
function modeOf(m){
  const text = 'mode_of(&[' + (m.windows || []).map(w => 'Window::' + w).join(', ') + '], Actor::' + (typeof m.actor === 'string' ? m.actor : render(m.actor)) + ', '
    + render(m.requires || [], 'Requirement') + ', ' + render(m.effects || [], 'Effect') + ')'
    + (m.target ? ' target: ' + render(m.target, null) : '') + (m.terms ? ' terms: ' + render(m.terms, 'Terms') : '') + (m.limit ? ' limit: ' + render(m.limit, 'Limit') : '') + (m.hook ? ' hook: ' + render(m.hook, 'Hook') : '');
  const t = tokens(text);
  return { windows: [...t.Window], actor: [...t.Actor], reqs: [...t.Requirement], effects: [...t.Effect], text, raw: m };
}
function defOf(x){
  const d = x.def || {}, modes = (d.modes || []).map(modeOf), abilities = (d.abilities || []).map(modeOf), riders = (d.riders || []).map(modeOf), all = modes.concat(abilities, riders);
  const uni = k => [...new Set([].concat(...all.map(m => m[k])))];
  return { static: null, macro: null, args: '', argEffects: [], id: x.card && x.card.id, name: (x.card && x.card.name) || d.name, card: x.card || {}, def: d, modes, abilities, riders,
           effects: uni('effects'), windows: uni('windows'), actors: uni('actor'), reqs: uni('reqs'), lines: d.lines || [] };
}
function build(doc){
  const defs = new Map(), byId = new Map(), effUse = new Map();
  for (const x of (doc.library || []).concat(doc.crypt || [])){
    const d = defOf(x), k = normName(d.name); if (!defs.has(k)) defs.set(k, d); if (d.id != null) byId.set(+d.id, d);
    if (x.def && (doc.library || []).includes(x)) for (const e of d.effects) effUse.set(e, (effUse.get(e) || 0) + 1);
  }
  return { defs, byId, effUse, ctx: { statics: new Map(), macros: new Map(), fns: new Map() }, schema: doc.schema_version, n: defs.size };
}
function fileOf(zeroDir){ return path.join(zeroDir, 'data', 'defs.json'); }
function readDefs(zeroDir){
  const doc = JSON.parse(fs.readFileSync(fileOf(zeroDir), 'utf8'));
  if (doc.schema_version !== 1) console.error('zero-defs: data/defs.json has schema ' + doc.schema_version + ' (this reader knows 1): check a known card before trusting a run');
  let commit = '?'; try { commit = cp.execFileSync('git', ['-C', zeroDir, 'log', '-1', '--format=%h %cs'], { encoding: 'utf8' }).trim(); } catch (e){ commit = '? (not a git checkout)'; }
  const lib = new Set(doc.library || []); const r = build({ library: [...lib], crypt: doc.crypt || [], schema_version: doc.schema_version });
  return Object.assign(r, { commit });
}
function selfTest(){
  let n = 0, f = 0; const eq = (a, b, m) => { n++; const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y){ f++; console.log('FAIL ' + m + ': got ' + x + ', want ' + y); } };
  // invented effect names in the export's shape (theirs stand in the development pairing only, D-140)
  const doc = { schema_version: 1, library: [
    { card: { id: 1, name: 'Alpha, The' }, def: { modes: [ { windows: ['WinOne'], actor: 'WhoOne', requires: ['NeedOne', { NeedN: 2 }], effects: [{ Veil: 1 }, { Boost: { n: 2, limited: true } }] },
      { windows: ['WinOne'], actor: 'WhoOne', requires: [], effects: [{ Layer: { Bearer: { stat: 'Guard', n: 1, during: [], who: 'Any' } } }, { Gate: { on: 'Acting', requires: [{ NeedT: ['Any'] }], then: { Veil: 1 } } }, 'PutDown'] } ],
      abilities: [ { windows: ['WinTwo'], actor: 'Host', requires: [], effects: [{ Strike: { Damage: { n: 2, ranged: true } } }] } ] } },
    { card: { id: 2, name: 'Bêta™' }, def: { modes: [ { windows: [], actor: 'WhoOne', requires: [], effects: [{ Veil: 3 }] } ] } } ], crypt: [] };
  const r = build(doc), a = r.defs.get('the alpha'), b = r.byId.get(2);
  eq([r.n, !!a, !!b, r.defs.get('beta') === b], [2, true, true, true], 'two definitions, by normalised name and by id');
  eq(a.modes[0].reqs, ['NeedOne', 'NeedN'], 'requirements, plain and with a number');
  eq([/Effect::Veil\(1\)/.test(a.modes[0].text), /Effect::Boost \{ n: 2, limited: true \}/.test(a.modes[0].text)], [true, true], 'a call and a struct in the notation the pairing matches');
  eq([/stat: Stat::Guard, n: 1/.test(a.modes[1].text), /Effect::Gate \{ on: On::Acting, requires: &\[Requirement::NeedT/.test(a.modes[1].text), /then: Effect::Veil\(1\)/.test(a.modes[1].text)], [true, true, true], 'a stat layer and a conditional wrapper');
  eq([a.abilities[0].actor, a.abilities[0].effects], [['Host'], ['Strike(Damage)']], 'an ability apart from the modes, an effect split by its variant');
  eq(r.effUse.get('Veil'), 2, 'printed by N: definitions that use the effect');
  const RS = require('./gen-review-sheet.js'); eq(['Alpha, The', 'Bêta™', 'Pentex(TM) Subversion'].map(normName), ['Alpha, The', 'Bêta™', 'Pentex(TM) Subversion'].map(RS.normName), 'normName is gen-review-sheet.js\'s');
  console.log('zero-defs --self-test: ' + (n - f) + ' of ' + n + ' checks passed'); return f === 0;
}
module.exports = { ZERO_DEFS_VERSION, readDefs, build, normName, render, fileOf };
if (require.main === module){
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  if (a.includes('--self-test')) process.exit(selfTest() ? 0 : 1);
  if (!opt('--zero') || !opt('--card')){ console.error('usage: node zero-defs.js --zero DIR --card NAME | --self-test'); process.exit(2); }
  const d = readDefs(opt('--zero')).defs.get(normName(opt('--card'))); if (!d){ console.error('no definition: ' + opt('--card')); process.exit(1); }
  console.log(d.name + ' (' + d.id + ')'); for (const k of ['modes', 'abilities', 'riders']) d[k].forEach((m, i) => console.log('  ' + k + ' ' + i + ': ' + m.text));
}
