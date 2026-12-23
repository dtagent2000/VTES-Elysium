'use strict';
/* cards/words-holds.js -- what is true while a card lies in play, and what stands inside a wrapper, in part A's words. One word a row, read by cards/defs.js
   (its header says what a patch may hold). Groups:
     Layer        what a card in play changes (their modifiers): each row gives `holds`, a line of its own
     Stat         a vampire's printed number: c.n is the number, c.toWhom whom it is for (Itself, Opponent, Others, OthersControlled); each row gives `fx`
     Strike       a strike to choose
     BlockRider, Lasting, RefEffect, Term, CardFilter   what stands inside IfBlocks / InResultingCombat, ActorLasting, CallReferendum, and a filter of cards */
const H = (word, o, more) => ({ holds: Object.assign({ fx: [Object.assign({ do: word }, o)] }, more || {}) });
const STATS = { Bleed: 'bleed', Stealth: 'stealth', Intercept: 'intercept', Strength: 'strength', Votes: 'votes', HandSize: 'hand' };
const DURING = { Bleed: { act: 'bleed' }, Hunt: { act: 'hunt' }, Political: { act: 'political' }, Directed: { dir: true }, Undirected: { dir: false } };
const toWhom = c => ({ Itself: 'card', Opponent: 'foe', Others: { kind: 'minion', other: true }, OthersControlled: { kind: 'minion', side: 'mine', other: true } })[typeof c.toWhom === 'string' ? c.toWhom : 'Itself'] || 'card';
const num = word => (v, c) => ({ fx: { do: word, n: c.n, to: toWhom(c) } });

const bearerOf = w => { if (!w || w === 'Any') return null; const k = typeof w === 'string' ? w : Object.keys(w)[0], x = typeof w === 'string' ? null : w[k]; return k === 'Clan' ? { clans: [x] } : k === 'Sect' ? { sects: [x] } : k === 'Discipline' ? { disc: x } : k === 'Untitled' ? { titled: false } : k === 'Ally' ? { kind: 'ally' } : k === 'Vampire' ? { kind: 'vampire' } : undefined; };
const Layer = {
  Bearer: (v, c) => { const w = STATS[typeof v.stat === 'string' ? v.stat : '']; if (!w) return null; const who = bearerOf(v.who); if (who === undefined) return null; const q = (v.during || []).map(d => DURING[typeof d === 'string' ? d : '']); if (q.some(x => !x)) return null; return H(w, { n: v.n, to: 'bearer' }, { ...(who ? { if: [{ is: { who: 'bearer', a: who } }].concat(q) } : q.length ? { if: q } : {}) }); },
  HostCannotBlock: H('cannot', { of: 'block', to: 'bearer' }), HostDoesNotUnlock: H('cannot', { of: 'unlock', to: 'bearer' }), HandSize: v => H('hand', { n: typeof v === 'number' ? v : v.n, to: 'me' }), CastsNoVotes: H('abstain', { to: 'bearer' }),
};
const Stat = { Bleed: num('bleed'), Strength: num('strength'), Stealth: num('stealth'), Intercept: num('intercept'), Votes: num('votes'), HandSize: (v, c) => ({ fx: { do: 'hand', n: c.n, to: 'me' } }), CannotBlock: (v, c) => ({ fx: { do: 'cannot', of: 'block', to: toWhom(c) } }) };
const S = (k, o) => ({ fx: Object.assign({ do: 'strike', kind: k }, o) });
const Strike = {
  Damage: v => S('damage', { n: v.n, ...(v.ranged ? { ranged: true } : {}), ...(v.aggravated ? { aggr: true } : {}) }), Hand: v => S('hand', { ...(v.bonus ? { plus: v.bonus } : {}), ...(v.aggravated ? { aggr: true } : {}) }), Melee: v => S('weapon', { ...(v.bonus ? { plus: v.bonus } : {}), ...(v.aggravated ? { aggr: true } : {}) }),
  CombatEnds: S('ends'), Dodge: S('dodge'), StealBlood: v => S('steal', { n: typeof v === 'number' ? v : v.n, ...(v.ranged ? { ranged: true } : {}) }),
};
const BlockRider = {}, Lasting = {}, RefEffect = {}, Term = {}, CardFilter = {};
module.exports = { Layer, Stat, Strike, BlockRider, Lasting, RefEffect, Term, CardFilter, bearerOf, STATS, DURING, toWhom };
