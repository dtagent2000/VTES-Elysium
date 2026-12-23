'use strict';
/* cards/defs.js -- the second witness: zero-vtes's exported card definitions (Lionel Panhaleux, MIT; `data/defs.json` of a checkout OUTSIDE
   the repository, at the pin of tools/setup.sh) said in part A's words (planning/SPEC-A-cards.md). A development-time reader like
   zero-defs.js: the definitions themselves are never copied into git, their engine is never run (RULINGS D-125, D-140, D-154).

   One entry a printed line: a mode is a `play` line, an ability a `use` line, a rider a `then` line, a layer or a vampire's printed number a `holds` line.
   What a word of theirs means in ours stands in the tables beside this file, one word a row:
     words-who.js      requirements and target filters: who may, at whom, on what condition; the picks a play asks for (`Terms`)
     words-fx.js       effects: what comes of it, and what of it is a price
     words-holds.js    what is true while a card lies in play: layers, a vampire's printed numbers, a referendum's outcome, a strike, a block's rider
   A row is a patch, or a function (value, c) -> patch. A patch may hold
     by      filters on the one who plays or uses the line (they land in `req` on a play line, in `who` on a use line)
     who     the exceptions of 3.2: { locked, torpor, other, out, blocker, open } and `is`
     aim     filters on what is chosen   ·   if  one condition or a list   ·   there  an entry of 3.3
     price, act, st, dir, when, whose, early, lim, goes, later   the line's own fields
     fx      one effect or a list   ·   then / holds / use  a line of its own (or a list) that the same word brings: { fx, if, when, whose, ... }
     none    true: the word says nothing a card prints (a check of their engine, an affordability)
     more    true: our words say only a part of it; the line is marked, and its sentence is shown
   A word without a row is counted (`miss`), its line marked: an unknown word never becomes a silent fact.

   readDefs(zeroDir) -> { byId: Map(id -> { id, name, lines, miss }), commit }        node cards/defs.js --card NAME [--raw] | --todo who|fx|holds|rest [--wave N] [--min N] [--text N] | --count [--wave N] | --schema [--wave N] | --self-test   [--zero DIR] */
const fs = require('fs'), path = require('path'), os = require('os');
const { J, isObj, normName, canon } = require('./lines.js');

const isWord = o => typeof o === 'string' ? /^[A-Z]/.test(o) : isObj(o) && Object.keys(o).length === 1 && /^[A-Z]/.test(Object.keys(o)[0]);
const head = v => typeof v === 'string' ? v : Object.keys(v)[0], load = v => typeof v === 'string' ? undefined : v[Object.keys(v)[0]];

/* ---- windows: 59 of theirs, 29 moments of ours (part A 2.2). `w` says whose turn, `a` the action a play is, `lim` what the window itself allows ---- */
const WINDOW = {
  MasterPhase: { when: 'master' }, DiscardPhase: { when: 'discard' }, DiscardPhaseAction: { when: 'discard', price: { dpa: 1 } }, OthersDiscardPhase: { when: 'discard', whose: 'others' }, InfluencePhaseOwn: { when: 'influence' }, Transfers: { when: 'influence' }, OthersInfluencePhase: { when: 'influence', whose: 'others' },
  UnlockPhaseOwn: { when: 'unlock', whose: 'mine' }, UnlockPhaseAny: { when: 'unlock', whose: 'any' }, UnlockConviction: { when: 'unlock', whose: 'mine' }, OthersMinionPhaseEnd: { when: 'minion', whose: 'others' }, InfluencedOut: { when: 'influence', whose: 'mine' },
  ActionDeclare: {}, ActionDeclarePolitical: { act: 'political' }, ActionDeclareEquip: { act: 'equip' }, ActionDeclareRecruit: { act: 'recruit' }, ActionDeclareEmploy: { act: 'employ' }, ActionDeclarePower: { act: 'card' },
  CardAsPlayed: { when: 'asPlayed' }, ActionAsAnnounced: { when: 'announce' }, ReactionAsAnnounced: { when: 'announce' }, ActionDuring: { when: 'action' }, ReactionDuringAction: { when: 'action' }, ReactionUnlock: { when: 'action' }, ReactionUnlockAttempt: { when: 'action' }, Wake: { when: 'action' }, AnyImpulse: { when: 'any' },
  ActionStealthIntercept: { when: 'attempt' }, ActionBlockAttempt: { when: 'attempt' }, BlockWouldSucceed: { when: 'attempt' }, ActionBlocked: { when: 'blocked' }, ActionBlocksDeclined: { when: 'declined' }, ActionWouldBeSuccessful: { when: 'resolve' }, ActionAfterResolution: { when: 'after' }, ActionAfterDiablerie: { when: 'after' }, ActionQueuedCombat: { when: 'after' }, BloodHuntWouldBurn: { when: 'after' },
  Referendum: { when: 'polling' }, CombatBeforeRange: { when: 'beforeRange' }, CombatDetermineRange: { when: 'range' }, CombatBeforeStrikes: { when: 'beforeStrikes' }, CombatStrikeDeclaration: { when: 'strike' }, CombatStrikeAnnounced: { when: 'strike' }, CombatUntimed: { when: 'combat' }, CombatAdditionalStrike: { when: 'more' },
  CombatBeforeResolution: { when: 'prevent' }, CombatDamagePrevention: { when: 'prevent' }, CombatDamageLanding: { when: 'prevent' }, CombatPress: { when: 'press' }, CombatEndOfRound: { when: 'roundEnd' }, CombatWouldEnd: { when: 'combatEnd' },
  CombatGoingToTorpor: { when: 'leave' }, GoingToTorpor: { when: 'leave' }, AllyWouldBurnInCombat: { when: 'leave' }, VampireWouldBurn: { when: 'leave' }, MinionWouldBurn: { when: 'leave' }, ReadyTitledLeft: { when: 'leave' }, Ousting: { when: 'oust' }, ControlAboutToChange: { when: 'leave' } };

