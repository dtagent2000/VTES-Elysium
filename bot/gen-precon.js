#!/usr/bin/env node
'use strict';
/* gen-precon.js v1.2.0 (22 Dec 2026, bot v0.7.0, RULINGS D-108, D-150: --embed writes the precons into the bot; v1.1.1 2 Nov 2026, bot v0.6.216: card bundles left out; v1.1.0 bot v0.6.214; v1.0.0 bot v0.6.212) -- the V5 preconstructed decks, built from KRCG's card data.

   Why: the V5 plan (BOARD) makes the V5 precons playable in waves. Their lists are in vtes.json's `sets` data (each card says
   which precon carries it and how many copies), so they are generated, not typed. The four starters the bot already plays
   (malkavian, tremere, nosferatu, ventrue) are the generator's control: it must reproduce them card for card.

   What it does:
   - Builds every precon of the V5 sets (Fifth Edition, its Anarch and Companion sets, Sabbat V5) as a playbook
     {name, crypt:[{name, qty}], library:[{name, qty}]}, the shape of the deck-*.json files and of ARCHETYPES.
   - A card is written under its PRINTED name when the bot's own lookup ladder (exact -> lowercase alias -> FX_NORM index,
     the same three tiers as Bot.fxLookup) resolves that name to the same KRCG card; otherwise under KRCG's full name
     (a vampire whose plain name belongs to another group).
   - Writes deck-<key>.json beside this script for every precon that has no file yet. An existing file is never
     overwritten: it is compared with the generated list instead.
   - Compares by KRCG card id and quantity (so "Pentex(TM) Subversion" and "Pentex™ Subversion" are one card), and also
     compares the decks embedded in elysium-bot.js (ARCHETYPES) with their files.
   - v1.1.0 (V5 wave 2, RULINGS D-102): every precon the bot does not embed carries its combat posture, `combat` (chase / snipe / wave:
     the range doctrine the bot's combat mind reads, DECK_STRATEGY's field for the embedded decks), from the POSTURE table below; a file
     whose posture differs from the table is a DIFF. --posture writes the table's posture into the existing files (that field only).

   Usage (from inside bot/, with vtes.json beside it -- root CLAUDE.md, "Data that is not in git"):
     node gen-precon.js            write the missing deck files, compare the existing ones; exit 1 on any DIFF / unresolved card
     node gen-precon.js --check    write nothing; the same comparisons (a gate-style check after a vtes.json refresh)
     node gen-precon.js --list     print the precon keys with their set, release date and card counts
     node gen-precon.js --posture  write the POSTURE table's `combat` into the existing precon files (their cards are never touched)
     node gen-precon.js --embed    write every deck file the bot does not define by hand into elysium-bot.js's V5_DECKS block (the client's menu offers
                                   ARCHETYPES), and drop the posture from those files: DECK_STRATEGY carries it
   Options: --vtes FILE (default ./vtes.json) · --dir DIR (where deck files live, default this folder)                      */

const fs = require('fs'), path = require('path');

const GEN_PRECON_VERSION = '1.2.0';
/* The combat posture of each precon the bot does not embed (D-102, the owner 29 Oct 2026): chase = the fight is at close range (the strength
   decks: Brujah, Gangrel, Tzimisce, Path of Caine); snipe = long range with a ranged strike or steal in hand (Banu Haqim: Hunger of
   Marduk); every other precon waves (long range defensively). An embedded deck keeps its posture in the bot's DECK_STRATEGY (v1.2.0: checked against this table). */
const POSTURE = { brujah: 'chase', gangrel: 'chase', tzimisce: 'chase', pathcaine: 'chase', banuhaqim: 'snipe' };
const postureOf = key => POSTURE[key] || 'wave';
const BY_HAND = new Set(['malkavian', 'tremere', 'nosferatu', 'ventrue', 'toreador']);   // the starters' postures are rulings of their own (DECK_STRATEGY), not this table's
const V5_SETS = ['Fifth Edition', 'Fifth Edition (Anarch)', 'Fifth Edition (Companion)', 'Sabbat V5'];
const SET_LABEL = { 'Fifth Edition': 'Starter', 'Fifth Edition (Anarch)': 'Anarch', 'Fifth Edition (Companion)': 'Companion', 'Sabbat V5': 'Sabbat' };
const isCrypt = c => (c.types || []).some(t => t === 'Vampire' || t === 'Imbued');

