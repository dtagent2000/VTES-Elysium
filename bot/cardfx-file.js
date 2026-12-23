'use strict';
/* cardfx-file.js -- the library from the shared card file (planning/SPEC-A-cards.md, section 8): one card's lines (elysium-cards.json) written as an entry of the format the bots run on (docs/specs/elysium-cardfx-design.md).
   cardfx-compile.js calls it for every library card; the hand entries are laid over what it makes, as they were over the pattern reading.

   THE RULES IT KEEPS
     - A fact the file is not sure of (`ask`), a sentence it has no words for (`rest`) and a condition in the card's own words (`if: [{ text }]`) are never taken as known. The mode is written, so that a reader of what another seat plays
       still sees its numbers, and it says why no finder of mine may play it: `no: '<why>'` (_modeUsableBy asks it).
     - A condition a finder reads becomes that finder's key (onlyBleed, onlyDirected, plusIf, ifBled, blockGrant ...). Any other keeps the mode closed the same way (`no: 'if ...'`).
     - An effect that is optional ('can') and that no key says is left out: not using it is legal. One that is not optional has to be carried out: a mode with such a one is closed too (`no: 'fx ...'`), but for the effects that cost its
       player nothing when they are forgotten (SAFE below).
     - What is judgement (worth, handlers, notes) is no fact of a card and stays with the hand entries.

   fromFile(c, rec) -> { e: the entry (no src), left: [{ i: the line, at, what }] }   c: the file's card, rec: KRCG's record in the v3 shape (its printed cost, Disciplines and clans: structured fields; no text is read here)
   node cardfx-file.js --card NAME       one card's entry beside its lines
   node cardfx-file.js --left [WORD]     what this format cannot say, counted
   node cardfx-file.js --compare [KEY]   the file held against the hand entries (compare, below)                                                                                                                                             */

const { sentences } = require('./elysium-rules.js');
const CHEAP = /^that (?:costs less than 3 pool and )?inflicts neither aggravated nor 4 or more damage with a regular strike$/, NOT3 = a => a.none === undefined || same(a.none, [{ cost: { of: 'pool', min: 3 } }]);
const IDLE = /\breplace this card,? (?:instead )?you (?:can|may)\b/i;      // a sentence of `rest` that offers its player something and asks nothing: what may become of the card where it would be replaced
const TYPE = { master: 'master', event: 'event', action: 'action', political: 'political', equip: 'equip', retain: 'retainer', ally: 'ally', mod: 'mod', react: 'react', combat: 'combat', power: 'power', conviction: 'conviction' };
const FACE = { modifier: 'mod', reaction: 'react', combat: 'combat', action: 'action', master: 'master' };
const NOBLEED = ['anarch', 'card', 'diab', 'employ', 'equip', 'hunt', 'leave', 'political', 'recruit', 'rescue', 'rush', 'theft'];
const LATER = { combat: 'combat', action: 'action', discard: 'discard', unlock: 'unlock', influence: 'influence' };
const TITLES = ['prince', 'justicar', 'primogen', 'bishop', 'archbishop', 'cardinal', 'inner circle', 'regent', 'seneschal', 'baron', 'imperator', 'magaji', 'prime minister', 'priscus', 'kholo'];
const arr = x => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]), isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), num = v => typeof v === 'number' && isFinite(v);
const only = (o, ...ks) => isObj(o) && Object.keys(o).every(k => k === 'raw' || (k === 'for' && o.for === true) || ks.includes(k));      // an object with no key beside these (raw is the text, no fact; for: true on an aim only says that it does its target good)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), uniq = L => [...new Set(L)];

/* ---- directed? `true`, `false`, 'never' (undirected, whoever controls it) and 'aim': directed when what it is aimed at is somebody else's. The bots aim what does its target good (`aim.for`) at their own and anything else at somebody else's ---- */
const directed = l => l.dir === true || (l.dir === 'aim' && !(isObj(l.aim) && l.aim.for));

/* ---- the levels: ['ani','pro'] both -> 'ani+pro'; any -> one mode each ---- */
const levelsOf = l => (!arr(l.at).length ? [null] : l.any ? l.at.slice() : [l.at.join('+')]);

/* ---- a key of an effect that no row below asks about changes what the effect does ('the initial strike', 'the next damage', 'unless they pay'): such an effect is never written as if the key were not there ---- */
const READ = new Set(['raw', 'do', 'n', 'to', 'of', 'for', 'if', 'when', 'kind', 'from', 'opt', 'ranged', 'limited', 'aggr', 'pay', 'plus', 'how', 'unpreventable', 'env', 'press', 'free', 'paid', 'range', 'set', 'via', 'sure', 'life', 'max', 'first', 'queued', 'normal', 'but', 'early', 'fx']), strange = e => Object.keys(e).some(k => !READ.has(k) && !(k === 'next' && e.do === 'cost') && !(k === 'lim' && e.lim && e.lim.n === 1 && ['action', 'referendum'].includes(e.lim.per)));      // once an action is what a finder does with it

/* ---- a condition that no finder has a word for, but the table can answer (who acts, blocks or fights, the kind of the action, a number of cards or of pool): the mode carries it as the file has it (`if`), and the bots
   have it judged when they weigh the mode (_ipIfOk, RULES.inplay.judge). One in the card's own words nobody can judge ---- */
const JUDGED = new Set(['act', 'dir', 'atMe', 'range', 'round', 'pool', 'count', 'is', 'involves', 'at', 'requires', 'attempts', 'phase', 'inReferendum']), wordy = x => isObj(x) || Array.isArray(x) ? (Array.isArray(x) ? x.some(wordy) : x.text !== undefined || x.left !== undefined || Object.keys(x).some(k => k !== 'raw' && wordy(x[k]))) : false;
const judged = c => { const k = Object.keys(c)[0], v = c[k]; return ['either', 'any'].includes(k) ? arr(v).every(L => arr(L).every(judged)) : k === 'not' ? arr(v).every(judged) : JUDGED.has(k) && !wordy(c); }, later = (x, c, w) => (judged(c) ? !!(x.mo.if = (x.mo.if || []).concat([c])) : x.shut(w));

/* ---- the conditions of a whole line: each is a finder's key, implied by what the line does, or a reason to keep the mode closed ---- */
function lineConds(l, x){
  const f = arr(l.fx), just = (...ds) => f.length > 0 && f.every(e => ds.includes(e.do)), bled = f.some(e => (e.do === 'bleed' && !e.if) || e.do === 'retarget'), acts = arr(l.if);
  const isBleed = acts.some(c => c.act === 'bleed'), atMe = acts.some(c => c.atMe);
  for (const c of acts){ const k = Object.keys(c)[0], v = c[k]; if (f.some(e => e.do === 'fight' && e.queued) && ((k === 'is' && v.who === 'foe' && only(v.a, 'ready')) || (k === 'text' && v === 'no combat is queued already') || (k === 'again' && v === false))) continue;      // both asked where it is played (_ipPsyche)
    if (k === 'act'){ if (v === 'bleed'){ if (x.face !== 'react' || !(bled || (atMe && x.unlocks))) x.mo.onlyBleed = true; continue; } if (same(arr(v).slice().sort(), NOBLEED)){ x.mo.notBleed = true; continue; }
      if (v === 'political' && (arr(l.when).includes('polling') || just('votes'))) continue; if (v === 'political' && x.isAct) continue; later(x, c, 'if act ' + arr(v).join('/')); continue; }
    if (k === 'auto' && v === false && arr(l.when).includes('polling')) continue;      // 'not on a referendum that passes by itself': the bots hold no poll for one (L12.autoPass)
    if (k === 'atMe'){ if (!(isBleed && (bled || x.unlocks))) x.mo.onlyDirected = true; continue; }
    if (k === 'range'){ x.mo.req = Object.assign(x.mo.req || {}, v === 'close' ? { rangeClose: true } : { rangeLong: true }); continue; }
    if (k === 'round'){ if (v === 'later') x.mo.req = Object.assign(x.mo.req || {}, { notFirstRound: true }); else later(x, c, 'if round 1'); continue; }
    if (k === 'edge' && v === 'me'){ x.edge = true; continue; }
    if (k === 'success' && v === 'bleed'){ x.success = true; x.mo.onlyBleed = true; continue; } if (k === 'success' || k === 'blocked' || k === 'passed'){ x[k] = v; continue; }
    if (k === 'dir' && x.face === 'mod' && f.some(e => ['stealth', 'bleed'].includes(e.do) && self(e))){ x.dirIf = v; continue; }
    if (k === 'pool' && v.of === 'target' && num(v.max) && v.min === undefined){ x.mo.req = Object.assign(x.mo.req || {}, { targetPoolMax: v.max }); continue; }
    if (k === 'is' && v.who === 'actor' && only(v.a, 'kind', 'side') && v.a.side === 'predator'){ x.mo.onlyPredatorActs = true; if (v.a.kind && v.a.kind !== 'minion') later(x, { is: { who: 'actor', a: { kind: v.a.kind } } }, 'if is actor ' + v.a.kind); continue; }
    if (k === 'is' && v.who === 'actor' && only(v.a, 'noDisc', 'kind') && v.a.noDisc && (!v.a.kind || v.a.kind === 'minion')){ x.mo.notActorDisc = v.a.noDisc; continue; }
    if (k === 'text'){ const m = /^(?:this (?:vampire|minion) has not played a card named (.+?) during this action|no card named (.+?) has been played during this action)$/.exec(v); if (m){ x.e.notWith = uniq(arr(x.e.notWith).concat([m[1] || m[2]])); continue; } }      // 'cannot play both X and Y during the same action'
    if (k === 'is' && v.who === 'self' && only(v.a, 'ready') && v.a.ready === true) continue;                                                              // whoever plays a card is ready
    later(x, c, 'if ' + k + (k === 'is' ? ' ' + v.who : k === 'text' ? '' : ' ' + JSON.stringify(v))); }
}
/* ---- the condition of one effect: what kind of rider it makes of it, or null when no reader knows it ---- */
function fxCond(list, x){
  const L = arr(list); if (!L.length) return { k: '' }; if (L.length === 1){ const c = L[0], k = Object.keys(c)[0], v = c[k];
    if (k === 'success' && (v === true || v === 'bleed')) return { k: 'success' }; if (k === 'blocked' && v === true) return { k: 'blocked' }; if (k === 'blockedBy') return { k: 'blocks' }; if (k === 'passed') return { k: 'passed' };
    if (k === 'dir') return { k: 'plus', if: v ? { actDirected: true } : { actUndirected: true } };
    if (k === 'is' && v.who === 'self' && only(v.a, 'clans', 'kind') && arr(v.a.clans).length === 1) return { k: 'plus', if: { selfClan: v.a.clans[0] } };
    if (k === 'is' && v.who === 'self' && only(v.a, 'titled', 'kind', 'clans') && v.a.titled === true && (!v.a.clans || same(v.a.clans, x.clans))) return { k: 'plus', if: { selfTitled: true } };
    if (k === 'is' && v.who === 'actor' && only(v.a, 'titled', 'kind') && v.a.titled === true) return { k: 'plus', if: { actorTitled: true } };
    if (k === 'is' && v.who === 'actor' && only(v.a, 'sects', 'kind') && arr(v.a.sects).length === 1) return { k: 'plus', if: { actorSect: v.a.sects[0] } }; }
  if (L.length === 2){ const ks = L.map(c => Object.keys(c)[0]), round1 = L.some(c => c.round === 1); if (round1 && ks.includes('blocked') && L.some(c => c.blocked === true)) return { k: 'blocked', r1: true }; if (round1 && ks.includes('blockedBy')) return { k: 'blocks', r1: true };
    if (ks.includes('success') && L.some(c => c.act === 'bleed') && L.some(c => c.success === true)) return { k: 'success' }; }
  return null;
}