/* ---- who: 31 of theirs ---- `c.on` tells a play line from a use line; `host` is `card` for a minion's own text and `bearer` for a card on a minion */
const HOST = c => ({ who: { is: c.host } });
const helps = c => c.actor === 'ForOwnCombatant' && !c.m.target;      // "give a Brujah antitribu you control 1 maneuver": that combatant is the line's aim, and what the definition asks of "the actor" is asked of that one
const ACTOR = {
  ActingCandidate: c => c.on === 'use' ? { who: { is: 'minion' } } : {}, ActingMinion: c => c.on === 'use' ? { who: { is: 'minion', acting: true } } : {}, ReactingMinion: () => ({}), Combatant: c => c.on === 'use' ? { who: { is: 'minion', fight: true } } : {}, Methuselah: c => c.on === 'use' ? { who: { is: 'you' } } : {},
  Host: HOST, HostOutOfCombat: c => ({ who: { is: c.host, out: 'only' } }), HostAnyCombat: c => ({ who: { is: c.host, out: 'too' } }), ForOwnCombatant: c => Object.assign({ who: c.crypt || c.card.imbued || (c.types || []).some(t => /^(Ally|Power)$/.test(t)) || (c.m.requires || []).some(r => /^Host/.test(head(r))) ? { is: c.host, out: 'too' } : { is: 'you' } }, helps(c) ? { aim: { kind: 'minion', side: 'mine', fight: true } } : {}), Controller: () => ({ who: { is: 'you' } }),
  OtherOwnMinion: () => ({ who: { other: 'only' } }), ActingOrReactingMinion: () => ({}), AnyReadyVampire: c => c.on === 'use' ? { who: { is: 'minion', kind: 'vampire' } } : { by: { kind: 'vampire' } }, AnyMethuselahsMinion: () => ({ who: { is: 'minion' } }), AnyMethuselahsVampire: () => ({ who: { is: 'minion', kind: 'vampire' } }),
  OtherMethuselahsMinion: () => ({ who: { is: 'minion', side: 'others' } }), OtherMethuselahsVampire: () => ({ who: { is: 'minion', side: 'others', kind: 'vampire' } }), OwnOutOfCombat: () => ({ who: { out: 'only' } }), UnlockedOutOfCombat: () => ({ who: { out: 'only', open: true } }), OutOfCombatVampire: () => ({ who: { out: 'only', torpor: 'too' }, by: { kind: 'vampire' } }), OutOfCombatMinion: () => ({ who: { out: 'only', torpor: 'too' } }),
  BurningVampire: () => ({ by: { kind: 'vampire' } }), HuntedVampire: () => ({ by: { kind: 'vampire' } }), MasterForMinion: () => ({}), OpposingCombatant: () => ({ who: { is: 'minion', foe: true } }),
  ChosenController: () => ({ who: { is: 'seat', side: 'chosen' } }), HostControllersPredator: () => ({ who: { is: 'seat', side: 'predator' } }), HostControllersPrey: () => ({ who: { is: 'seat', side: 'prey' } }), ControllersPrey: () => ({ who: { is: 'seat', side: 'prey' } }), BledMethuselah: () => ({ who: { is: 'seat', side: 'target' } }), OtherMethuselahOfHost: () => ({ who: { is: 'seat', side: 'others' } }) };

/* ---- how often: 23 of theirs ---- on a play it is the card's "can play only one … each …"; on a use the line's own */
const LIMIT = {
  PerRound: { per: 'round' }, PerCombat: { per: 'combat' }, PerAction: { per: 'action' }, PerTurn: { per: 'turn' }, PerGame: { per: 'game' }, TwicePerCombat: { n: 2, per: 'combat' }, PerReferendum: { per: 'referendum' }, PerPhaseEach: { per: 'turn' },
  PerActionCard: { per: 'action', of: 'card' }, PerReferendumCard: { per: 'referendum', of: 'card' }, PerCombatCard: { per: 'combat', of: 'card' }, PerTurnCard: { per: 'turn', of: 'card' }, PerRoundCard: { per: 'round', of: 'card' },
  PerReferendumEachUser: { per: 'referendum', by: 'minion' }, PerReferendumEachSeat: { per: 'referendum', by: 'seat' }, PerExchange: { per: 'strike' }, PerCombatThisMode: { per: 'combat', of: 'line' }, OnePerAction: { per: 'action', by: 'card' }, OnePerActionThisMode: { per: 'action', by: 'card', of: 'line' }, OnePerCombat: { per: 'combat', by: 'card' },
  BetweenUnlockPhases: { per: 'unlock' }, NotAfterLastRound: { per: 'round' }, PerPhaseEachTarget: { per: 'turn' } };

/* ---- the 19 kinds of action ---- st: the stealth the rulebook gives the kind before a card says more */
const KIND = { Bleed: { act: 'bleed', st: 0, dir: true }, Hunt: { act: 'hunt', st: 1 }, LeaveTorpor: { act: 'rescue', st: 1 }, Diablerie: { act: 'diab' }, Rescue: { act: 'rescue' }, Employ: { act: 'employ', st: 1 }, Recruit: { act: 'recruit', st: 1 }, Political: { act: 'political', st: 1 }, Card: { act: 'card', st: 0 }, BurnCard: { act: 'card', st: 0 },
  StealCard: { act: 'theft', st: 0 }, Equip: { act: 'equip', st: 1 }, EquipFrom: { act: 'equip', st: 1 }, EquipFound: { act: 'equip', st: 1 }, Ability: { act: 'card', st: 0 }, BecomeAnarch: { act: 'anarch', st: 1 } };

