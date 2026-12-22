#!/usr/bin/env node
'use strict';
/* ============================================================
   rules-audit.js v1.0.1 (client v2.6.195) -- one table, two readers of the cards
   ------------------------------------------------------------
   The client's rules engine reads a card's numbers from its text when the card is played (RULES.modes). The bots read theirs from
   the compiled library (elysium-cardfx.json). At one table the two must say the same thing: this tool compares them, mode by mode,
   for every action modifier and reaction card (stealth, intercept, bleed, reduction, bounce, votes, an action's own stealth).

   Usage
     node rules-audit.js <vtes.json> [elysium-cardfx.json] [types]
       vtes.json   KRCG's card file, OUTSIDE the repository (it is not ours to commit)
       the library the bot bundle beside this file, else the repository root's
       types       comma list of the library's own type keys (default: mod,react)

   Exit 0 = every number agrees, or is one the player gives (X, "for each"), or is explained in KNOWN. Exit 1 = a new difference.
   A dev tool, not a CI gate: it needs KRCG's file.
   ============================================================ */
const fs = require('fs'), path = require('path');
const RULES = require('./elysium-rules.js');

const KEYS = { stealth:'st', intercept:'ic', bleed:'bl', reduce:'red', bounce:'bounce', votes:'votes', actStealth:'ast' };   // the library's key -> the engine's
const KNOWN = {   // read by hand against KRCG's text: both are right, about different halves of the card
  'The Eldest Are Kholo||votes': 'the library models the reaction (+1 vote), the engine reads the action modifier first (+2 votes)',
  'Melange|AUS|bleed': 'the library notes what the card gives in a later bleed (burn it: +1), the engine only what it gives when it is played',
  'Draught of the Soul|AUSQUI|bleed': 'the same: +1 bleed against one Methuselah for as long as the card is on the vampire, nothing in this action'
};

function main(argv){
  const [cards, lib, types] = argv; if(!cards){ console.error('usage: node rules-audit.js <vtes.json> [elysium-cardfx.json] [types]'); return 2; }
  const libPath = lib || [path.join(__dirname, 'elysium-cardfx.json'), path.join(__dirname, '..', 'elysium-cardfx.json')].find(p => fs.existsSync(p));
  const by = {}; JSON.parse(fs.readFileSync(cards, 'utf8')).forEach(c => { if(c.kind === 'Library') by[c.printed_name] = c; });
  const fx = JSON.parse(fs.readFileSync(libPath, 'utf8')).lib, T = (types || 'mod,react').split(',');
  let n = 0, ok = 0, ask = 0, known = 0; const bad = [];
  for(const name of Object.keys(fx)){
    const e = fx[name], c = by[name]; if(!c || !(e.t || []).some(t => T.includes(t))) continue;
    const M = RULES.modes(c.text);
    (e.modes || []).forEach(m => {
      const at = m.at == null ? '' : String(m.at).split('+').join(''), f = m.fx || {};
      for(const k of Object.keys(KEYS)){
        if(f[k] == null || typeof f[k] === 'object') continue; n++;
        const L = M.filter(x => (x.at || []).join('') === at), L2 = L.length ? L : at === '' ? M : M.filter(x => (x.at || []).some(y => y === at));   // the engine carries a card's first, level-less line into every level
        const get = x => k === 'actStealth' && x.ast === undefined ? x.st : x[KEYS[k]];   // 'As above, with +1 stealth' on an action card is the action's own
        const v = L2.map(get).find(x => x !== undefined);
        if(v === f[k] || (f[k] === true && v)) ok++;
        else if(L2.some(x => x.ask) || f[k] === 'X' || f[k] === 'all') ask++;
        else if(KNOWN[name + '|' + at + '|' + k]) known++;
        else bad.push('  ' + name + ' [' + at + '] ' + k + ': library ' + JSON.stringify(f[k]) + ', engine ' + JSON.stringify(v));
      }
    });
  }
  console.log('rules-audit: ' + n + ' numbers, ' + ok + ' agree, ' + ask + ' are the player\'s to give, ' + known + ' known, ' + bad.length + ' differ');
  if(bad.length) console.log(bad.join('\n'));
  return bad.length ? 1 : 0;
}
process.exit(main(process.argv.slice(2)));
