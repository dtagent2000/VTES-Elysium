'use strict';
/* cards/text.js -- the first witness: KRCG's text, read by the client half's engine (client/elysium-rules.js). The engine answers in
   its own words; this file puts them in part A's (planning/SPEC-A-cards.md, section 10, point 1) and changes nothing else. A card is
   { name, types, card_text, ... } of bot/vtes.json (krcg-v5.js). The library: one line a level (`play`), then what the card does while it lies in play
   (`inPlay`, from the engine's 1.3.0 on). The crypt: `inPlay` alone.

   readText(R, card) -> { lines, unread, h }     R: the engine (require of elysium-rules.js) */

/* ---- the engine's filters in part A's words (section 10's table) ---- */
function filters(o){
  if (!o || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(filters);
  const q = {}; const add = (k, v) => { q[k] = [...new Set((q[k] || []).concat(v))]; };
  if (o.not && typeof o.not === 'object' && !Array.isArray(o.not)){                    // need(): what the minion must not be, as one object
    const { not, ...r } = o; Object.assign(q, filters(r)); if (not.titled || (not.titles && not.titles.length)) q.titled = false; if (not.sects && not.sects.length) q.notsects = not.sects; if (not.clans && not.clans.length) q.notclans = not.clans; if (not.words && not.words.length) q.notwords = not.words; return q; }
  for (const k of Object.keys(o)){ const v = o[k]; if (v === undefined || v === null || (Array.isArray(v) && !v.length)) continue;
    if (k === 'vampire'){ if (v) q.kind = 'vampire'; continue; }
    if (k === 'what'){ const w = String(v); if (/^(location|retainer|equipment)$/.test(w)) q.kind = w; else if (w === 'card') q.kind = q.kind || 'card'; else if (w === 'Gehenna') q.gehenna = true; else add('words', w); }
    else if (k === 'zone'){ if (v === 'torpor') q.torpor = true; else q.where = v; }
    else if (k === 'nots') q.none = [].concat(filters(v));
    else if (k === 'word' || k === 'words') add('words', v);
    else if (k === 'not' || k === 'notwords') add('notwords', v);
    else if (k === 'kind'){ if (v === 'mixed') continue; if (v === 'off'){ q.where = 'uncontrolled'; q.kind = 'vampire'; continue; } q.kind = q.kind && q.kind !== 'card' ? q.kind : v; }
    else if (k === 'side' && v === 'all') q.n = 'all';
    else if (k === 'wears') q.has = v.map(z => ({ named: z.name, n: z.n }));
    else if (k === 'imbued'){ if (v) q.kind = 'imbued'; }
    else if (k === 'nottitles' && v === true) q.titled = false;
    else if (k === 'of' && typeof v === 'string') q.side = { me: 'mine', you: 'mine', prey: 'prey', predator: 'predator' }[v] || 'others';                 // whose it is, where the engine speaks of the acting minion
    else if (k === 'free') continue;                                                    // a mark of the engine's own (plan 7.8, 1)
    else if (k === 'any'){ if (v !== true) q.any = filters(v); }
    else if (k === 'on') q.on = v === 'self' ? 'self' : filters(v);
    else q[k] = v && typeof v === 'object' && !Array.isArray(v) ? filters(v) : v; }
  return q;
}
const oneOf = z => { const w = String(z.on || '').toLowerCase(), of = z.what || 'card'; if (/^(methuselah|seat)$/.test(w)) return { one: 'seat', of };
  return { one: /^(vampire|minion|equipment|location)$/.test(w) ? { kind: w } : w === 'gargoyle' ? { breeds: ['gargoyle'] } : w === 'anarch' ? { sects: ['Anarch'] } : { raw: w }, of }; };
const thereOf = z => z.gehenna != null ? Object.assign({ gehenna: z.n || 1 }, z.gehenna === 'others' ? { of: 'others' } : {}) : { n: z.n, want: filters(z.want || { raw: z.raw }) };

const PART = { 'Action': 'action', 'Political Action': 'action', 'Equipment': 'action', 'Retainer': 'action', 'Ally': 'action', 'Power': 'action', 'Action Modifier': 'modifier', 'Reaction': 'reaction', 'Combat': 'combat', 'Master': 'master', 'Event': 'event', 'Conviction': 'conviction' };
const ACT = { 'Political Action': 'political', 'Equipment': 'equip', 'Retainer': 'employ', 'Ally': 'recruit' };
/* the moment a level names itself (the engine's own marks), as one of the 29; what a type implies is left out, as part A 2.2 says */
function momentOf(m, mo, part){
  const a = mo.after || {}; if (part === 'combat'){ if (m.end === 'round') return 'roundEnd'; if (m.end === 'combat') return 'combatEnd'; if (m.before === 'range') return 'beforeRange'; if (m.before === 'strikes') return 'beforeStrikes'; return undefined; }
  if (mo.fight && a.fight) return 'after'; if (mo.declined) return 'declined'; if (mo.announce) return 'announce'; if (mo.poll || mo.polling) return 'polling'; if (mo.blocked && !mo.about) return 'blocked'; if (mo.attempt) return 'attempt'; if (mo.after) return 'after'; return undefined;
}
/* 'This vampire gains 2 blood': the words are a requirement, printed nowhere else [LSJ 20040605]. On a card that lies on somebody else 'this vampire' is that one, and only 'this acting vampire' is the player */
function selfIsVampire(R, card, lv, p, types){
  const s = R.said(card.card_text, lv).join(' '); if (/\b[Tt]his (?:acting|reacting|blocking) vampire\b|\b(?:[Oo]nly u|[Uu]|, u)sable by an? (?:[\w-]+ )*?vampire\b/.test(s)) return true; if (/Equipment|Retainer|Ally|Political/.test(types.join())) return false;
  const U = R.puts(card.card_text, lv, p, types); return /\b[Tt]his vampire\b/.test(s) && !(U && U.to !== 'self');
}
/* requirements the engine has no answer for yet: 'this Blood Brother', 'this Laibon Akunanse' (the same rule as 'this vampire'), 'a Laibon with three or more Orun' */
const CLANS = ['Abomination', 'Ahrimane', 'Akunanse', 'Assamite', 'Banu Haqim', 'Blood Brother', 'Brujah', 'Brujah antitribu', 'Caitiff', 'Cappadocian', 'Daughter of Cacophony', 'Gangrel', 'Gangrel antitribu', 'Gargoyle', 'Giovanni', 'Guruhi', 'Harbinger of Skulls', 'Hecata', 'Ishtarri', 'Kiasyd', 'Lasombra', 'Malkavian', 'Malkavian antitribu', 'Ministry', 'Nagaraja', 'Nosferatu', 'Nosferatu antitribu', 'Osebo', 'Pander', 'Ravnos', 'Salubri', 'Salubri antitribu', 'Samedi', 'Toreador', 'Toreador antitribu', 'Tremere', 'Tremere antitribu', 'True Brujah', 'Tzimisce', 'Ventrue', 'Ventrue antitribu'];
const THIS = new RegExp('\\b[Tt]his (?:acting |reacting )?(?:(Laibon) )?(' + CLANS.slice().sort((a, b) => b.length - a.length).join('|') + ')\\b(?! antitribu)', 'g'), NUM = { one: 1, two: 2, three: 3, four: 4 };
function alsoAsks(R, card, lv){ const s = R.said(card.card_text, lv).join(' '), q = {}, has = /\bRequires [^.]*?\bwith (one|two|three|four) or more (Aye|Orun)\b/.exec(s); if (has) q.has = [{ named: has[2], n: NUM[has[1]] }];
  if (!(card.clans || []).length && !/Equipment|Retainer|Ally|Master|Event|Political/.test((card.types || []).join())){ THIS.lastIndex = 0; const c = new Set(); let m; while ((m = THIS.exec(s))){ c.add(m[2]); if (m[1]) q.sects = [m[1]]; } if (c.size === 1 && !/\bon an? [^.]*?\b(?:slave|younger|ready)\b/.test(s)) q.clans = [...c]; else delete q.sects; } return Object.keys(q).length ? q : null; }
/* 'Burn 1 blood to unlock a younger vampire', 'Lock this vampire to have that attempt fail': a price of the level, where the engine's moment() has none. 'Can burn' is a choice and no price */
const WHO = '(?:acting |reacting |modifying )?(?:vampire|minion|anarch|Anarch|' + CLANS.join('|') + ')';
const PAYS = new RegExp('(?:^|[.;,:] |, and |\\] |\\) |Ⓓ )(?:[Tt]his ' + WHO + ' burns|[Bb]urn) (\\d|X) (blood|pool) to '), LOCKS = new RegExp('(?:^|[.;] |\\] |\\) |Ⓓ )Lock this ' + WHO + '(?: and [^.]*?| or [^.]*?)? to ');
function paysFor(s, mo, cost, types, stays){
  const less = /\b(?:this card costs|the cost to \w+ this \w+ is reduced by) (\d) (?:fewer |less )?(blood|pool)\b/.exec(s); if (less && typeof cost[less[2]] === 'number'){ cost[less[2]] -= +less[1]; if (cost[less[2]] <= 0) delete cost[less[2]]; }      // 'as above, but this card costs 1 fewer blood'
  if (/Equipment|Retainer|Ally|Event/.test(types.join()) || (types.includes('Master') && stays)) return; const first = s.split(/(?<=\.) /).filter(x => !/\b(?:[Ee]ach time|[Ww]hen|[Dd]uring|[Ii]f)\b[^.]*,/.test(x)).join(' '), m = PAYS.exec(first);      // a price inside "each time …, this vampire burns 1 blood" is paid then, and is no price of the play
  if (m && !(mo.pays && (mo.pays.blood || mo.pays.pool || mo.pays.x))){ if (m[1] === 'X') cost.x = m[2]; else cost[m[2]] = (typeof cost[m[2]] === 'number' ? cost[m[2]] : 0) + +m[1]; } if (mo.pays && mo.pays.x && !cost.x) cost.x = mo.pays.x; if (LOCKS.test(first)) cost.lockSelf = true; if (/(?:^|[.;] |\] |Ⓓ )Burn the Edge to /.test(first)) cost.edge = true; }