/* ---- what happens by itself: 83 hooks ---- the scope says in whose turn, where the hook is a phase */
const SCOPE = { Controller: 'mine', Every: 'any', Others: 'others', Prey: 'prey', PredatorOrPrey: 'beside' };
const HOOK = {
  UnlockPhase: { when: 'unlock', phase: true }, UnlockPhaseEnd: { when: 'unlock', phase: true }, DiscardPhase: { when: 'discard', phase: true }, MasterPhaseStart: { when: 'master', phase: true }, MasterPhaseEnd: { when: 'master', phase: true }, MinionPhaseStart: { when: 'minion', phase: true }, MinionPhaseEnd: { when: 'minion', phase: true }, EndOfTurn: { when: 'discard', phase: true, if: { text: 'at the end of the turn' } },
  EntersPlay: { when: 'enter' }, HostToTorpor: { when: 'leave', if: { text: 'goes to torpor' } }, HostBurnedOrToTorpor: { when: 'leave', if: { text: 'is burned or goes to torpor' } }, HostLeftReady: { when: 'leave', if: { text: 'leaves the ready region' } }, ByLeavesReady: { when: 'leave', if: { text: 'leaves the ready region' } }, BearerBurned: { when: 'leave', if: { text: 'the bearer is burned' } }, SelfBurned: { when: 'leave', if: { text: 'this card is burned' } }, HostIncapacitated: { when: 'leave', if: { text: 'is incapacitated' } }, HostLeavesTorpor: { when: 'enter', if: { text: 'leaves torpor' } },
  HostBlocked: { when: 'blocked' }, HostBlocks: { when: 'blocked', if: { blockedBy: 'self' } }, HostAttemptsBlock: { when: 'attempt' }, OwnVampireBlocked: { when: 'blocked' }, VampireBlocked: { when: 'blocked' }, ChosenMinionBlocked: { when: 'blocked' }, HostEntersCombat: { when: 'beforeRange', if: { round: 1 } }, ByEntersCombat: { when: 'beforeRange', if: { round: 1 } }, HostCombatEnded: { when: 'combatEnd' }, OwnAnarchCombatEnded: { when: 'combatEnd' },
  OwnBleedSuccessful: { when: 'after', if: [{ act: 'bleed' }, { success: true }] }, BledSuccessfully: { when: 'after', if: [{ act: 'bleed' }, { success: true }, { atMe: true }] }, SuccessfulHunt: { when: 'after', if: [{ act: 'hunt' }, { success: true }] }, VampireHuntsSuccessfully: { when: 'after', if: [{ act: 'hunt' }, { success: true }] }, HostActionSuccessful: { when: 'after', if: { success: true } }, HostDirectedActionSuccessful: { when: 'after', if: [{ dir: true }, { success: true }] }, ClanActionSuccessful: { when: 'after', if: { success: true } },
  ActionEnds: { when: 'after' }, OwnBleedEnds: { when: 'after', if: { act: 'bleed' } }, HostAnnouncesAction: { when: 'announce' }, HostActionAnnounced: { when: 'announce' }, ActionAnnouncedAtTarget: { when: 'announce' }, NonAnarchVampireActs: { when: 'announce' }, HostAboutToBleedRemembered: { when: 'resolve', if: { act: 'bleed' } }, HostPlaysCard: { when: 'asPlayed' },
  OwnReferendumPassed: { when: 'counted', if: { passed: true } }, OwnReferendumFailed: { when: 'counted', if: { passed: false } }, PoliticalReferendumPassed: { when: 'counted', if: { passed: true } }, AnyReferendumPassed: { when: 'counted', if: { passed: true } }, AnyReferendumFailed: { when: 'counted', if: { passed: false } }, OwnReferendumPassedAfterEffects: { when: 'after', if: { passed: true } }, BearerVotedAgainstFailed: { when: 'counted', if: { passed: false } },
  PreyOusted: { when: 'oust' } };   // the rest (a card or a minion enters, leaves or changes) is `text`: see hookOf

/* ---- one line, built patch by patch ---- */
function merge(L, p, c){
  if (!p) return; const cat = (k, v) => { L[k] = (L[k] || []).concat(v); };
  for (const k of Object.keys(p)){ const v = p[k]; if (v === undefined || v === null) continue;
    if (k === 'by'){ if (L.on === 'play') L.req = Object.assign(L.req || {}, join(L.req, v)); else if (L.on === 'use' && helps(c)) L.aim = Object.assign(L.aim || {}, join(L.aim, v)); else L.who = Object.assign(L.who || {}, join(L.who, v)); }
    else if (k === 'who' || k === 'aim' || k === 'price' || k === 'goes') L[k] = Object.assign(L[k] || {}, k === 'price' ? sum(L[k], v) : join(L[k], v));
    else if (k === 'if') cat('if', v); else if (k === 'there') cat('there', v); else if (k === 'fx') cat('fx', v); else if (k === 'terms') L.terms = Object.assign(L.terms || {}, v);
    else if (k === 'then' || k === 'holds' || k === 'use') [].concat(v).forEach(x => c.extra.push(Object.assign({ on: k }, x)));
    else if (k === 'none') continue; else if (k === 'more') L._more = true; else if (k === 'miss') miss(c, v);
    else if (k === 'st') L.st = (p.stAdd && L.st != null ? L.st : 0) + v; else if (k === 'stAdd') continue; else L[k] = v; }
}
const join = (a, b) => { const q = Object.assign({}, b); for (const k of Object.keys(b)) if (a && Array.isArray(a[k]) && Array.isArray(b[k])) q[k] = [...new Set(a[k].concat(b[k]))]; return q; };
const sum = (a, b) => { const q = Object.assign({}, b); for (const k of Object.keys(b)) if (a && typeof a[k] === 'number' && typeof b[k] === 'number') q[k] = a[k] + b[k]; return q; };
const miss = (c, w) => { c.miss.push(w); c.L._more = true; };

let TABLES = null; const tables = () => TABLES || (TABLES = { who: require('./words-who.js'), fx: require('./words-fx.js'), holds: require('./words-holds.js') });
function row(table, group, v, c){   // the patch of one word, or null and the word on the list
  const T = tables()[table][group] || {}, w = head(v), r = T[w]; if (r === undefined){ miss(c, group + '.' + w); return null; }
  const p = typeof r === 'function' ? r(load(v), c, v) : r; if (p === undefined || p === null){ miss(c, group + '.' + w); return null; } return p;
}
/* requirements on the line itself; filters on the target. A patch of a filter speaks of the target: its `aim`, or `by` for the acting minion */
const need = (v, c) => merge(c.L, row('who', 'Requirement', v, c), c), filt = (v, c) => merge(c.L, row('who', 'Filter', v, c), c);
/* a requirement inside a wrapper as conditions: for `If`, `printed.requires`, a rider's `requires` */
function conds(list, c, on, whole){ const tmp = { on: 'cond' }, was = c.L; c.L = tmp; [].concat(list || []).forEach(v => need(v, c)); c.L = was; if (tmp._more) c.L._more = true; if (whole) for (const k of ['when', 'whose', 'lim', '_fx']) if (tmp[k] !== undefined) was[k] = tmp[k];      // a rider or a printed number stands under them as a whole: 'during their unlock phase', 'once each turn'
  const out = [].concat(tmp.if || []), who = Object.assign({}, tmp.who || {}, tmp.req || {}); delete who.is; for (const k of ['locked', 'torpor']) if (typeof who[k] === 'string') who[k] = true; if (who.open){ delete who.open; who.locked = false; } if (Object.keys(who).length) out.push({ is: { who: on || 'self', a: who } }); return out; }