/* The deck key: lowercase letters only ('Banu Haqim' -> banuhaqim, 'Path of Power and the Inner Voice' -> pathpower). No
   hyphen, because the sim's DECK:k=v knob form reads the deck as a word. */
function preconKey(precon){
  const m = /^Path of (\w+)/i.exec(precon);
  return (m ? 'path' + m[1] : precon).toLowerCase().replace(/[^a-z]/g, '');
}

function parseArgs(argv){
  const o = { vtes: path.join(__dirname, 'vtes.json'), dir: __dirname, check: false, list: false };
  for (let i = 2; i < argv.length; i++){
    const a = argv[i];
    if (a === '--check') o.check = true;
    else if (a === '--list') o.list = true;
    else if (a === '--posture') o.posture = true;
    else if (a === '--embed') o.embed = true;
    else if (a === '--vtes') o.vtes = argv[++i];
    else if (a === '--dir') o.dir = argv[++i];
    else if (a === '--help' || a === '-h') o.help = true;
    else { console.error('gen-precon: unknown argument ' + a); process.exit(2); }
  }
  return o;
}

/* KRCG's names for one card: the full name, the printed name, the ASCII form and the listed variants. */
function namesOf(c){ return [c.name, c.printed_name, c._name].concat(c.name_variants || []).filter(Boolean); }