/* ---- what the words of a play line are in the bots' keys ----
   One row a word: (e, x, put) -> true when it is said, false when no key says it. put(key, value) writes on the mode; x: the line's face, its action, its types. Whom an effect reaches: SELF is the one who plays it. */
const self = e => e.to === undefined || e.to === 'self', plainMod = (e, ...ks) => Object.keys(e).every(k => ['do', 'n', 'to', 'opt', 'limited'].includes(k) || ks.includes(k));
const YOUNGER = f => only(f, 'any', 'side', 'n') && f.any.length === 2 && f.any.some(a => a.kind === 'ally') && f.any.some(a => a.kind === 'vampire' && a.younger);
const vsWho = to => (to === 'blocker' ? ['this'] : !isObj(to) ? null : only(to, 'kind') ? ({ ally: ['ally'], vampire: ['younger', 'older', 'same'] })[to.kind] || null : only(to, 'kind', 'younger') && to.kind === 'vampire' ? ['younger'] : YOUNGER(to) ? ['ally', 'younger'] : null);
const l0 = x => x.isAct && x.l.act === 'bleed';
const PLAY = {
  bleed(e, x, put){
    if (e.max && e.n === undefined && l0(x)) return put('bleedMax', e.max); if (e.set === 0 && x.face === 'react') return put('reduce', 'all'); if (!(num(e.n) || e.n === 'X')) return false;
    if (x.face === 'react' && num(e.n) && e.n < 0 && (e.to === 'actor' || e.to === undefined)) return put('reduce', -e.n); if (e.n < 0) return false;
    if (!self(e) && e.to !== 'actor') return false; if (e.for && e.for !== 'action') return false; if (e.limited) x.e.limited = true; else if (x.face === 'mod') x.mo.unlimited = true;
    if (x.isAct && x.l.act !== 'bleed') return false; return put('bleed', e.n); },
  stealth(e, x, put){ if (e.set === 0 && e.to === 'actor' && x.face === 'react') return put('stealthToZero', true); if (!self(e) || e.for || !(num(e.n) && e.n > 0) || !(x.face === 'mod')) return x.other && num(e.n) && e.to === 'actor' ? put('stealthOther', { n: e.n }) : false;
    if (x.other) return put('stealthOther', { n: e.n }); if (x.l.early || e.early) x.term({ k: 'stealth', n: e.n }); return put('stealth', e.n); },
  intercept(e, x, put){ if (num(e.n) && e.n < 0 && x.face === 'mod'){ const w = vsWho(e.to); if (!w && x.told && isObj(e.to) && only(e.to, 'kind') && e.to.kind === 'minion') return x.term({ k: 'malus', n: -e.n }); return w ? put('icpVs', { n: e.n, who: w }) : false; } if (!self(e) || e.for || !(num(e.n) && e.n > 0)) return false; if (e.pay){ if (!only(e.pay, 'blood') || !num(e.pay.blood)) return false; put('interceptPaid', e.n); return put('interceptPaidBlood', e.pay.blood); } return x.face === 'react' || x.face === 'mod' ? put('intercept', e.n) : false; },
  votes(e, x, put){ if (e.of === 'against' && num(e.n) && x.face === 'react') return put('votesBonus', e.n); if (e.of || !self(e) || !(num(e.n) && e.n > 0)) return false; return put('votes', e.n); },
  strike(e, x, put){
    if ((e.to && e.to !== 'foe') || e.of !== undefined) return false; const one = !e.for || e.for === 'strike', ag = e.aggr === true, fine = () => { if (ag) put('aggr', true); if (e.ranged) put('ranged', true); if (e.sure) put('undodge', true); return true; };
    if (!one){ if (e.kind === 'hand' && ag && !e.plus && ['round', 'combat', 'action'].includes(e.for)){ if (x.l.when === 'beforeRange' && e.for !== 'combat') x.shut('when beforeRange'); return put('aggrHands', e.for); } if (e.kind === 'steal' && num(e.n) && e.for === 'round' && x.l.when === 'beforeRange'){ put('stealGrant', e.n); if (e.ranged) put('ranged', true); return true; } return false; }
    if (e.kind === 'ends'){ put('combatEnds', true); return put('strikeCE', true); } if (e.kind === 'dodge') return put('dodge', true); if (e.kind === 'steal' && num(e.n)){ put('stealBlood', e.n); return fine(); }
    if (e.kind === 'hand'){ put('handStrike', true); put('handBonus', num(e.plus) ? e.plus : 0); return fine(); }
    if (e.kind === 'damage'){ if (num(e.n)){ put('strike', e.n); return fine(); } if (num(e.plus)){ put('strBonus', e.plus); return fine(); } } return false; },
  strikes(e, x, put){ if (!(num(e.n) && e.n > 0) || !self(e) || (e.for && e.for !== 'round') || (e.kind && e.kind !== 'any')) return false; put('addStrike', e.n); if (e.limited) put('addStrikeLimited', true); return true; },
  maneuver(e, x, put){ if (!(e.n === 1 || e.n === undefined) || !self(e)) return false; if (x.rush && (e.when === 'range' || e.for === 'combat')) return e.range ? false : put('maneuverGrant', 1); if (e.for || x.face !== 'combat') return false; put('maneuver', true); if (e.range) put('maneuverTo', e.range); return true; },
  press(e, x, put){ if (!(e.n === 1 || e.n === undefined) || !self(e) || e.pay) return false; if (x.rush && (e.when === 'press' || e.for === 'combat')){ put('pressGrant', 1); if (e.press) put('pressDir', e.press); return true; } if (x.face !== 'combat' || e.for === 'combat') return false;
    if (e.press) x.mo.pressDir = e.press; return ['press', 'prevent'].some(w => arr(x.l.when).includes(w)) && !x.kinds.has('maneuver') && !x.kinds.has('strike') ? put('press', true) : put('pressOpt', 'round'); },      // a card of the press step, the press of a prevention (Hidden Strength), or one that comes with something else and lasts the round [advanced:4.8]
  prevent(e, x, put){ if (!self(e) || e.for || e.when || e.pay || x.face !== 'combat' || (e.of !== undefined && !['strike', 'this', 'any'].includes(e.of))) return false; if (e.aggr === false) put('preventNonAggr', true); else if (e.aggr === true) return false; if (e.n === 'X'){ put('preventX', true); if (x.fx.prevent === undefined) put('prevent', 0); }
    else if (e.n === 'all' || num(e.n)){ if (num(e.n) && num(x.fx.prevent)) x.fx.prevent = x.fx.prevent + e.n; else put('prevent', e.n); } else return false; if (!e.of || e.of === 'any') x.anySource = true; return true; },
  ends(e, x, put){ return x.face === 'combat' && !e.when ? put('combatEnds', true) : false; },
  retarget(e, x, put){ return e.to === 'aim' && !e.of ? put('bounce', true) : false; },
  wake(e, x, put){ return self(e) ? put('wake', true) : false; },
  unlock(e, x, put){ return self(e) ? put('unlock', true) : false; },
  attempt(e, x, put){ return self(e) && (x.unlocks || (x.face === 'react' && (x.kinds.has('intercept') || arr(x.l.fx).some(q => arr(q.if).some(c => c.blockedBy === 'self'))))) ? true : false; },      // 'this Anarch attempts to block. +1 intercept': played in that attempt
  lock(e, x, put){ if (self(e) && !e.when && !e.if){ x.mo.lock = true; return true; } return false; },
  blood(e, x, put){
    const a = e.to === 'aim' ? x.l.aim : isObj(e.to) ? e.to : null, unc = a && a.where === 'uncontrolled' && a.side === 'mine' && (!a.kind || a.kind === 'vampire'); if (e.for || e.set !== undefined) return false;
    if (num(e.n) && e.n > 0 && unc && only(a, 'kind', 'side', 'where', 'younger', 'clans', 'n')){ if (a.n && a.n !== 1) return false; put('bloodAdd', e.n); put('bloodAddTo', 'unc'); if (a.younger) put('bloodAddYounger', true); if (a.clans) put('bloodAddClan', a.clans.length === 1 ? a.clans[0] : a.clans); return true; }
    if (num(e.n) && e.n > 0 && a && (!a.side || a.side === 'mine') && only(a, 'kind', 'side', 'ready', 'for') && a.ready && a.kind === 'vampire'){ put('bloodAdd', e.n); return put('bloodAddTo', 'own-ready'); }
    if (num(e.n) && e.n < 0 && (a || e.to === 'foe' || e.to === 'blocker' || e.to === 'actor') && !unc && !(a && a.side === 'mine')){ put('bloodBurn', -e.n); return x.isAct ? 'part' : false; } return false; },
  pool(e, x, put){ if (num(e.n) && e.n > 0 && (e.to === 'me' || self(e))) return put('poolGain', e.n) && 'part'; if (num(e.n) && e.n < 0 && (e.to === 'prey' || e.to === 'target' || (e.to === 'aim' && x.l.aim && x.l.aim.kind === 'seat'))) return put('poolDmg', -e.n); return false; },
  torpor(e, x, put){ if (e.to === 'aim' || e.to === 'foe' || e.to === 'blocker') return put('torpor', true) && 'part'; if (self(e) && e.when === 'after') return put('selfTorpor', true); return false; },
  damage(e, x, put){
    if (self(e) && num(e.n) && e.unpreventable && (!e.when || e.when === 'after')){ put('selfDmg', e.n); if (e.aggr) put('selfAggr', true); return true; }
    if (e.to === 'foe' && e.env && e.for === 'combat' && num(e.n) && !e.if && e.when === 'strike' && x.l.when === 'beforeRange') return put('envDmgPerRound', e.n); return false; },
  strength(e, x, put){ if (!self(e)) return false; if (num(e.set) && x.l.when === 'beforeRange') return put('strengthSet', e.set); if (x.l.when === 'beforeRange' && (!e.for || e.for === 'combat') && num(e.n) && e.n > 0) return put('strengthCombat', e.n); return false; },
  fight(e, x, put){ if (e.to !== 'aim' || e.queued || e.from) return false; const a = x.l.aim || {}, two = only(a, 'kind', 'side', 'ready'); let to = null;
    if (two && (!a.kind || a.kind === 'minion')) to = ''; else if (two && a.kind === 'vampire') to = 'vampire'; else if (only(a, 'kind', 'side', 'ready', 'locked') && a.locked && (!a.kind || a.kind === 'minion')) to = 'locked'; else if (only(a, 'kind', 'side', 'ready', 'younger') && a.younger) to = 'younger'; else if (only(a, 'kind', 'side', 'ready', 'older') && a.older) to = 'older';
    if (to === null) return false; put('rush', true); if (to) put('rushTo', to); return true; },
  cannot(e, x, put){
    if (e.of === 'strike' && e.but === 'hand' && e.for === 'round' && e.to === 'each') return put('restrictHandStrike', true);
    if (e.of === 'block' && (e.for === 'action' || !e.for) && x.isAct && x.l.act === 'bleed' && !e.if && isObj(e.to)){ const t = only(e.to, 'kind') && e.to.kind === 'ally' ? { k: 'allies' } : only(e.to, 'kind', 'titled') && e.to.titled === true ? { k: 'titled' } : null; if (t){ x.fx.actTerms = arr(x.fx.actTerms).concat([t]); return true; } }      // 'Allies cannot block this action', on an action card
    if (e.of === 'block' && e.to === 'blocker' && x.fx.cancelBlock) return true;      // '... and cannot attempt to block this action again': a cancelled attempt is that already
    if (e.of === 'block' && (e.for === 'action' || !e.for) && x.face === 'mod' && !e.if){ const t = e.to, a = t === 'aim' ? x.l.aim : t; if (!isObj(a)) return false;
      if (t !== 'aim' && only(a, 'kind')){ if (a.kind === 'ally' && x.told) return x.term({ k: 'allies' }); return put('blockBar', a.kind === 'vampire' ? 'vampires' : a.kind === 'ally' ? 'allies' : 'all'); } if (t !== 'aim' && only(a, 'kind', 'titled') && a.titled) return x.told ? x.term({ k: 'titled' }) : put('blockBar', 'titled'); if (t !== 'aim' && x.told && only(a, 'kind', 'none') && a.kind === 'ally' && a.none.length === 1 && only(a.none[0], 'breeds') && a.none[0].breeds.length === 1) return x.term({ k: 'alliesBut', but: a.none[0].breeds[0] });
      if (t === 'aim' && x.l.when === 'announce' && only(a, 'kind', 'younger', 'locked', 'side', 'may')){ const pick = a.younger ? 'younger' : a.locked ? 'locked' : a.kind === 'vampire' ? 'vampire' : a.kind === 'minion' || !a.kind ? 'minion' : null; if (pick) return x.term({ k: 'noBlock', pick }); } if (t === 'aim') return put('blockBar', 'chosen'); return put('blockBar', 'cond') && false; }
    if (e.of === 'react' && e.to === 'aim' && x.face === 'mod' && x.l.when === 'announce' && only(x.l.aim, 'kind', 'side')) return x.term({ k: 'noReact', pick: 'minion' });
    if (e.of === 'unlock' && isObj(e.to) && only(e.to, 'kind') && e.for === 'action' && x.face === 'mod') return x.term({ k: 'noUnlock' });
    if (e.of === 'replace' && only(e.via, 'kind', 'words') && same(e.via.words, ['reaction']) && e.for === 'action'){ const c = arr(x.fx.annTerms).find(z => z.k === 'reactCost'); if (c){ c.hold = true; return true; } }
    if ((e.of === 'strike: combat ends' || e.of === 'ends') && x.rush) return put('ceBan', e.if && e.if.some(c => c.round === 1) ? 'r1' : 'combat'); return false; },
  cost(e, x, put){ if (e.of === 'attempt' && e.for === 'action' && x.face === 'mod' && num(e.n) && isObj(e.to) && only(e.to, 'kind') && only(e.pay, 'blood', 'life') && x.told) return x.term(Object.assign({ k: 'toll', n: e.n }, e.pay.life ? { life: true } : null, e.to.kind === 'ally' ? { who: 'allies' } : e.to.kind === 'vampire' ? { who: 'vampires' } : null));
    if (isObj(e.of) && only(e.of, 'kind', 'words') && same(e.of.words, ['reaction']) && e.for === 'action' && x.face === 'mod' && num(e.n)) return x.term({ k: e.next ? 'nextCost' : 'reactCost', n: e.n }); if (e.of === 'the next reaction card' && e.for === 'action' && x.face === 'mod' && num(e.n)) return x.term({ k: 'nextCost', n: e.n }); return false; },
  cancel(e, x, put){ return e.of === 'attempt' && x.face === 'mod' && !e.if && !e.opt && !x.other ? put('cancelBlock', true) : e.of === 'referendum' && x.face === 'react' ? put('cancelRef', true) : false; },
  life: () => false
};
const FOEV = [{ is: { who: 'foe', a: { kind: 'vampire' } } }], noPrev = e => e.do === 'cannot' && e.for === 'strike' && e.of === 'prevent' && e.to === 'foe' && only(e.via, 'kind', 'disc') && e.via.disc === 'for', nullW = e => e.do === 'damage' && e.for === 'round' && e.from === 'foe' && (e.of === 'weapons' || same(e.of, { words: ['weapon'] })) && e.set === 0;
/* An effect of a card that costs its player nothing when nobody carries it out: a bonus they forgo. Any other keeps the mode closed (`no`). */
const SAFE = (e, x) => !!e.opt || (e.do === 'strike' && !!e.first && e.for) || ((self(e) || e.to === 'me') && !e.set && ((['blood', 'life', 'pool'].includes(e.do) && num(e.n) && e.n > 0) || ['unlock', 'strength', 'press', 'maneuver', 'votes', 'prevent', 'strikes', 'draw'].includes(e.do) && !(e.n < 0)));