function effect(v, c){ const p = row('fx', 'Effect', v, c); merge(c.L, p, c); return p; }
/* what a requirement says of an effect ("only usable to get to close range", "non-aggravated"): its row leaves it in `_fx`, word by word, and it is laid on the line's effects of that word once they are read. With no such effect on the line it stays unsaid, and the line is marked */
function says(L){ if (!L._fx) return L; const lay = e => L._fx[e.do] ? Object.assign({}, e, L._fx[e.do]) : e, all = [].concat(L.fx || [], ...(L.or || []).map(x => x.fx)); if (Object.keys(L._fx).some(k => !all.some(e => e.do === k))) L._more = true; if (L.fx) L.fx = L.fx.map(lay); if (L.or) L.or = L.or.map(x => ({ fx: x.fx.map(lay) })); return L; }

function hookOf(v, scope, c){ const w = head(v), h = HOOK[w], out = {}; if (!h){ c.miss.push('Hook.' + w); c.L._more = true; return { when: 'any', if: [{ text: w.replace(/([A-Z])/g, ' $1').trim().toLowerCase() }] }; }
  out.when = h.when; if (h.if) out.if = [].concat(h.if); if (h.phase) out.whose = SCOPE[typeof scope === 'string' ? scope : head(scope)] || 'any'; return out; }

function lineOf(on, m, c, extra){
  const L = Object.assign({ on }, extra || {}); c.L = L; c.on = on; c.m = m; c.actor = m.actor ? head(m.actor) : '';
  const ws = (m.windows || []).map(w => { if (WINDOW[w] === undefined) miss(c, 'Window.' + w); return WINDOW[w] || {}; });
  if (ws.length){ const whens = [...new Set(ws.map(w => w.when).filter(Boolean))]; if (whens.length === 1) L.when = whens[0]; else if (whens.length) L.when = whens; ws.forEach(w => { if (w.whose) L.whose = w.whose; if (w.act) L.act = w.act; if (w.price) merge(L, { price: w.price }, c); }); }
  if (m.actor){ const a = ACTOR[head(m.actor)]; if (a) merge(L, a(c), c); else miss(c, 'Actor.' + head(m.actor)); }
  if (m.target){ const k = m.target.kind; merge(L, { aim: k === 'Seat' ? { kind: 'seat' } : k === 'Card' ? { kind: 'card' } : k === 'Uncontrolled' ? { kind: 'vampire', where: 'uncontrolled', side: 'mine' } : { kind: 'minion' } }, c); (m.target.filter || []).forEach(f => filt(f, c)); }
  (m.requires || []).forEach(r => need(r, c));
  if (m.terms) merge(L, row('who', 'Terms', m.terms, c), c);
  if (m.limit){ const l = LIMIT[head(m.limit)]; if (l) L.lim = L.lim && L.lim.by ? L.lim : Object.assign({ n: 1 }, l); else miss(c, 'Limit.' + head(m.limit)); }
  if (m.waives_needed) L.early = true;
  (m.effects || []).forEach(e => effect(e, c));
  return says(L);
}
const BECOMES = /"(?:BecomesVampire|BecomesAlly|HeldVampireBecomesGargoyle|BecomesAllyIfTargetBurned|FightsBlockerAsAlly)"/;      // a card that is a minion itself once it lies in play (Nosferatu Bestial, Jake Washington): its text speaks of the card, not of a bearer
function readCard(x){
  const card = x.card || {}, crypt = card.capacity !== undefined, types = card.types || [], out = { id: card.id, name: card.name, lines: [], miss: [], crypt };
  const parts = [[x.def, false]].concat(x.merged_def ? [[x.merged_def, true]] : []);
  for (const [d, merged] of parts){ if (!d) continue;
    const c = { card, def: d, crypt, types, host: crypt || types.includes('Ally') || BECOMES.test(JSON.stringify(d.modes || [])) ? 'card' : 'bearer', extra: [], miss: out.miss, L: {}, on: '' }, add = L => { if (merged) L.merged = true; out.lines.push(L); };
    const tagsOf = i => { const m = (card.modes || [])[d.lines && d.lines.length ? d.lines[i] : i]; return m ? m.tags : []; }, nm = (d.modes || []).length;
    (d.modes || []).forEach((m, i) => { const tags = tagsOf(i), L = lineOf('play', m, c, { at: tags.filter(t => /^[a-z]{3}$|^[A-Z]{3}$/.test(t)), _i: i }), P = tags.filter(t => !/^[a-z]{3}$|^[A-Z]{3}$/.test(t)); if (P.length) L._tag = P;
      if (d.delayed_replacement) L.later = { when: LATER[head(d.delayed_replacement)] || 'told' }; add(L); c.extra.splice(0).forEach(e => add(Object.assign(e, nm > 1 ? { at: L.at, _i: i } : {}))); });
    (d.abilities || []).forEach((m, i) => { const L = lineOf('use', m, c, { _a: i }); add(L); c.extra.splice(0).forEach(add); });
    (d.riders || []).forEach((r, i) => { const L = { on: 'then', _r: i }; c.L = L; c.on = 'then'; Object.assign(L, hookOf(r.hook, r.scope, c)); L.if = (L.if || []).concat(conds(r.requires, c, c.host, true)); if (!L.if.length) delete L.if; (r.effects || []).forEach(e => effect(e, c)); delete L.who; add(says(L)); c.extra.splice(0).forEach(add); });
    (d.printed || []).forEach((p, i) => { if (p.to === 'Itself' && d.printed.some(q => /^Others/.test(q.to) && J([q.stat, q.n, q.per, q.requires]) === J([p.stat, p.n, p.per, p.requires]))) return;      // "primogen you control get": theirs has a number for himself and one for the others
      const L = { on: 'holds', _p: i }; c.L = L; c.on = 'holds'; merge(L, row('holds', 'Stat', p.stat, Object.assign(c, { n: p.n, per: p.per, toWhom: p.to, stat: p.stat })), c); const q = whom(L, conds(L._read ? p.requires.filter(r => !L._read.test(head(r))) : p.requires, c, 'card', true)); if (q.length) L.if = (L.if || []).concat(q); if (p.per && p.per !== 'One') (L.fx || []).forEach(e => { if (typeof e.n === 'number') e.n = { per: perOf(p.per, c), n: e.n }; }); add(says(L)); c.extra.splice(0).forEach(add); });
  }
  if (!crypt){ const cost = {}; for (const [k, w] of [['blood_cost', 'blood'], ['pool_cost', 'pool'], ['conviction_cost', 'conv']]){ const v = card[k]; if (v === 'X') cost.x = w; else if (v && v.Fixed) cost[w] = v.Fixed; }
    if (Object.keys(cost).length) for (const l of out.lines) if (l.on === 'play') l.price = Object.assign({}, l.price, sum(l.price, cost), l.act ? { late: true } : {});
    const lab = card.labels || [], F = {}, icon = Object.assign({}, (card.clans || []).length ? { clans: card.clans } : {}, card.path ? { path: card.path } : {}); if (Object.keys(icon).length) for (const l of out.lines) if (l.on === 'play') l.req = Object.assign({}, join(l.req, icon), l.req && !icon.clans && l.req.clans ? { clans: l.req.clans } : {}, l.req || {}, icon); if (lab.includes('Unique')) F.unique = true; if (x.def && x.def.trifle) F.trifle = true; if (x.def && x.def.out_of_turn) F.outOfTurn = true; if (card.burn_option) F.burnOption = true; if (card.body) F.body = types.includes('Ally') ? { life: card.body.life, str: card.body.strength, bleed: card.body.bleed } : { life: card.body.life };
    const words = lab.filter(l => !/^(Unique|Trifle|OutOfTurn|RequiresAnarch|MultiDiscipline|MakesAnarch|Infernal|Flight)$/.test(l)).map(l => l.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()); if (words.length) F.words = [...new Set(words)].sort(); out.card = F; }
  const all = out.lines.map(tidy); out.lines = joined(all.filter(l => !l.merged)).concat(all.filter(l => l.merged)); return out;
}
/* a merged pair: theirs writes the whole text of both once more, on the base card. What neither card says by itself is the [MERGED] line, and that is printed on the advanced one; a number both have is there as their sum */
function parted(base, adv){ const bare = l => { const q = {}; for (const k of Object.keys(l)) if (k[0] !== '_' && k !== 'merged') q[k] = l[k]; return J(canon(q)); }, num = l => l.on === 'holds' && (l.fx || []).length === 1 && typeof l.fx[0].n === 'number', at = (l, n) => bare(Object.assign({}, l, { fx: [Object.assign({}, l.fx[0], { n })] }));
  const own = base.own || base.lines.filter(l => !l.merged), left = own.concat(adv.own || adv.lines), sum = new Map(), plain = left.filter(l => !num(l)).map(bare), rest = []; for (const l of left.filter(num)) sum.set(at(l, 0), (sum.get(at(l, 0)) || 0) + l.fx[0].n);
  for (const l of base.lines.filter(x => x.merged)){ if (num(l)){ const k = at(l, 0), n = l.fx[0].n - (sum.get(k) || 0); sum.set(k, n < 0 ? -n : 0); if (n > 0 || (n < 0 && !left.some(x => num(x) && at(x, 0) === k))) rest.push(Object.assign({}, l, { fx: [Object.assign({}, l.fx[0], { n })] })); } else { const i = plain.indexOf(bare(l)); if (i >= 0) plain.splice(i, 1); else rest.push(l); } }
  base.lines = base.lines.filter(l => !l.merged); adv.lines = adv.lines.concat(joined(rest)); }