function playLines(R, card){
  const t = card.card_text || '', types = card.types || [], out = [], errs = [];
  for (const p of [...new Set(types.map(x => PART[x]).filter(Boolean))]){
    let ms = []; try { ms = R.usable(t, p, types); } catch (e){ errs.push('usable: ' + e.message); } if (!ms.length) ms = [null];
    if (R.several && R.several(t) && ms.length > 1){ const all = ms.slice(); for (let b = 1; b < 1 << all.length; b++){ const S = all.filter((_, i) => b >> i & 1); if (S.length > 1) ms.push(R.join(S)); } }      // 'More than one Discipline can be used to play this card': a line for every combination
    ms.forEach((m, i) => { const lv = m || undefined, l = { on: 'play', at: (m && m.at) || [], _part: p, _i: m && m.i != null ? m.i : i }; if (m && m.any) l.any = true;
      try {
        const who = Object.assign({}, R.players(t, p, lv) || {});
        for (const z of Object.keys(who)){ if (who[z] === true && z !== 'open' && z !== 'blocker' && z !== 'hunt') who[z] = 'too'; if (z === 'blocker' && who[z]) who[z] = 'only'; if (!who[z]) delete who[z]; }
        const ifs = []; if (who.hunt){ delete who.hunt; ifs.push({ act: 'hunt' }); } if (Object.keys(who).length) l.who = who;
        const req = Object.assign({}, filters(R.need(t, lv)) || {}, (card.clans || []).length ? { clans: card.clans } : {}, card.path ? { path: card.path } : {}); if (Object.keys(req).length) l.req = req;      // the clan and the Path stand on the card as icons, not in its text
        if (/^(modifier|reaction|combat|action)$/.test(p) && !(l.req && l.req.kind) && selfIsVampire(R, card, lv, p, types)) l.req = Object.assign({}, l.req || {}, { kind: 'vampire' });
        { const x = alsoAsks(R, card, lv); if (x) l.req = Object.assign({}, x, l.req || {}, l.req && l.req.kind === 'vampire' && !l.req.sects && x.sects ? { sects: x.sects } : {}); }
        const A = R.aim(t, lv, p, types); if (A){ l.aim = filters(A); if (!R.mustName(t, lv, p, types, A) && elseToDo(R.said(t, lv), A.raw)) l.aim.may = true; if (R.helps(t, lv)) l.aim.for = true; } else if (/\buncontrolled region\b/.test(R.said(t, lv).join(' '))) l._silent = ['aim'];      // the engine does not ask for a slot there yet (part A, section 10, point 2)
        const th = [].concat((R.onlyOne(t, lv, card.printed_name || card.name) || []).map(oneOf), R.onceAGame(t) || /\bOnly one [^.]*? (?:can|may) be played (?:per|in a|during a) game\b/.test(t) ? [{ once: 'game' }] : [], /\bcannot have or play another ([A-Z][^.]*)\./.test(R.said(t, lv).join(' ')) ? [{ one: { kind: 'vampire' }, of: 'card' }] : [], (R.musters(t, lv) || []).map(thereOf)); if (th.length) l.there = th;
        const U = R.puts(t, lv, p, types); if (U){ l.goes = { to: U.unc ? 'uncontrolled' : U.to === 'chosen' ? 'aim' : U.to }; if (U.locked) l.goes.locked = true; if (U.even) l.goes.even = true; if (R.perhaps(U)) l.goes.if = [{ text: U.when }]; }
        const la = R.replaceWhen(t); if (la) l.later = la.raw ? { when: la.when, raw: la.raw } : la;
        const cost = COST(card);
        const mo = (m && p !== 'action' && p !== 'master' && p !== 'event' && R.moment(t, lv)) || {}, w = m ? momentOf(m, mo, p) : undefined; if (w) l.when = w;
        if (mo.vote && mo.kind && mo.kind.length === 1 && mo.kind[0] === 'political' && !/\bpolitical action\b/.test(R.said(t, lv).join(' '))) mo.kind = [];      // 'during a referendum': whatever called it
        if (mo.kind && mo.kind.length) ifs.push({ act: mo.kind.length === 1 ? mo.kind[0] : mo.kind }); { const a = mo.after || {}; if (a.ref === 'passed') ifs.push({ passed: true }); if (a.ref === 'failed') ifs.push({ passed: false }); if (a.out === 'success') ifs.push({ success: true }); if (a.out === 'blocked') ifs.push({ blocked: true }); }
        if (p === 'reaction' && mo.blocked && mo.by === 'me') l.who = Object.assign({}, l.who || {}, { blocker: 'only' }); if (mo.acting) ifs.push({ is: { who: 'actor', a: filters(mo.acting) } });
        if (mo.dir === 'you') ifs.push({ atMe: true }); else if (mo.dir === true || mo.dir === 'dir') ifs.push({ dir: true }); if (m && p === 'combat'){ if (m.rng) ifs.push({ range: m.rng }); if (m.r1) ifs.push({ round: 1 }); if (m.r2) ifs.push({ round: 'later' }); }
        if (ifs.length) l.if = ifs; if (m && m.early && (p === 'modifier' || p === 'reaction' || p === 'combat')) l.early = true;      // on a master or an action the words speak of what the card does later, in play
        if (m && m.dir) l.dir = true;
        if (p === 'action'){ const s = R.said(t, lv).join(' '); l.act = ACT[types.find(x => ACT[x])] || (m && m.isBleed ? 'bleed' : (l.if || []).some(c => c.act === 'hunt') ? 'hunt' : /(?:^|Ⓓ |\. )[Ee]nter combat with\b/.test(s) && !/\bbleed\b[^.]*\. *(?:If|After)\b/i.test(s) ? 'rush' : /(?:^|Ⓓ |\. )(?:Take control of|Steal|Gain control of)\b|^[^.]*\bto steal an? (?!\d)/.test(s.replace(/^(?:\+\d stealth action\. |Requires [^.]*\. )+/, '')) ? 'theft' : /(?:^|Ⓓ |\. )(?:Rescue an?\b|Leave torpor\b)/.test(s) ? 'rescue' : /(?:^|Ⓓ |\. )Diablerize an?\b/.test(s) ? 'diab' : /(?:^|\. |\n)\+\d stealth political action\b/.test(s) ? 'political' : 'card'); if (l.act !== 'card') delete l.if; const own = /(?:^|\. |\n|\] )\+(\d) stealth (?:Ⓓ )?(?:political )?action\b(?! if\b)/.exec(s), is = [...s.matchAll(/\bthis is an? \+(\d) stealth (?:Ⓓ )?action\b(?! if\b)/gi)].pop(), more = /\bwith an additional \+(\d) stealth\b/.exec(s), base = /^(equip|employ|recruit|political|hunt)$/.test(l.act) ? 1 : 0; l.st = (is ? +is[1] : own ? +own[1] : more || !m || m.ast == null || /\bas an? (?:[^.]{0,20})?\+\d stealth\b|\bis an? \+\d stealth\b/.test(s) ? base : m.ast) + (more ? +more[1] : 0); if (l.dir === undefined) l.dir = false; }
        const fx = numbers(m, p); if (who.other === 'only' && p === 'modifier') for (const e of fx) if (/^(stealth|bleed)$/.test(e.do) && !e.to) e.to = 'actor';      // one who does not act adds it to the one who does
        if (m && (p === 'modifier' || p === 'reaction')) for (const h of R.hangs(t, lv)){ const k = { st: 'stealth', ic: 'intercept', bl: 'bleed', votes: 'votes' }[h.k]; if (k && typeof h.add === 'number') fx.push(Object.assign({ do: k, n: h.add }, k === 'bleed' && m.limited ? { limited: true } : {}, { if: [{ text: h.when }] })); else if (k) l._silent = (l._silent || []).concat('fx:' + k); }
        if (fx.length) l.fx = fx;
        paysFor(R.said(t, lv).join(' '), mo, cost, types, !!U);
        if (mo.pays) for (const k of ['blood', 'pool', 'edge']) if (mo.pays[k]) cost[k] = k === 'edge' ? true : (typeof cost[k] === 'number' ? cost[k] : 0) + mo.pays[k]; if (Object.keys(cost).length) l.price = Object.assign(cost, p === 'action' ? { late: true } : {});
      } catch (e){ errs.push(p + ' ' + i + ': ' + e.message); }
      const P = R.plays ? comes(R, t, lv, p, types, card.printed_name || card.name, l, errs) : null; if (P) out.push(...P); else out.push(l); });
  }
  return { lines: out, errs };
}
/* what comes of playing it, from the engine's reading of the sentences (plays(), 1.4.0): the effects with their conditions, moments and prices, and what no word says (`rest`). Who may play it, what is asked for, where the card goes and when it is replaced stay as
   the engine's older functions have them. A choice whose halves have different moments comes back as two lines */