/* ---- '+2 stealth if this is an undirected action, otherwise +1 stealth': one number, and what the condition adds to it ---- */
const opposed = (a, b) => { const A = arr(a), B = arr(b); if (A.length !== 1 || B.length !== 1) return false; const k = Object.keys(A[0])[0], v = A[0][k], w = B[0][k]; return (typeof v === 'boolean' && w === !v) || same(B[0].not, A) || same(A[0].not, B); };
function otherwise(E){
  for (const a of E) for (const b of E) if (a !== b && a.do === b.do && num(a.n) && num(b.n) && a.n > b.n && b.n > 0 && a.if && b.if && opposed(a.if, b.if) && same(Object.assign({}, a, { n: 0, if: 0 }), Object.assign({}, b, { n: 0, if: 0 }))){ const low = Object.assign({}, b); delete low.if; return otherwise(E.filter(e => e !== a && e !== b).concat([low, Object.assign({}, a, { n: a.n - b.n })])); }
  return E;
}
/* ---- a play line -> its modes ---- */
function playLine(l, i, x0){
  { const E = otherwise(arr(l.fx)); if (E !== l.fx && E.length !== undefined && !same(E, arr(l.fx))) l = Object.assign({}, l, { fx: E }); }
  if (arr(l.or).length === 2 && !arr(l.fx).length){ const [p, q] = l.or.map(o => arr(o.fx)).sort((m, n) => m.length - n.length); if (p.length === 1 && p[0].do === 'bleed' && q.length === 2 && q.some(e => e.do === 'stealth') && q.some(e => same(e, p[0]))) return playLine(Object.assign({}, l, { or: undefined, fx: q }), i, x0).map(m => { m.fx.stealthOpt = true; return m; }); }
  if (arr(l.or).length){ const M = l.or.map(o => playLine(Object.assign({}, l, { or: undefined, fx: arr(l.fx).concat(arr(o.fx)) }), i, x0)); return [].concat(...M); }      // 'maneuver or press': a mode for each choice
  { const e = arr(l.fx)[0]; if (arr(l.fx).length === 1 && e.if && !e.when && arr(e.if).every(judged) && fxCond(e.if, { clans: x0.clans }) === null) l = Object.assign({}, l, { if: arr(l.if).concat(arr(e.if)), fx: [Object.assign({}, e, { if: undefined })] }); if (arr(l.fx)[0] && l.fx[0].if === undefined) delete l.fx[0].if; }      // one effect with a condition: the condition of the line
  const open = x0.openOf(l), fx = {}, mo = { fx }, kinds = new Set(arr(l.fx).map(e => e.do)), face = l.as ? FACE[l.as] : x0.t.length === 1 ? x0.t[0] : x0.t.includes('mod') && !x0.t.includes('react') && kinds.has('stealth') ? 'mod' : null;
  const x = { e: x0.e, l, i, t: x0.t, face, fx, mo, kinds, clans: x0.clans, why: null, isAct: !!l.act, rush: l.act === 'rush', other: l.who && l.who.other === 'only', told: arr(l.when).some(k => k === 'announce' || k === 'action') };
  x.shut = w => { if (!x.why) x.why = w; x0.left.push({ i, at: arr(l.at).join('+'), what: w }); return false; }; x.unlocks = arr(l.fx).some(e => e.do === 'unlock' && self(e) && !e.if); x.term = t => { fx.annTerms = (fx.annTerms || []).concat([t]); return true; };
  const put = (k, v) => { const w = fx[k]; if (w === undefined || (num(w) && num(v) && v > w) || w === 0) fx[k] = v; return true; };
  if (l.as && x0.t.length > 1) mo.use = FACE[l.as];
  for (const k of Object.keys(open)) x.shut('ask ' + k); if (l.rest && !(arr(l.rest).length && l.rest.every(k => IDLE.test((x0.said = x0.said || sentences(x0.text))[k] || '')))) x.shut('rest');
  /* the action a line is */
  if (l.act){ if (directed(l)) mo.dir = true; if (l.act === 'bleed') put('bleedAct', true); if (l.st > (x0.std ? 1 : 0)) put('actStealth', l.st); if (l.act === 'hunt' || l.act === 'diab' || l.act === 'rescue' || l.act === 'theft') x.shut('act ' + l.act); }
  /* who may play it, besides the usual player */
  { const w = l.who; if (w) for (const k of Object.keys(w)){ if (k === 'raw') continue; if (k === 'other' && w[k] === 'only'){ if (!kinds.has('stealth')) x.shut('who other'); continue; } if (k === 'other' || (k === 'locked' && w[k] === 'too') || k === 'open' || k === 'acting' || (k === 'torpor' && w[k] === 'too')) continue;
      if (k === 'locked' && face === 'react' && (x.unlocks || kinds.has('wake'))) continue; if (k === 'blocker') continue; x.shut('who ' + k + ' ' + JSON.stringify(w[k])); } }
  lineConds(l, x); if (face === 'combat' && arr(l.when).includes('beforeRange')) mo.req = Object.assign(mo.req || {}, { beforeRange: true });      // a card played nowhere else has it on the entry instead (beforeRangeDetermined)
  /* the price: the printed cost is the entry's, what the text asks for more is the mode's own (payBlood) */
  { const p = l.price || {}, c = x0.cost; for (const k of Object.keys(p)){ if (k === 'late' || k === 'xIs') continue; if (k === 'x'){ if (!fx.preventX && !arr(l.fx).some(e => e.do === 'prevent' && e.n === 'X')) x.shut('price X'); continue; }
      if (k === 'blood' || k === 'pool'){ const more = num(p[k]) ? p[k] - (num(c[k]) ? c[k] : 0) : null; if (more === null) x.shut('price ' + k + ' ' + JSON.stringify(p[k])); else if (more > 0){ if (k === 'blood') put('payBlood', more); else x.shut('price pool +' + more); } continue; }
      if (k === 'edge'){ x.edge = true; continue; } if (k === 'lockSelf'){ mo.lock = true; continue; } x.shut('price ' + k); } }
  /* what comes of it */
  const E = arr(l.fx), ride = (k, v) => { const w = fx[k] || {}; fx[k] = Object.assign({}, w, v); return true; }; 
  for (const e of E){ if (e.do === 'fight' && e.queued && e.to === 'foe' && face === 'combat'){ put('fightAgain', true); continue; }      // 'Queue a combat with the opposing minion' (Psyche! [CEL])
    if (e.do === 'put' && e.from === 'hand' && e.of === 'aim' && e.paid && self(e) && face === 'combat' && arr(l.when).includes('beforeRange') && only(l.aim, 'kind', 'words', 'where', 'side', 'unique', 'left', 'none') && NOT3(l.aim) && l.aim.kind === 'equipment' && arr(l.aim.words).includes('weapon') && (l.aim.left === undefined || CHEAP.test(l.aim.left))){ put('before', Object.assign({ op: 'conceal' }, l.aim.left ? { pool: 2, dmg: 3, noAggr: true } : l.aim.none ? { pool: 2 } : null, l.aim.unique === false ? { nonUnique: true } : null)); if (mo.req){ delete mo.req.beforeRange; if (!Object.keys(mo.req).length) delete mo.req; } continue; }      // Concealed Weapon, Disguised Weapon
    if (e.do === 'control' && e.of === 'card' && e.to === 'me') continue;      /* 'you still control this card': whose it is where it lies */ const c = x.dirIf !== undefined && !e.if && ['stealth', 'bleed'].includes(e.do) && num(e.n) && self(e) ? { k: 'plus', if: x.dirIf ? { actDirected: true } : { actUndirected: true } } : fxCond(e.if, x), one = e.if ? Object.assign({}, e, { if: undefined }) : e; if (e.if) delete one.if; let ok = false;
    if (x.rush && e.do === 'cannot' && e.of === 'end' && e.to === 'foe' && (!e.if || (arr(e.if).length === 1 && e.if[0].round === 1))){ put('ceBan', e.if ? 'r1' : e.for === 'round' ? 'round' : 'combat'); continue; }
    if (e.do === 'cannot' && e.of === 'strike' && !e.but && e.to === 'each' && x.unlocks && c && c.k === 'blocks' && c.r1){ put('noStrikeFirstRound', true); continue; }
    if (e.do === 'cannot' && e.of === 'lock' && face === 'react' && self(e) && e.when === 'blocked' && !e.if){ ride('blockGrant', { noLock: true }); continue; }      // 'this vampire does not lock for blocking this action'
    if (e.do === 'strike' && e.kind === 'ends' && face === 'mod' && c && c.k === 'blocked' && c.r1){ ride('ifBlockedGrant', { ce: true }); continue; }      // 'can strike: combat ends during the first round of the resulting combat if they are blocked'
    if (e.do === 'blood' && num(e.n) && e.n < 0 && self(e) && kinds.has('wake') && arr(e.if).length === 1 && (same(e.if[0], { not: [{ blockedBy: 'self' }] }) || /^(?:they|this vampire) do(?:es)? not block this action$/.test(e.if[0].text || ''))){ put('wakeOwed', -e.n); continue; }      // Forced Awakening
    if (e.do === 'cannot' && e.how === 'play' && self(e) && !e.if && isObj(e.of) && only(e.of, 'kind', 'named') && arr(x.e.notWith).includes(e.of.named)) continue;      // 'cannot play both Elder Intervention and Pack Tactics': the condition of the line says it already
    if (kinds.has('strike') && e.when === 'combatEnd' && e.to === 'foe' && arr(e.if).length === 1 && e.if[0].range === 'close' && e.do === 'damage' && num(e.n) && !e.aggr){ ride('afterEnds', { dmg: e.n, close: true }); continue; }
    if (kinds.has('goesOn') && kinds.has('strike') && c && c.k === 'blocked' && e.when === 'combatEnd'){ if (e.do === 'goesOn' && e.opt && e.pay && num(e.pay.blood)){ ride('continueBlocked', { pay: e.pay.blood }); continue; } if (e.do === 'stealth' && num(e.n)){ ride('continueBlocked', { stealth: e.n }); continue; } }
    if (c && c.k === '' && noPrev(e)){ x.noPrev = true; continue; } if (nullW(e) && (!e.if || same(e.if, FOEV))){ put('nullOppWeapons', true); continue; }      // 'the opposing vampire's': the bot asks that itself (an ally's weapon is not a vampire's)
    if (strange(e)) ok = false; else if (c && c.k === ''){ ok = PLAY[e.do] && !(e.pay && !['intercept', 'cost', 'cannot'].includes(e.do)) ? PLAY[e.do](e, x, put) : false; if (ok === 'part') ok = x.isAct ? false : true; }
    else if (c && c.k === 'plus' && num(e.n) && ['bleed', 'stealth', 'intercept'].includes(e.do) && self(e) && !fx.plusIf){ fx.plusIf = { add: { [x.isAct && e.do === 'stealth' ? 'actStealth' : e.do]: e.n }, if: c.if }; if (e.limited) x.e.limited = true; ok = true; }
    else if (c && c.k === 'success' && l.act === 'bleed' && e.when !== 'after'){ const to = isObj(e.to) ? e.to : e.to === 'aim' ? l.aim || {} : null;
      if (e.do === 'lock' && to && only(to, 'kind', 'side') && to.side === 'target') ok = ride('ifBled', { lock: 1 }); else if (e.do === 'blood' && num(e.n) && e.n > 0 && to && to.where === 'uncontrolled' && only(to, 'kind', 'side', 'where')) ok = ride('ifBled', { unc: e.n });
      else if (e.do === 'blood' && num(e.n) && e.n > 0 && to && to.younger && to.side === 'mine') ok = ride('ifBled', { bloodYounger: e.n }); else if (e.do === 'discard' && num(e.n) && e.to === 'target' && !e.of) ok = ride('ifBled', { discard: e.n });
      else if (e.do === 'counter' && e.of === 'corruption' && num(e.n)) ok = ride('ifBled', { corrupt: e.n }); else if (e.do === 'draw' && e.from === 'crypt') ok = ride('ifBled', Object.assign({ crypt: e.n || 1 }, e.pay && num(e.pay.blood) ? { pay: e.pay.blood } : null)); }
    else if (c && c.k === 'blocks' && face === 'react'){ const n = num(e.n) ? e.n : 1; if (e.do === 'maneuver' && x.unlocks) ok = put('maneuver', true); else if (e.do === 'maneuver' && !e.range) ok = ride('blockGrant', { mv: n }); else if (e.do === 'prevent' && num(e.n)) ok = ride('blockGrant', { pv: n });
      else if (e.do === 'cost' && num(e.n) && e.for === 'combat') ok = ride('blockGrant', { tax: n }); else if (e.do === 'unlock' && self(e) && e.pay && num(e.pay.blood)) ok = ride('blockGrant', { unlockPay: e.pay.blood }); else if (e.do === 'cannot' && isObj(e.of) && only(e.of, 'kind') && e.of.kind === 'equipment') ok = ride('blockGrant', { noEquip: true }); }
    else if (c && c.k === 'blocked' && (face === 'mod' || l.act === 'bleed')){ const n = num(e.n) ? e.n : 1; if (e.do === 'maneuver' && !e.range && self(e)) ok = ride('ifBlockedGrant', { mv: n }); else if (e.do === 'strength' && self(e)) ok = ride('ifBlockedGrant', { str: n }); else if (e.do === 'cannot' && self(e) && isObj(e.of) && only(e.of, 'kind') && e.of.kind === 'equipment') ok = ride('ifBlockedGrant', { noEquip: true }); }
    if (!ok && c === null && num(e.n) && E.some(z => z !== e && z.do === e.do && !z.if && num(z.n) && z.n > 0)) ok = 'more';      // '+1 intercept, with an additional +1 if ..': the first one stands, the condition of the second nobody reads
    if (!ok && num(e.n) && e.n < 0 && e.do === 'intercept' && face === 'mod' && isObj(e.to) && (e.to.left || e.to.counters) && fx.bleed) ok = 'more';      // a malus on minions that the bots cannot tell apart, beside a bleed (Sense the Sin [DAI])
    if (ok === 'more'){ x0.left.push({ i, at: arr(l.at).join('+'), what: 'fx ' + e.do + ' if', safe: true }); continue; }
    if (!ok){ const w = 'fx ' + e.do + (c === null ? ' if' : c.k ? ' (' + c.k + ')' : '') + (e.when ? ' @' + arr(e.when).join('/') : ''); if (c && c.k === '' ? SAFE(e, x) : (SAFE(one, x) || e.opt)) x0.left.push({ i, at: arr(l.at).join('+'), what: w, safe: true }); else x.shut(w); } }
  /* when: the windows the unlock and the poll know */
  if (x.unlocks && face === 'react'){ mo.when = kinds.has('attempt') ? 'lockedBlock' : l.who && l.who.blocker ? 'postBlock' : arr(l.if).some(c => c.act === 'bleed') && arr(l.if).some(c => c.atMe) ? 'bleedAtMe' : l.who && l.who.locked === 'only' ? 'lockedBlock' : undefined; if (!mo.when) x.shut('when unlock ' + arr(l.when).join('/')); }
  if (x.unlocks && face === 'mod'){ if (arr(l.when).includes('after')) mo.when = x.success === true ? 'actSuccess' : x.success === false ? 'actFailed' : x.blocked === true ? 'actBlocked' : undefined; if (!mo.when) x.shut('when unlock ' + arr(l.when).join('/')); }
  if (x.success !== undefined && mo.when !== 'actSuccess' && mo.when !== 'actFailed') x.shut('if success'); if (x.blocked !== undefined && mo.when !== 'actBlocked') x.shut('if blocked'); if (x.passed !== undefined) x.shut('if passed');
  /* a card that does not go to the ash heap, on a card whose finder puts it there */
  if (l.goes && l.goes.to === 'self' && !l.goes.if && ['mod', 'react'].includes(face) && (fx.stealth || fx.intercept) && !(fx.stealth && fx.intercept)) mo.stays = true;      // where those two are spent the card is put on its player (_spendStealthCard, _spendIntercept)
  else if (l.goes && !x.isAct && ['mod', 'react', 'combat'].some(t => x0.t.includes(t))) x.shut('goes ' + l.goes.to);
  if (l.goes && l.goes.if) x.shut('goes if'); if (x.edge) x0.edge = (x0.edge || 0) + 1; else x0.noEdge = true;
  if (x.anySource) x0.any.push(...levelsOf(l).map(a => a || ''));      // by the level the mode is played at, as _bestPreventFor asks for it
  if (kinds.has('strike') && face === 'combat') x0.strikes.push(!!x.noPrev); if (x.noPrev) fx.noPreventDisc = 'for';
  if (fx.payBlood && Object.keys(fx).length === 1) delete fx.payBlood;      // a price for something no key says is no mode
  if (x.why) mo.no = x.why; return levelsOf(l).map((at, k) => Object.assign({ at }, JSON.parse(JSON.stringify(mo))));
}