/* 'Toreador and Toreador antitribu', 'allies and vampires with capacity 3 or less': one printed line, and two of theirs. Two that hold and differ only in whom they are for, or in one condition on the same minion, are one:
   the clans (sects, titles, breeds) in one list; else `any`, where nobody can be both (an ally, a vampire) or where twice is no more than once (a ban) */
const ONE_OF = ['clans', 'sects', 'titles', 'breeds'];
function either(a, b, twice){ if (!isObj(a) || !isObj(b)) return null; const K = [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(k => J(a[k]) !== J(b[k])); if (K.length === 1 && ONE_OF.includes(K[0]) && Array.isArray(a[K[0]]) && Array.isArray(b[K[0]])) return Object.assign({}, a, { [K[0]]: [...new Set(a[K[0]].concat(b[K[0]]))] });
  const list = [].concat(a.any && Object.keys(a).length === 1 ? a.any : a, b.any && Object.keys(b).length === 1 ? b.any : b), kinds = list.map(x => x.kind); return K.length && (twice || (new Set(kinds).size === kinds.length && kinds.every(k => k === 'ally' || k === 'vampire'))) ? { any: list } : null; }
function joined(lines){ const out = [], bare = (l, ...ks) => { const q = {}; for (const k of Object.keys(l)) if (k[0] !== '_' && !ks.includes(k)) q[k] = l[k]; return J(q); };
  for (const l of lines){ const at = l.on !== 'holds' || l._more ? -1 : out.findIndex(o => o.on === 'holds' && !o._more && bare(o, 'fx', 'if') === bare(l, 'fx', 'if')); let m = null;
    for (let i = at; i >= 0 && i < out.length && !m; i++){ const o = out[i]; if (o.on !== 'holds' || o._more || bare(o, 'fx', 'if') !== bare(l, 'fx', 'if') || (o.fx || []).length !== (l.fx || []).length || !(l.fx || []).length) continue; const twice = l.fx.every(e => e.do === 'cannot' || e.n === undefined), p = o.if || [], q = l.if || [];
      if (bare(o, 'if') === bare(l, 'if') && p.length === q.length){ const d = p.map((c, j) => j).filter(j => J(p[j]) !== J(q[j])), x = d.length === 1 && p[d[0]].is, y = x && q[d[0]].is, a = y && x.who === y.who ? either(x.a, y.a, twice) : null; if (a) m = Object.assign({}, o, { if: p.map((c, j) => j === d[0] ? { is: { who: x.who, a } } : c) }); }
      else if (J(p) === J(q) && l.fx.length === 1) for (const k of ['to', 'from']) if (!m && bare(o.fx[0], k) === bare(l.fx[0], k)){ const t = either(o.fx[0][k], l.fx[0][k], twice); if (t) m = Object.assign({}, o, { fx: [Object.assign({}, o.fx[0], { [k]: t })] }); }
      if (m) out[i] = m; }
    if (!m) out.push(l); }
  return out; }
/* 'Nosferatu get +1 bleed' on somebody else's card, 'younger vampires cannot block her': a condition on the one the number is for (`each`, or whom the row names in `_for`: `blocker`) is a filter on them; `_in: 'from'` when it is their damage */
function whom(L, q){ const w = L._for || 'each', at = L._in || 'to', mine = x => x.is && x.is.who === w && isObj(x.is.a), F = q.filter(mine).map(x => x.is.a); if (!F.length || !(L.fx || []).length || L.fx.some(e => !isObj(e[at]))) return q;
  L.fx = L.fx.map(e => { const t = F.reduce((s, a) => Object.assign({}, s, join(s, a)), e[at]); if (t.kind === 'minion'){ if (t.any) delete t.kind; else if (['clans', 'sects', 'titles', 'titled', 'younger', 'older', 'min', 'max'].some(k => t[k] !== undefined)) t.kind = 'vampire'; } return Object.assign({}, e, { [at]: t }); }); return q.filter(x => !mine(x)); }
const perOf = (v, c) => { const r = (tables().holds.Per || {})[head(v)]; if (r === undefined) miss(c, 'Per.' + head(v)); return typeof r === 'function' ? r(load(v)) : r || head(v).replace(/([A-Z])/g, ' $1').trim().toLowerCase(); };      // the words a printed number is counted by
const LATER = { MethuselahOusted: 'oust', Diablerie: 'diablerie', TitledToTorpor: 'titledTorpor', SuccessfulHunt: 'hunt', LeavesTorpor: 'untorpor', Liaison: 'liaison', PreyOusted: 'preyOust', NextUnlockPhase: 'unlock', NextDiscardPhase: 'discard', EndOfAction: 'action', AfterCombat: 'combat', LeavesPlay: 'inPlay', EndOfTurn: 'turn', InfluencePhase: 'influence' };
/* an action is in the minion phase, so its line has no `when`; `who.is` alone on a play line says nothing */
function tidy(L){ const l = Object.assign({}, L); if (l.on === 'play'){ if (l.who){ l.who = Object.assign({}, l.who); delete l.who.is; if (!Object.keys(l.who).length) delete l.who; } if (l.when === 'master' && l.at && !l.act) delete l.when; } if (l.act && l.when === undefined) delete l.whose;
  if (l.st === undefined && l.act) l.st = 0; for (const k of ['if', 'fx', 'there']) if (l[k] && !l[k].length) delete l[k]; if (l.if) l.if = once(l.if); return l; }
/* two conditions on the same minion are one, as long as they do not speak of the same thing: 'a vampire' and 'capacity 4 or less' */
function once(list){ const out = []; for (const c of list){ const a = c.is && c.is.a, o = isObj(a) && !a.any && !a.none && out.find(x => x.is && x.is.who === c.is.who && isObj(x.is.a) && !x.is.a.any && !x.is.a.none && Object.keys(a).every(k => x.is.a[k] === undefined || J(x.is.a[k]) === J(a[k]))); if (o) o.is = { who: o.is.who, a: Object.assign({}, o.is.a, a) }; else out.push(c.is ? { is: Object.assign({}, c.is) } : c); } return out; }

function fileOf(zero){ return path.join(zero, 'data', 'defs.json'); }
function readDefs(zero){
  const doc = JSON.parse(fs.readFileSync(fileOf(zero), 'utf8')); if (doc.schema_version !== 1) throw new Error('cards/defs.js: data/defs.json has schema ' + doc.schema_version + ', this reader knows 1');
  const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'pins.json'), 'utf8')).zero, sum = require('crypto').createHash('sha256').update(fs.readFileSync(fileOf(zero))).digest('hex'), commit = sum === pin.sha256 ? pin.commit.slice(0, 7) : 'another than the pin';
  const byId = new Map(); for (const x of doc.library.concat(doc.crypt)) byId.set(x.card.id, readCard(x));
  for (const x of doc.crypt) if (x.merged_def){ const a = doc.crypt.find(y => y.card.adv && y.card.name === x.card.name && y.card.group === x.card.group); if (a) parted(byId.get(x.card.id), byId.get(a.card.id)); } return { byId, commit, doc };
}