function comes(R, t, lv, p, types, name, l, errs){
  let L; try { L = R.plays(t, lv, p, types, name); } catch (e){ errs.push('plays: ' + e.message); return null; } if (!L || !L.length) return null;
  return L.map(x => { const q = Object.assign({}, l); for (const k of ['aim2', 'pick', 'times', 'uses', 'xIs', 'body']) if (x[k] !== undefined) q[k] = x[k]; if (q.xIs && l.price && l.price.x){ q.price = Object.assign({}, l.price, { xIs: q.xIs }); delete q.xIs; } for (const k of ['fx', 'or', 'if', 'lim', 'terms']){ if (x[k] !== undefined) q[k] = x[k]; else if (k !== 'lim') delete q[k]; } if (l.if && l.if.some(c => c.range || c.round)) q.if = (q.if || []).concat(l.if.filter(c => (c.range || c.round) && !(q.if || []).some(d => JSON.stringify(d) === JSON.stringify(c))));
    if (x.when !== undefined) q.when = x.when; if (x.act !== undefined && p === 'action' && (l.act === 'card' || l.act === undefined || (l.act === 'theft' && !Array.isArray(x.rest)))) q.act = x.act; if (x.aim){ const { raw, for: f, may } = l.aim || {}, same = l.aim && (l.aim.kind === x.aim.kind || !x.aim.kind || !l.aim.kind); q.aim = Object.assign({}, same && raw ? { raw } : {}, x.aim, (same && f) || (x.aim.kind !== 'seat' && R.helps(t, lv)) ? { for: true } : {}, same && may ? { may: true } : {}); }
    if (x.price){ const pr = Object.assign({}, q.price || l.price || {}); for (const k of Object.keys(x.price)) if (pr[k] === undefined) pr[k] = x.price[k]; q.price = pr; } if (Array.isArray(x.rest)) q.more = true, q._rest = x.rest; q._whole = true; for (const k of Object.keys(q)) if (q[k] === undefined || (Array.isArray(q[k]) && !q[k].length && k !== 'at')) delete q[k]; return q; });
}
/* what the engine reads of a level's effects: the plain numbers, the strike, and the few words it has a mark for. A number under a condition (`hangs`) is no plain number: the
   engine keeps it apart, and so it is left out here. On the play of a card that stays in play the numbers in its text are the card's, not the play's: they come from inPlay() */