/* ---- the lines of a card in play that a finder of the bots already reads -----------------------------------------------------------------
   A location locked for stealth, a hunting ground, a gun ... : each has had its finder for months, so the line is written in its keys, and `l` (the number of the line) tells the reader of all other lines in play (RULES.inplay, the
   engine's _ip...) that this one is taken: nothing is counted twice. A line with a condition, a price or a choice that the finder does not know is left to that reader. -> the modes, or [] */
const KIND = a => (a.breeds && a.other && only(a, 'kind', 'side', 'breeds', 'other', 'ready') ? { Kind: a.breeds.join('|') } : a.clans && a.clans.length === 1 && only(a, 'kind', 'side', 'clans', 'ready') ? { Clan: a.clans[0] } : a.sects && a.sects.length === 1 && only(a, 'kind', 'side', 'sects', 'ready') ? { Sect: a.sects[0] } : only(a, 'kind', 'side', 'ready') && (!a.kind || a.kind === 'minion') ? {} : null);
const lock1 = p => only(p, 'lock') && p.lock === true, none = p => !p || !Object.keys(p).length;
const WHOSE = w => (w.is === 'bearer' ? 'host' : w.is !== 'minion' ? null : only(w, 'is') ? 'any' : only(w, 'is', 'other') ? 'other' : only(w, 'is', 'kind') && w.kind === 'vampire' ? 'vampire' : only(w, 'is', 'kind', 'sects') && same(w.sects, ['Anarch']) ? 'Anarch' : null);
function inPlay(l, i, x0){
  const open = x0.openOf(l), tick = e => e.do === 'counter' && e.n === 1 && e.to === 'card' && x0.burnAt, E = arr(l.fx).filter(e => !tick(e)), w = l.who || {}, p = l.price || {}, a = l.aim || {}, t = x0.t, out = []; if (Object.keys(open).length || l.rest || l.or || l.merged) return out;
  /* on a card that somebody wears a Discipline of the bearer is the level: 'The bearer with Auspex [aus] gets +1 intercept' */
  let at = levelsOf(l); { const c = arr(l.if); if (c.length === 1 && c[0].is && c[0].is.who === 'bearer' && only(c[0].is.a, 'disc', 'kind') && typeof c[0].is.a.disc === 'string' && at[0] === null && (t.includes('equip') || t.includes('retainer'))){ at = [c[0].is.a.disc]; l = Object.assign({}, l, { if: undefined }); } }
  const f = E.length === 1 ? E[0] : null;
  const say = (fx, o) => { if (E.length < arr(l.fx).length) x0.e.burnAtCounters = x0.burnAt; at.forEach(k => out.push(Object.assign({ at: k }, o || {}, { fx: JSON.parse(JSON.stringify(fx)), l: i }))); return out; }, plain = !l.if && E.every(e => !e.if && !e.pay), worn = t.includes('equip') || t.includes('retainer'), n = f && f.n, up = num(n) && n > 0;
  if (x0.trap && l.on === 'use' && w.is === 'you') return out;
  const dirOf = arr(l.if).length === 1 && Object.keys(l.if[0])[0] === 'dir' ? l.if[0].dir : undefined, still = E.every(e => !e.if && !e.pay);
  if (l.on === 'use' && (w.is === 'you' || (w.is === 'card' && only(w, 'is'))) && lock1(p) && f && still && !l.act && f.to === 'aim' && up && (f.do === 'intercept' || f.do === 'stealth') && (!a.side || a.side === 'mine') && l.when === 'attempt' && (!l.if || (dirOf !== undefined && f.do === 'intercept'))){
    const k = KIND(a), pre = f.do === 'stealth' ? 'lockStealth' : 'lockIntercept'; if (k) return say(Object.assign({ [pre]: n }, ...Object.keys(k).map(z => ({ [pre + z]: k[z] })), dirOf === false ? { lockInterceptOn: 'undirected' } : null), Object.assign({ lock: true }, dirOf === true ? { onlyDirected: true } : null)); }
  if (l.on === 'use' && w.is === 'you' && lock1(p) && f && still && !l.act && f.do === 'stealth' && up && f.to === 'actor' && l.when === 'announce' && arr(l.if).length === 2 && l.if.some(c => c.dir === false) && l.if.some(c => c.is && c.is.who === 'actor' && only(c.is.a, 'kind', 'side') && c.is.a.side === 'mine')) return say({ lockStealth: n, lockStealthAt: 'announceUndirected' }, { lock: true });
  if (l.on === 'use' && w.is === 'you' && lock1(p) && f && still && !l.act && f.do === 'votes' && up && !f.of && isObj(f.to) && f.to.n === 'all' && f.to.side === 'mine' && only(f.to, 'kind', 'side', 'n', 'sects', 'clans', 'titled') && arr(f.to.sects).length < 2 && arr(f.to.clans).length < 2)
    return say({ votes: n, votesEach: Object.assign({}, f.to.titled ? { title: true } : null, f.to.sects ? { sect: f.to.sects[0] } : null, f.to.clans ? { clan: f.to.clans[0] } : null) }, { lock: true });
  if (l.on === 'use' && w.is === 'you' && f && plain && !l.act){ const mine = !a.side || a.side === 'mine';
    if (none(p) && l.when === 'unlock' && (!l.whose || l.whose === 'mine') && f.do === 'blood' && up && f.to === 'aim' && a.side === 'mine' && a.ready && only(a, 'kind', 'side', 'ready', 'clans', 'sects', 'path', 'titled') && a.kind !== 'ally' && l.lim && l.lim.of === 'word')
      return say(Object.assign({ bloodAdd: n, bloodAddTo: 'own-ready' }, a.clans ? { bloodAddClan: a.clans } : null, a.sects ? { bloodAddSect: a.sects[0] } : null, a.path ? { bloodAddPath: a.path } : null, a.titled ? { bloodAddTitled: true } : null), { phase: 'unlock' });
    if (none(p) && !l.lim && l.when === 'influence' && f.do === 'blood' && up && f.to === 'aim' && a.where === 'uncontrolled' && a.side === 'mine' && only(a, 'kind', 'side', 'where', 'clans')) return say(Object.assign({ bloodAdd: n, bloodAddTo: 'unc' }, a.clans ? { bloodAddClan: a.clans } : null), { once: true, phase: 'influence' });
    if (lock1(p) && f.do === 'blood' && up && f.to === 'aim' && a.where === 'uncontrolled' && a.side === 'mine' && only(a, 'kind', 'side', 'where', 'clans') && ['influence', 'master', 'any'].includes(l.when)) return say(Object.assign({ bloodAdd: n, bloodAddTo: 'unc' }, a.clans ? { bloodAddClan: a.clans } : null), { lock: true, phase: l.when === 'any' ? 'master' : l.when });
    if (lock1(p) && f.do === 'pool' && up && f.to === 'me' && ['unlock', 'master', 'influence', 'any'].includes(l.when)) return say({ poolGain: n }, { lock: true, phase: l.when === 'any' ? 'master' : l.when });
    if (lock1(p) && f.do === 'hand' && up && f.to === 'me' && f.for === 'turn') return say({ handSize: n }, { lock: true, phase: 'master' });
    if (lock1(p) && f.do === 'votes' && up && !f.of && mine && only(a, 'kind', 'side', 'ready', 'raw')) return say({ votes: n }, { lock: true });
    if (lock1(p) && f.do === 'mpa' && up && (f.to === 'me' || !f.to)){ x0.e.actGrant = { phase: 'master', amount: n, persist: 'turn' }; return say({}, { lock: true }); }
    if (lock1(p) && f.do === 'dpa' && up && (f.to === 'me' || !f.to)) return say({ discardBonus: n }, { lock: true }); }
  if (l.on === 'use' && l.act === 'card' && E.some(e => e.do === 'burn' && e.to === 'card' && !e.if) && !l.if && (none(p) || only(p, 'pool', 'late')) && E.every(e => (e.do === 'burn' && e.to === 'card') || (e.do === 'stealth' && num(e.n) && self(e) && arr(e.if).length === 1 && e.if[0].is && e.if[0].is.who === 'self' && only(e.if[0].is.a, 'kind', 'clans') && arr(e.if[0].is.a.clans).length === 1))){ const by = WHOSE(w), sc = {}; E.forEach(e => { if (e.do === 'stealth') sc[e.if[0].is.a.clans[0]] = e.n; });
    if (by && by !== 'Anarch') return say(Object.assign({ burnCardAction: true, burnBy: by }, Object.keys(sc).length ? { burnStealthClan: sc } : null, l.st > 0 ? { burnStealth: l.st } : null, num(p.pool) ? { burnPool: p.pool } : null), directed(l) ? { dir: true } : null); }
  if (l.on === 'use' && l.act === 'theft' && f && f.do === 'control' && f.of === 'card' && plain && none(p) && t.includes('master')){ const by = WHOSE(w); if (by === 'vampire' || by === 'Anarch' || by === 'any') return say({ stealCardAction: true, stealBy: by }, directed(l) ? { dir: true } : null); }
  if (l.on === 'holds' && f && plain && !l.act){ if (f.do === 'hand' && up && f.to === 'me' && !f.for) return say({ handSize: n, handSizePermanent: true }); if (f.do === 'transfers' && num(n) && f.to === 'me'){ x0.e.actGrant = { phase: 'influence', amount: n, persist: 'inplay' }; return out; } if (f.do === 'mpa' && num(n) && f.to === 'me'){ x0.e.actGrant = { phase: 'master', amount: n, persist: 'inplay' }; return out; }
    if (worn && f.do === 'intercept' && up && f.to === 'bearer') return say({ intercept: n }); }
  if (worn && l.on === 'use' && w.is === 'bearer' && only(w, 'is') && f && plain && !l.act && none(p)){ const self1 = !f.to || f.to === 'self' || f.to === 'bearer' || f.to === 'foe';
    if (f.do === 'strike' && self1 && !f.for){ const o = {}; if (f.kind === 'damage' && num(f.n)) o.strike = f.n; else if ((f.kind === 'damage' || f.kind === 'weapon') && num(f.plus)) o.strBonus = f.plus; else if (f.kind === 'steal' && num(f.n)) o.stealBlood = f.n; else return out; if (f.ranged) o.ranged = true; if (f.aggr) o.aggr = true; return say(o); }
    if (f.do === 'maneuver' && self1 && !f.range && l.lim && l.lim.per === 'combat') return say({ maneuver: true }); if (f.do === 'press' && self1 && !f.press && l.lim && l.lim.per === 'combat') return say({ press: true });
    if (f.do === 'prevent' && self1 && num(f.n) && f.aggr === undefined && l.lim && l.lim.per === 'combat') return say({ prevent: f.n }); }
  if (t.includes('retainer') && l.on === 'then' && f && plain && f.do === 'damage' && f.env && num(f.n) && f.to === 'foe' && !f.aggr && l.when === 'strike') return say({ envDmgPerRound: f.n });
  return out;
}
/* An ally that the engine runs has an `ab` on the mode it is recruited at: what it can do beside its body (V5's own words: strike, mv, st, rush, prevRound, life, str). An ally with nothing beside its body has an empty one. */
/* what an ally asks for as it comes into play: 'burn an ally or retainer you control' (etbBurn), 'remove an ally or vampire in your ash heap from the game or burn this ally' (etbAsh) */
function enters(l){
  if (l.on !== 'then' || l.when !== 'enter' || l.if || l.rest) return null; const E = arr(l.fx), O = arr(l.or), mineAlly = f => isObj(f) && same(arr(f.any).map(a => a.kind).sort(), ['ally', 'retainer']) && f.any.every(a => a.side === 'mine' || f.side === 'mine') && only(f, 'any', 'side');
  if (!O.length) return E.length === 1 && E[0].do === 'burn' && mineAlly(E[0].to) && only(E[0], 'do', 'to') ? { etbBurn: true } : null;
  if (O.length !== 2 || E.length) return null; const P = O.map(o => arr(o.fx)).find(F => F.length === 1 && F[0].do === 'put'), B = O.map(o => arr(o.fx)).find(F => F.length === 1 && F[0].do === 'burn' && F[0].to === 'card'); if (!P || !B) return null; const e = P[0], f = e.of;
  if (e.from !== 'ash' || e.to !== 'game' || !num(e.n) || !isObj(f) || !only(e, 'do', 'n', 'of', 'from', 'to')) return null; if (only(f, 'kind') && f.kind === 'card') return { etbAsh: { n: e.n, of: 'card' } };
  return only(f, 'any', 'side', 'where') && same(arr(f.any).map(a => a.kind).sort(), ['ally', 'vampire']) && f.any.every(a => only(a, 'kind')) ? { etbAsh: { n: e.n, of: 'minion' } } : null;
}
function allyOf(L, at, body, x0){
  const ab = {}; for (const [l, i] of L){ if (l.on === 'play') continue; const lv = levelsOf(l); if (lv[0] !== null && !lv.includes(at)) continue; { const z = enters(l); if (z){ Object.assign(ab, z); (ab.l = ab.l || []).push(i); continue; } } const E = arr(l.fx), f = E.length === 1 ? E[0] : null; if (!f || Object.keys(x0.openOf(l)).length || l.rest || l.or || l.if || f.if || f.pay || !none(l.price)) continue; const me = !f.to || f.to === 'self' || f.to === 'card' || f.to === 'foe', took = () => { (ab.l = ab.l || []).push(i); };
    if (l.on === 'use' && (l.who || {}).is === 'card' && only(l.who, 'is')){ if (f.do === 'strike' && !l.act && me && !f.for && f.kind === 'damage' && (num(f.n) || num(f.plus))){ if (!ab.strike){ ab.strike = Object.assign({ n: num(f.n) ? f.n : f.plus + ((x0.e.body || {}).str | 0) }, f.ranged ? { r: true } : null, f.aggr ? { aggr: true } : null); took(); } }
      else if (f.do === 'maneuver' && !l.act && me && !f.range && l.lim && l.lim.per === 'combat'){ ab.mv = 1; took(); } else if (f.do === 'prevent' && !l.act && me && num(f.n) && f.aggr === undefined && l.lim && l.lim.per === 'round'){ ab.prevRound = f.n; took(); }
      else if (l.act === 'rush' && f.do === 'fight' && f.to === 'aim' && !l.st && l.aim && only(l.aim, 'kind', 'side', 'ready')){ ab.rush = !l.aim.kind || l.aim.kind === 'minion' ? 'minion' : l.aim.kind; if (ab.rush !== 'minion' && ab.rush !== 'vampire') delete ab.rush; else took(); } }
    else if (l.on === 'holds' && f.to === 'card'){ if (f.do === 'stealth' && num(f.n) && f.n > 0){ ab.st = f.n; took(); } else if (f.do === 'cannot' && f.of === 'gain life'){ ab.noGain = true; took(); } else if (f.do === 'is' && same(f.a, { fresh: false })){ ab.haste = true; took(); } else if (f.do === 'strength' && isObj(f.n) && f.n.n === 1 && (f.n.per === 'life it has' || (isObj(f.n.per) && f.n.per.of === 'life' && (f.n.per.who === undefined || f.n.per.who === 'card' || f.n.per.who === 'self')))) ab.strLife = true; /* for its worth alone: its fist is asked of the line itself */ } }
  if (body){ if (num(body.life) && body.life !== (x0.e.body || {}).life) ab.life = body.life; if (num(body.str) && body.str !== (x0.e.body || {}).str) ab.str = body.str; } return ab;
}