/* ---- the words nobody has written yet, by how many lines wait for them ---- */
const WAVES = () => { const w = JSON.parse(fs.readFileSync(path.join(__dirname, 'waves.json'), 'utf8')), m = new Map(); for (const p of ['library', 'crypt']) for (const k of Object.keys(w[p])) for (const i of w[p][k]) m.set(i, +k); return id => m.get(id) || 5; };
function todo(zero, table, min, texts, wave){
  const { byId } = readDefs(zero), T = new Map(), W = WAVES(); for (const d of byId.values()) if (W(d.id) <= wave) for (const w of d.miss){ const e = T.get(w) || { n: 0, cards: new Set() }; e.n++; e.cards.add(d.name); T.set(w, e); }
  const G = { who: /^(Requirement|Filter|Terms)\./, fx: /^Effect\./, holds: /^(Layer|Stat|Per|RefEffect|Term|BlockRider|Lasting|Strike)\./, rest: /^(Window|Actor|Limit|Hook|Kind)\./ }, list = [...T].filter(([w, e]) => (!table || G[table].test(w)) && e.n >= min).sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1));
  const S = JSON.parse(fs.readFileSync(path.join(zero, 'data', 'defs.schema.json'), 'utf8')).$defs, desc = (g, w) => { const D = S[{ Filter: 'Requirement', Layer: 'Modifier', Strike: 'StrikeKind' }[g] || g]; for (const v of (D && (D.oneOf || D.anyOf)) || []){ if ((v.enum || []).includes(w) || v.const === w || (v.properties && v.properties[w])) return (v.description || (v.properties && v.properties[w] && v.properties[w].description) || '').replace(/\s+/g, ' '); } return ''; };
  let V = null; if (texts) V = new Map(require('../vtes.json').map(c => [normName(c.name), c]));
  for (const [w, e] of list){ const [g, k] = w.split('.'); console.log(w + '  x' + e.n + '  ' + [...e.cards].slice(0, 3).join(' | ') + (desc(g, k) ? '\n    = ' + desc(g, k) : '')); if (V) for (const n of [...e.cards].slice(0, texts)){ const c = V.get(normName(n)); if (c) console.log('    « ' + n + ': ' + c.card_text.replace(/\n/g, ' / ')); } }
  console.log(list.length + ' words' + (table ? ' of table ' + table : '') + ' without a row (at least ' + min + ' uses), ' + list.reduce((s, x) => s + x[1].n, 0) + ' uses');
}
function count(zero, wave){ const { byId } = readDefs(zero), W = WAVES(); let lines = 0, part = 0, cards = 0, full = 0; const by = {}; for (const d of byId.values()){ if (!d.lines.length || W(d.id) > wave) continue; cards++; let ok = true; for (const l of d.lines){ lines++; by[l.on] = by[l.on] || [0, 0]; by[l.on][0]++; if (l._more){ part++; by[l.on][1]++; ok = false; } } if (ok) full++; }
  console.log(cards + ' cards with lines, ' + full + ' said whole; ' + lines + ' lines, ' + part + ' in part  ' + JSON.stringify(by)); }