const TILL = { round: 'round', strike: 'strike' };
function strikeOf(s){ if (s.dodge) return { kind: 'dodge' }; if (s.ends) return { kind: 'ends' }; if (s.steal) return Object.assign({ kind: 'steal', n: s.steal }, s.ranged ? { ranged: true } : {}); if (s.other || (s.n === 0 && !s.base)) return null;
  if (s.base === 'strength' && s.ranged && !s.hand) return Object.assign({ kind: 'damage', plus: s.n || 0, ranged: true }, s.agg ? { aggr: true } : {});      // 'Strike: strength ranged damage'
  return s.base === 'strength' ? Object.assign({ kind: s.hand ? 'hand' : 'weapon' }, s.n ? { plus: s.n } : {}, s.agg ? { aggr: true } : {}, s.ranged ? { ranged: true } : {}) : Object.assign({ kind: 'damage', n: s.n }, s.ranged ? { ranged: true } : {}, s.agg ? { aggr: true } : {}); }
function numbers(m, part){
  const fx = []; if (!m) return fx; const n = (k, v, o) => { if ((typeof v === 'number' && v) || v === 'X') fx.push(Object.assign({ do: k, n: v }, o || {})); };
  if (part === 'action'){ if (m.isBleed) n('bleed', m.bl, m.limited ? { limited: true } : {}); return fx; } if (part === 'master' || part === 'event') return fx;
  n('stealth', m.st); if (!m.strike) n('intercept', m.ic); if (part !== 'combat') n('bleed', m.bl, m.limited ? { limited: true } : {}); if (part !== 'combat') n('bleed', m.red ? -m.red : 0, { to: 'actor' }); n('votes', m.votes);
  if (part === 'combat'){ if (m.strike){ const s = strikeOf(m.strike); if (s) fx.push(Object.assign({ do: 'strike' }, s)); if (m.strike.man) fx.push({ do: 'maneuver', n: 1 }); } if (m.man) fx.push(Object.assign({ do: 'maneuver', n: 1 }, typeof m.man === 'string' ? { range: m.man } : {})); if (m.press) fx.push(Object.assign({ do: 'press', n: 1 }, typeof m.press === 'string' ? { press: m.press } : {}));
    if (!m.extraX) n('strikes', m.extra, m.limited ? { limited: true } : {}); if (!m.plusX && !m.hard) n('prevent', m.prevent === 99 ? 0 : m.prevent); for (const f of m.fist || []) if (f.str) n('strength', f.str, TILL[f.till] ? { for: TILL[f.till] } : {}); }
  if (m.bounce) fx.push({ do: 'retarget' }); if (m.wake) fx.push({ do: 'wake' }); if (m.unlock && part === 'reaction') fx.push({ do: 'unlock' }); return fx;
}
/* the card itself: what it prints about itself, and its body. The labels stand in the first line ("Unique location. Hunting ground.", "Weapon: gun.", "Zombie with 3 life. 2 strength, 0 bleed.") */
const LABEL = ['location', 'hunting ground', 'haven', 'archetype', 'title', 'discipline', 'trophy', 'gehenna', 'boon', 'investment', 'contract', 'frenzy', 'grapple', 'aim', 'ammo', 'condemnation', 'watchtower', 'operation antigen', 'government', 'vehicle', 'electronic', 'weapon', 'gun', 'melee', 'animal', 'mortal', 'ghoul', 'zombie', 'wraith', 'werewolf', 'mage', 'mummy', 'changeling', 'demon', 'dhampir', 'derivative'];
function cardFacts(card){
  const o = {}, words = new Set(), text = String(card.card_text || ''), S = text.split(/\n|(?<=\.)\s+/).slice(0, 7);
  for (const s0 of S){ let s = s0.replace(/^\[[^\]]+\]\s*/, '').replace(/\.$/, '').replace(/^Master:? ?/i, '').replace(/^out-of-turn\b[:,]? ?/i, () => { o.outOfTurn = true; return ''; }).trim(), low = s.toLowerCase(); if (!low) continue;
    if (/^trifle\b/.test(low)){ o.trifle = true; low = low.replace(/^trifle[:,]? ?/, ''); if (!low) continue; }
    const m = /^(-?\d+) strength, (-?\d+) bleed$/.exec(low); if (m){ o.body = Object.assign(o.body || {}, { str: +m[1], bleed: +m[2] }); continue; }
    const uf = /^unique (trifle)$/.exec(low); if (uf){ o.unique = o.trifle = true; continue; } const u = /^unique\b[:,]? ?/.exec(low); let rest = u ? low.slice(u[0].length) : low; const b = /^(.*?) ?with (\d+) life$/.exec(rest); if (b){ if (o.body && o.body.life) continue; o.body = Object.assign(o.body || {}, { life: +b[2] }); rest = b[1]; }
    const parts = rest.split(/[ :,]+/).filter(x => x && !/^(equipment|retainer|ally|master|and|an?)$/.test(x)); let left = ' ' + parts.join(' ') + ' '; const got = [];
    for (const w of LABEL.slice().sort((x, y) => y.length - x.length)) if (left.includes(' ' + w + ' ')){ got.push(w); left = left.replace(' ' + w + ' ', ' '); }
    if (left.trim() && !(u && !rest)) continue;                                        // a sentence that says more than labels is no label line
    if (u) o.unique = true; got.forEach(w => words.add(w)); }
  if (/\brepresents an? (?:unique )?location\b|\bIn play, this is an? (?:unique )?location\b/.test(text)) words.add('location'); if (/\bthis is a unique location\b/.test(text)) o.unique = true;      // equipment that is a place while in play
  if (words.has('gun') || words.has('melee')) words.add('weapon'); if (words.size) o.words = [...words].sort(); if (card.burn_option) o.burnOption = true; return o;
}
/* a vampire's label sentences: what the crypt card says it is. "Camarilla Prince of Berlin:", "Sabbat. Black Hand:", "2 votes (titled)", "Tremere slave.", "[MERGED] Baron of New York." What a trait does stands in the rulebook and is written on no card */
const TRAIT = { 'black hand': 'Black Hand', seraph: 'Seraph', 'red list': 'Red List', infernal: 'infernal', scarce: 'scarce', sterile: 'sterile', 'blood cursed': 'blood cursed', 'flight [flight]': 'flight', slave: 'slave' };
function cryptFacts(card){
  const o = {}, words = new Set(), titleOf = (s, to) => { let m; if ((m = /^(Prince|Baron|Archbishop) of (.+)$/i.exec(s))) to.title = { name: m[1].toLowerCase(), of: m[2].replace(/\bDC$/, 'D.C.') }; else if ((m = /^Imperator \((\d) votes\)$/.exec(s))) to.title = { name: 'imperator', votes: +m[1] }; else if ((m = /^(.+) (Justicar|Inner Circle)$/i.exec(s))) to.title = { name: m[2].toLowerCase(), of: m[1] }; else if (/^(primogen|bishop|priscus|cardinal|magaji|kholo|regent|imperator|liaison)$/i.test(s)) to.title = { name: s.toLowerCase() }; else return false; return true; };
  const label = (s, to) => { s = s.replace(/^Advanced,? ?/, '').trim(); let m = /^(Camarilla|Sabbat|Independent|Anarch|Laibon)\b ?(.*)$/.exec(s); if (m){ const r = m[2]; if (r && !/^slave$/i.test(r) && !titleOf(r, to)){ const v = /^(.+) slave$/i.exec(r); if (!v) return false; words.add('slave'); to.serves = v[1]; } to.sect = m[1]; return true; } return titleOf(s, to); };
  for (const line of String(card.card_text || '').split('\n')){ const merged = /^\s*\[MERGED\]/.test(line), to = merged ? (o.merged = o.merged || {}) : o; let s = line.replace(/^\s*\[MERGED\]\s*/, '');
    for (let first = true; s; first = false){ const m = /^(.*?)(?:([:.])(?=\s|$)|$)\s*/.exec(s); let x = m[1].trim(); s = s.slice(m[0].length); let k;
      if (!x){ if (!m[0]) break; continue; } if (first && label(x, to)) continue; if ((k = /^(.+) slave$/i.exec(x)) && x.split(' ').length <= 3){ words.add('slave'); o.serves = k[1]; continue; } if ((k = /^(.+) circle$/i.exec(x)) && x.split(' ').length <= 3){ o.circle = k[1]; continue; }
      if (/^black hand seraph$/i.test(x)){ words.add('Black Hand'); words.add('Seraph'); continue; } if (TRAIT[x.toLowerCase()]){ words.add(TRAIT[x.toLowerCase()]); continue; } if (/^non-unique$| (?:is|are) not unique$/i.test(x)){ o.unique = false; continue; } if ((k = /^(?:\S.* (?:has|gets) )?(\d) votes? \(titled\)$/.exec(x))) to.title = { votes: +k[1] }; } if (merged && !Object.keys(to).length) delete o.merged; }
  if (words.size) o.words = [...words].sort(); return o;
}
const COST = c => { const p = {}, v = k => c[k] === undefined || c[k] === '' || c[k] === null ? null : String(c[k]) === 'X' ? 'X' : +c[k]; for (const [k, w] of [['blood_cost', 'blood'], ['pool_cost', 'pool'], ['conviction_cost', 'conv']]){ const x = v(k); if (x === 'X') p.x = w; else if (x) p[w] = x; } return p; };
/* 'or burn 3 pool from your prey', beside the one it names: something else to do when nobody fits (part A, aim.may) */
const ELSE = /\bor (?:Ⓓ )?(?:to )?(?:put|move|burn|equip|unlock|lock|steal|send|choose|give|add|do|inflict|take|remove|enter|search|draw|gain|bleed|play|employ|recruit|cancel)\b/;
function elseToDo(said, raw){ const S = said.join('\n').split(/(?<=\.)\s+|\n/), i = S.findIndex(s => raw && s.includes(raw)); return ELSE.test(S[i < 0 ? 0 : i] || '') || /(?:^|\. |\n)Alternatively\b/.test(said.join('\n')); }
/* The sentences of a text and the places a play line speaks for: what stands above the levels and its own (part A, 3.9). Needs sentences() of 1.3.0. */
function readText(R, card){
  const t = card.card_text || '', crypt = (card.types || []).some(x => /Vampire|Imbued/.test(x)), out = { lines: [], unread: [], errs: [], card: crypt ? cryptFacts(card) : cardFacts(card) };
  if (!crypt){ const p = playLines(R, card); out.lines = p.lines; out.errs = p.errs; }
  if (R.inPlay){ try { out.lines = out.lines.concat(R.inPlay(t, card.types || [], card.printed_name || card.name).map(l => normLine(l))); if (R.inPlayUnread) out.unread = R.inPlayUnread(t, card.types || [], card.printed_name || card.name); } catch (e){ out.errs.push('inPlay: ' + e.message); } }
  return out;
}
/* a line in play from the engine: its filters in our words, and the moment that its price or its kind names ("use a master phase action": the master phase) */
function normLine(l){ const q = Object.assign({}, l); if (q.on === 'then' && !q.when) q.when = 'any'; if (q.on === 'use' && !q.act && q.when === 'any' && q.price) for (const [k, w] of [['mpa', 'master'], ['dpa', 'discard'], ['transfers', 'influence']]) if (q.price[k]) q.when = w;
  for (const k of ['who', 'aim', 'req']) if (q[k]) q[k] = filters(q[k]); if (q.price && q.price.discardOf) q.price = Object.assign({}, q.price, { discardOf: filters(q.price.discardOf) }); if (q.fx) q.fx = q.fx.map(e => Object.assign({}, e, e.to && typeof e.to === 'object' ? { to: filters(e.to) } : {}, e.from && typeof e.from === 'object' ? { from: filters(e.from) } : {})); return q; }