/* ---- the requirement of the card: what the finders ask of the vampire (_modeUsableBy), and what they cannot ask (`unmodelled`: closed everywhere) ---- */
function reqOf(f, x0){
  const r = {}, no = []; if (!f) return { r, no }; for (const k of Object.keys(f)){ const v = f[k]; if (k === 'raw' || (k === 'ready' && v === true)) continue;
    if (k === 'kind'){ if (v !== 'vampire' && v !== 'minion') no.push('kind ' + v); continue; } if (k === 'clans'){ r.clan = v.slice(); continue; } if (k === 'path'){ r.path = v; continue; }
    if (k === 'titles'){ r.title = true; r.titles = v.slice(); continue; } if (k === 'titled' && v === true){ r.title = true; continue; } if (k === 'min'){ r.capMin = v; continue; } if (k === 'max'){ r.capMax = v; continue; }
    if (k === 'sects'){ if (v.length > 1) r.sects = v.slice(); else if (v[0] === 'Anarch') r.anarch = true; else r.sect = v[0]; continue; } if (k === 'disc') continue; if (k === 'words'){ const W = v.filter(w => !(w === 'flight' && x0.disc.includes('flight'))); if (W.length) r.words = W; continue; } no.push(k + ' ' + (typeof v === 'object' ? JSON.stringify(v) : v)); } return { r, no };
}