/* every line held against planning/spec-a.schema.json: a row that says something the file has no place for */
function schema(zero, wave){ const { byId } = readDefs(zero), W = WAVES(), chk = require('./lines.js').schemaCheck(), bad = new Map(); let n = 0;
  for (const d of byId.values()) if (W(d.id) <= wave) for (const l of d.lines){ n++; const q = {}; for (const k of Object.keys(l)) if (k[0] !== '_') q[k] = l[k]; for (const e of chk({ name: d.name, t: ['master'], lines: [q] })){ const k = e.replace(/^.*?lines\[0\]/, ''), g = k.replace(/\[\d+\]/g, '[]').replace(/: .*/, ''); bad.set(g, (bad.get(g) || []).concat(d.name + k)); } }
  for (const [g, L] of [...bad].sort((a, b) => b[1].length - a[1].length)) console.log(L.length + '  ' + g + '   ' + L.slice(0, 3).join('  |  ')); console.log(n + ' lines held against the schema, ' + [...bad.values()].reduce((s, x) => s + x.length, 0) + ' do not fit'); }

function selfTest(){   // invented words: the tables are read through the same functions
  let n = 0, f = 0; const eq = (a, b, m) => { n++; if (J(a) !== J(b)){ f++; console.log('FAIL ' + m + ': got ' + J(a) + ', want ' + J(b)); } };
  const was = TABLES; TABLES = { who: { Requirement: { IsHit: { if: { act: 'bleed' } }, Clannish: v => ({ by: { clans: [v] } }), Ready2: { none: true }, Close: { _fx: { maneuver: { range: 'close' } } }, Theirs: { whose: 'bearer', lim: { n: 1, per: 'turn' } }, ForVen: { if: { is: { who: 'each', a: { clans: ['Ven'] } } } }, ByVen: { if: { is: { who: 'blocker', a: { clans: ['Ven'] } } } } }, Filter: { Yng: { aim: { younger: true, kind: 'vampire' } } }, Terms: {} },
    fx: { Effect: { DeclareAction: v => KIND[v], Hide: v => ({ st: v, stAdd: true }), Plus: v => ({ fx: { do: 'bleed', n: v } }), Stay: { goes: { to: 'play' } }, PayB: v => ({ price: { blood: v } }), Man: { fx: { do: 'maneuver', n: 1 } }, Aura: v => ({ holds: { fx: [{ do: 'strength', n: v, to: 'bearer' }] } }) } }, holds: { Stat: { Str: (v, c) => ({ fx: { do: 'strength', n: c.n, to: 'card' } }), All: (v, c) => ({ fx: { do: 'bleed', n: c.n, to: { kind: 'vampire' } } }), Bar: { fx: { do: 'cannot', of: 'block', to: { kind: 'minion' } }, _for: 'blocker' } }, Per: { Tomes: 'tome in play' } } };
  const x = { card: { id: 1, name: 'Alpha', types: ['Action'], modes: [{ tags: ['dom'] }, { tags: ['DOM'] }] }, def: { modes: [
      { windows: ['ActionDeclare'], actor: 'ActingCandidate', requires: ['IsHit', { Clannish: 'Ven' }], effects: [{ DeclareAction: 'Bleed' }, { Plus: 2 }], limit: null, target: null, terms: null },
      { windows: ['ActionDeclare'], actor: 'ActingCandidate', requires: ['Ready2'], effects: [{ DeclareAction: 'Card' }, { Hide: 1 }, 'Stay', { Aura: 1 }, 'Strange'], limit: 'PerCombat', target: { kind: 'Minion', filter: ['Yng'] }, terms: null }],
    abilities: [{ windows: ['UnlockPhaseAny'], actor: 'Host', requires: [], effects: [{ PayB: 1 }, { PayB: 1 }], limit: 'PerTurn', target: null, terms: null }], riders: [{ hook: 'UnlockPhase', scope: 'Others', requires: [{ Clannish: 'Ven' }], effects: [{ Plus: 1 }] }] } };
  const d = readCard(x), L = d.lines;
  eq(L.map(l => l.on), ['play', 'play', 'holds', 'use', 'then'], 'a mode, what it leaves behind, an ability, a rider');
  eq([L[0].at, L[0].act, L[0].st, L[0].dir, L[0].req, L[0].if, L[0].fx], [['dom'], 'bleed', 0, true, { clans: ['Ven'] }, [{ act: 'bleed' }], [{ do: 'bleed', n: 2 }]], 'a play line');
  eq([L[1].st, L[1].goes, L[1].lim, L[1].aim, L[1]._more], [1, { to: 'play' }, { n: 1, per: 'combat' }, { kind: 'vampire', younger: true }, true], 'stealth added, a place, a limit, a target, an unknown word marks the line');
  eq(d.miss, ['Effect.Strange'], 'and is counted'); eq([L[2].at, L[2].fx], [['DOM'], [{ do: 'strength', n: 1, to: 'bearer' }]], 'what holds has the level it came in at');
  eq([L[3].who, L[3].when, L[3].whose, L[3].price], [{ is: 'bearer' }, 'unlock', 'any', { blood: 2 }], 'a use, its price summed'); eq([L[4].when, L[4].whose, L[4].if], ['unlock', 'others', [{ is: { who: 'bearer', a: { clans: ['Ven'] } } }]], 'a rider, whose phase, a condition on the bearer');
  const y = readCard({ card: { id: 2, name: 'Beta', capacity: 5 }, def: { abilities: [], riders: [], printed: [{ stat: 'Str', n: 2, to: 'Itself', per: 'One', requires: [] }] } }); eq(y.lines, [{ on: 'holds', _p: 0, fx: [{ do: 'strength', n: 2, to: 'card' }] }], 'a vampire\'s printed number');
  const z = readCard({ card: { id: 3, name: 'Gamma', types: ['Combat'], modes: [{ tags: [] }, { tags: [] }] }, def: { modes: [{ windows: [], actor: null, requires: ['Close'], effects: ['Man'], limit: null, target: null, terms: null }, { windows: [], actor: null, requires: ['Close'], effects: [{ Plus: 1 }], limit: null, target: null, terms: null }], abilities: [], riders: [{ hook: 'UnlockPhase', scope: 'Every', requires: ['Theirs'], effects: [{ Plus: 1 }] }], printed: [{ stat: 'All', n: 1, to: 'Itself', per: 'One', requires: ['ForVen'] }, { stat: 'Bar', n: 1, to: 'Itself', per: 'One', requires: ['ByVen', 'ForVen'] }, { stat: 'Str', n: 1, to: 'Itself', per: 'Tomes', requires: [] }] } }).lines;
  eq([z[0].fx, z[0]._more], [[{ do: 'maneuver', n: 1, range: 'close' }], undefined], 'what a requirement says of an effect is laid on that effect'); eq(z[1]._more, true, 'and marks the line that has none');
  eq([z[2].when, z[2].whose, z[2].lim], ['unlock', 'bearer', { n: 1, per: 'turn' }], 'a rider keeps whose phase and how often'); eq([z[3].fx, z[3].if], [[{ do: 'bleed', n: 1, to: { kind: 'vampire', clans: ['Ven'] } }], undefined], 'whom a printed number is for is a filter, no condition on the card');
  eq([z[4].fx, z[4].if], [[{ do: 'cannot', of: 'block', to: { kind: 'vampire', clans: ['Ven'] } }], [{ is: { who: 'each', a: { clans: ['Ven'] } } }]], 'and so is who cannot block: the row says whom its filter is about'); eq(z[5].fx, [{ do: 'strength', n: { per: 'tome in play', n: 1 }, to: 'card' }], 'a number counted by something');
  const H = (to, a) => ({ on: 'holds', fx: [Object.assign({ do: 'bleed', n: 1 }, to ? { to } : {})], ...(a ? { if: [{ is: { who: 'actor', a } }] } : {}) }), V = o => Object.assign({ kind: 'vampire' }, o);
  eq(once([{ is: { who: 'actor', a: { kind: 'vampire' } } }, { act: 'bleed' }, { is: { who: 'actor', a: { max: 4 } } }, { is: { who: 'foe', a: { max: 4 } } }]), [{ is: { who: 'actor', a: { kind: 'vampire', max: 4 } } }, { act: 'bleed' }, { is: { who: 'foe', a: { max: 4 } } }], 'two conditions on the acting minion are one');
  eq(joined([H('card', V({ clans: ['Ven'] })), H('card', V({ clans: ['Tru'] }))]), [H('card', V({ clans: ['Ven', 'Tru'] }))], 'two clans, one line'); eq(joined([H(V({ clans: ['Ven'] })), H({ kind: 'ally' })]).length, 1, 'an ally or a vampire: nobody is both'); eq(joined([H('card', V({ clans: ['Ven'] })), H('card', V({ sects: ['Sab'] }))]).length, 2, 'a clan and a sect: he may be of both, and gets both');
  eq(readCard({ card: { id: 4, name: 'Delta', capacity: 5 }, def: { printed: [{ stat: 'All', n: 1, to: 'Itself', per: 'One', requires: ['ForVen'] }, { stat: 'All', n: 1, to: 'Others', per: 'One', requires: ['ForVen'] }] } }).lines.length, 1, 'for himself and for the others: one printed line');
  eq(readCard({ card: { id: 4, name: 'Delta', types: ['ActionModifier'], modes: [{ tags: [] }] }, def: { modes: [{ windows: [], actor: null, requires: [], effects: [{ FightsBlockerAsAlly: {} }], limit: null, target: null, terms: null }], abilities: [{ windows: [], actor: 'Host', requires: [], effects: [{ Plus: 1 }], limit: null, target: null, terms: null }], riders: [] } }).lines[1].who, { is: 'card' }, 'a card that is an ally once it lies in play speaks of itself, not of a bearer');
  eq((l => [l.who, l.aim])(readCard({ card: { id: 5, name: 'Epsilon', types: ['Master'], modes: [] }, def: { modes: [], abilities: [{ windows: [], actor: 'ForOwnCombatant', requires: [{ Clannish: 'Ven' }], effects: ['Man'], limit: null, target: null, terms: null }], riders: [] } }).lines[0]), [{ is: 'you' }, { kind: 'minion', side: 'mine', fight: true, clans: ['Ven'] }], 'a combatant that is helped from outside is the aim, and the filters are about it');
  TABLES = was; console.log('cards/defs --self-test: ' + (n - f) + ' of ' + n + ' checks passed'); return f === 0;
}
module.exports = { readDefs, readCard, conds, KIND, WINDOW, ACTOR, LIMIT, HOOK, head, load, isWord, perOf, row, says };
if (require.main === module){
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, zero = opt('--zero', path.join(os.homedir(), 'zero-vtes'));
  if (a.includes('--self-test')) process.exit(selfTest() ? 0 : 1);
  else if (a.includes('--todo')) todo(zero, /^(who|fx|holds|rest)$/.test(opt('--todo', '')) ? opt('--todo') : null, +opt('--min', 1), a.includes('--text') ? +(opt('--text') || 1) || 1 : 0, +opt('--wave', 5));
  else if (a.includes('--count')) count(zero, +opt('--wave', 5));
  else if (a.includes('--schema')) schema(zero, +opt('--wave', 5));
  else if (opt('--card')){ const { byId, doc } = readDefs(zero), k = normName(opt('--card')), d = [...byId.values()].find(x => normName(x.name) === k); if (!d){ console.error('no definition: ' + opt('--card')); process.exit(1); }
    const V = require('../vtes.json').find(c => c.id === d.id); console.log((V ? V.card_text : '') + '\n'); if (a.includes('--raw')) console.log(JSON.stringify(doc.library.concat(doc.crypt).find(x => x.card.id === d.id).def) + '\n'); d.lines.forEach(l => console.log(JSON.stringify(l))); if (d.miss.length) console.log('no row for: ' + d.miss.join(', ')); }
  else { console.error('usage: node cards/defs.js --card NAME [--raw] | --todo [who|fx|holds|rest] [--wave N] [--min N] [--text N] | --count [--wave N] | --schema [--wave N] | --self-test   [--zero DIR]'); process.exit(2); }
}