/* the places (from 0) of the printed sentences a play line speaks for: what stands above the levels, and its own (part A, 3.9) */
function placesOf(R, card, line, sent){
  const t = card.text || card.card_text || '', bare = s => s.replace(/^(?:\[[^\]]+\]\s*(?:or\s+)?)+/, '').trim(), modes = R.usable(t, line.as || ({ modifier: 'modifier', reaction: 'reaction', combat: 'combat', master: 'master', event: 'event' })[line._part] || 'action', card.types), key = JSON.stringify((line.at || []).slice().sort());
  const at = line.at || [], low = at.map(x => x.toLowerCase()), tag = []; for (const p of t.split('\n')){ const m = /^((?:\[[a-zA-Z]{3}\]\s*(?:or\s+)?)+)/.exec(p.replace(/^(?:\[[A-Z]{4,}[^\]]*\]\s*)+/, '')), T = m ? m[1].match(/[a-zA-Z]{3}(?=\])/g) : null; R.sentences(p).forEach(() => tag.push(T)); }      // the level each printed sentence stands under
  const near = k => { const T = tag[k]; return !T ? 1 : T.length === at.length && T.every(x => at.includes(x)) ? 0 : T.every(x => low.includes(x.toLowerCase())) ? 2 : 9; }, own = tag.length === sent.length;
  const lv = modes.find(m => JSON.stringify((m.at || []).slice().sort()) === key), parts = [].concat(...(lv ? R.said(t, lv) : [t]).map(x => R.sentences(x))).map(bare), out = new Set();
  parts.forEach(p => { const K = sent.map((s, k) => k).filter(k => !out.has(k) && bare(sent[k]) === p && !(own && at.length && near(k) === 9)); if (own) K.sort((a, b) => near(a) - near(b) || a - b); if (K.length) out.add(K[0]); }); return [...out].sort((a, b) => a - b);
}
module.exports = { readText, filters, cardFacts, placesOf, PART };
if (require.main === module){
  const path = require('path'), a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const R = require(path.resolve(opt('--rules') || path.join(__dirname, '..', 'elysium-rules.js'))), V = require('../vtes.json'), n = require('./lines.js').normName;
  if (!opt('--card')){ console.error('usage: node cards/text.js --card NAME [--rules FILE]'); process.exit(2); }
  const c = V.find(x => n(x.name) === n(opt('--card')) || n(x.printed_name) === n(opt('--card'))); if (!c){ console.error('no such card'); process.exit(1); }
  console.log(c.card_text + '\n'); const r = readText(R, c); r.lines.forEach(l => console.log(JSON.stringify(l))); if (r.unread.length) console.log('unread:', r.unread); if (r.errs.length) console.log('errors:', r.errs);
}