function main(){
  const o = parseArgs(process.argv);
  if (o.help){ console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); return 0; }
  if (!fs.existsSync(o.vtes)){
    console.error('gen-precon: ' + o.vtes + ' is missing -- fetch KRCG\'s vtes.json first (root CLAUDE.md, "Data that is not in git")');
    return 2;
  }
  const B = require(path.join(__dirname, 'elysium-bot.js'));
  const fx = B.loadCardfx(path.join(__dirname, 'elysium-cardfx.json'));
  if (!fx){ console.error('gen-precon: elysium-cardfx.json missing or invalid beside the script'); return 2; }
  const cards = JSON.parse(fs.readFileSync(o.vtes, 'utf8'));
  if (Array.isArray(cards) && cards.length && typeof cards[0].kind === 'string'){ console.error('gen-precon: KRCG\u2019s v5 dump is saved as vtes.json: the tools read the v3 shape built from it -- save the dump as vtes-v5.json beside expansions.json and run node krcg-v5.js (root CLAUDE.md, \u201cData that is not in git\u201d)'); return 2; }   // v1.1.1

  // the bot's own ladder (Bot.fxLookup): exact -> lowercase alias -> client-identical FX_NORM index
  const lookup = n => {
    const hit = k => fx.lib[k] ? { kind: 'lib', key: k } : fx.crypt[k] ? { kind: 'crypt', key: k } : null;
    let h = hit(n); if (h) return h;
    const a = fx.alias[String(n).trim().toLowerCase()]; if (a && (h = hit(a))) return h;
    const v = fx.normIdx.get(B.FX_NORM(n)); if (v && (h = hit(v))) return h;
    return null;
  };
  // KRCG id by any exact name form; a form two cards share is left out (the ladder decides those)
  const idBy = new Map(), shared = new Set();
  for (const c of cards) for (const n of new Set(namesOf(c))){
    if (idBy.has(n) && idBy.get(n) !== c.id) shared.add(n); else idBy.set(n, c.id);
  }
  shared.forEach(n => idBy.delete(n));
  // a deck line -> the KRCG id: through the bot's ladder first (the key it plays), then the name itself
  const idOf = n => { const h = lookup(n); return (h && idBy.get(h.key)) || idBy.get(n) || null; };

  // build every V5 precon from the cards' sets data
  const decks = new Map();
  for (const c of cards) for (const s of V5_SETS) for (const e of ((c.sets || {})[s] || [])){
    if (!e || !e.precon) continue;
    const key = preconKey(e.precon);
    if (!decks.has(key)) decks.set(key, { key, set: s, precon: e.precon, release: e.release_date || '', crypt: [], library: [] });
    const d = decks.get(key);
    if (d.set !== s) throw new Error('precon key ' + key + ' appears in two sets (' + d.set + ', ' + s + ')');
    const printed = c.printed_name || c._name || c.name;
    const name = idOf(printed) === c.id ? printed : c.name;
    (isCrypt(c) ? d.crypt : d.library).push({ name, qty: +e.copies || 1, id: c.id });
  }
  /* v1.1.1 (2 Nov 2026, KRCG's v5 dump through krcg-v5.js): a 'Precon' occurrence is a fixed print run, not always a deck --
     Secrets of New York (54 cards) and Noites Brasileiras (54) are bundles of the Fifth Edition set. A deck has a legal size
     (12+ crypt, 60+ library); the rest is left out, named once. */
  for (const d of [...decks.values()]){ const cc = d.crypt.reduce((s, x) => s + x.qty, 0), ll = d.library.reduce((s, x) => s + x.qty, 0);
    if (cc < 12 || ll < 60){ decks.delete(d.key); if (!o.list) console.log('not a deck: ' + d.set + ' / ' + d.precon + ' (' + cc + ' crypt / ' + ll + ' library) -- a card bundle, left out'); } }
  const order = [...decks.values()].sort((a, b) => V5_SETS.indexOf(a.set) - V5_SETS.indexOf(b.set) || a.precon.localeCompare(b.precon));
  const count = list => list.reduce((s, x) => s + x.qty, 0);
  const deckName = d => 'V5 ' + SET_LABEL[d.set] + ' — ' + d.precon + ' (Black Chantry ' + String(d.release).slice(0, 4) + ')';

  if (o.list){
    order.forEach(d => console.log(d.key.padEnd(12) + ' ' + (d.set + ' / ' + d.precon).padEnd(55) + ' ' + d.release + '  crypt ' + count(d.crypt) + ' / library ' + count(d.library)));
    return 0;
  }

  // compare a playbook with a generated deck by KRCG id and quantity
  const byId = (list, what) => { const m = new Map(), bad = [];
    for (const x of list){ const id = idOf(x.name); if (!id){ bad.push(what + ' "' + x.name + '" resolves to no KRCG card'); continue; } m.set(id, (m.get(id) || 0) + (+x.qty || 1)); }
    return { m, bad }; };
  const nameOfId = new Map(cards.map(c => [c.id, c.name]));
  function diff(book, gen, la, lb){
    const out = [];
    for (const part of ['crypt', 'library']){
      const a = byId(book[part] || [], part), b = byId(gen[part], part);
      out.push(...a.bad, ...b.bad);
      for (const id of new Set([...a.m.keys(), ...b.m.keys()])){
        if ((a.m.get(id) || 0) !== (b.m.get(id) || 0)) out.push(part + ' ' + nameOfId.get(id) + ': ' + la + ' ' + (a.m.get(id) || 0) + ', ' + lb + ' ' + (b.m.get(id) || 0));
      }
    }
    return out;
  }

  let bad = 0, wrote = 0;
  const embedded = k => Object.prototype.hasOwnProperty.call(B.ARCHETYPES, k);
  if (o.embed){   // v1.2.0 (D-108, D-150): the block between the markers is this tool's; a deck written there by hand is lost
    const bot = path.join(__dirname, 'elysium-bot.js'), src = fs.readFileSync(bot, 'utf8'), A = '/* V5_DECKS (gen-precon.js --embed) */\n', Z = '/* end of V5_DECKS */\n', i = src.indexOf(A), j = src.indexOf(Z);
    if (i < 0 || j < i){ console.error('gen-precon: elysium-bot.js has no V5_DECKS block'); process.exit(2); }
    const own = new Set((/const ARCHETYPES = Object\.assign\(\{([^}]*)\}/.exec(src) || ['', ''])[1].split(',').map(x => x.split(':')[0].trim()));
    const rows = order.filter(d => !own.has(d.key) && fs.existsSync(path.join(o.dir, 'deck-' + d.key + '.json'))).map(d => { const f = path.join(o.dir, 'deck-' + d.key + '.json'), book = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (book.combat !== undefined){ delete book.combat; fs.writeFileSync(f, JSON.stringify(book) + '\n'); }
      const L = x => '[' + x.map(c => JSON.stringify({ name: c.name, qty: c.qty })).join(',') + ']'; return '  ' + d.key + ': { name: ' + JSON.stringify(book.name) + ', crypt: ' + L(book.crypt) + ',\n    library: ' + L(book.library) + ' }'; });
    fs.writeFileSync(bot, src.slice(0, i) + A + 'const V5_DECKS = {\n' + rows.join(',\n') + '\n};\n' + src.slice(j));
    console.log('gen-precon --embed: ' + rows.length + ' decks written into elysium-bot.js'); return;
  }
  for (const d of order){
    const file = path.join(o.dir, 'deck-' + d.key + '.json');
    const unresolved = d.crypt.concat(d.library).filter(x => !lookup(x.name)).map(x => x.name);
    const gen = Object.assign({ name: deckName(d) }, embedded(d.key) ? null : { combat: postureOf(d.key) }, { crypt: d.crypt.map(({ name, qty }) => ({ name, qty })), library: d.library.map(({ name, qty }) => ({ name, qty })) });
    let state;
    if (fs.existsSync(file)){
      let book = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (o.posture && !o.check && !embedded(d.key) && book.combat !== postureOf(d.key)){   // v1.1.0: the posture field only -- name, crypt and library stay as they are
        book = Object.assign({ name: book.name, combat: postureOf(d.key) }, book, { combat: postureOf(d.key) });
        fs.writeFileSync(file, JSON.stringify(book) + '\n'); wrote++;
      }
      const dd = diff(book, d, 'file', 'generated');
      if (!embedded(d.key) && book.combat !== postureOf(d.key)) dd.push('combat posture: file ' + (book.combat || '(none)') + ', table ' + postureOf(d.key));
      if (embedded(d.key) && book.combat !== undefined) dd.push('combat posture in the file of an embedded deck (the bot\'s DECK_STRATEGY carries it)');
      if (embedded(d.key) && !BY_HAND.has(d.key) && B.DECK_STRATEGY && (B.DECK_STRATEGY[d.key] || {}).combat !== postureOf(d.key)) dd.push('combat posture: DECK_STRATEGY ' + ((B.DECK_STRATEGY[d.key] || {}).combat || '(none)') + ', table ' + postureOf(d.key));   // v1.2.0
      state = dd.length ? 'DIFF  ' + dd.join('; ') : 'IDENTICAL (by KRCG id and quantity' + (embedded(d.key) ? '' : '; posture ' + book.combat) + ')';
      if (dd.length) bad++;
    } else if (o.check){
      state = 'NO FILE (run without --check to write it)'; bad++;   // a precon KRCG added since the last run is a finding, not a pass
    } else {
      fs.writeFileSync(file, JSON.stringify(gen) + '\n');
      state = 'written'; wrote++;
    }
    if (unresolved.length){ bad++; state += '  UNRESOLVED by the bot: ' + unresolved.join(', '); }
    console.log(('deck-' + d.key + '.json').padEnd(24) + ' ' + String(count(d.crypt)).padStart(2) + ' crypt / ' + String(count(d.library)).padStart(2) + ' library  ' + state);
  }
  // the decks embedded in elysium-bot.js against their files (BOARD: embedded and duplicated until decks become data)
  for (const k of Object.keys(B.ARCHETYPES)){
    const file = path.join(o.dir, 'deck-' + k + '.json');
    if (!fs.existsSync(file)){ console.log(('ARCHETYPES.' + k).padEnd(24) + ' no deck file (embedded only)'); continue; }
    const dd = diff(B.ARCHETYPES[k], JSON.parse(fs.readFileSync(file, 'utf8')), 'embedded', 'file');
    if (dd.length) bad++;
    console.log(('ARCHETYPES.' + k).padEnd(24) + ' ' + (dd.length ? 'DIFF  ' + dd.join('; ') : 'equals deck-' + k + '.json'));
  }
  console.log('gen-precon v' + GEN_PRECON_VERSION + ': ' + order.length + ' precons' + (o.check ? '' : ', ' + wrote + ' written') + ', ' + (bad ? bad + ' problem(s)' : 'no problems'));
  if (o.check && o.posture) console.log('gen-precon: --posture with --check writes nothing');
  return bad ? 1 : 0;
}

if (require.main === module) process.exit(main());
module.exports = { preconKey, V5_SETS, GEN_PRECON_VERSION, POSTURE, postureOf };