/* Two ways to say one thing are one mode; '+1 bleed, or +1 stealth and +1 bleed' at one level is the mode with both, its stealth a choice (stealthOpt: _modTotals, _bestBleedModFor). */
function options(M){
  const seen = new Set(); const key = v => (isObj(v) ? '{' + Object.keys(v).sort().map(k => k + ':' + key(v[k])).join() + '}' : JSON.stringify(v)); for (let i = 0; i < M.length; i++){ const k = key(M[i]); if (seen.has(k)) M.splice(i--, 1); else seen.add(k); }
  for (const a of M.slice()){ const b = M.find(m => m !== a && m.at === a.at && m.fx.stealth && a.fx.bleed && !a.fx.stealth && same(Object.assign({}, m, { fx: Object.assign({}, m.fx, { stealth: 0, stealthOpt: 0 }) }), Object.assign({}, a, { fx: Object.assign({ stealth: 0 }, a.fx, { stealthOpt: 0 }) }))); if (b){ b.fx.stealthOpt = true; M.splice(M.indexOf(a), 1); } }
}
/* 'More than one Discipline can be used to play this card': the file has a line for every set of them, the bots a level-free bleed whose Discipline lines add to it. */
function additive(M){
  const one = M.filter(m => m.at && !m.at.includes('+')), many = M.filter(m => m.at && m.at.includes('+')); if (one.length < 2 || !many.length || !M.every(m => m.fx.bleedAct && m.at) || !many.every(m => m.at.split('+').every(k => one.some(o => o.at === k))) || !one.every((o, i) => one.slice(i + 1).every(q => many.some(m => same(m.at.split('+').sort(), [o.at, q.at].sort()))))) return;
  const all = many.concat(one), base = { at: null, fx: { bleedAct: true } }, st = Math.min(...one.map(o => o.fx.actStealth || 0)); if (many.some(m => m.dir) || one.every(m => m.dir)) base.dir = true; if (st > 0) base.fx.actStealth = st; const adds = one.map(o => { const q = { at: o.at, fx: Object.assign({}, o.fx) }; delete q.fx.bleedAct; if (st > 0){ q.fx.actStealth -= st; if (!q.fx.actStealth) delete q.fx.actStealth; } if (o.no && !/^ask (?:dir|act|st)$/.test(o.no)) q.no = o.no; return q; });
  if (all.some(m => m.req)) return; M.splice(0, M.length, base, ...adds);
}
/* A referendum's terms (docs/specs/elysium-bot-politics-theory.md): what a passed one does to each Methuselah's pool. A card with anything else in it, or with a choice nobody has taught the bots, has its tags only. */
const PER = { 'minion they control': 'minion', 'locked minion they control': 'lockedMinion', 'vampire in torpor they control': 'torporVamp', 'vampire of the chosen clan they control': 'clanVamp', 'vampire they control with capacity 8 or more': 'cap8Vamp', 'ready Independent or Anarch vampire they control': 'indieAnarchVamp', 'point of capacity of the ready vampire they choose': 'topCap', 'point of capacity of the ready vampire their predator chooses': 'topCap', 'clan among their ready vampires': 'clans' };      // topCap: whoever chooses takes the oldest
const HAS = [[/^they control a ready vampire with capacity (\d+) or less$/, m => ({ capMax: +m[1] })], [/^they control a ready vampire with capacity (\d+) or more$/, m => ({ capMin: +m[1] })], [/^they control a ready titled vampire$/, () => ({ titled: true })]], hasOf = c => { const F = c && c.is && c.is.who === 'aim' && only(c.is.a, 'kind', 'controls') && c.is.a.controls; if (F && F.kind === 'vampire' && F.ready){ if (only(F, 'kind', 'ready', 'max')) return { capMax: F.max }; if (only(F, 'kind', 'ready', 'min')) return { capMin: F.min }; if (only(F, 'kind', 'ready', 'titled') && F.titled === true) return { titled: true }; } for (const [re, of] of HAS){ const m = c && c.text !== undefined && re.exec(c.text); if (m) return of(m); } return null; };      // what a chosen Methuselah has to control for a part of the terms to reach them
function refOf(P, ask, later){      // later: the card stays in play and somebody burns pool for it
  const ref = {}, tags = new Set(), fx = {}, all = P.flatMap(([l]) => arr(l.fx).concat(...arr(l.or).map(o => arr(o.fx)))); for (const e of all){ const n = num(e.n) ? e.n : isObj(e.n) && num(e.n.n) ? e.n.n : 0; if (e.do === 'pool' && n < 0){ tags.add('poolDmg'); fx.poolDmg = Math.max(fx.poolDmg || 0, -n); } if (e.do === 'pool' && n > 0) tags.add('poolGain'); if (e.do === 'move' && e.of === 'pool'){ tags.add('poolDmg'); tags.add('poolGain'); } if (e.do === 'torpor') fx.torpor = true; if (e.do === 'burn') fx.burn = true; }
  const l = P.length === 1 ? P[0][0] : null, T0 = (l && l.terms) || {}, T = Object.assign({}, T0, { choose: Array.isArray(T0.choose) ? (T0.choose.length === 1 ? T0.choose[0] : { left: 'several' }) : T0.choose || (l && l.aim) || undefined }), among = String(T.among || ''), am = /\b(one|two|1|2) or more (other )?Methuselahs/i.exec(among), pts = num(T.points) ? T.points : /number of Methuselahs in the game/i.test(among) ? 'players' : null, pool = [];
  if (l && !arr(l.at).length && !l.rest && !l.or && !ask && arr(l.fx).length && l.fx.every(e => e.when === 'counted' && arr(e.if).length >= 1 && e.if[0].passed === true && (e.if.length === 1 || (e.if.length === 2 && e.to === 'aim' && !!hasOf(e.if[1]))) && !e.opt && !e.pay && ((e) => { const n = e.n, s = v => (v < 0 ? -1 : 1);
      if (e.do === 'pool' && e.to === 'each' && isObj(n) && n.per === 'point' && num(n.n) && Math.abs(n.n) === 1 && pts && am && (T.choose === undefined || (l.fx.length === 2 && only(T.choose, 'kind')))) return pool.push(Object.assign({ sign: s(n.n), scope: 'alloc', n: pts, min: /two|2/i.test(am[1]) ? 2 : 1 }, am[2] ? { others: true } : null));
      if (e.do === 'pool' && e.to === 'each' && num(n)) return pool.push({ sign: s(n), scope: 'each', n: Math.abs(n) }); if (e.do === 'pool' && e.to === 'each' && isObj(n) && PER[n.per] && num(n.n)) return pool.push({ sign: s(n.n), scope: 'each', n: Math.abs(n.n), per: PER[n.per] });
      if (e.do === 'pool' && e.to === 'aim' && num(n) && isObj(T.choose) && only(T.choose, 'kind', 'n') && T.choose.kind === 'seat' && (T.choose.n === undefined || (isObj(T.choose.n) && T.choose.n.from === 1))) return pool.push(Object.assign({ sign: s(n), scope: 'chosen', n: Math.abs(n) }, e.if.length === 2 ? { has: hasOf(e.if[1]) } : null)); if (e.do === 'pool' && e.to === 'me' && num(n)) return pool.push({ sign: s(n), scope: 'self', n: Math.abs(n) });
      if (e.do === 'move' && e.of === 'pool' && e.from === 'aim' && e.to === 'each' && isObj(n) && n.per === 'point' && num(pts) && am && T.choose && /more pool than you/.test(String(T.choose.left))) return pool.push({ sign: 0, scope: 'move', n: pts, from: 'richer', min: /two|2/i.test(am[1]) ? 2 : 1 }); return false; })(e))) ref.pool = pool;
  if (later) tags.add('poolDmg'); if (tags.size) ref.tags = [...tags].sort(); if (Object.keys(fx).length) ref.fx = fx; return Object.keys(ref).length ? ref : null;
}
function fromFile(c, rec){
  const t = c.t.map(k => TYPE[k]).filter(Boolean), e = { t }, left = [], cost = {}, ask = {}, W = arr(c.words), num1 = s => (/^x$/i.test(String(s)) ? 'X' : parseInt(s, 10));
  if (rec){ if (rec.pool_cost !== undefined) cost.pool = num1(rec.pool_cost); if (rec.blood_cost !== undefined) cost.blood = num1(rec.blood_cost); }
  if (Object.keys(cost).length) e.cost = cost;
  for (const a of arr(c.ask)){ const m = /^(play|use|then|holds)(?: ([^:]*?))?: (.+)$/.exec(a); if (m) (ask[m[1] + ' ' + (m[2] || '')] = ask[m[1] + ' ' + (m[2] || '')] || {})[m[3].replace(/:.*$/, '')] = true; else ask[a] = true; }
  const P = c.lines.map((l, i) => [l, i]).filter(p => p[0].on === 'play'), x0 = { e, t, left, any: [], strikes: [], cost, clans: rec && rec.clans && rec.clans.length ? rec.clans : undefined, disc: arr(rec && rec.disciplines).map(d => String(d).toLowerCase()), text: String((rec && rec.card_text) || ''), openOf: l => ask[l.on + ' ' + arr(l.at).join('+')] || {},
    std: t.some(k => ['equip', 'ally', 'retainer', 'political'].includes(k)) };      // the rulebook's own +1 stealth: said by the type, not by the card
  /* what the card asks of who plays it: the same on every line is the card's, else the line's own */
  const R = P.map(([l]) => reqOf(l.req, x0)), req = {}; { const dsc = rec && rec.disciplines && rec.disciplines.length ? uniq(rec.disciplines.map(d => String(d).toLowerCase())).sort() : null; if (dsc) req.disc = dsc; }
  if (rec && rec.clans && rec.clans.length) req.clan = rec.clans; if (rec && typeof rec.path === 'string' && rec.path) req.path = rec.path;
  for (const k of ['clan', 'path', 'title', 'titles', 'capMin', 'capMax', 'sect', 'sects', 'anarch', 'words']){ const vs = R.map(z => z.r[k]); if (vs.length && vs[0] !== undefined && vs.every(v => same(v, vs[0]))){ if (k === 'anarch') e.anarchReq = true; else if (req[k] === undefined) req[k] = vs[0]; } }
  if (R.some(z => (z.r.titles || []).includes('baron')) && R.every(z => (z.r.titles || []).length === 1)) e.anarchReq = true;
  if (c.body && (t.includes('ally') || t.includes('retainer'))){ e.body = {}; if (num(c.body.life)) e.body.life = c.body.life; if (num(c.body.str)) e.body.str = c.body.str; if (num(c.body.bleed)) e.body.bleed = c.body.bleed; const kinds = W.flatMap(w => String(w).toLowerCase().split(/\s+/)); if (kinds.length) e.body.kinds = kinds; }
  /* the lines */
  const modes = []; for (const [l, i] of P) { const at = P.findIndex(p => p[1] === i), own = R[at], M = playLine(l, i, x0); for (const mo of M){ if (own.no.length && !mo.no) mo.no = 'req ' + own.no[0]; for (const k of ['title', 'titles', 'capMin', 'capMax', 'sect', 'sects', 'anarch', 'clan', 'words']) if (own.r[k] !== undefined && !(k === 'anarch' ? e.anarchReq : req[k] !== undefined && same(req[k], own.r[k]))) mo.req = Object.assign(mo.req || {}, { [k]: own.r[k] }); modes.push(mo); } if (own.no.length) left.push({ i, at: arr(l.at).join('+'), what: 'req ' + own.no.join(', ') }); }
  options(modes); additive(modes); if (!x0.strikes.length || !x0.strikes.every(Boolean)) modes.forEach(m => delete m.fx.noPreventDisc);      // the struck bot reads it by the card's name and not by its level: only when every strike of the card says it
  { const L = c.lines.map((l, i) => [l, i]), bad = e => (['pool', 'blood', 'life'].includes(e.do) && (e.to === 'me' || e.to === 'bearer' || e.to === 'chosen') && !(e.n > 0)) || ['damage', 'torpor'].includes(e.do);
    x0.trap = L.some(([l]) => l.on === 'then' && arr(l.if).some(q => q.text) && arr(l.fx).some(bad)); { const b = L.find(([l]) => l.on === 'then' && arr(l.if).length === 1 && l.if[0].counters && num(l.if[0].counters.min) && arr(l.fx).length === 1 && l.fx[0].do === 'burn' && l.fx[0].to === 'card'); if (b) x0.burnAt = b[0].if[0].counters.min; }
    /* what somebody wears is one mode for each level, as the bearer's readers ask for it (_equipCombatOption, _bornOk); any other line in play has a mode of its own */
    const worn = t.includes('equip') || t.includes('retainer'), lvs = uniq(P.flatMap(([l]) => levelsOf(l))).filter(Boolean), each = (m, l) => (worn && m.at === null && !arr(l.at).length && lvs.length && !m.lock && !m.dir && !m.phase ? lvs.map(at => Object.assign(JSON.parse(JSON.stringify(m)), { at })) : [m]);
    for (const [l, i] of L) if (l.on !== 'play') for (const m of inPlay(l, i, x0).flatMap(m => each(m, l))){ const w = worn && !m.lock && !m.dir && !m.phase ? modes.filter(q => q.l !== undefined && q.at === m.at && !q.lock && !q.dir && !q.phase && !q.no && Object.keys(m.fx).every(k => q.fx[k] === undefined)).pop() : null; if (w){ Object.assign(w.fx, m.fx); w.l = arr(w.l).concat(m.l); } else modes.push(m); }
    const sup = b => b && num(b.life) && c.body && b.life !== c.body.life; for (const [l] of P){ if (t.includes('ally')) for (const m of modes) if (m.l === undefined && levelsOf(l).includes(m.at) && !m.fx.ab) m.fx.ab = allyOf(L, m.at, l.body, x0); if (t.includes('retainer') && sup(l.body)) for (const k of levelsOf(l)){ const m = modes.find(q => q.at === k && q.l !== undefined && !q.lock && !q.dir) || modes.find(q => q.at === k && q.l === undefined); if (m) m.fx.life = l.body.life; } } if (worn) for (let i = modes.length - 1; i >= 0; i--) if (modes[i].l === undefined && !Object.keys(modes[i].fx).length && !modes[i].dir && modes.some(q => q.l !== undefined && q.at === modes[i].at)) modes.splice(i, 1); }
  /* what every mode says is the card's: the range and round of a combat card, the conditions of a header */
  const all = k => modes.length > 0 && modes.every(m => m.req && m.req[k]); for (const k of ['rangeClose', 'rangeLong', 'notFirstRound']) if (all(k)){ req[k] = true; modes.forEach(m => { delete m.req[k]; if (!Object.keys(m.req).length) delete m.req; }); }
  if (t.includes('combat')){ const C = P.filter(([l]) => !l.as || l.as === 'combat'); if (C.length && C.every(([l]) => l.when === 'beforeRange') && !modes.some(m => m.fx.before)){ req.beforeRangeDetermined = true; modes.forEach(m => { if (m.req && m.req.beforeRange){ delete m.req.beforeRange; if (!Object.keys(m.req).length) delete m.req; } }); } }
  for (const k of ['onlyBleed', 'notBleed', 'onlyPredatorActs', 'onlyDirected', 'notActorDisc', 'pressDir']) if (modes.length && modes.every(m => m[k] !== undefined && same(m[k], modes[0][k])) && (modes.length > 1 ? true : modes[0].at === null)){ e[k] = modes[0][k]; modes.forEach(m => delete m[k]); }
  if (Object.keys(req).length) e.req = req;
  /* the card itself */
  if (c.unique) e.unique = true; if (c.trifle) e.trifle = true; if (c.outOfTurn) e.oot = true; if (W.includes('location')) e.loc = true; if (W.includes('archetype')) e.archetype = true; if (W.includes('contract')) e.contract = true; if (W.includes('vehicle')) e.vehicle = true; if (W.includes('gun') && t.includes('equip')) e.gun = true;
  if (t.includes('retainer') && W.includes('animal')) e.animal = true; if ((t.includes('ally') || t.includes('retainer')) && W.includes('zombie')) e.zombie = true;
  if (!e.limited) modes.forEach(m => { delete m.unlimited; });      // the limit is the card's, but where one of its levels does not count against it (Power of One [pot])
  if (x0.edge && !x0.noEdge) e.costEdge = true; if (x0.any.length) e.preventAny = x0.any;
  if (t.some(k => ['equip', 'ally', 'retainer', 'event'].includes(k)) || P.some(([l]) => l.goes && l.goes.to !== 'gone')) e.persistent = true;      // it stays in play whichever way it is played; else `stays` on the modes that put it there
  if (e.persistent && P.some(([l]) => !l.goes || l.goes.to === 'gone')) for (const [l] of P) if (l.goes && l.goes.to !== 'gone') for (const m of modes) if (m.l === undefined && levelsOf(l).includes(m.at)) m.stays = true;
  { const L = P.map(([l]) => l.later && arr(l.later.when)[0]).filter(Boolean); if (L.length && L.length === P.length && LATER[L[0]] && L.every(w => w === L[0])) e.noReplace = L[0]; }
  for (const [l] of P){ const m = l.lim, card = m && (m.of === undefined || m.of === 'card'); if (!m || m.n !== 1) continue; if (m.per === 'unlock') e.oncePerUnlock = true; if (m.per === 'turn' && m.by !== 'seat') e.oncePerTurn = true; if (m.per === 'round' && card) e.oncePerRound = true; if (m.per === 'combat' && card && l.when === 'beforeRange') e.oncePerCombat = true; }
  if (P.some(([l]) => arr(l.there).some(z => z.once === 'game'))) e.oncePerGame = true; if (P.some(([l]) => arr(l.there).some(z => isObj(z.one) && z.of === 'card'))) e.oncePerVampire = true;
  if (t.includes('political')){ const ref = refOf(P, arr(c.ask).some(a => /^play/.test(a)), c.lines.some(l => l.on === 'then' && arr(l.fx).some(q => q.do === 'pool' && (q.n < 0 || (isObj(q.n) && q.n.n < 0))))); if (ref) e.ref = ref;      // what a passed referendum does is no mode of the action; who may call it is `by` (_caWhoOk), and what nobody can ask keeps the card closed
    const by = {}; if (req.sect) by.sect = req.sect; if (req.sects) by.sects = req.sects; if (e.anarchReq) by.sect = 'Anarch'; if (req.title && !req.titles) by.titled = true; if (req.capMin) by.capMin = req.capMin; if (req.capMax) by.capMax = req.capMax; if (Object.keys(by).length) e.by = by; if (R.some(z => z.no.length) || modes.some(m => m.no && /^(?:ask (?:req|who|price|at)|req|who|price|if )/.test(m.no)) || modes.some(m => m.req)){ e.req = Object.assign({}, e.req || {}, { unmodelled: true }); }
    modes.splice(0, modes.length, ...modes.filter(m => m.l !== undefined)); }
  if (W.includes('frenzy')){ const foe = P.some(([l]) => (l.aim && l.aim.kind !== 'card') || (l.goes && ['foe', 'aim'].includes(l.goes.to)) || arr(l.fx).some(q => ['foe', 'aim', 'blocker', 'actor'].includes(q.to) && !['damage', 'strike'].includes(q.do))); e.frenzy = foe ? 'opp' : 'self'; }      // whom it is played on: 'a frenzy card that targets, selects, chooses or affects a minion is played on it' [LSJ 20051113]
  if (modes.length) e.modes = modes.filter(m => Object.keys(m.fx).length || m.dir || m.lock); if (e.modes && !e.modes.length) delete e.modes;
  return { e, left };
}
/* ---- the proof: what the file says of the cards somebody has written by hand, key by key ----------------------------------------------------
   compare(file, cards, lib, src) -> { agree, differ: [{ card, at, key, file, lib }], onlyFile, onlyLib, n: the entries } over the entries of `lib` that carry `src` ('hand'). A key one of the two is silent on is no contradiction: the hand
   holds the engine's own words and its judgement, the file what a line of this format has no word for. Two values for one key are: one of the two is wrong, and the card's text says which (test-cardfx.js holds the list at none). */
