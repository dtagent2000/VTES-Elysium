'use strict';
/* ============================================================
   elysium-rules.js v1.0.0 -- the rulebook as code
   ------------------------------------------------------------
   One pure module (no DOM, no globals, no clock, no network) that knows VTES's turn structure and
   answers the questions a table keeps asking: who may block, who speaks next, how much stealth is
   missing, what a strike costs, whether a referendum passes, who is ousted and what that pays.

   It enforces nothing. The table stays a sandbox: players and bots write public lines, phrases and
   counter values; this module READS them (read), keeps the state of the current action (step) and says
   what the rulebook expects next (ask). The client's Stage renders the answers.

   Sources are cited as [rulebook:<section>]: the VEKN rulebook (https://archon.vekn.net/help/rules) by the section ids
   the KRCG connector gives its headings. test-rules.js runs the rulebook's own examples.

   The client carries this file as one block between two markers: edit THIS file, then run
     node embed-rules.js            (and `node embed-rules.js --check` in CI)
   ============================================================ */
const RULES=(function(){
  const VERSION='1.0.0';
  const int=v=>v|0, clamp=(v,lo,hi)=>Math.max(lo, Math.min(hi, v|0));

  /* ---------- 1. The turn ---------- */
  const PHASES=['unlock','master','minion','influence','discard'];          // [rulebook:4-detailed-turn-sequence]
  function transfers(gameTurn){ return Math.min(4, Math.max(1, int(gameTurn))); }   // [rulebook:4-influence-phase] 1, 2 and 3 transfers on the game's first three turns, then 4

  /* ---------- 2. The seats ----------
     T is the table: { live:[seat numbers in turn order], name:{seat:name}, bot:{seat:true} }. Play goes clockwise, in seat order.
     Your prey is the next live Methuselah, your predator the one before [rulebook:turn-sequence] [rulebook:exception-in-ending-the-game]. */
  function after(T, s){ const L=(T && T.live || []).slice().sort((a,b)=>a-b); return L.filter(x=>x>s).concat(L.filter(x=>x<s)); }   // every other live seat, clockwise from s
  function preyOf(T, s){ const a=after(T,s); return a.length ? a[0] : 0; }
  function predatorOf(T, s){ const a=after(T,s); return a.length ? a[a.length-1] : 0; }
  function seatNamed(T, nm){ const N=(T && T.name) || {}; for(const k in N) if(N[k]===nm) return +k; return 0; }
  function blockOrder(T, actor, targets){                                    // who may attempt to block, in the order they are asked [rulebook:who-may-attempt-to-block]
    const a=after(T, actor); if(!a.length) return [];
    if(targets && targets.length) return a.filter(s=>targets.indexOf(s)>=0);  // directed: only the target Methuselahs, clockwise
    return a.length>1 ? [a[0], a[a.length-1]] : [a[0]];                       // undirected: the prey first, then the predator
  }
  function impulse(T, actor, targets){                                       // the order in which effects may be played [rulebook:advanced-rules-sequencing]: the acting Methuselah, the target(s) -- or prey then predator -- and then everybody else clockwise
    const first=blockOrder(T, actor, targets), rest=after(T, actor).filter(s=>first.indexOf(s)<0);
    return [actor].concat(first, rest);
  }

  /* ---------- 3. The actions ----------
     dir: directed; st: the default stealth; blood: what the acting vampire pays; ref: a referendum follows; noFight: a block leads to no
     combat. [rulebook:3-minion-phase] and its action sections. */
  const ACTS={
    bleed:   { dir:true,  st:0, name:'Bleed' },                                              // [rulebook:bleed]
    hunt:    { dir:false, st:1, name:'Hunt' },                                               // [rulebook:hunt]
    equip:   { dir:false, st:1, name:'Equip' },                                              // [rulebook:equip]
    employ:  { dir:false, st:1, name:'Employ retainer' },                                    // [rulebook:employ-retainer]
    recruit: { dir:false, st:1, name:'Recruit ally' },                                       // [rulebook:recruit-ally]
    political:{dir:false, st:1, name:'Political action', ref:true },                         // [rulebook:political-action]
    leave:   { dir:false, st:1, name:'Leave torpor', blood:2, noFight:true },                // [rulebook:leave-torpor-see-torpor]
    rescue:  { dir:false, st:1, name:'Rescue from torpor', blood:2 },                        // your own vampire [rulebook:rescue-a-vampire-from-torpor]
    rescueO: { dir:true,  st:0, name:'Rescue from torpor', blood:2 },                        // another Methuselah's
    diab:    { dir:false, st:1, name:'Diablerie' },                                          // your own vampire in torpor [rulebook:diablerise-a-vampire-in-torpor]
    diabO:   { dir:true,  st:0, name:'Diablerie' },
    anarch:  { dir:false, st:1, name:'Become Anarch', blood:2 },                             // [rulebook:advanced-rules-become-anarch] (1 blood with another ready Anarch)
    rush:    { dir:true,  st:0, name:'Enter combat', fight:true },
    theft:   { dir:true,  st:0, name:'Action on a card' },
    card:    { dir:true,  st:0, name:'Card action' },                                        // the client's generic directed card action
    cardU:   { dir:false, st:1, name:'Card action' }                                         // ... and its undirected twin (equip, recruit, employ and the like)
  };

  /* ---------- 4. Minions ----------
     m: { vampire, blood, locked, zone:'ready'|'torpor', fresh (an ally recruited this turn) } */
  function mayAct(m){ return !!(m && m.zone==='ready' && !m.locked && !m.fresh); }              // [rulebook:3-minion-phase]: ready and unlocked; a recruited ally waits a turn [rulebook:effect-in-recruit-ally]
  function mustHunt(m){ return !!(m && m.vampire && mayAct(m) && int(m.blood)<=0); }           // [rulebook:3-minion-phase] [rulebook:who-can-hunt]: a ready unlocked vampire with no blood hunts, before any action that is not mandatory
  function minionPhase(list){                                                                  // what the minion phase still asks for: who must act, who may, and who has to wait for the mandatory ones
    const L=(list||[]).filter(mayAct), must=L.filter(mustHunt);
    return { may:L, must, free:must.length ? [] : L };
  }
  function anarchCost(otherReadyAnarchs){ return otherReadyAnarchs>0 ? 1 : 2; }

  /* ---------- 5. Votes ---------- */
  const TITLES={ 'primogen':1, 'prince':2, 'baron':2, 'justicar':3, 'inner circle':4, 'bishop':1, 'archbishop':2, 'cardinal':3, 'regent':4, 'kholo':2, 'magaji':2 };   // [rulebook:titled-vampires] [rulebook:sabbat] [rulebook:laibon]
  function titleVotes(title){
    const t=String(title||'').trim().toLowerCase(); if(!t) return 0;
    const n=/^(\d+) votes?$/.exec(t); if(n) return +n[1];                                       // an Independent's printed votes
    for(const k of ['inner circle','archbishop','primogen','justicar','cardinal','prince','baron','regent','bishop','kholo','magaji']) if(t.indexOf(k)>=0) return TITLES[k];
    return 0;
  }
  function isPriscus(title){ return /\bpriscus\b/i.test(String(title||'')); }                    // [rulebook:the-prisci-block]: the prisci share a block of 3 votes, decided by one ballot each
  function prisciBlock(ballotsFor, ballotsAgainst){ return ballotsFor===ballotsAgainst ? { for:0, against:0 } : (ballotsFor>ballotsAgainst ? { for:3, against:0 } : { for:0, against:3 }); }
  function passes(f, a){ return int(f)>int(a); }                                                 // [rulebook:3-resolve-the-referendum]: a tie fails

  /* ---------- 6. Stealth and intercept ---------- */
  function blocks(stealth, intercept){ return int(intercept)>=int(stealth); }                    // [rulebook:stealth-and-intercept]
  function behind(stealth, intercept){                                                           // who has something to add, and how much: a side may only add what it needs
    const s=int(stealth), i=int(intercept);
    return blocks(s,i) ? { side:'a', need:i-s+1 } : { side:'b', need:s-i };                       // the actor needs stealth above the intercept; the blocker needs intercept equal to the stealth
  }

  /* ---------- 7. Damage ----------
     [rulebook:5-damage-resolution-in-combat] [rulebook:advanced-rules-aggravated-damage] Prevention first (it goes on the aggravated damage: the player may choose so, and it is never worse).
     Normal damage is handled first: 1 blood mends 1, the rest leaves the vampire wounded. Aggravated damage cannot be mended: its first
     point wounds an unwounded vampire, every further one costs 1 blood to prevent destruction, and a vampire that cannot pay is burned.
     An ally (or a retainer) has life: every point, aggravated or not, burns one, and at 0 it is burned. */
  function damage(inc, prevented, blood, agg, ally){
    let P=Math.max(0,int(prevented)), G=Math.max(0,int(agg)), N=Math.max(0,int(inc));
    const pg=Math.min(P,G); G-=pg; P-=pg; N=Math.max(0,N-P);
    const bl=Math.max(0,int(blood));
    if(ally){ const lost=Math.min(bl,N+G); return { net:N+G, burn:lost, left:bl-lost, wounded:false, burned:(N+G)>0 && bl-lost<=0 }; }
    const burn=Math.min(N,bl); let left=bl-burn, wounded=N>bl, lost=burn, burned=false;
    if(G>0){ let rem=G; if(!wounded){ wounded=true; rem--; } const pay=Math.min(rem,left); left-=pay; lost+=pay; burned=rem>pay; }
    return { net:N+G, burn:lost, left, wounded, burned };
  }

  function steal(me, them){                                                                      // both steals of a pair, before damage is mended [rulebook:steal-blood]. me / them: { blood, cap (0 = life, or unknown), n: what this side steals }. Returns this side's blood after it
    const lose=Math.min(Math.max(0,int(me.blood)), Math.max(0,int(them.n))), take=Math.min(Math.max(0,int(them.blood)), Math.max(0,int(me.n))); let b=int(me.blood)-lose+take; const cap=int(me.cap); if(cap>0 && take>0) b=Math.min(b, Math.max(cap, int(me.blood)-lose));
    return { blood:b, lost:lose, got:b-(int(me.blood)-lose) };                                    // what is over the capacity drains off at once
  }

  /* ---------- 8. Ousting ---------- */
  function oust(T, gone){                                                                        // gone: every seat at 0 pool at this moment. Each predator gets 1 VP and 6 pool; a predator ousted at the same time gets the VP but no pool; the last Methuselah standing gets 1 VP more [rulebook:5-ending-the-game] [rulebook:exception-in-ending-the-game]
    const out=(gone||[]).filter(s=>(T.live||[]).indexOf(s)>=0), left=(T.live||[]).filter(s=>out.indexOf(s)<0), pay=[];
    out.forEach(s=>{ const p=predatorOf(T,s); if(p) pay.push({ seat:p, vp:1, pool:out.indexOf(p)>=0 ? 0 : 6, prey:s }); });
    if(left.length===1 && (T.live||[]).length>1) pay.push({ seat:left[0], vp:1, pool:0, last:true });
    return { out, left, pay };
  }

  function winner(L){                                                                             // L: [{ seat, vp }], everybody who played. The most victory points win, even if ousted; a tie has no winner: 0 [rulebook:5-ending-the-game]
    const m=(L||[]).reduce((a,x)=>Math.max(a, +x.vp||0), 0), W=(L||[]).filter(x=>(+x.vp||0)===m); return m>0 && W.length===1 ? W[0].seat : 0;
  }

  /* ---------- 9. Reading a card's text ----------
     KRCG's text is regular: one line per level ('[obf] +1 stealth.' / '[OBF] As above, but for +2 stealth.'). modes() returns what the
     helpers need of it -- the printed numbers, never a judgement -- as a list of { at:[levels], tag, st, ic, bl, red, bounce, votes, ... }.
     Lines above the levels are conditions for all of them ('pre'). */
  const LV=/^((?:\[[^\]]+\]\s*(?:(?:or|and)\s+)?)+)([\s\S]*)$/;
  const CLASS=/^(?:ACTION|REACTION|ACTION MODIFIER|COMBAT|REFLEX)$/;
  function facts(body, prev){
    const t=String(body||''), f=prev ? Object.assign({}, prev) : {};
    const n=(re, k)=>{ const m=re.exec(t); if(m) f[k]=+m[1]; };
    n(/\+(\d+) stealth(?! (?:(?:political|hunt|equip|employ|retainer|recruit|ally|directed|undirected|\u24b9) )*action)/,'st');
    n(/\+(\d+) stealth (?:(?:political|hunt|equip|employ|retainer|recruit|ally|directed|undirected|\u24b9) )*action/,'ast');         // the action's own stealth, not a modifier
    { const m=/[Tt]he action to (?:equip|employ|recruit)[^.]*? additional \+(\d+) stealth/.exec(t); if(m){ f.ast=1+ +m[1]; delete f.st; } }   // ...and on top of what such an action has by default
    n(/\+(\d+) intercept/,'ic');
    n(/\+(\d+) bleed/,'bl');
    n(/\+(\d+) votes?\b/,'votes');
    if(/\+(?:X|\d*X\+\d+) (?:stealth|intercept|bleed|votes?)|\+\d+ (?:stealth|intercept|bleed|votes?) for (?:each|every)|, with an additional \+\d+|, otherwise \+\d+|[Rr]educe [^.]*bleed[^.]* by \d*X/.test(t)) f.ask=true;   // the amount depends on the table: the player says how much
    n(/[Rr]educe (?:a|the)[^.]*?bleed[^.]*? by (\d+)(?!X)/,'red');
    if(/[Cc]hange the target of the bleed/.test(t)) f.bounce=true;
    if(/\bwakes\b/.test(t)) f.wake=true;
    if(/\u24b9/.test(t)) f.dir=true;
    if(/(?:^|\. |\u24b9 )Bleed\b/.test(t)) f.isBleed=true;
    if(/Enter combat with/.test(t)) f.rush=true;
    if(/target (?:vampire|minion|ally)[^.]* is considered the acting minion/.test(t)) f.first=true;       // the target acts first in that combat: it maneuvers, strikes and presses first
    if(/\(limited\)/.test(t) || (f.bl && /limited/.test(t))) f.limited=true;
    if(/even if (?:stealth|intercept) is not yet needed/.test(t)) f.early=true;
    n(/[Pp]revent (?:up to )?(\d+)/,'prevent');
    t.split(/(?<=\.)\s+/).forEach(x=>{ if(!/^(?:Maneuver|Press)\b/.test(x)) return;                 // the card IS a maneuver or a press ('Maneuver or press.', 'Press, or maneuver with ...'). 'With 1 optional press' or 'cannot maneuver' is not
      const part=k=>{ const m=new RegExp('(?:^|\\bor (?:a )?)'+k+'\\b([^.]*)','i').exec(x); return m ? m[1].replace(/\bor (?:a )?(?:maneuver|press|strike)\b.*$/,'') : null; }, a=part('maneuver'), b=part('press');
      if(a!==null) f.man=/only usable to (?:get|go) to (close|long)/.test(a) ? RegExp.$1 : true; if(b!==null) f.press=/only usable to end combat/.test(b) ? 'end' : /only usable to continue/.test(b) ? 'continue' : true; });
    { const m=/[Oo]nly usable (?:at close range )?before (?:(range) is (?:determined|chosen)|(strikes) are chosen)/.exec(t); if(m) f.before=m[1]||m[2]; }                                  // its moment: before the range, or before the strikes
    { const m=/[Oo]nly usable at (close|long) range/.exec(t); if(m) f.rng=m[1]; } if(/[Oo]nly usable[^.]* first round/.test(t)) f.r1=true;
    const s=strike(t); if(s) f.strike=s;
    { const m=/(?:^|\. |, with |gets |that turn, |round, )(an?|one|two|three|\d+) additional strikes?(?=[ :(.])/.exec(t); if(m && !/cannot use/.test(t.slice(0, m.index+m[0].length))) f.extra=({ a:1, an:1, one:1, two:2, three:3 })[m[1]]||+m[1]; }   // [rulebook:advanced-rules-additional-strikes]
    return f;
  }
  function strike(t){                                                                            // a printed strike: { n, base:'strength'|null, ranged, agg, dodge, ends, steal }
    const m=/(?:Strike|\bor strike)(, ranged)?: ([^.]*)/.exec(String(t||'')); if(!m) return null;
    const b=m[2], r=!!m[1] || /^ranged\b/.test(b) || /\d+R\b/.test(b) || /ranged damage/.test(b);
    if(/^dodge/.test(b)) return { dodge:true };
    if(/^combat ends/.test(b)) return { ends:true };
    let x;
    if((x=/steal (\d+) blood/.exec(b))) return { steal:+x[1], ranged:r };
    if((x=/^(?:hand strike|hand or use)[^+]*\+(\d+) damage/.exec(b)) || (x=/^use a melee weapon strike at \+(\d+)/.exec(b))) return { base:'strength', n:+x[1], hand:/^hand/.test(b), agg:/aggravated/.test(b) };
    if(/^hand strike/.test(b)) return { base:'strength', n:0, hand:true, agg:/aggravated/.test(b) };
    if((x=/^strength(?:\+(\d+))? /.exec(b))) return { base:'strength', n:+(x[1]||0), ranged:r, agg:/aggravated/.test(b) };
    if((x=/(\d+)R? (?:unpreventable )?(aggravated )?damage/.exec(b))) return { n:+x[1], ranged:r, agg:!!x[2] };
    return null;
  }
  function modes(text){
    const out=[], pre=[]; let prev=null;
    String(text||'').split('\n').forEach(line=>{
      const m=LV.exec(line.trim());
      if(!m){ if(line.trim()){ if(out.length) return; pre.push(line.trim()); } return; }
      const tags=(m[1].match(/\[([^\]]+)\]/g)||[]).map(x=>x.slice(1,-1)), cls=tags.filter(x=>CLASS.test(x)), at=tags.filter(x=>!CLASS.test(x));
      const ref=/^As ((?:\[[^\]]+\])+) above/.exec(m[2]), up=/^As above/.test(m[2]) ? prev : ref ? out.slice().reverse().find(o=>'['+o.at.join('][')+']'===ref[1])||prev : null;   // 'As above' = the level before; 'As [thn] above' names it
      const f=facts(m[2], up); f.at=at; delete f.tag; if(cls.length) f.tag=cls; f.any=/\]\s*or\s*\[/.test(m[1]);   // '[aus] or [cel]': any one of them will do
      out.push(f); prev=f;
    });
    if(!out.length){ const f=facts(pre.join(' '), null); f.at=[]; return [f]; }
    const p=facts(pre.join(' '), null); if(p.dir) out.forEach(f=>{ if(f.dir===undefined) f.dir=true; }); if(p.ast!==undefined) out.forEach(f=>{ if(f.ast===undefined) f.ast=p.ast; });
    ['before','rng','r1'].forEach(k=>{ if(p[k]!==undefined) out.forEach(f=>{ if(f[k]===undefined) f[k]=p[k]; }); });
    if(/Do not replace/.test(pre.join(' '))) out.forEach(f=>{ f.keep=true; });
    return out;
  }
  function canUse(mode, disciplines){                                                            // may a minion with these printed Disciplines ('dom', 'DOM', ...) use this mode? [rulebook:disciplines]: superior includes inferior
    const have={}; (disciplines||[]).forEach(d=>{ d=String(d); have[d]=1; have[d.toLowerCase()]=1; });
    const at=(mode && mode.at) || []; if(!at.length) return true;
    return mode.any ? at.some(d=>have[d]) : at.every(d=>have[d]);
  }
  function staysLocked(text, m){                                                                 // 'does not unlock as normal', printed on a card and true every unlock phase (a one-time 'during its next unlock phase' is the table's to remember). m: { blood }
    return String(text||'').replace(/\n/g,' ').split(/(?<=\.)\s+/).some(x=>{
      if(!/\bdo(?:es)? not unlock as normal\b/.test(x) || /\bnext\b|\bless than\b|\blocked Toreador\b|\bopposing\b|\bacting\b/.test(x)) return false;
      if(/blood total is odd/.test(x)) return !!(m && (int(m.blood)%2));
      return !/\bIf\b/.test(x); });
  }
  function phaseText(text, phase){                                                               // the sentence of a card in play that speaks of this phase ('during your unlock phase, ...'), or null
    const P={ unlock:/(?:your|each|a|their|any) (?:\w+[\u2019']s )?unlock phase/i, master:/(?:your|each|a|their|any) (?:\w+[\u2019']s )?master phase/i, influence:/(?:your|each|a|their|any) (?:\w+[\u2019']s )?influence phase/i, discard:/(?:your|each|a|their|any) (?:\w+[\u2019']s )?discard phase/i }[phase]; if(!P) return null;
    const x=String(text||'').replace(/\n/g,' ').split(/(?<=\.)\s+/).find(t=>P.test(t) && !/next (?:unlock|master|influence|discard) phase|not unlock as normal|[Uu]ntil|Do not replace/.test(t)); return x ? x.trim() : null;
  }
  function noReplace(text){                                                                      // 'Do not replace until ...' -- null, or the moment it is replaced [rulebook:drawing-cards]
    const m=/Do not replace (until |as long as )?([^."]*)/.exec(String(text||'')); return m ? (m[1]||'')+m[2].trim() : null;
  }

  /* ---------- 10. Reading the table ----------
     The public lines are the table's language (ELYSIUM-PROTOCOL.md, section 12): frozen shapes that people's clients and the bots both
     write. read() turns one line (tags stripped) into a fact, or null. It never guesses: an unknown line is table talk. */
  const G=[
    [/^Phase: (Unlock|Master|Minion|Influence|Discard)\b/, m=>({ k:'phase', p:m[1].toLowerCase() })],
    [/^Turn passed\.$/, ()=>({ k:'passTurn' })],
    // the bleed
    [/^(.+?) bleeds for (\d+)\.(?: Target: (.+?)'s pool\.)?(?: Target: .+\.)?$/, m=>({ k:'act', kind:'bleed', name:m[1], n:+m[2], to:m[3]||null })],
    [/^(.+?) adds \+(\d+) bleed \(= (\d+)\)\./, m=>({ k:'add', name:m[1], n:+m[2], total:+m[3] })],
    [/^(.+?) plays (.+?) \u2014 reduces the bleed by (\d+) \(now (\d+)\)\.$/, m=>({ k:'reduce', name:m[1], card:m[2], n:+m[3], total:+m[4] })],
    [/^([^\u2014]+?) reduces the bleed by (\d+)(?: \(([^()]+)\))?\.$/, m=>({ k:'reduce', name:m[1], n:+m[2], card:m[3]||null })],
    [/^(.+?) bounces the bleed to (.+?)\.$/, m=>({ k:'bounce', name:m[1], to:m[2] })],
    [/^(.+?) plays Spying Mission \[OBF\] \u2014 the bleed is unsuccessful/, m=>({ k:'fizzle', name:m[1], card:'Spying Mission' })],
    // the action's answers
    [/^Block: Stealth (-?\d+) vs Intercept (-?\d+) \u2014 block (succeeds|fails)\.$/, m=>({ k:'verdict', s:+m[1], i:+m[2], ok:m[3]==='succeeds' })],
    [/^(.+?) attempts to block with \+(\d+) intercept \((.+?)\)\.$/, m=>({ k:'attempt', name:m[1], icp:+m[2], card:m[3] })],
    [/^(.+?) (?:attempts to block|blocks)\.(?: Target: .+\.)?$/, m=>({ k:'attempt', name:m[1] })],
    [/^(?:(.+?) )?withdraws the block\.$/, ()=>({ k:'withdraw' })],
    [/^(.+?) plays (.+?): cancels the block attempt by (.+?) \u2014 that minion cannot try again\.$/, m=>({ k:'cancelBlock', name:m[1], card:m[2], to:m[3] })],
    [/^(.+?) \u2014 (vampires|allies|minions) cannot block this action\.$/, m=>({ k:'bar', card:m[1], who:m[2] })],
    [/^(.+?) plays Change of Target\b/, m=>({ k:'endAction', name:m[1], card:'Change of Target' })],
    [/^(.+?) is blocked \u2014 (.+?)(?: \[[^\]]*\])?: .+; the action ends unsuccessfully\.$/, m=>({ k:'endAction', name:m[1], card:m[2] })],
    [/^(.+?)['\u2019]s action ends unsuccessfully\.$/, m=>({ k:'endAction', name:m[1], card:null })],
    [/^(.+?) locks (.+?) \u2014 (.+?) is cancelled \(its cost is still paid\)\.$/, m=>({ k:'cancelCard', name:m[1], by:m[2], card:m[3] })],   // a cancelled action card: the action is not performed
    // politics
    [/^(.+?)['\u2019]s political action succeeds \u2014 the referendum follows\.$/, m=>({ k:'succeeds', name:m[1] })],
    [/^(.+?) locks (.+?) \u2014 (.+?) enters combat with (.+?)['\u2019]s (.+?)\.$/, m=>({ k:'inner', card:m[2], name:m[3], to:m[4], obj:m[5] })],   // a combat between a political action and its referendum (Yawp Court)
    [/^Referendum terms \u2014 (.+?): (.+)\.$/, m=>({ k:'terms', card:m[1], txt:m[2] })],
    [/^(.+?) casts (\d+) votes? (for|against)\./, m=>({ k:'vote', name:m[1], n:+m[2], side:m[3] })],
    [/^Vote: (\d+) for vs (\d+) against \u2014 vote (passes|fails)\.$/, m=>({ k:'count', f:+m[1], a:+m[2], ok:m[3]==='passes' })],
    [/^Referendum passes automatically \u2014 (.+?) \(/, m=>({ k:'refAuto', card:m[1] })],
    [/^Referendum (passes|fails) \u2014 (.+?): (.+)\.$/, m=>({ k:'result', ok:m[1]==='passes', card:m[2], txt:m[3] })],
    // the actions a line announces
    [/^(.+?) hunts\./, m=>({ k:'act', kind:'hunt', name:m[1] })],
    [/^(.+?) calls a political action\./, m=>({ k:'act', kind:'political', name:m[1] })],
    [/^(.+?) attempts to leave torpor\./, m=>({ k:'act', kind:'leave', name:m[1] })],
    [/^(.+?) attempts to rescue their own vampire from torpor\.(?: Target: (.+)\.)?$/, m=>({ k:'act', kind:'rescue', name:m[1], tref:m[2]||null })],
    [/^(.+?): become Anarch\.$/, m=>({ k:'intent', kind:'anarch', name:m[1] })],                    // what the undirected action announced next is for (the action line itself stays the one every bot reads)
    [/^(.+?) diablerises (.+?)'s (.+?)\.$/, m=>({ k:'diablerie', name:m[1], to:m[2], obj:m[3] })],
    [/^(.+?) attempts to rescue a vampire from torpor\.(?: Target: (.+)\.)?$/, m=>({ k:'act', kind:'rescueO', name:m[1], tref:m[2]||null })],
    [/^(.+?) rescues (.+?)['\u2019]s (.+?) from torpor \(/, m=>({ k:'act', kind:'rescueO', name:m[1], to:m[2], obj:m[3] })],
    [/^(.+?) commits diablerie!(?: Target: (.+)\.)?$/, m=>({ k:'act', kind:'diabO', name:m[1], tref:m[2]||null })],
    [/^(.+?) takes an undirected action\./, m=>({ k:'act', kind:'cardU', name:m[1] })],
    [/^(.+?) takes a card action\.(?: Target: (.+)\.)?$/, m=>({ k:'act', kind:'card', name:m[1], tref:m[2]||null })],
    [/^(.+?) takes an action to (burn|steal) (.+?)'s (.+)\.$/, m=>({ k:'act', kind:'theft', name:m[1], verb:m[2], to:m[3], obj:m[4] })],
    [/^(.+?) enters combat with (.+?)'s (.+?) \((?!(?:G\d+(?: ADV)?|ANY)\))([^()\[\]]+?)(?: \[([A-Za-z\]\[]+)\])?\)\.$/, m=>({ k:'act', kind:'rush', name:m[1], to:m[2], obj:m[3], card:m[4], lvl:m[5]||null })],
    [/^(.+?) plays Deep Song \[ANI\] \u2014 rushes (.+?)'s (.+?)\.$/, m=>({ k:'act', kind:'rush', name:m[1], to:m[2], obj:m[3], card:'Deep Song', lvl:'ANI' })],
    [/^(.+?) plays (.+?)(?:: burns the Edge)? \u2014 (\d+) pool damage to (.+?)\.$/, m=>({ k:'act', kind:'card', name:m[1], card:m[2], n:+m[3], to:m[4], pool:true })],
    [/^(.+?) plays (.+?) \[([A-Za-z\]\[ ]+)\] \u2014 on (.+?)(?: \(\+\d+ strength\))?\.$/, m=>({ k:'act', kind:'cardU', name:m[1], card:m[2], lvl:m[3], verb:'on', obj:m[4]==='themselves' ? m[1] : m[4] })],   // a bot's action card, with what it is for: on a minion, a retainer employed or equipment fetched by the card, a card put in play
    [/^(.+?) plays (.+?) \[([A-Za-z\]\[ ]+)\] \u2014 (?:employs|fetches) (.+?)\.$/, m=>({ k:'act', kind:'cardU', name:m[1], card:m[2], lvl:m[3], verb:'for', obj:m[4] })],
    [/^(.+?) plays (.+?) \u2014 puts it in play\.$/, m=>({ k:'act', kind:'cardU', name:m[1], card:m[2] })],
    [/^(.+?) equips (.+?)\.$/, m=>({ k:'act', kind:'equip', name:m[1], card:m[2] })],
    [/^(.+?) employs (.+?)\.$/, m=>({ k:'act', kind:'employ', name:m[1], card:m[2] })],
    [/^(.+?) recruits (.+?)(?: \[(.+?)\])?\.$/, m=>({ k:'act', kind:'recruit', name:m[1], card:m[2] })],
    [/^(.+?) plays (.+?)(?: \[([A-Za-z\]\[ ]+)\])? \u2014 (\d+) blood onto an uncontrolled vampire\.$/, m=>({ k:'act', kind:'cardU', name:m[1], card:m[2], lvl:m[3]||null })],
    // stealth and intercept in words (the counters hold the numbers)
    [/^(.+?) (?:plays|burns|locks) (.+?)(?: \([^()]*\))?: \+(\d+) (stealth|intercept)\.$/, m=>({ k:'boost', name:m[1], card:m[2], n:+m[3], what:m[4] })],
    // combat
    [/^(.+?) (?:locks and )?is the acting minion this combat \((.+?)\)\./, m=>({ k:'first', name:m[1], card:m[2] })],
    [/^Combat: (\d+) vs (\d+) damage dealt\.$/, m=>({ k:'fightOver', a:+m[1], b:+m[2] })],
    [/^Combat ends \u2014 (.+?)\.$/, m=>({ k:'cmb', what:'ends', card:m[1] })],
    [/^(.+?) maneuvers to (close|long)\.$/, m=>({ k:'cmb', what:'maneuver', name:m[1], r:m[2] })],
    [/^(.+?) presses to (continue|end)\.$/, m=>({ k:'cmb', what:'press', name:m[1], d:m[2] })],
    [/^(.+?) strikes: combat ends\.$/, m=>({ k:'cmb', what:'strike', name:m[1], lab:'Combat ends' })],
    [/^(.+?) strikes: dodge\b/, m=>({ k:'cmb', what:'strike', name:m[1], lab:'Dodge' })],
    [/^(.+?) strikes: steals (\d+) blood\.$/, m=>({ k:'cmb', what:'strike', name:m[1], lab:'Steal '+m[2], n:0 })],
    [/^(.+?) strikes: (.+?) \u2014 no damage either way this round\.$/, m=>({ k:'cmb', what:'strike', name:m[1], lab:m[2] })],
    [/^(.+?) strikes \(hands\) for (\d+)\.$/, m=>({ k:'cmb', what:'strike', name:m[1], lab:'Hand '+m[2], n:+m[2] })],
    [/^(.+?) strikes with hands for (\d+)\.$/, m=>({ k:'cmb', what:'strike', name:m[1], lab:'Hand '+m[2], n:+m[2] })],
    [/^(.+?) strikes with (.+?) for (\d+)\.$/, m=>({ k:'cmb', what:'strike', name:m[1], lab:(m[2]==='a weapon' ? 'Weapon' : m[2])+' '+m[3], n:+m[3] })],
    [/^(.+?) strikes for (\d+)( aggravated damage)?\.$/, m=>({ k:'cmb', what:'strike', name:m[1], lab:(m[3] ? 'Aggravated ' : 'Strike ')+m[2], n:+m[2] })],
    [/^(.+?) gets no strike this round \(/, m=>({ k:'cmb', what:'strike', name:m[1], lab:'No strike' })],
    [/^(.+?) takes (\d+) \(loses (\d+) blood, now (\d+)\)( and is burned| and goes to torpor)?\.$/, m=>({ k:'cmb', what:'takes', name:m[1], n:+m[2], lost:+m[3], left:+m[4], end:m[5] ? (/burned/.test(m[5]) ? 'burned' : 'torpor') : null })],
    // a card
    [/^(.+?) plays ([^\u2014]+?)(?: \[([A-Za-z\]\[ ]+)\])?(?:\.(?: Target: (.+)\.)?| \u2014 on (.+)\.)$/, m=>({ k:'play', name:m[1], card:m[2], lvl:m[3]||null, tref:m[4]||m[5]||null })],
    [/^(.+?) (?:was played|played on (.+?))\.(?: Target: (.+)\.)?$/, m=>({ k:'play', name:null, card:m[1], on:m[2]||null, tref:m[3]||null })]
  ];
  const HEARD=[[/^(?:i have )?(?:no votes(?: from me)?|(?:i )?abstain)$/, { k:'abstain' }], [/^no blocks?$/, { k:'say', p:'No block' }], [/^no reactions?$/, { k:'say', p:'No reaction' }], [/^(?:i )?pass$/, { k:'say', p:'Pass' }], [/^it resolves$/, { k:'say', p:'It resolves' }], [/^(?:i )?block$/, { k:'say', p:'Block!' }]];
  function hear(msg){                                                                            // chat that is an answer: a bot's 'No votes from me.', or a quick phrase somebody typed out. The whole message or nothing
    const x=String(msg||'').trim(), q=/^(?:[^:]{1,40}: )?(.+?)\. Block\?(?= |$)/.exec(x);       // ... or a bot's announcement: 'Lenny plays Some Card [pot] (+2 stealth). Block? \u2014 say ...'
    if(q){ const m=/^(.+?) (?:plays|recruits|equips|employs|takes|enters|rescues|calls|hunts|bleeds|attempts|rushes)\b/.exec(q[1]), c=/ plays (.+?)(?= \[| \(| \u2014|$)/.exec(q[1]), l=/ \[([A-Za-z\]\[ ]+)\]/.exec(q[1]), s=/\+(\d+) stealth/.exec(q[1]); return m ? { k:'asks', name:m[1], card:c ? c[1] : null, lvl:l ? l[1] : null, st:s ? +s[1] : null, txt:q[1] } : null; }
    const t=x.toLowerCase().replace(/\s*[.!]+$/,''), h=HEARD.find(y=>y[0].test(t)); return h ? Object.assign({}, h[1]) : null;
  }
  function read(line){ const t=String(line||'').trim(); for(const g of G){ const m=g[0].exec(t); if(m) return g[1](m); } return null; }
  function termsText(deltas, T){                                                                 // { seat: -3 } -> 'Viktor \u22123, Lisa \u22121' -- the shape every bot reads its stake from (PROTOCOL section 12)
    const p=[]; Object.keys(deltas||{}).map(Number).sort((a,b)=>a-b).forEach(s=>{ const d=int(deltas[s]); if(d && T.name[s]) p.push(T.name[s]+' '+(d<0 ? '\u2212' : '+')+Math.abs(d)); });
    return p.length ? p.join(', ') : 'no pool changes';
  }
  function readTerms(txt, T){                                                                    // ... and back
    const out={}; String(txt||'').split(/, /).forEach(x=>{ const m=/^(.+?) ([\u2212+-])(\d+)$/.exec(x.trim()); if(!m) return; const s=seatNamed(T, m[1]); if(s) out[s]=int(out[s])+(m[2]==='+' ? 1 : -1)*(+m[3]); });
    return out;
  }

  /* ---------- 11. The current action ----------
     One action at a time [rulebook:summary-of-the-course-of-an-action]. Its steps:
       block      the Methuselah order[at] decides whether to attempt to block
       attempt    a minion attempts to block; stealth and intercept are added by the side that is behind
       open       nobody blocks (any more): the acting Methuselah may still play modifiers, then gives the word
       react      the word is given on a bleed: its target may still reduce or bounce it
       vote       the political action succeeded: terms, votes, the count
       fight      a combat, from a block or an 'enter combat' action
       over       out = success | blocked | ended | lost
     The state is a plain object; step() returns a new one and never touches the old. */
  function fresh(){ return { turn:0, phase:null, n:0, act:null, bar:null, terms:null, did:[] }; }
  function did(st, by, m, what){                                                                 // has this minion spent this action this turn? One bleed, one political action, and one action with the same card, even after it unlocks [rulebook:who-can-bleed] [rulebook:who-can-take-a-political-action] [rulebook:who-can-perform-an-action-by-default]
    return !!(m && ((st && st.did)||[]).find(x=>x.by===by && (x.cid && m.cid ? x.cid===m.cid : !!x.name && x.name===m.name) && (what==='bleed' || what==='political' ? x.kind===what : !!what && x.card===what)));
  }
  function playedBefore(act, m, card){ return !!(act && act.log && m && act.log.some(x=>x.what==='play' && x.name===m.name && x.card===card)); }   // the same minion plays the same action modifier or reaction card once an action, whatever the level [rulebook:reaction-cards] [rulebook:1-action-is-announced]
  function begin(st, by, f, T){
    const A=ACTS[f.kind]||ACTS.card; let kind=f.kind, tg=[];
    if(A.dir){
      let s=f.to ? seatNamed(T, f.to) : 0;
      if(!s && f.tseat) s=f.tseat;
      if(!s && kind==='bleed') s=preyOf(T, by);                                                   // a bleed aims at your prey [rulebook:bleed]
      if(s && s!==by) tg=[s];
      else if(kind==='diabO'){ kind='diab'; } else if(kind==='rescueO' && s===by){ kind='rescue'; }   // your own vampire: undirected
    }
    const B=ACTS[kind]||A, dir=B.dir && tg.length>0;
    const act={ n:st.n+1, by, kind, name:f.name||null, cid:f.cid||null, card:f.card||null, obj:f.obj||null, verb:f.verb||null, pool:!!f.pool, dir, open:B.dir && !tg.length,   // open: a directed action whose target nobody named -- anyone may turn out to be it
      tg, base:int(f.n), amt:int(f.n), st:f.st!=null ? int(f.st) : B.st, order:dir ? blockOrder(T, by, tg) : (B.dir ? after(T, by) : blockOrder(T, by, null)),
      first:f.first||null, at:0, no:{}, hush:{}, att:null, tries:0, bar:(st.bar && st.bar.by===by) ? st.bar : null, word:false, step:'block', out:null, why:null,
      ref:B.ref ? { card:(st.terms && st.terms.by===by) ? st.terms.card : null, txt:(st.terms && st.terms.by===by) ? st.terms.txt : null, votes:[], heard:{}, open:false, done:null } : null, fight:null, log:[] };
    if(!act.order.length) act.step='open';
    return act;
  }
  function over(a, out, why){ a.step='over'; a.out=out; a.why=why||null; a.att=null; }
  function settle(a){                                                                             // after a decline: the next Methuselah in the order, or nobody is left to block
    while(a.at<a.order.length && a.no[a.order[a.at]]) a.at++;
    a.step=a.at<a.order.length ? 'block' : 'open';
  }
  function fightDone(a, out){ if(a.back){ a.step=a.back; a.back=null; a.fight=null; } else over(a, out, 'fight'); }   // a combat inside an action (inner) gives the action back
  function land(a){                                                                              // the action succeeds
    if(a.ref && !a.ref.done){ a.step='vote'; a.ref.open=true; return; }
    if((ACTS[a.kind]||{}).fight && !a.fight){ a.step='fight'; a.fight={ a:{ seat:a.by, name:a.name, cid:a.cid }, b:{ seat:a.tg[0]||0, name:a.obj, cid:null }, via:'action' }; return; }
    over(a, a.kind==='bleed' && a.amt<=0 ? 'lost' : 'success', a.kind==='bleed' && a.amt<=0 ? 'zero' : null);   // a bleed for 0 is not successful [rulebook:effect]
  }
  const SAYS={ 'No block':'noBlock', 'No reaction':'nothing', 'Pass':'pass', 'No':'pass', 'It resolves':'word', 'Block!':'shout', 'Any blocks?':'any', 'Hold on\u2026':'hold' };
  function step(st0, by, f, T){
    if(!f) return st0;
    const st=Object.assign({}, st0), a=st.act ? Object.assign({}, st.act, { no:Object.assign({}, st.act.no), hush:Object.assign({}, st.act.hush), log:st.act.log.slice(-40),
      ref:st.act.ref ? Object.assign({}, st.act.ref, { votes:st.act.ref.votes.slice(), heard:Object.assign({}, st.act.ref.heard) }) : null, att:st.act.att ? Object.assign({}, st.act.att) : null }) : null;
    if(a) st.act=a;
    const live=a && a.step!=='over', mine=live && by===a.by;
    const note=x=>{ if(live) a.log.push(Object.assign({ by }, x)); };
    switch(f.k){
      case 'turn': return Object.assign(fresh(), { turn:int(f.seat), n:st.n });
      case 'phase': if(by===st.turn || !st.turn){ st.phase=f.p; if(live && a.step!=='fight') over(a, a.word || a.step==='open' ? 'success' : 'ended', 'phase'); st.bar=null; } return st;   // leaving a phase ends the action in progress
      case 'passTurn': if(live) over(a,'ended','turn'); return st;
      case 'bar': st.bar={ by, card:f.card, who:f.who }; if(live && mine) a.bar=st.bar; return st;
      case 'terms': st.terms={ by, card:f.card, txt:f.txt }; if(live && mine && a.ref){ a.ref.card=f.card; a.ref.txt=f.txt; if(a.step==='open') land(a); } return st;
      case 'act': {
        if(f.kind==='bleed' && live && a.kind==='bleed' && a.name===f.name && f.to){             // the same minion's bleed at a new target: a bounce re-announced; the new target may block [rulebook:who-may-attempt-to-block]
          const s=seatNamed(T, f.to);
          if(s && s!==a.tg[0]){ a.tg=[s]; a.amt=int(f.n); a.order=blockOrder(T, a.by, [s]); a.at=0; a.no={}; a.hush={}; a.att=null; a.bounced=int(a.bounced)+1; settle(a); return st; }
          if(s===a.tg[0]){ a.amt=int(f.n); return st; }
        }
        if(live && a.step==='fight' && by!==a.by) return st;                                      // another seat's words during a combat start nothing
        { const m={ name:f.name, cid:f.cid }, k=f.kind==='bleed' || f.kind==='political' ? f.kind : null, again=(k && did(st, by, m, k)) ? k : (f.card && did(st, by, m, f.card)) ? 'card' : null;
          st.act=begin(st, by, f, T); st.n=st.act.n; st.bar=null; st.terms=null; if(again) st.act.again=again; st.did=(st.did||[]).concat([{ by, name:f.name||null, cid:f.cid||null, kind:st.act.kind, card:f.card||null }]).slice(-60); } return st; }
      case 'add': if(live && a.kind==='bleed'){ a.amt=f.total>0 ? f.total : a.amt+f.n; note({ what:'bleed', n:f.n, name:f.name }); } return st;
      case 'reduce': if(live && a.kind==='bleed'){ a.amt=f.total!=null ? f.total : Math.max(0, a.amt-f.n); note({ what:'reduce', n:f.n, name:f.name, card:f.card }); } return st;
      case 'bounce': note({ what:'bounce', to:f.to, name:f.name }); return st;                    // the re-announce that follows moves the target
      case 'fizzle': if(live && mine) over(a,'lost',f.card); return st;
      case 'boost': note({ what:f.what, n:f.n, name:f.name, card:f.card }); return st;
      case 'play': note({ what:'play', name:f.name, card:f.card, lvl:f.lvl }); return st;
      case 'attempt': {
        if(live && a.step==='fight' && f.name && a.blocker && a.blocker.by===by && !a.blocker.name){ a.blocker=Object.assign({}, a.blocker, { name:f.name, cid:f.cid||null }); a.fight=Object.assign({}, a.fight, { b:Object.assign({}, a.fight.b, { name:f.name, cid:f.cid||null }) }); return st; }   // the minion's name came after the verdict (a paced line)
        if(!live || by===a.by || a.step==='fight' || a.step==='vote') return st;
        if(a.att && a.att.by===by){ a.att.name=f.name||a.att.name; a.att.cid=f.cid||a.att.cid; return st; }   // the shout came first, now the minion has a name
        if(a.att) return st;                                                                      // one attempt at a time
        a.att={ by, name:f.name||null, cid:f.cid||null }; a.step='attempt'; delete a.no[by];
        const k=a.order.indexOf(by); if(k>=0) a.at=k; note({ what:'attempt', name:f.name }); return st; }
      case 'withdraw': if(live && a.att){ a.att=null; settle(a); } return st;
      case 'cancelBlock': if(live && a.att){ a.att=null; a.tries++; settle(a); note({ what:'cancelBlock', card:f.card }); } return st;
      case 'verdict': {
        const early=live && a.step==='fight' ? (a.fight.via==='block' && a.fight.b.seat ? { by:a.fight.b.seat, name:a.fight.b.name, cid:a.fight.b.cid } : 0) : null;   // the counters went to combat ahead of this line
        if(!live || early===0) return st;
        const t=a.att||early; a.sv=f.s; a.iv=f.i;
        if(!f.ok){ a.att=null; a.fight=null; a.tries++; if(t) a.failed=(a.failed||[]).concat([{ by:t.by, name:t.name, cid:t.cid }]); settle(a); if(a.step==='open' && t && !a.no[t.by]){ a.at=Math.max(0, a.order.indexOf(t.by)); a.step='block'; } note({ what:'blockFails', name:t && t.name }); return st; }   // that Methuselah may try with another minion, or decline
        note({ what:'blocked', name:t && t.name });
        if((ACTS[a.kind]||{}).noFight){ a.att=t; over(a,'blocked'); a.blocker=t; return st; }
        a.blocker=t; a.step='fight'; a.fight={ a:{ seat:a.by, name:a.name, cid:a.cid }, b:{ seat:t ? t.by : 0, name:t ? t.name : null, cid:t ? t.cid : null }, via:'block' }; a.att=null; return st; }
      case 'asks': if(!live && T.bot && T.bot[by] && by===(st.turn||by)){ st.act=begin(st, by, { kind:'cardU', name:f.name, cid:f.cid, card:f.card, st:f.st!=null ? f.st : null }, T); st.n=st.act.n; st.act.txt=f.txt; } return st;   // a bot asks 'Block?' about an action no line of ours described: its own words describe it
      case 'endAction': if(live && mine) over(a,'ended',f.card); return st;
      case 'first': if(live) a.first=f.name; return st;                                          // the target of the action is the acting minion of its combat
      case 'cancelCard': if(live && a.card && a.card===f.card) over(a,'ended',f.card); return st;
      case 'succeeds': if(live && mine && a.ref && a.step!=='vote' && a.step!=='fight'){ a.att=null; a.word=true; land(a); } return st;
      case 'inner': if(live && a.ref && !a.fight){ a.back=a.step==='vote' ? 'vote' : a.step; a.att=null; a.step='fight'; a.fight={ a:{ seat:by, name:f.name, cid:null }, b:{ seat:a.by, name:a.name, cid:a.cid }, via:'inner' }; } return st;
      case 'void': if(live) over(a,'ended','void'); return st;                                    // one screen's own correction: this action is no longer under way
      case 'abstain': if(live && a.step==='vote') a.ref.heard[by]=true; return st;
      case 'vote': if(live && a.ref){ if(a.step!=='vote'){ a.step='vote'; a.ref.open=true; } a.ref.votes.push({ seat:by, name:f.name, n:f.n, side:f.side }); if(T.bot && T.bot[by]) a.ref.heard[by]=true; } return st;   // a bot casts everything at once; a player may still add a card's vote or the Edge's, and says when they are done
      case 'count': if(live && a.ref){ a.ref.done={ f:f.f, a:f.a, ok:f.ok }; a.step='vote'; if(by===a.by || !a.ref.txt) a.ref.counted=true; } return st;
      case 'refAuto': if(live && a.ref) a.ref.auto=true; return st;
      case 'result': if(live && a.ref){ a.ref.done=Object.assign(a.ref.done||{}, { ok:f.ok }); a.ref.card=a.ref.card||f.card; if(f.ok) a.ref.txt=f.txt; over(a, f.ok ? 'success' : 'lost', /^blocked$/.test(f.txt) ? 'blocked' : 'referendum'); } return st;
      case 'cmb': if(live && a.step==='fight') note(Object.assign({}, f, { k:undefined })); return st;
      case 'fightOver': if(live && a.step==='fight') fightDone(a, a.fight.via==='block' ? 'blocked' : 'success'); return st;
      case 'tally': {                                                                            // the shared counters opened or closed a stage
        if(f.mode==='vote'){ if(live && a.ref){ if(a.step!=='vote'){ a.step='vote'; } a.ref.open=true; } else if(!live){ st.act=begin(st, st.turn||by, { kind:'political', name:null }, T); st.n=st.act.n; st.act.loose=true; st.act.step='vote'; st.act.ref.open=true; } return st; }
        if(f.mode==='combat'){ if(live && a.step!=='fight'){ const t=a.att||a.blocker||null; a.step='fight'; a.fight=a.fight||{ a:{ seat:a.by, name:a.name, cid:a.cid }, b:{ seat:t ? t.by : (a.tg[0]||0), name:t ? t.name : a.obj, cid:t ? t.cid : null }, via:t ? 'block' : 'action' }; a.att=null; }
          else if(!live && a && a.why==='fight' && a.fight && a.by===(st.turn||a.by)){ a.step='fight'; a.out=null; a.why=null; }   // one side closed the counters, the other fights on: the same combat
          else if(!live){ st.act=begin(st, st.turn||by, { kind:'rush', name:null }, T); st.n=st.act.n; st.act.loose=true; st.act.step='fight'; st.act.fight={ a:{ seat:st.act.by, name:null, cid:null }, b:{ seat:0, name:null, cid:null }, via:'action' }; } return st; }
        if(f.mode==='block'){ if(live && !a.att && by!==a.by && (a.step==='block' || a.step==='open')){ a.att={ by, name:null, cid:null }; a.step='attempt'; }
          else if(!live){ const who=st.turn||by; if(by===who && T.bot && T.bot[by]) return st;                       // a bot opens the counter ahead of its words: its line follows
            st.act=begin(st, who, { kind:'cardU', name:null, st:0 }, T); st.n=st.act.n; st.act.loose=true; if(by!==who){ st.act.att={ by, name:null, cid:null }; st.act.step='attempt'; } } return st; }   // an action nobody announced in a line
        if(!f.mode && live){ if(a.step==='fight' && f.from!=='block') fightDone(a, a.fight && a.fight.via==='block' ? 'blocked' : 'success'); else if(a.step==='vote' && f.res && f.from!=='combat') over(a, a.ref.done && a.ref.done.ok ? 'success' : 'lost', 'referendum'); else if(a.step==='attempt' && f.withdrawn){ a.att=null; settle(a); } }
        return st; }
      case 'say': {
        const w=SAYS[f.p]; if(!w || !live) return st;
        if(w==='hold' || w==='any') return st;
        if(w==='shout'){ if(by!==a.by && !a.att && (a.step==='block' || a.step==='open')){ a.att={ by, name:null, cid:null }; a.step='attempt'; const k=a.order.indexOf(by); if(k>=0) a.at=k; } return st; }
        if(w==='word'){
          if(a.step==='fight') return st;
          if(!mine) return st;
          if(a.step==='vote'){ over(a, a.ref.done ? (a.ref.done.ok ? 'success' : 'lost') : 'success', 'referendum'); return st; }
          a.att=null; a.word=true;
          if(a.kind==='bleed' && a.tg.length && !(T.bot && T.bot[a.by]) && !a.hush[a.tg[0]]){ a.step='react'; return st; }   // the bled Methuselah still has the last word (reduce, bounce). A bot asks for it before it speaks
          land(a); return st;
        }
        if(a.step==='vote'){ a.ref.heard[by]=true; return st; }
        if(a.step==='fight') return st;
        if(mine) return st;                                                                       // the actor's pass during an attempt is read from the verdict it leads to
        if(a.att && a.att.by===by && !a.att.name && (w==='noBlock' || (T.bot && T.bot[by]))){ a.att=null; a.no[by]=true; if(w!=='noBlock') a.hush[by]=true; settle(a); return st; }   // a 'Block!' that named nobody, taken back: a bot whose way to a blocker failed says Pass after its shout
        if(a.att && a.att.by===by) return st;                                                     // the blocker's pass inside its own attempt: the verdict follows
        if(a.step==='react' && a.tg.indexOf(by)>=0){ a.hush[by]=true; land(a); return st; }
        if(a.order.indexOf(by)>=0){ a.no[by]=true; if(w!=='noBlock') a.hush[by]=true; if(!a.att) settle(a); }
        return st; }
    }
    return st;
  }

  /* ---------- 12. Whose word is it? ----------
     ask(st, T, tl): { what, seat | seats, need? } -- the one thing the table waits for, or null. tl = the shared counters { mode, a, b, ph }. */
  function ask(st, T, tl){
    const a=st && st.act; if(!a || a.step==='over') return null;
    if(a.step==='block'){ const s=a.order[a.at]; return { what:'block', seat:s, seats:a.open ? a.order.filter(x=>!a.no[x]) : [s] }; }
    if(a.step==='attempt'){ const s=tl && tl.mode==='block' ? tl.a : a.st, i=tl && tl.mode==='block' ? tl.b : 0, b=behind(s,i), seat=b.side==='a' ? a.by : a.att.by; return { what:b.side==='a' ? 'stealth' : 'intercept', seat, seats:[seat], need:b.need, s, i, nameless:!!(a.att && !a.att.name && T.bot && T.bot[a.att.by]) }; }   // nameless: a bot has shouted, and the line that names its blocker is on its way
    if(a.step==='open') return { what:'word', seat:a.by, seats:[a.by] };
    if(a.step==='react') return { what:'react', seat:a.tg[0], seats:[a.tg[0]] };
    if(a.step==='vote'){
      if(a.ref.done) return { what:'result', seat:a.by, seats:[a.by] };
      if(!a.ref.txt && !a.loose) return { what:'terms', seat:a.by, seats:[a.by] };
      const left=(T.live||[]).filter(s=>(s!==a.by || a.loose) && !a.ref.heard[s]);   // a caller's own votes went with the terms; a referendum outside an action (a blood hunt) asks everybody
      return left.length ? { what:'vote', seat:left[0], seats:left } : { what:'count', seat:a.by, seats:[a.by] };
    }
    if(a.step==='fight') return { what:'fight', seat:a.fight.a.seat, seats:[a.fight.a.seat, a.fight.b.seat].filter(Boolean) };
    return null;
  }
  const TRAIL={                                                                                  // the sub-steps the Stage shows, per kind of action
    plain:['Announced','Blocks','Resolve'], bleed:['Announced','Blocks','Reactions','Resolve'], vote:['Announced','Blocks','Terms','Votes','Result'], loose:['Votes','Result'], fight:['Range','Strikes','Damage','Press'] };
  function trail(a, tl){                                                                         // { list, at }
    if(!a) return null;
    if(a.step==='fight'){ const ph=tl && tl.mode==='combat' ? int(tl.ph) : 0; return { list:TRAIL.fight, at:ph<3 ? 0 : ph===3 ? 1 : ph===4 ? 2 : 3 }; }
    if(a.ref && a.loose) return { list:TRAIL.loose, at:a.ref.done ? 1 : 0 };
    if(a.ref) return { list:TRAIL.vote, at:a.step==='block' || a.step==='attempt' ? 1 : a.step==='open' ? 2 : a.step==='vote' ? (a.ref.done ? 4 : a.ref.txt || a.loose ? 3 : 2) : 4 };
    const L=a.kind==='bleed' ? TRAIL.bleed : TRAIL.plain;
    return { list:L, at:a.step==='block' || a.step==='attempt' ? 1 : a.step==='open' ? 2 : a.step==='react' ? 2 : L.length-1 };
  }

  return { VERSION, PHASES, ACTS, TITLES, transfers, after, preyOf, predatorOf, seatNamed, blockOrder, impulse, mayAct, mustHunt, minionPhase, did, playedBefore, anarchCost, titleVotes, isPriscus, prisciBlock,
           passes, blocks, behind, damage, steal, oust, winner, modes, strike, canUse, noReplace, staysLocked, phaseText, hear, read, termsText, readTerms, fresh, begin, step, ask, trail };
})();
/*@@RULES-FILE-END@@*/
if(typeof module!=='undefined' && module.exports) module.exports=RULES;
