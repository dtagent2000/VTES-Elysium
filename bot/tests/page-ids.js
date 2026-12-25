'use strict';
/* tests/page-ids.js -- how a person's page finds the card that its player's cancel is for: its own code (evKeep, evSeen, evNewest, turnTold of elysium-vtes-bord.html), fed with what the wire brings. A bot whose ids are of
   another turn than the page's is never found, and no Direct Intervention ever reaches it (the match of 25 Dec 2026). page(html, seat): { msg(m): a message of the wire, turn(): a turn at one screen, act(n): the page's number of
   the action under way, newest(): the play it would name, or null } */
const NAMES = ['evLast', 'evKeep', 'evSeen', 'evNewest', 'replTurn'];
module.exports = (html, seat) => {
  const src = html.split('\n'), grab = f => { const i = src.findIndex(l => l.startsWith('function ' + f + '(')); if(i < 0) throw new Error('the page has no ' + f + ' any more'); let k = i; while(!(src[k] === '}' || (k === i && src[k].split('{').length === src[k].split('}').length))) k++; return src.slice(i, k + 1).join('\n'); };
  const net = { roster: [1, 2, 3], turnNo: 0 }, S = { act: null }, X = { act: {}, seen: [], tie: null }, F = new Function('net', 'state', 'stgS', 'evS', 'stgMe', 'norm', NAMES.map(grab).join('\n') + '\nreturn { evSeen, evNewest };')(net, {}, () => S, () => X, () => seat, x => String(x).toLowerCase());
  return { net, msg(m){ if(m.t === 'turn' && m.tn > 0) net.turnNo = m.tn; const p = m.play; if(!p) return; if(p.p === 'act' && p.seat !== seat){ S.act = { n: ((S.act || {}).n | 0) + 1 }; X.act[S.act.n] = p.id; } F.evSeen(p, p.seat); }, turn(){ net.turnNo++; }, newest: () => F.evNewest() };
};