const ENTRY = ['cost', 'unique', 'limited', 'persistent', 'trifle', 'oot', 'archetype', 'contract', 'anarchReq', 'costEdge', 'noReplace', 'loc', 'gun', 'vehicle', 'animal', 'zombie', 'body', 'onlyBleed', 'notBleed', 'onlyDirected', 'onlyPredatorActs', 'oncePerTurn', 'oncePerUnlock', 'pressDir', 'frenzy'], RIDERS = ['dir', 'lock', 'when', 'onlyBleed', 'onlyDirected', 'notBleed', 'pressDir'];
const flat = v => (isObj(v) ? '{' + Object.keys(v).sort().map(k => k + ':' + flat(v[k])).join() + '}' : Array.isArray(v) ? '[' + v.map(flat).sort().join() + ']' : JSON.stringify(v));
const meets = (a, b) => (isObj(a) && isObj(b) ? Object.keys(a).every(k => b[k] === undefined || k === 'l' || meets(a[k], b[k])) : flat(a) === flat(b));      // of two objects only what both speak of
function compare(file, cards, lib, src){
  const out = { agree: 0, differ: [], onlyFile: [], onlyLib: [], n: 0, by: {} }, say = (card, at, key, a, b, shut) => { if (a === undefined && b === undefined) return; const o = out.by[key] = out.by[key] || { agree: 0, differ: 0, onlyFile: 0, onlyLib: 0 }, r = { card, at, key, file: a, lib: b, no: shut };
    if (a !== undefined && b !== undefined && meets(a, b)){ out.agree++; o.agree++; } else if (a === undefined){ out.onlyLib.push(r); o.onlyLib++; } else if (b === undefined){ out.onlyFile.push(r); o.onlyFile++; } else if (!/^ask /.test(shut || '')){ out.differ.push(r); o.differ++; } };
  for (const rec of cards){ const e = lib[rec.name], c = e && e.src === src && file.cards[String(rec.id)]; if (!c) continue; out.n++; const m = fromFile(c, rec).e, levels = x => { const L = {}; for (const mo of x.modes || []){ const o = L[mo.at || ''] = L[mo.at || ''] || { fx: {}, no: null };
      for (const k of Object.keys(mo.fx || {})) if (o.fx[k] === undefined || (num(mo.fx[k]) && mo.fx[k] > o.fx[k])) o.fx[k] = mo.fx[k]; for (const k of RIDERS) if (mo[k] !== undefined) o.fx['(' + k + ')'] = mo[k]; if (mo.no) o.no = mo.no; } return L; }, A = levels(m), B = levels(e);
    for (const k of ENTRY) say(rec.name, null, k, m[k], e[k]); for (const k of new Set([...Object.keys(m.req || {}), ...Object.keys(e.req || {})])) say(rec.name, null, 'req.' + k, (m.req || {})[k], (e.req || {})[k]);
    for (const at of new Set([...Object.keys(A), ...Object.keys(B)])){ const x = (A[at] || { fx: {} }), y = (B[at] || { fx: {} }); for (const k of new Set([...Object.keys(x.fx), ...Object.keys(y.fx)])) say(rec.name, at || null, k, x.fx[k], y.fx[k], x.no); } }
  return out;
}
module.exports = { fromFile, compare, TYPE, FACE };

if (require.main === module){
  const C = require('./cardfx-compile.js'), I = C.inputs(), a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1] === undefined || /^--/.test(a[i + 1]) ? true : a[i + 1]; }, J = JSON.stringify, cards = I.cards.map(c => C.normalizeCard(c).rec).filter(r => !r._crypt), plain = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');
  if (!I.file){ console.error('no card file (elysium-cards.json): node cards/build.js makes it'); process.exit(1); }
  if (opt('--card')){ const r = cards.filter(c => plain(c.name) === plain(opt('--card')) || plain(c._name) === plain(opt('--card'))); if (!r.length){ console.error('no such library card: ' + opt('--card')); process.exit(1); }
    for (const rec of r){ const c = I.file.cards[String(rec.id)]; if (!c){ console.log(rec.name + ': not in the file'); continue; } const { e, left } = fromFile(c, rec), { modes, ...head } = e; console.log('# ' + rec.name + (c.ask ? '   open: ' + c.ask.join(' \u00b7 ') : '')); c.lines.forEach((l, i) => console.log('  ' + i + ' ' + J(l))); console.log('-> ' + J(head)); (modes || []).forEach(m => console.log('   ' + J(m))); if (left.length) console.log('   not said: ' + left.map(x => 'line ' + x.i + ' ' + x.what + (x.safe ? ' (a bonus forgone)' : '')).join(' \u00b7 ')); } }
  else if (opt('--left')){ const w = opt('--left'), M = new Map(); for (const rec of cards){ const c = I.file.cards[String(rec.id)]; if (!c) continue; for (const x of fromFile(c, rec).left) if (!x.safe){ const k = x.what.replace(/[{\["].*/, '').trim(); if (w !== true && !k.includes(w)) continue; M.set(k, (M.get(k) || new Set()).add(rec.name)); } }
    for (const [k, s] of [...M].sort((x, y) => y[1].size - x[1].size)) console.log(String(s.size).padStart(4) + '  ' + k + '   ' + [...s].slice(0, w === true ? 3 : 40).join(' | ')); }
  else if (opt('--compare')){ const w = opt('--compare'), r = compare(I.file, cards, C.compileAll().out.lib, opt('--src') || 'hand'); console.log(r.n + ' entries: ' + r.agree + ' facts agree, ' + r.differ.length + ' differ, ' + r.onlyFile.length + ' only in the file, ' + r.onlyLib.length + ' only in the entry');
    if (w === true) for (const [k, o] of Object.entries(r.by).sort((x, y) => y[1].agree - x[1].agree)) console.log('  ' + k.padEnd(26) + String(o.agree).padStart(5) + ' agree' + String(o.differ).padStart(4) + ' differ' + String(o.onlyFile).padStart(5) + ' only file' + String(o.onlyLib).padStart(5) + ' only entry');
    for (const [t, L] of [['DIFFER', r.differ], ['only in the file', r.onlyFile], ['only in the entry', r.onlyLib]]) for (const x of L) if (t === 'DIFFER' || x.key === w) console.log('  ' + t + ': ' + x.card + (x.at ? ' [' + x.at + ']' : '') + ' ' + x.key + (x.file !== undefined ? '  file ' + J(x.file) : '') + (x.lib !== undefined ? '  entry ' + J(x.lib) : '') + (x.no ? '  (closed: ' + x.no + ')' : '')); }
  else { console.error('usage: node cardfx-file.js --card NAME | --left [WORD] | --compare [KEY] [--src file|hand]'); process.exit(2); }
}
