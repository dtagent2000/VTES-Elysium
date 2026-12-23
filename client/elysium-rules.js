'use strict';
/* ============================================================
   elysium-rules.js v1.2.0 -- the rulebook as code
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
  const VERSION='1.2.0';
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
    const L=(list||[]).filter(mayAct), must=L.filter(m=>mustHunt(m) || m.forced);                 // forced: another action its own text makes it take (forced() below)
    return { may:L, must, free:must.length ? [] : L };
  }
  function anarchCost(otherReadyAnarchs, texts){                                                 // [rulebook:advanced-rules-become-anarch]: 2 blood, or 1 with another ready Anarch. texts: my cards in play, for the one that names a price of its own ('The action to become Anarch costs vampires you control 0 blood.')
    const m=(texts||[]).map(t=>/\baction to become Anarch costs [^.]*?\b(\d+) blood\b/.exec(String(t||''))).find(Boolean); return m ? +m[1] : otherReadyAnarchs>0 ? 1 : 2;
  }
  function torporCost(text, role, x){                                                            // what a card adds to the 2 blood of leaving torpor or of a rescue, or takes off: -1, +1 ... [rulebook:default-cost-in-leave-torpor-see-torpor] [rulebook:default-cost-in-rescue-a-vampire-from-torpor]. role: 'by' the vampire that acts, or a card on it; 'of' the one that is rescued; 'all' any card in play. The price belongs to the action, whoever pays it [advanced:3.7.7.3]. x: { rescue, older (the rescued one is), clans (the rescued one's), torpor (the acting vampire is in torpor) }
    let d=0, m; const n=(a,b,w)=>a ? +a : (w==='additional' ? 1 : -1)*b; if(!/torpor/.test(String(text||''))) return 0;
    sents(text).forEach(s=>{
      if((m=/\bRescuing ([^.]+?) from torpor costs ([^.,]*?)(?:([+-]\d+)|(\d+) (less|fewer|additional)) blood\b/.exec(s))){ const nt=/\bnon-([A-Z]\w+)/.exec(m[1]); if(x.rescue && role===(!/^an? /.test(m[1]) ? 'of' : m[2].trim() ? 'by' : 'all') && !(/\bolder\b/.test(m[1]) && !x.older) && !(nt && (x.clans||[]).indexOf(nt[1])>=0)) d+=n(m[3],m[4],m[5]); }   // 'Rescuing a vampire from torpor costs X -1 blood.' / 'Rescuing X from torpor costs 2 fewer blood.' / 'Rescuing an older vampire from torpor costs +1 blood.'
      else if(role==='by' && x.rescue && /\brescu(?:e|ing) a vampire\b/.test(s) && (m=/\bburns (\d+) (?:less|fewer) blood\b/.exec(s))) d-=+m[1];
      else if(role==='by' && !x.rescue && (m=/\bThe leave torpor action costs [^.]*?(?:([+-]\d+)|(\d+) (less|fewer|additional)) blood\b/.exec(s))) d+=n(m[1],m[2],m[3]);
      else if(role==='all' && x.torpor && (m=/\bActions performed by vampires in torpor cost ([+-]\d+) blood\b/.exec(s))) d+=+m[1]; }); return d;
  }
  const ACT_KINDS=[['non','non-hunt actions|other actions'],['fight','actions other than actions to enter combat'],['put','(?:taking an )?actions? to put (?:a )?vampires? in play'],['hunt','hunting|hunt actions|hunt'],['bleed','bleeding|bleed(?:ing)? actions'],['political','(?:attempting )?political actions'],['equip','equipping|equip actions'],['employ','employing(?: retainers)?|employ(?: actions)?'],['recruit','recruiting(?: allies)?|recruit(?: actions)?'],['diab','(?:attempting (?:to commit )?)?diablerie(?: actions)?'],['und','undirected actions'],['dir','directed actions'],['rush','taking an action to enter combat(?: with another minion)?']];
  const SWAY=/([+-]\d+) (bleed|intercept|stealth|strength|votes?) (when bleeding|against|during|on(?= (?:bleed )?actions directed at)|when attempting to block|when blocking|in combat with) (.+?)(?=,? and [+-]\d|$)/g, SWANY=/([+-]\d+) (?:additional )?(bleed|intercept|stealth|strength|votes?)\b/g;
  function swayIf(t){                                                                            // a condition that has nothing to do with whom it meets: 'you have 9 or fewer pool', 'you control no locations', 'you control <Mithras>' -> { on, x, .. }, or null
    let m; if((m=/^(you have|your prey has) (\d+) or fewer pool$/.exec(t))) return { on:'low', x:+m[2], of:m[1]==='you have' ? 'you' : 'prey' }; if(/^you have the Edge$/.test(t)) return { on:'myedge' };
    if((m=/^you control <([^>]+)>$/.exec(t)) || (m=/^<([^>]+)> is in your ready region$/.exec(t))) return { on:'mine', card:m[1] }; if((m=/^you control (no|1 or more) (.+?)s$/.exec(t))) return Object.assign({ on:'mine', x:'a '+m[2] }, m[1]==='no' ? { no:true } : {}); if((m=/^you control (an? .+)$/.exec(t))) return { on:'mine', x:m[1] };
    if((m=/^your prey controls (no )?(.+)$/.exec(t))) return Object.assign({ on:'prey', x:m[1] ? m[2].replace(/([^s])s$/,'$1') : m[2] }, m[1] ? { no:true } : {}); return null;
  }
  function sways(text){                                                                         // the numbers a minion has only against somebody, in some actions or while something is so: 'gets +1 bleed when bleeding a Methuselah who controls a ready Brujah', '+1 intercept during directed actions', '+1 strength in combat with an older vampire', 'While you control no locations, X gets -1 bleed' -> [{ who, what, n, on: 'act' (x: the kinds of ACT_KINDS) | 'at' (an action directed at a card of mine) | 'foe' (x: what the one it blocks or fights is) | 'has' (x: what the target controls; no: none of it) | 'prey' (x: what my prey controls) | 'mine' (x: what I control; no: none; card: that very card) | 'edge' (the target has it) | 'myedge' | 'low' (x: pool, of: 'you'|'prey') | 'each' (x: for each such card it bears) | 'obj' (x: what the action is directed at) }]. me: only an action directed at the minion's own Methuselah; act: only these kinds. What it cannot read it leaves out
    const out=[], W=w=>/^vote/.test(w) ? 'votes' : w; if(!/[+-]\d+ (?:additional )?(?:bleed|intercept|stealth|strength|votes?)\b/.test(String(text||''))) return out; sents(text).forEach(s0=>{ let s=s0.replace(LABEL,'').replace(/^(?:\[[^\]]+\]\s*)+/,'').replace(/^As (?:\[[^\]]+\] ?)*above, and (?=\w)/,'').replace(/\.$/,''), m, c=null;
      if(/\b(?:can|may|must|burn|burns|discard|discards|lock|remove|steal|successful(?:ly)?)\b/.test(s) || /\bnext\b|\bfor (?:the remainder|that action)\b/.test(s)) return;
      if((m=/^(?:While|If) ([^,]+), (.+)$/.exec(s))){ c=swayIf(m[1]); s=m[2]; } else if((m=/^([^,]+ gets [^,]+?) (?:while|if) ([^,]+)$/.exec(s))){ c=swayIf(m[2]); s=m[1]; } else if(/^(?:If|While|When|Once|During|After|Until|As|Each)\b/.test(s)) return; else c=undefined;
      if(c===null) return; const g0=/^(.*?) (?:also )?gets?\b/.exec(s); if(!g0) return; const who=g0[1]; if(/^you$/i.test(who)) return;
      if(c){ if(/^[^+-]*(?:[+-]\d+ (?:additional )?(?:bleed|intercept|stealth|strength|votes?)(?:, | and |, and )?)+$/.test(s)) s.replace(SWANY, (_, n, w)=>{ out.push(Object.assign({ who, what:W(w), n:+n }, c)); return _; }); return; }
      if((m=/([+-]\d+) (bleed|strength|stealth|intercept) for each (unique equipment|equipment|weapon|retainer) attached to (?:him|her|it|them)$/.exec(s))){ out.push({ who, what:m[2], n:+m[1], on:'each', x:m[3] }); return; }
      SWAY.lastIndex=0; while((m=SWAY.exec(s))){ const g={ who, what:W(m[2]), n:+m[1] }, t=m[4].trim(), add=(on, x, no)=>{ out.push(Object.assign(g, { on, x }, no ? { no:true } : {})); }; let c;
        if(g.what==='bleed'){ if(/^the Methuselah who has the Edge$/.test(t)) add('edge'); else if((c=/^(?:an? |the )?Methuselahs? (?:who controls?|controlling) (?:(no|neither) )?(.+)$/.exec(t)) && /^(?:when bleeding|against)$/.test(m[3])) add('has', c[2].replace(/ nor /g,' or '), !!c[1]); continue; }
        if(m[3]==='in combat with'){ if(g.what==='strength') add('foe', t.replace(/ and /g,' or ')); continue; }
        if(g.what==='stealth' && (c=/^(bleed )?actions directed at (?:a Methuselah(?: \(or a card they control\))? (?:who controls?|controlling|who do(?:es)?(?: not|n['\u2019]t) control) (no )?(.+)|(an? (?:location|equipment|ally|retainer)(?: or an? (?:location|equipment|ally|retainer))*))$/.exec(t))){ if(c[1]) g.act=['bleed']; if(c[4]) add('obj', c[4]); else add('has', /^(?:an?|ready) /.test(c[3]) ? c[3].replace(/([^s])s$/,'$1') : c[3], !!c[2] || /\bdo(?:es)?(?: not|n['\u2019]t) control\b/.test(t)); continue; } if(g.what!=='intercept') continue;
        if(/^actions directed at a card you control$/.test(t)){ add('at'); continue; } if((c=/^(bleed )?actions directed at (?:you|(?:their|his|her|its) controller)$/.exec(t))){ g.me=true; add('act', [c[1] ? 'bleed' : 'dir']); continue; } { let x=t.replace(/^an? (?=[\w-]+ action$)/,'').replace(/ action$/,' actions').replace(/^non-directed\b/,'undirected'), K=[], non=/^non-bleed actions$/.test(x); if(non) K=['notbleed']; else { ACT_KINDS.forEach(k=>{ x=x.replace(new RegExp('(^|[^-\\w])(?:'+k[1]+')(?![-\\w])','g'),(_,b)=>{ K.push(k[0]); return b; }); }); if(x.replace(/\b(?:and|or)\b|[, ]/g,'')) K=[]; } if(K.length){ add('act', K); continue; } }
        if(/^(?:against|when attempting to block|when blocking)$/.test(m[3]) && !/\b(?:whose|attempting|that minion|directed)\b/.test(t)) add('foe', t.replace(/ and /g,' or ')); } }); return out;
  }
  function noBlock(text){                                                                        // who cannot block whom, on a minion or on a card on it: 'She cannot block older vampires.', 'Younger Tremere cannot block Aisling.', 'Allies cannot block this vampire.', 'He cannot block undirected actions.' -> [{ who, x }]; 'her' and 'him' are read as 'it'. What bars() reads as every block, and what lasts for one action only, are not among them
    const out=[]; if(!/\bcannot (?:attempt to )?block\b/.test(String(text||''))) return out; sents(text).forEach(s0=>s0.replace(LABEL,'').replace(/^(?:\[[^\]]+\]\s*)+/,'').split(/;\s+/).forEach(s=>{
      const m=/^(\S[^,]*?) cannot (?:attempt to )?block (undirected actions|directed actions|her|him|it|them|the bearer|this (?!action\b|combat\b|turn\b)\w+|the (?:vampire|minion|ally) with this (?:card|equipment|retainer|location)|(?!this |that |the )(?:[\w-]+ )*?(?:vampires|allies|minions|primogen|princes|[A-Z<][^.,]*?)(?: (?:with|of|who) [^.,]+)?)\.?$/.exec(s);
      if(m && !/^(?:If|While|When|Once|During|After|Until)\b|\b(?:chosen|blocking|that)\b/i.test(m[1]) && !/\b(?:those|chosen|or take)\b/.test(m[2])) out.push({ who:m[1].replace(/^[^:]*: /,''), x:m[2].replace(/^(?:her|him|them)$/,'it') }); })); return out;
  }
  function kinds(phrase){ return String(phrase||'').split(/,? (?:and|or) (?=(?:(?:the|an?) )?(?:[a-z][\w-]* )*(?:vampires?|allies|ally|minions?)\b|[A-Z])/).map(x=>x.replace(/^(?:Allies|Vampires|Minions|Younger|Older|Other|Non|Titled|Infernal|Ready)\b/, w=>w.toLowerCase())); }   // 'Allies and vampires with capacity 3 or less' -> two phrases that want() reads
  function refVotes(text){                                                                       // the votes a vampire has only in some referendums, or for each of something, and what a referendum's own card gives in it: 'gets +1 vote in referendums she calls', 'gets +3 votes in blood hunt referendums', 'gets +1 vote for each ready unique infernal vampire you control', 'In this referendum, each ready Toreador gets +1 vote' -> [{ who, n, on: 'calls' (it called it) | 'hunt' (a blood hunt) | 'by' (x called it) | 'this' (this card's referendum), side:'against', per: a phrase }]. no:'against': it may not vote that way
    const out=[], V='(?:([+-]\\d+) votes?|(an|one|two|three|\\d+) additional votes?)', N=(a, b)=>a ? +a : GNUM[b]||+b||0; if(!/\bvotes?\b/.test(String(text||''))) return out;
    sents(text).forEach(s0=>{ let s=s0.replace(LABEL,'').replace(/^(?:\[[^\]]+\]\s*)+/,'').replace(/\.$/,''), m; if((m=/^(?:In|During) this referendum, (.+)$/.exec(s))){ const re=new RegExp('\\beach ((?:[\\w-]+ )*?[\\w-]+) gets? '+V,'g'); let k; while((k=re.exec(m[1]))) out.push({ who:k[1], n:N(k[2], k[3]), on:'this' }); return; }
      if((m=/^(\S[^,]*?) cannot cast votes or ballots against referendums called by (.+)$/.exec(s))){ out.push({ who:m[1], n:0, on:'by', x:m[2], no:'against' }); return; }
      const calls=/^During referendums (?:he or she|he|she|it|they) calls?, /.exec(s); if(calls) s=s.slice(calls[0].length); if(/^(?:If|While|When|Once|During|After|Until|As|Each|You)\b/.test(s) || /\b(?:can|may|must|burn|burns|discard|lock)\b/.test(s)) return;
      m=new RegExp('^(\\S.*?) (?:gets?|has|gains?) (?:[+-]\\d+ (?:bleed|intercept|stealth|strength) and )?'+V+'(?: (?:in|during) (?:any |each )?referendums? ((?:he or she|he|she|it|they) calls?)| (?:in|during) (blood hunt referendums)| when casting votes (against) blood hunt referendums| in referendums called by (.+?))?(?: for each (.+?) you control)?$').exec(s); if(!m) return; const on=calls || m[4] ? 'calls' : m[5] || m[6] ? 'hunt' : m[7] ? 'by' : ''; if(!on && !m[8]) return;
      const g={ who:m[1].replace(/ (?:has|gets?|gains?) [+-]\d.* and$/,''), n:N(m[2], m[3]), on }; if(m[6]) g.side='against'; if(m[7]) g.x=m[7]; if(m[8]) g.per=m[8]; out.push(g); }); return out;
  }
  function pollOnly(text){ const m=/\b([Nn]on-)?(Camarilla|Sabbat|Anarch|Independent|Laibon)(?: vampires|s) cannot cast votes or ballots (?:during|in) this referendum\b|\bDuring this referendum, (non-)?(Camarilla|Sabbat|Anarch|Independent|Laibon)(?: vampires|s) cannot cast votes or ballots\b/.exec(String(text||'')); return m ? { sect:m[2]||m[4], only:!!(m[1]||m[3]) } : null; }   // 'non-Sabbat vampires cannot cast votes or ballots' -> { sect, only: only they may; else they may not }, or null
  function pollLess(text){ const m=/\bVampires who do not follow (the Path of [A-Z][\w ]*?) get -(\d+) votes?\b/.exec(String(text||'')); return m ? { path:m[1], n:+m[2] } : null; }   // 'Vampires who do not follow the Path of ... get -1 vote.' -> { path, n: so many fewer for everybody else }
  function burnVotes(text){ const o={ edge:0, card:0 }; sents(text).forEach(s=>{ const m=/\b(?:If|When) you burn (the Edge|a political action card) for a vote, you (?:get|gain) (?:\+(\d+) vote|an additional vote)/.exec(s), k=m || !/^(?:In|During) this referendum\b/.test(s) ? null : /\bburning the Edge is worth (\d+) additional vote/.exec(s); if(m) o[m[1]==='the Edge' ? 'edge' : 'card']+=+m[2]||1; else if(k) o.edge+=+k[1]; }); return o; }   // what a burned Edge or political action card is worth beside its one vote
  function swayAct(K, act){ return K.some(k=>k==='non' ? act.kind!=='hunt' : k==='notbleed' ? act.kind!=='bleed' : k==='und' ? !act.dir : k==='dir' ? !!act.dir : k==='diab' ? /^diab/.test(act.kind) : k===act.kind); }   // is this action one of those kinds?
  function kindStealth(text, act){                                                               // the stealth a minion has for one kind of action only: 'gets +1 stealth when hunting', '-1 stealth on political actions', 'does not get the usual +1 stealth when hunting'. act: { kind, dir }. A phrase that says more than the kind (whom it is directed at, which card it takes) is the player's to count
    let n=0; if(!/ stealth\b/.test(String(text||''))) return 0; sents(text).forEach(s0=>{ const s=s0.replace(LABEL,''); let m; if((m=/^When attempting to rescue a vampire from torpor, [^.]*?\bgets \+(\d+) stealth\b/.exec(s))){ if(/^rescue/.test(act.kind)) n+=+m[1]; return; } if(/^(?:If|While|When|Once|During|After)\b/.test(s)) return;
      if((m=/\bdoes not get the (?:usual|normal) \+(\d+) stealth when hunting\b/.exec(s))){ if(act.kind==='hunt') n-=+m[1]; return; } if(!/\bgets\b/.test(s)) return;
      const re=/([+-]\d+) stealth (?:when|on|during) (.+?)(?= and (?:[+-]\d|cannot\b|gets\b|has\b)|[.;]|$)/g; while((m=re.exec(s))){ let x=m[2]; const K=[]; ACT_KINDS.forEach(k=>{ x=x.replace(new RegExp('(^|[^-\\w])(?:'+k[1]+')(?![-\\w])','g'),(_,b)=>{ K.push(k[0]); return b; }); }); if(x.replace(/\b(?:and|or|on|during|when)\b|[, ]/g,'')) continue;
        if(K.some(k=>k==='non' ? act.kind!=='hunt' : k==='fight' ? act.kind!=='rush' : k==='und' ? !act.dir : k==='dir' ? !!act.dir : k==='diab' ? /^diab/.test(act.kind) : k===act.kind)) n+=+m[1]; } }); return n;
  }
  function noLock(text, role, m, foe){                                                           // a printed exception to a lock that comes by itself [rulebook:3-minion-phase]. role: 'block' = the blocker's text, a card on it, or one it played on this action ('This vampire does not lock for the block.'); 'blocked' = the text of the one it blocked ('Older vampires do not lock for successfully blocking X.'); 'recruit' | 'equip' | 'employ' = the acting minion's ('does not lock when performing a recruit ally action'). m: the minion that would lock, foe: the one it blocked, both as suits() reads them
    return sents(text).some(s=>{ let x; if(/^\(|\bmay\b|\bIf\b/.test(s)) return false;
      if(role==='blocked') return !!((x=/\b(Older|Younger) vampires do not lock for (?:successfully )?blocking\b/.exec(s)) && m.vampire && foe && (x[1]==='Older' ? m.cap>foe.cap : m.cap<foe.cap));
      if(role!=='block') return (x=/\bdoes(?: not|n['\u2019]t) lock when performing an? (\w+)(?: \w+)? action\b/.exec(s)) ? x[1]===role : false;
      x=/\bdoes(?: not|n['\u2019]t) lock (?:for (?:successfully )?(?:blocking|the block)|when (?:he|she|it|they) (?:successfully )?blocks?)\b ?([^.]*)/.exec(s); if(!x) return false; const w=x[1].replace(/^this action$/,''); if(!w) return true;
      return !!foe && w.split(/ or (?=an? )/).some(y=>/\bthe same age or younger\b/.test(y) ? foe.vampire && foe.cap<=m.cap : suits(want(y), foe, 'others', m)); });
  }
  function noHunt(text, role, x){                                                                // no blood hunt can be called [rulebook:the-blood-hunt]. role: 'by' = the diablerist's text or a card on it ('Blood hunts cannot be called on X.'), 'of' = the victim's ('If X is diablerized, no blood hunt can be called.'), 'all' = a card in play, x: { cap (the diablerist's), younger (the victim is), n (the counters on that card) }
    return sents(text).some(s=>role==='of' ? /\bis diableri[sz]ed, no blood hunt can be called\b/.test(s) : role==='all' ? !!x && x.younger && x.cap>x.n && /\bBlood hunts cannot be called on vampires with capacity greater than the number of counters on this card who diableri[sz]e a younger vampire\b/.test(s) : /(?:^|: )Blood hunts cannot be called (?:on|against) (?!vampires\b)/.test(s));
  }
  function outOfTurn(text, mine){                                                                      // an out-of-turn master is played in somebody else's turn [rulebook:advanced-rules-out-of-turn]: null for any other card, else { own: the moment of my own turn that its text allows -- 'turn', or a phase -- or null }. mine===false: it is somebody else's turn, and then 'Alternatively, ... play this card to your ash heap as an out-of-turn master to ...' counts too (alt): the card does only that, and stays nowhere
    const t=String(text||''); if(!/^(?:Master: )?out-of-turn\b/i.test(t)) return mine===false && /\bplay this card (?:from your hand )?to your ash heap as an out-of-turn master\b/.test(t) ? { own:null, alt:true } : null;
    const m=/\b(?:playable|usable|play this card|after you move)\b[^.]*?\b(?:during|on) your (?:own )?(turn\b|(unlock|master|minion|influence|discard) phase\b)/i.exec(t); return { own:m ? (m[2]||'turn').toLowerCase() : null };
  }

  /* ---------- 5. Votes ---------- */
  const TITLES={ 'primogen':1, 'prince':2, 'baron':2, 'justicar':3, 'inner circle':4, 'imperator':3, 'bishop':1, 'archbishop':2, 'cardinal':3, 'regent':4, 'kholo':2, 'magaji':2 };   // [rulebook:titled-vampires] [rulebook:sabbat] [rulebook:laibon]; the Imperator's 3 are printed with the title
  function titleVotes(title){
    const t=String(title||'').trim().toLowerCase(); if(!t) return 0;
    const n=/^(\d+) votes?$|\((\d+) votes?\)$/.exec(t); if(n) return +(n[1]||n[2]);                 // an Independent's printed votes, or the number a card prints with the title it gives
    for(const k of ['inner circle','archbishop','primogen','justicar','imperator','cardinal','prince','baron','regent','bishop','kholo','magaji']) if(t.indexOf(k)>=0) return TITLES[k];
    return 0;
  }
  function isPriscus(title){ return /\bpriscus\b/i.test(String(title||'')); }                    // [rulebook:the-prisci-block]: the prisci share a block of 3 votes, decided by one ballot each
  function titleGiven(text){                                                                     // the title a card on a vampire stands for: 'to represent the unique Camarilla title of Prince of Testville', 'the title of primogen', 'a unique Independent title worth 2 votes'. '' = it gives none
    const m=/\bto represent (?:the |an? )?(?:unique )?(?:[A-Z]\w+ )?title (?:of (?:the )?([A-Za-z][\w'\u2019 ]*?)(?: \(worth (\d+) votes?\)| of |[.,;]|$)|worth (\d+) votes?\b)/.exec(String(text||''));
    return !m ? '' : m[3] ? m[3]+' votes' : m[1].trim()+(m[2] && !titleVotes(m[1]) ? ' ('+m[2]+' votes)' : '');
  }
  function titleHead(line){ const h=/^(?:\[MERGED\] ?)?([^:.]*)/.exec(String(line||''))[1], m=/^(\d+ votes?) \(titled\)|^(?:[A-Z]\w+ ){0,3}([Ii]nner [Cc]ircle|[Aa]rchbishop|[Pp]rimogen|[Jj]usticar|[Ii]mperator|[Cc]ardinal|[Pp]riscus|[Pp]rince|[Bb]aron|[Rr]egent|[Bb]ishop|[Kk]holo|[Mm]agaji)(?= of [A-Z]| \(|$)/.exec(h); return m ? m[1]||m[2] : ''; }   // ... and the one the words before the colon of a '[MERGED] Prince of Testville: ...' line name
  function titleSeat(text, title, clan){                                                          // which unique title this is, so that two vampires who claim it are told: 'city chicago' -- the prince, the baron and the archbishop of one city claim the same --, 'justicar Tremere', 'inner circle Ventrue', 'kholo Osebo' (one for each clan), 'regent', 'imperator'. '' = not a unique one, or a city that is not named [rulebook:camarilla] [rulebook:anarch] [rulebook:sabbat] [rulebook:laibon]. text: what gives the title; clan: its vampire's
    const t=(/\b(prince|baron|archbishop|justicar|inner circle|kholo|regent|imperator)\b/i.exec(String(title||''))||[''])[0].toLowerCase(); if(/^(?:prince|baron|archbishop)$/.test(t)){ const m=/\b(?:[Pp]rince|[Bb]aron|[Aa]rchbishop) of ([A-Z\u00c0-\u00de][^.:;,\n]*)/.exec(String(text||'')); return m ? 'city '+m[1].trim().toLowerCase() : ''; }
    return /^(?:justicar|inner circle|kholo)$/.test(t) ? t+' '+(clansIn(title)[0]||clan||'') : t;
  }
  const TITLE_OF={ Camarilla:/\b(?:primogen|prince|justicar|inner circle|imperator)\b/i, Sabbat:/\b(?:bishop|archbishop|priscus|cardinal|regent)\b/i, Laibon:/\b(?:kholo|magaji)\b/i, Anarch:/\bbaron\b/i };
  function titleSect(title){ return Object.keys(TITLE_OF).find(x=>TITLE_OF[x].test(String(title||'')))||null; }   // the sect a title belongs to: a vampire of any other has no benefit of it [rulebook:6-vampire-sects]. An Independent's printed votes are tied to none [advanced:5.8.1]
  function oneOf(who, m, mine){                                                                  // is this minion one of 'Gangrel you control', 'Titled Brujah', 'Each of your minions', 'Sabbat vampires you control'? By what it is -- clan, sect, title, kind -- never by a word of its text; a group whose words are not among these has nobody in it. mine: the card that says so is its own Methuselah's
    let w=String(who||'').replace(/^(?:each|all|any|the) (?:of )?/i,'').trim(); if(/^your /i.test(w) || / you control$/.test(w)){ if(!mine) return false; w=w.replace(/^your | you control$/ig,''); }
    w=w.replace(/^other /i,''); if(/^ready /i.test(w)){ if(m.zone!=='ready') return false; w=w.slice(6); } const t=/^(non-)?titled /i.exec(w); if(t){ if(!!m.title===!!t[1]) return false; w=w.slice(t[0].length); }
    return w.split(/,? and |,? or |, /).some(x=>{ const c=/^(Camarilla|Sabbat|Anarch|Independent|Laibon)(?:s| vampires?)?$/i.exec(x); if(/^minions?$/i.test(x)) return true; if(/^vampires?$/i.test(x)) return !!m.vampire; if(/^(?:ally|allies)$/i.test(x)) return !m.vampire; if(c) return !!m.vampire && String(m.sect||'').toLowerCase()===c[1].toLowerCase();
      if(/^(?:primogen|princes?|justicars?|(?:arch)?bishops?|cardinals?|barons?|magaji|kholo|Inner Circle members?)$/i.test(x)) return new RegExp('\\b'+x.replace(/ members?$|s$/i,'')+'$','i').test(m.title||''); return (m.clans||[]).some(k=>k===x || k===x.replace(/ies$/,'y') || k===x.replace(/s(?= of |$)/,'')); });
  }
  /* A number a text gives for good: '+1 bleed.', 'The bearer gets +1 bleed and +1 strength.', 'This vampire gets +1 stealth, -1 bleed, and can ...'. gives() reads it sentence by sentence: [{ who: its subject ('' = nobody named: the card's own minion), n, what,
     per: 'life'|'counter' (for each one, over so many), lock: only while its own card is 'locked' / 'unlocked', set: it takes the place of the lower level's ('As above, but ... gets +2 bleed.'), pol: only in the referendum of a political action, ready: only while its own vampire is ready }].
     Whatever hangs on a condition -- 'when bleeding ...', 'during ...', 'against ...', 'in combat with ...', 'this round' -- is left out: the player knows when it counts. */
  const GN='(?:[+-]\\d+ (?:stealth|intercept|bleed|strength|hunt|votes?)|(?:an|one|two|three|\\d+) additional votes?)', GIVES=new RegExp('(?:^|\\b(?:gets?|has|have|gains?) )(?:an additional |\\d+ optional \\w+ each combat,? and )?('+GN+'(?:(?:, and |, | and )'+GN+')*)','g'),
    GEND=/^(?:\.?$| on each (?:action|of \w+ actions)\.?$| each combat\.?$| \((?:after|this does not|in addition)\b[^)]*\)\.?$|(?:, and| and|,) (?:gets?|has|have|gains?|cannot|can|may|does|do|is|are|inflicts?|treats|cards)\b|, and (?:this|the|they|he|she|it) | and [+-]\d+ (?:level|capacity)\b| and \d+ optional \w+ each combat\.?$)/,
    GPER=/^ for each (?:(life)|(?:\w+ )?counters?)(?: above (\d+))?(?: (?:it|he|she|they) ha(?:s|ve)| on (?:this card|him|her|it|them|[A-Z][\w'\u2019]*))\.?$/, GPOL=/^ during (?:(?:each|a|any) )?political actions?\.?$/,
    GIF=/\b(?:when(?:ever)?|while|if|during|once|each time|after|before|until|unless|locks?|burns?|can|may|to (?:get|give)|in (?:that |this )?combat|(?:this|that|first|next) (?:round|combat|action|turn|referendum|strike)|remainder|otherwise|on an? \d)\b/i, GNUM={ an:1, one:1, two:2, three:3 };
  function gives(text){
    const out=[]; String(text||'').split(/\n|(?<=\.)\s+/).forEach(s=>{
      s=s.replace(/^(?:\[[^\]]+\]\s*(?:or |and )?)+/,'').replace(/^[^.:+]{1,90}: (?=\S)/,x=>GIF.test(x) ? x : ''); const up=/^As (?:(?:\[[^\]]+\])+ )?above,? (but|and|with)(?: with)? /.exec(s), rd=/^While (?:he|she|it|they|[A-Z][^\s,.]*) (?:is|are) (ready|locked|unlocked), /.exec(s=up ? s.slice(up[0].length) : s); if(rd) s=s.slice(rd[0].length);
      const re=new RegExp(GIVES.source,'g'); let m; while((m=re.exec(s))){
        const head=s.slice(0, m.index), rest=s.slice(m.index+m[0].length), per=GPER.exec(rest), pol=GPOL.test(rest); if(GIF.test(head) || !(per || pol || GEND.test(rest))) continue;
        const who=m[0].charAt(0)==='+' || m[0].charAt(0)==='-' ? '' : (/^(.*?)(?= (?:gets?|has|have|gains?|also|is|are|cannot|treats?|unlocks)\b)/.exec(s)||['',''])[1];
        m[1].split(/, and |, | and /).forEach(x=>{ const y=/^([+-]?\w+) (?:additional )?(\w+)$/.exec(x), g={ who, n:/^[+-]?\d/.test(y[1]) ? +y[1] : GNUM[y[1]], what:/^vote/.test(y[2]) ? 'votes' : y[2] }; if(per){ g.per=per[1] ? 'life' : 'counter'; if(per[2]) g.over=+per[2]; } if(pol) g.pol=true; if(up && up[1]==='but' && !/additional/.test(m[0])) g.set=true; if(rd) g[rd[1]==='ready' ? 'ready' : 'lock']=rd[1]==='ready' || rd[1]; out.push(g); }); } }); const no=/\bdo(?:es)?(?: not|n['\u2019]t) suffer ([+-]\d+) (\w+) from\b/.exec(String(text||'')); return no ? out.filter(g=>g.n!==+no[1] || g.what!==no[2]) : out;
  }
  const each=(text, f)=>String(text||'').split(/\n|(?<=\.)\s+/).forEach(s=>f(s.replace(/^(?:\[[^\]]+\]\s*(?:or |and )?)+/,'')));
  function learns(text){                                                                         // the Disciplines a text gives for good: 'ani' (one level more), 'POT' (the superior level), 'FLIGHT' [rulebook:flight]; a power that is 'not a Discipline' is learned the same way, and two of its cards make it superior
    const out=[]; each(text, s=>{ const pw=/\bmay play cards that require [A-Z]\w+ \[([a-z]{3})\] \(not a Discipline\)/.exec(s); if(pw){ out.push(pw[1]); return; } const IF=/\b(?:until|remainder|cannot|considered|as if|if|while|when|can|may|could|once)\b/i, f=/(?:^|: |, |\b(?:gets?|gains?|has|have) )flight \[FLIGHT\](?![^,.]* (?:until|during|for|this)\b)/i.exec(s); if(f && !IF.test(s.slice(0, f.index))) out.push('FLIGHT'); if(IF.test(s)) return;
      let m; const one=/(?:\b(?:gets?|gains?|has|have|and)|,) (?:\+?1|one) levels? of ((?:[A-Z][A-Za-z]*(?: [A-Z][A-Za-z]*)* \[[a-z]{3}\](?:(?:, and |, | and )(?=[A-Z]))?)+)/g, sup=/\b(?:gets?|gains?|has|have) superior ((?:[A-Z][A-Za-z]*(?: [A-Z][A-Za-z]*)* \[[A-Z]{3}\](?:,? and superior |,? and |, )?)+)/g;
      [one, sup].forEach(re=>{ while((m=re.exec(s))) (m[1].match(/\[[A-Za-z]{3}\]/g)||[]).forEach(d=>out.push(d.slice(1,4))); }); }); return out;
  }
  function capacity(text){                                                                       // what a text does to the capacity of the vampire it is about for as long as it is there: [{ n, clan: only for a vampire of it }] [rulebook:blood-capacity]
    const out=[]; each(text, s=>{ const k=/^If the (?:prince|baron|archbishop) is ([A-Z][^,]*), /.exec(s), x=s.slice(k ? k[0].length : 0).replace(/^(?:[^.:+]{1,90}: )?While (?:[^,.]+ is controlled|merged), | while (?:he|she|it|they) (?:is|are) controlled/g,''); if(/\b(?:if|while|until|when|at the end|not reduced)\b/i.test(x)) return;
      const m=/(?:\bgets?|\band|,) ([+-]\d+) capacity\b|\bgains? (\d+) capacity\b|\bcapacity (?:is )?(increase|decrease|reduce)[sd] by (\d+)\b/i.exec(x); if(m) out.push(Object.assign({ n:m[1] ? +m[1] : m[2] ? +m[2] : (/^inc/i.test(m[3]) ? 1 : -1)*m[4] }, k ? { clan:k[1] } : {})); }); return out;
  }
  function barred(text){                                                                         // what a text keeps its minion from for as long as it is there: { act, hunt, vote } ('cannot act or block', 'cannot perform actions', 'cannot hunt as normal')
    const o={}; each(text, s=>{ if(/^[^;]*\b(?:if|unless|while|until|during)\b/i.test(s)) return; if(/\bcannot (?:act|perform actions|take actions)(?=[.,;]| or | and )/.test(s)) o.act=true; if(/\bcannot hunt(?: as normal)?(?=[.,;])/.test(s)) o.hunt=true; if(/\bcannot (?:[^.;]*? )?cast votes or ballots(?=[.,;])/.test(s)) o.vote=true; }); return o;
  }
  function forced(text){                                                                         // the action a text makes its minion take in each of its minion phases, beside the hunt: 'If you control a locked minion, Elen must bleed with +1 bleed as a \u24b9 action unless she must hunt.' -> { what:'bleed', n: what that bleed has more, when:'locked' (its controller has a locked minion) }, or null [rulebook:3-minion-phase]
    for(const s0 of sents(text)){ const m=/^If you control a locked minion, [^,.;]{1,40}? must bleed(?: with \+(\d+) bleed)?(?: as an? (?:\u24b9|\(D\)) action)?(?:,? \(?unless (?:he|she|they|it) must hunt\)?)?\.$/.exec(s0.replace(LABEL,'')); if(m) return { what:'bleed', n:+(m[1]||0), when:'locked' }; } return null;
  }
  function handSize(text){                                                                       // cards of hand size a text gives for as long as its card is in play [rulebook:drawing-cards] [advanced:6.8.1]: '+1 hand size.', 'While Nana is ready, your hand size is one card larger.', 'You get +1 hand size for each counter on this card.', 'While your predator controls more ready minions than you, you get +1 hand size.' -> [{ n, who: 'me' (its controller) | 'prey' | 'all', per:'counter', ready: only while its vampire is ready, fewer: only while its controller has fewer ready minions than their predator }]
    const out=[], N=x=>GNUM[x]||+x||0; String(text||'').split(/\n|(?<=\.)\s+/).forEach(s=>{
      s=s.replace(/^(?:\[[^\]]+\]\s*(?:or |and )?)+/,'').replace(/^[^.:+]{1,90}: (?=\S)/,x=>GIF.test(x) ? x : ''); const rd=/^(?:While|If) (?:he|she|it|they|this \w+|[A-Z][^\s,.]*) (?:is|are) ready, /.exec(s), few=/^While your predator controls more ready minions than you(?: do)?, /.exec(s); if(rd || few) s=s.slice((rd || few)[0].length);
      const a=/^(?:(you|each Methuselah|every Methuselah|your prey|the controller of this vampire) (?:gets? |has )(?:[^.]*? and )?)?([+-]\d+) hand size( for each (?:\w+ )?counter on (?:this card|him|her|it))?\.?$/i.exec(s), b=a ? null : /^(your|(?:each|every) Methuselah['\u2019]s|your prey['\u2019]s) hand size is (?:(one|two|\d+) cards? (larger|smaller)|(increased|reduced) by (one|two|\d+)(?: cards?)?)\.?$/i.exec(s); if(!a && !b) return;
      const w=String((a||b)[1]||''), g={ who:/^(?:each|every)/i.test(w) ? 'all' : /prey/i.test(w) ? 'prey' : 'me', n:a ? +a[2] : N(b[2]||b[5])*(/smaller|reduced/.test(b[3]||b[4]) ? -1 : 1) }; if(a && a[3]) g.per='counter'; if(rd) g.ready=true; if(few) g.fewer=true; if(g.n) out.push(g); }); return out;
  }
  function phaseActs(text){                                                                      // the phase actions (in the influence phase: transfers) a text gives its controller for as long as its card is there: 'If Sree is ready at the start of your discard phase, you get +1 discard phase action.', '+2 transfers.' -> [{ phase: 'master' | 'influence' | 'discard', n: that many more, or to: that many instead of the usual one (two such texts give no more than one of them), ready, free: only while its vampire is ready / unlocked, start: at the start of the phase, so one that comes later gives nothing in it [rulebook:4-influence-phase] }]. What is paid, locked or burned for is its player's
    const out=[]; sents(text).forEach(s0=>{ let s=s0.replace(LABEL,'').replace(/^(?:\[[^\]]+\]\s*(?:or |and )?)+/,'').replace(/^[^.:+]{1,90}: (?=\S)/, x=>GIF.test(x) ? x : ''), at='', o={};
      { const m=/^(?:If|While) (?:he|she|it|they|this \w+|[A-Z][^,.]*?) (?:is|are) (ready|unlocked)(?: (at the start of|during) your (master|influence|discard) phase)?, (?:and )?/.exec(s) || /^(?:At|During) ()(?:(the start of) )?your (master|influence|discard) phase, /.exec(s); if(m){ s=s.slice(m[0].length); at=m[3]||''; if(m[1]) o[m[1]==='ready' ? 'ready' : 'free']=true; if(/start/.test(m[2]||'')) o.start=true; } }
      const m=/^(?:[Yy]ou get )?(?:([+-]\d+)|(an?|one|two|three|\d+) additional) (?:(master|discard) phase actions?|(transfers?))(?: at (the start) of your \w+ phase)?(?=\.?$|,? and [+-]\d)/.exec(s), t=m ? null : /^[Yy]ou get (two|three|\d+) (master|discard) phase actions \(instead of one\)(?: each \w+ phase)?(?=\.?$|,? and [+-]\d)/.exec(s); if(!m && !t) return;
      o.phase=t ? t[2] : m[3]||'influence'; if(at && at!==o.phase) return; if(o.phase==='influence') o.start=true; if(t) o.to=GNUM[t[1]]||+t[1]; else { o.n=m[1] ? +m[1] : GNUM[m[2]]||+m[2]||1; if(m[5]) o.start=true; } out.push(o); }); return out;
  }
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
  function damage(inc, prevented, blood, agg, ally, soft){                                       // soft: what was prevented of 'non-aggravated damage' only. It never reaches the aggravated points [advanced:4.5.2]
    let P=Math.max(0,int(prevented)), G=Math.max(0,int(agg)), N=Math.max(0,int(inc)-Math.max(0,int(soft)));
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
  const LV=/^((?:\[(?!\d+ CONVICTION)[^\]]+\]\s*(?:(?:or|and)\s+)?)+):?\s*([\s\S]*)$/;           // a level's own line. '[1 CONVICTION]' is what an effect costs, not a level [rulebook:3-power]
  const UP=/^(?:\u24b9 |Only usable [^.]*\. |Maneuver and )?[Aa]s ((?:\[[^\]]+\])+ )?above\b/;   // the level a line builds on: the one before it ('As above'), or the one it names ('As [thn] above')
  const NUM={ a:1, an:1, one:1, two:2, three:3, four:4 };
  const CLASS=/^(?:ACTION|REACTION|ACTION MODIFIER|COMBAT|REFLEX)$/, OWN_D=/(?<!\bas an? (?:\+\d+ stealth )?)\u24b9 (?!action\b)/, EVERYBODY=/(?:^(?:\[[^\]]+\] ?)*|\. )Each (?:other Methuselah (?:locks|burns|discards|loses)|Methuselah reveals)\b/m;   // what an action does to everybody it is directed at everybody for, with a sign or without [advanced:3.1.5] [LSJ 20010925]
  function facts(body, prev){
    const t=String(body||''), f=prev ? Object.assign({}, prev) : {};
    const n=(re, k, x)=>{ const m=re.exec(x===undefined ? t : x); if(m) f[k]=+(m[1]||m[2]); };
    const now=t.replace(/\b(?:burn this card|can burn \d|next time)\b[^.]*/g,'').replace(/\+\d+ \w+(?=[^.]*\b(?:when bleeding|during their next|against the (?:burned|controller))\b)/g,'').replace(/\bIf [^.]*?, this (?:is an? |action is at )\+\d+ stealth\b/g,'').replace(/\bIf [^.]*? gets an additional \+\d+ \w+/g,'').replace(/\b[Tt]his action is at \+\d+ stealth if\b/g,''), own=t.replace(/(?:^|(?<=\. ))If\b[^.]*\./g,'');   // now: without what a later use gives ('This vampire can burn this card to get +1 stealth.'). own: without the sentences that hang on a condition
    n(/\+(\d+) stealth(?! (?:(?:political|hunt|equip|employ|retainer|recruit|ally|directed|undirected|\u24b9) )*action)/,'st',now);
    n(/(?<!\b(?:as|take) an? )\+(\d+) stealth (?:(?:political|hunt|equip|employ|retainer|recruit|ally|directed|undirected|\u24b9) )*action\b(?! if\b)/,'ast',own);         // the action's own stealth, not a modifier -- nor that of an action the card lets somebody take later ('Vampires can burn this card as a +1 stealth (D) action.')
    n(/\b[Tt]his action is at \+(\d+) stealth\b(?! if\b)|\b[Bb]leed\b[^.]*? at \+(\d+) stealth\b/,'ast',own); { const m=/^As [^.]*?above, with (an additional )?\+(\d+) stealth\b/.exec(t); if(m && (f.dir || f.ast!==undefined || (f.tag||[]).indexOf('ACTION')>=0)) f.ast=(m[1] ? f.ast|0 : 0)+ +m[2]; }   // ... said another way. Unless the card says so an action has none [rulebook:default-stealth-in-action-card-or-card-in-play]
    { const m=/[Tt]he action to (?:equip|employ|recruit)[^.]*? additional \+(\d+) stealth/.exec(t); if(m){ f.ast=1+ +m[1]; delete f.st; } }   // ...and on top of what such an action has by default
    n(/\+(\d+) intercept/,'ic',now);
    n(/\+(\d+) bleed/,'bl',now);
    n(/\+(\d+) votes?\b|\b[Gg]ains? (\d+) votes?\b(?! for each\b)/,'votes');
    if(/\+(?:X|\d*X\+\d+) (?:stealth|intercept|bleed|votes?)|\+\d+ (?:stealth|intercept|bleed|votes?) for (?:each|every)|, with an additional \+\d+|, otherwise \+\d+|\bby \d+ for each\b|\+\d+ stealth if\b|[Rr]educe [^.]*bleed[^.]* by \d*X/.test(t)) f.ask=true; n(/\+\d+ bleed if the target Methuselah has (\d+) or fewer pool\b/,'low');   // the amount depends on the table: the player says how much
    if(/\+\d+ bleed(?: \(limited\))?, or \+\d+ stealth and \+\d+ bleed\b|\+\d+ stealth and \+\d+ bleed(?: \(limited\))?, or \+\d+ bleed\b/.test(t)) f.stOpt=true;   // '+1 bleed, or +1 stealth and +1 bleed': the bleed may be taken alone, when no stealth is needed
    n(/[Rr]educe (?:a|the)[^.]*?bleed[^.]*? by (\d+)(?!X)/,'red'); { const m=/\b[Rr]educe (?:(the acting minion's stealth)|a bleed against you) to 0\b/.exec(t); if(m) f.zero=m[1] ? 'st' : 'bl'; }   // zero: all of it, whatever it is
    if(/[Cc]hange the target of the bleed/.test(t)) f.bounce=true;
    if(/\b[Tt]his (?:\w+ )?(?:vampire|minion|imbued) wakes\b/.test(t)) f.wake=true;                // not 'The chosen ally wakes.'
    if(OWN_D.test(t) || EVERYBODY.test(t)) f.dir=true;                                                                 // 'as a (D) action' is an action the card makes possible, not the one it is played for
    if(/(?:^|\. |\u24b9 )Bleed\b(?! actions?\b)/.test(t)) f.isBleed=true;                         // 'Bleed actions cost the attached minion ...' is no bleed
    if(/(?:^|\. )(?:\+\d+ stealth hunt action\b|(?:\u24b9 )?Hunt\b)/.test(t)) f.hunt=true; if(/(?:^|\. |\u24b9 )Hunt\b(?! from)|\bto hunt(?= with |\.)/.test(t)){ f.hunt=true; if(f.hb===undefined) f.hb=0; } n(/\bat \+(\d+) hunt\b/,'hb'); { const m=/^As [^.]*?above, with an additional \+(\d+) hunt\b/.exec(t); if(m) f.hb=(f.hb|0)+ +m[1]; }   // hb: it hunts as every vampire does, and gets so much more; a hunt without one gains what its text says ('to gain 3 blood')
    if(/(?:^|\. )(?:The acting vampire leaves torpor|Leave torpor)\b/.test(t)) f.leaves=true; if(/(?:^|\. )\+\d+ stealth political action\b/.test(t)) f.political=true; if(/(?:^|\. |\u24b9 )Diablerize\b/.test(t)) f.diablerie=true;   // the card is a hunt [advanced:3.7.2.2], calls a referendum, or commits diablerie
    { const m=/(?:^|\. |Strike: |Instead, )(?:[Tt]his (?:vampire|minion|Anarch) )?[Bb]urns? (\d+|X) blood to\b/.exec(t); if(m) f.burn=m[1]==='X' ? 'X' : +m[1]; }   // what this level costs beside the card's own price: 'Burn 1 blood to prevent all damage ...'
    if(/\bis blocked, there is no combat\b/.test(t)) f.noFight=true; n(/\bIf more than (\d+) pool is bled with this action, ignore the excess\b/,'most'); if(/\bMore than one Discipline can be used to play this card\b/.test(t)) f.multi=true;
    if(/Enter combat with/.test(t)) f.rush=true;
    if(/target (?:vampire|minion|ally)[^.]* is considered the acting minion/.test(t)) f.first=true;       // the target acts first in that combat: it maneuvers, strikes and presses first
    if(/\(limited\)/.test(t) || (f.bl && /limited/.test(t))) f.limited=true;
    if(/even if (?:stealth|intercept) is not yet needed/.test(t)) f.early=true;
    { const m=/[Pp]revent (?:up to )?(\d+|one|two|three|four)\b( non-aggravated)?/.exec(t), x=/[Pp]revent X\+(\d+) damage/.exec(t), a=/(?:^|\. |, and |(?:^|\. )Burn \d+ blood to )[Pp]revent all (aggravated )?damage\b(?! to a )/.exec(t);   // soft: normal damage only [advanced:4.5.2]. plusX: 'Prevent X+1 damage.' 99: all of it -- hard: of the aggravated damage. One without a number here ('Prevent half the damage') is the player's to set
      if(m){ f.prevent=NUM[m[1]]||+m[1]; if(m[2]) f.soft=true; else delete f.soft; } if(x){ f.prevent=+x[1]; f.plusX=true; } if(a){ f.prevent=99; if(a[1]) f.hard=true; } else if(f.prevent===undefined && /(?:^|\. )Prevent\b/.test(t)) f.ask=true; }
    t.split(/(?<=\.)\s+/).forEach(x=>{ if(!/^(?:Maneuver|Press)\b/.test(x)) return;                 // the card IS a maneuver or a press ('Maneuver or press.', 'Press, or maneuver with ...'). 'With 1 optional press' or 'cannot maneuver' is not
      const part=k=>{ const m=new RegExp('(?:^|\\bor (?:a )?)'+k+'\\b([^.]*)','i').exec(x); return m ? m[1].replace(/\bor (?:a )?(?:maneuver|press|strike)\b.*$/,'') : null; }, a=part('maneuver'), b=part('press');
      if(a!==null) f.man=/only usable to (?:get|go) to (close|long)/.test(a) ? RegExp.$1 : true; if(b!==null) f.press=/only usable to end combat/.test(b) ? 'end' : /only usable to continue/.test(b) ? 'continue' : true; });
    { const m=/(?:[Oo]nly usable |(?:^|\. )Play )(?:at close range |after range is determined and )?before (?:(range) is (?:determined|chosen)|(strikes) are chosen)|(?:^|\. )Before (range) is determined, put\b|(?:^|\. )Play after range is (determined)\./.exec(t); if(m) f.before=m[1]||m[2]||m[3]||'strikes'; }   // its moment: before the range, or before the strikes
    if(/^As (?:\[[^\]]+\] ?)*above, but usable (?:any time|when|after)\b/.test(t) && f.before) f.before=null; if(/\bNot usable (?:on |during |in )?(?:the )?first round\b/.test(t)) f.r2=true;     // '..., but usable any time during combat.' lifts it. r2: from the second round on
    if(/[Oo]nly usable (?:at close range )?at the end of a round\b/.test(t)) f.end='round'; else if(/[Oo]nly usable (?:[^.]*? )?combat (?:would end|is about to end)\b/.test(t)) f.end='combat'; if(/\bstart a new round\b/.test(t)) f.again=true;   // after the press step [rulebook:7-end-of-round-in-combat]
    { const m=/[Oo]nly usable at (close|long) range/.exec(t); if(m) f.rng=m[1]; } if(/[Oo]nly usable[^.]* first round/.test(t)) f.r1=true;
    const s=strike(t, f.strike); if(s) f.strike=s;
    { const m=/(?:[Oo]nly usable (?:if the action was |at the end of an? |after (?:resolution of )?an? )|(?:^|\. )Play after resolving an? )(successful|unsuccessful|blocked)\b/.exec(t), x=/[Oo]nly usable after resolution of (?:an action (blocked) by|a political action( whose referendum passed)?)/.exec(t); if(m) f.after=m[1]==='successful' ? 'success' : 'blocked'; else if(x) f.after=x[1] || (x[2] ? 'success' : 'any'); else if(/[Oo]nly usable after (?:the )?action resolution\b|(?:^|\. )Play after resolving an action\b/.test(t)) f.after='any'; }   // played when the action is over: whichever way it went, or only one of them
    if(/(?:^|\. )Unlock this (?:acting )?(?:vampire|minion|Anarch|anarch)(?:\.(?: |$)|, )|(?:^|\. )This (?:vampire|primogen|Gangrel) (?:unlocks|burns \d+ blood to unlock)(?=\.| and )|\band unlock this vampire before combat ends\b/.test(t)) f.unlock=true;
    if(/(?:^|\. )Lock this (?:(?:reacting|modifying|blocking|Black Hand) )?(?:vampire|minion|imbued|Baali|Anarch|Gangrel antitribu)\b(?! (?:before|after|or)\b)|\block this vampire(?:,| instead)/.test(t)) f.lock=true; if(/\bdo not lock this (?:\w+ )?(?:vampire|minion|imbued)\b(?! if\b)/.test(t)) delete f.lock;   // 'Lock this reacting vampire.' / 'As above, but do not lock this vampire.'
    { const L=fists(t, f.fist); if(L) f.fist=L; }
    { const m=/\b[Tt]his combat, the opposing minion takes (\d+)R? (?:environmental |unpreventable )*damage each round during normal strike resolution\b/.exec(t)||(f.each && /^As (?:\[[^\]]+\] ?)*above, but for (\d+)R? environmental damage\b/.exec(t)); if(m) f.each=+m[1]; }   // no strike: the opposing minion takes it in every round, dodge or not
    { const s=lent(t, f.lent); if(s) f.lent=s; }
    if(/\bafter blocks are declined\b/.test(t)) f.late=true;                                       // it is played when everybody has declined to block
    { const m=/(?:^|\. |, (?:but )?with |gets |\bto get |that turn, |round, )(an?|one|two|three|\d+|X) additional (?:ranged )?strikes?(?=[ :(.])|(?:^|\. )Additional strike\b/.exec(t); if(m && !/cannot use/.test(t.slice(0, m.index+m[0].length))) { if(m[1]==='X') f.extraX=true; else f.extra=m[1] ? NUM[m[1]]||+m[1] : 1; } }   // 'Additional strike (limited).' [rulebook:advanced-rules-additional-strikes]. extraX: as many as were paid for
    return f;
  }
  function fists(t, prev){                                                                       // what the card gives the hands of its own minion for the round or the combat: [{ till:'round'|'combat', set: a strength of N | str: +N strength | hit: +N damage with hand strikes, agg: they are aggravated }], or null [rulebook:hand-strike]. prev: what 'As above' builds on
    const L=(prev||[]).map(x=>Object.assign({}, x)), put=(k, v, w)=>{ const o=L.find(x=>x[k]!==undefined && (!w || x.till===w)) || (w && (L.push({ till:w }), L[L.length-1])); if(o) o[k]=v; };
    if(/^As (?:\[[^\]]+\] ?)*above, but for the remainder of (?:this |the )?combat\b/.test(t)) L.forEach(x=>{ x.till='combat'; });
    t.split(/(?<=\.)\s+/).forEach(x=>{ if(/\b(?:For each|additional strike|initial strike|lock this card|burn this card|in combat with)\b/i.test(x)) return; let m;
      const w=/\bthis round\b/i.test(x) ? 'round' : /\bthis (?:combat|action)\b|\bremainder of (?:the |this )?combat\b|\b(?:that|resulting) combat\b|\bend of (?:the action|combat)\b/i.test(x) ? 'combat' : null;   // a card played before the combat says 'this action'
      if((m=/^([^.]*?)(?:\ba strength of (\d)|\+(\d) strength)\b/.exec(x)) && !/\boppos|\bthe animal\b/.test(m[1])) put(m[2] ? 'set' : 'str', +(m[2]||m[3]), w); if((m=/\bhand strikes inflict \+(\d) damage(, aggravated)?/.exec(x))){ put('hit', +m[1], w); if(m[2]) put('agg', true, w); }
      if(/\bhand (?:strikes (?:is |are )?|damage is )aggravated\b/.test(x)) put('agg', true, w); });
    return L.length ? L : null;
  }
  function lent(t, prev){                                                                        // a strike the card lets its minion use for a while: 'This round, this vampire can strike, ranged: steal 1 blood or life.' -> { s: the strike, till:'round'|'combat', once: once a round, r1: in the first round only }, or null. prev: what 'As above, but for 2 blood' changes
    const m=/(?:(?:^|\. )(?:(This round|This combat|During the resulting combat), )?this (?:vampire|minion|blocking vampire|Anarch) |, and (?:(once each round this combat), )?this (?:blocking )?(?:vampire|minion) |\b(?:blocks|is blocked), (?:they|this (?:vampire|minion|Anarch)) )can strike(, ranged)?: ([^.;]*)/.exec(t); if(!m) { const x=prev && /^As (?:\[[^\]]+\] ?)*above, but for (\d+) blood\b/.exec(t); return x ? Object.assign({}, prev, { s:Object.assign({}, prev.s, { steal:+x[1] }) }) : null; }
    const s=strike('Strike'+(m[3]||'')+': '+m[4].replace(/ (?:once each round this combat|during the (?:first round of the )?resulting combat).*$/,'')); if(!s || s.other) return null; const o={ s, till:m[1]==='This round' ? 'round' : 'combat' }; if(m[2] || /\bonce each round\b/.test(m[4])) o.once=true; if(/\bfirst round of the resulting combat\b/.test(m[4])) o.r1=true; return o;
  }
  function claws(text){ return /(?:^|: |\. |\n)Damage from [^.]*? hand strikes is aggravated\.(?=\s|$)/.test(String(text||'')); }   // always: 'Damage from Nana's hand strikes is aggravated.', on the minion or on a card it bears
  function arms(text, weapon){                                                                   // the strikes a card in play makes possible for the minion it is on (or is): a weapon's own, and 'This ally can strike: 1R damage.' Each may have limits: rng, r2 (not in the first round), once ('combat' | 'round')
    const L=[], T=String(text||''), lim=(s, x)=>{ let m; if((m=/\bonly (?:usable )?at (close|long) range\b|\bif the range is (close|long)\b/i.exec(x))) s.rng=m[1]||m[2]; if(/\bafter the first\b/.test(x)) s.r2=true; if((m=/(?:\bonly usable|\bto strike only|^) ?once (?:each|per) (combat|round)\b/i.exec(x))) s.once=m[1]; return s; };
    if(weapon){ const s=strike(T); if(s) L.push(T.split(/\n|(?<=\.)\s+/).filter(x=>/\bonly\b/i.test(x)).reduce((o,x)=>/^Once\b/.test(x) ? o : lim(o, x), s)); }
    T.split(/\n|(?<=\.)\s+/).forEach(x=>{ const m=/^((?!\[MERGED\]|An opposing\b).*?)\b(?:can|may) strike(, ranged)?(?::| for) ([^.;]*)/.exec(x); if(!m || /\bIf\b/.test(m[1]) || /\bin combat with\b|\bresulting combat\b|\bthat combat\b/.test(x)) return;   // a condition is the table's to see
      const s=strike('Strike'+(m[2]||'')+': '+m[3]); if(s) L.push(lim(s, m[1].replace(/^[^:]*: |^.*?\babove, and /,''))); });
    return L;
  }
  function strike(t, base){                                                                      // a printed strike: { n, base:'strength'|null, ranged, agg, dodge, ends, steal, hand, man: its own optional maneuver (true, or the range it goes to), other: it does no damage, ask: the player gives the number, max: no more than this, far: the damage at long range }. base: the strike that 'As above, but at +2 damage.' goes on from
    const T=String(t||''), m=/(?:Strike|(?:^|[.\n] ?)Ranged strike|\b(?:or|but|blood to) strike)(, ranged)?: ([^.]*)(?:\. ([^.]*))?/.exec(T), w=m ? null : /(?:^|\. |\n)(?:It does )?((?:Strength(?:\+\d+)?|\d+R?) (?:aggravated )?damage|End combat) (?:each strike|as a strike)\b([^.]*)/.exec(T);   // 'Strength+1 damage each strike.' is how the older weapons print it
    const mv=/\bwith (?:an|1|two) optional maneuvers?\b(?:(?: each combat)?, only usable to (?:get|go) to (close|long))?/.exec(m ? m[2] : w ? w[2] : T), more=/\b[Tt]his (?:hand )?strike is at \+(\d+) damage\b/.exec(T), put=(o, k, v)=>{ o[k]=v; return o; }; let s=null;
    if(m || w){
      const b=m ? (/^ranged$/.test(m[2]) ? 'ranged '+(m[3]||'') : m[2]) : w[1].replace(/^Strength/,'strength').replace(/^End combat/,'combat ends'), r=!!(m && (m[1] || /Ranged strike/.test(m[0]))) || /^ranged\b/.test(b) || /\d+R\b/.test(b) || /ranged damage/.test(b); let x;
      if(/^dodge/.test(b)) s={ dodge:true };
      else if(/^combat ends|\bto end combat$/.test(b)) s={ ends:true };
      else if((x=/[Ss]teal (\d+) blood/.exec(b))) s={ steal:+x[1], ranged:r };
      else if((x=/^(?:hand strike|hand or use)[^+]*\+(\d+) damage/.exec(b)) || (x=/^use a melee weapon strike at \+(\d+)/.exec(b))) s={ base:'strength', n:+x[1], hand:/^hand/.test(b), agg:/aggravated/.test(b) };
      else if(/^hand (?:strike|or use)\b/.test(b)) s=/\bDamage from this strike is reduced to zero\b/.test(T) ? { n:0, other:true, ranged:false } : { base:'strength', n:0, hand:true, agg:/aggravated/.test(b) };
      else if((x=/^strength(?:\+(\d+))? /.exec(b))) s={ base:'strength', n:+(x[1]||0), ranged:r, agg:/aggravated/.test(b) };
      else if((x=/^(\d+) (aggravated )?damage if at close range or (\d+)R? (?:aggravated )?damage if at long range/.exec(b))) s={ n:+x[1], ranged:false, agg:!!x[2], far:+x[3] };
      else if((x=/^(?:ranged\W+)?(\d+)R? (?:unpreventable )?(aggravated )?damage/.exec(b))) s={ n:+x[1], ranged:r, agg:!!x[2] };
      else if(/^(?:ranged\W+)?X\S* (?:ranged )?damage\b/.test(b)) s={ n:0, ask:true, ranged:r };
      else s={ n:0, other:true, ranged:r };                                                       // 'Strike: burn equipment.', 'Strike: send the opposing vampire to torpor.'
      if((x=/\bIf more than (\d+) damage is inflicted with this strike, ignore the excess\b/.exec(T))) s.max=+x[1];
    } else if(base){                                                                             // the same strike, with what this line changes of it. The lower level's strike is left as it is
      const x=/\b(?:but|and|with) (?:[^.]*?\bis )?(?:at )?\+(\d+)R? damage\b/.exec(T), y=/\bfor strength\+(\d+)\b/.exec(T), z=/\bfor (\d+)(R?)\b(?: \+ X)?(?: ranged)?(?: unpreventable)?(?: aggravated)? damage\b/.exec(T), o=base.other && /\bwith (\d+) damage\b|\bthis strike inflicts (\d+) damage\b|\balso takes (one|\d+) damage\b/.exec(T);
      s=Object.assign({}, base); if(x && (base.base || base.ask)) s.n=+x[1]; else if(y && base.base) s.n=+y[1]; else if(z && !base.base){ s.n=+z[1]; if(z[2]) s.ranged=true; } else if(o){ s.n=NUM[o[3]]||+(o[1]||o[2]||o[3]); delete s.other; } if(/\bthe damage is aggravated\b/.test(T)) s.agg=true;
    }
    if(!s) return null; if(more && s.base) s.n=(m ? s.n : 0)+ +more[1]; return mv ? put(s, 'man', mv[1]||true) : s;
  }
  const HAND=['dir','ast','before','rng','r1','r2','end','after','late','isBleed','bl','rush','first','hunt','hb','leaves','political','diablerie','noFight','most','multi'];   // what a line above the levels says for every one of them that does not say it for itself
  function modes(text, types){                                                                   // types: the card's own, where the caller knows them. i: the level's place among the level lines, since one level may be printed twice
    if(types && types.indexOf('Power')>=0) return [{ at:[], ast:1 }];                             // an imbued gets a power as a +1 stealth action, like equipment; its lines are what it does once it is there [rulebook:3-power]
    const out=[], pre=[], of=[]; let prev=null, p=null;
    String(text||'').split('\n').forEach(line=>{
      const m=LV.exec(line.trim());
      if(!m){ if(line.trim()){ if(out.length) return; pre.push(line.trim()); } return; }
      const tags=(m[1].match(/\[([^\]]+)\]/g)||[]).map(x=>x.slice(1,-1)), cls=tags.filter(x=>CLASS.test(x)), at=tags.filter(x=>!CLASS.test(x)); if(!p) p=facts(pre.join(' '), null);
      const u=UP.exec(m[2]), ref=u && u[1] ? u[1].trim() : '', up=!u ? null : ref ? out.slice().reverse().find(o=>!o.reflex && '['+o.at.join('][')+']'===ref)||prev : prev;   // 'As above' = the level before; 'As [thn] above' names it
      const f=tags.indexOf('REFLEX')>=0 ? { reflex:true } : facts(m[2], up||(p.strike ? { strike:p.strike } : null)); if(!f.reflex) HAND.forEach(k=>{ if(p[k]!==undefined && f[k]===undefined) f[k]=p[k]; }); f.at=at; f.i=out.length; delete f.tag; if(cls.length) f.tag=cls; f.any=/\]\s*or\s*\[/.test(m[1]);   // '[aus] or [cel]': any one of them will do. [REFLEX]: the card cancels another one as that is played, and does nothing of what its level says [rulebook:advanced-rules-reflex-cards]
      const w=PART.find(x=>x[1].test(m[2])); of.push(f.reflex ? null : (up && of[up.i])||(w ? w[0] : null)); out.push(f); if(!f.reflex) prev=f;
    });
    if(!out.length){ const f=facts(pre.join(' '), null); f.at=[]; return [f]; }
    if(/Do not replace/.test(pre.join(' '))) out.forEach(f=>{ f.keep=true; });
    if(!out.some(f=>f.tag) && of.some((x,i)=>x && of.some((y,j)=>y && y!==x && j>i))) out.forEach((f,i)=>{ if(of[i]) f.part=of[i]; });   // a card of two types without marks: a level says by its own words which of them it is played as [advanced:1.3.2]
    return out;
  }
  const PART=[ ['action', /^(?:\+\d+ stealth action\b|\u24b9)/], ['combat', /(?:^|\. )Strike(?:, ranged)?:|^(?:Maneuver|Press|Prevent|Additional strike)\b|\bbefore range is\b|\bthis combat\b|\bremainder of combat\b/], ['modifier', /^\+\d+ (?:stealth|bleed)\b|\bcannot be blocked\b/], ['reaction', /^\+\d+ intercept\b|\bCancel an action card\b/] ];   // the part a level belongs to, by its words
  function canUse(mode, disciplines){                                                            // may a minion with these printed Disciplines ('dom', 'DOM', ...) use this mode? [rulebook:disciplines]: superior includes inferior
    const have={}; (disciplines||[]).forEach(d=>{ d=String(d); have[d]=1; have[d.toLowerCase()]=1; });
    const at=(mode && mode.at) || []; if(!at.length) return true;
    return mode.any ? at.some(d=>have[d]) : at.every(d=>have[d]);
  }
  function sents(text){ return String(text||'').split(/\n|(?<=\.)(?<!\b(?:Dr|St|Mr|Mrs)\.)\s+/).map(s=>s.trim()).filter(Boolean); }   // the sentences of a text. 'Dr. Jest' is a name, not the end of one
  const LABEL=/^(?:Advanced,? )?(?:\[MERGED\] ?)?(?:(?:Camarilla|Sabbat|Anarch|Independent|Laibon|Black Hand|Red List|Chicago Circle)\b[^.:;]{0,60}|\d votes? \(titled\)): (?=[A-Z\u00c0-\u00de])/;   // what a vampire is, before what it does: 'Camarilla Prince of X: ', '2 votes (titled): '
  function infernal(text){ return sents(text).some(s=>/^Infernal\.$|^This \w+ (?:[^.]* )?is infernal\b/.test(s)); }   // [rulebook:infernal]: an infernal minion does not unlock as normal; in its controller's unlock phase they may burn 1 pool to unlock it
  function staysLocked(text, m, by){                                                             // 'does not unlock as normal', printed on a card and true every unlock phase (a one-time 'during its next unlock phase' is the table's to remember). by: 'own' the locked card's own text, where 'This card' means itself; 'on' the text of a card that lies on the locked minion; nothing: the minion's text. m: { blood, zone, given (the card on it came from somebody else's minion) }
    return (by!=='own' && infernal(text)) || sents(text).some(x=>{
      if(!/(?:\bnot|n['\u2019]t) unlock (?:as normal|during the unlock phase)\b|\binstead of unlocking\b/.test(x) || /\bnext\b|\bless than\b|\bMinistries\b|\blocked Toreador\b|\bopposing\b|\bacting\b|\b(?:can|may)\b/.test(x)) return false;
      if((by==='own')!==/^This (?:card|location|equipment) do(?:es)?(?: not|n['\u2019]t)\b/.test(x)) return false;   // 'This card doesn't unlock as normal.': the card, not the minion it lies on
      if(/blood total is odd/.test(x)) return !!(m && (int(m.blood)%2));
      if(/\bremains in torpor\b/.test(x)) return !!(m && m.zone==='torpor' && m.given); if(/^The Shackled\b/.test(x)) return !!(m && m.given);   // the one it was put on, not the minion that bears it as equipment
      return !/\bIf\b/.test(x); });
  }
  function stuns(text, at){ return said(text, at).some(s=>/(?:^|\. |\u24b9 )Stun an? [^.]*\b(?:vampire|minion|ally)\b/.test(s)); }   // 'Stun an unlocked vampire.': the one the action is at locks and gets a stun counter [advanced:5.2.2]
  function keepsLocked(text){                                                                    // a card in play that keeps many locked: 'Vampires with a capacity less than 4 do not unlock as normal during the unlock phase.', 'Ministries do not unlock as normal.' -> whom, for want(); or null
    const m=sents(text).map(s=>/^([A-Z][a-z]+?)(ies|s)( with [^,.]*?)? do not unlock as normal\b/.exec(s)).find(Boolean); return m ? 'a '+(m[1]+(m[2]==='ies' ? 'y' : '')).replace(/^(?:Vampire|Minion|Ally)$/, x=>x.toLowerCase())+(m[3]||'') : null;
  }
  /* what a card in play says of a phase, sentence by sentence: [{ txt, who, you, to, next, came, later }].
     who: whose phase it speaks of -- 'me' (the card's controller), 'host' (the controller of the minion it lies on), 'all', 'others', 'prey', 'pred', 'sides' (prey and predator).
     you: its controller does it; to: it asks something of the Methuselah whose phase it is; next: only the first such phase after it came into play; came: only the turn it came into play; later: not that turn.
     o: { m: the minion the card is or lies on: { zone, locked, life }, own: the text is that minion's own, merged } */
  const HOWTO=/^(?:Only usable|Usable|Not usable|Play\b|Do not replace|Put this card (?:on|in)\b)|\bdoes not replace\b|(?:(?<!choose )\bnot|n['\u2019]t) (?:to )?unlock\b|\bnor [^.]* unlock as normal\b|\bis burned from play\b|^If [^,.]* is burned,/;   // how it is played, and what others look after: the replacement (replaceWhen), what stays locked (staysLocked)
  const CAME=/\b(?:[Ww]hen|[Aa]s|[Aa]fter) (?!an? )(?:[^,.]{1,60}? )?(?:is |are )?(?:moved to the ready region|enters play)\b|^If (?:the|this|that) action (?:to (?:equip|employ|recruit)[^,]*)?is successful\b/;
  const WHOSE=[[/\byour prey['\u2019]s $/,'prey'],[/\byour predator['\u2019]s $/,'pred'],[/\byour $|\bthis location['\u2019]s controller['\u2019]s $|\bthis acting \w+['\u2019]s $/,'me'],[/\b(?:each|any|every) other Methuselah['\u2019]s $|\b(?:another|that) Methuselah['\u2019]s $/,'others'],[/\b(?:each|any|every) Methuselah['\u2019]s $|\bany $/,'all'],[/\b(?:his or her|their|its) controller['\u2019]s $|\b(?:his or her|his|her|their|its) $/,'his'],[/['\u2019]s $/,'host'],[/\b(?:each|every|any|an?|the|this) $/,'one']];
  function whom(k, s){                                                                           // 'during their unlock phase', 'use a master phase action': whose, by the subject of the sentence
    if(/^The controller of this card\b/.test(s)) return 'me'; if(/^Each of your (?:predator|prey)\b|\byour (?:predator or prey|prey or predator) uses\b/.test(s)) return 'sides';
    if(/\b(?:each|every|any|all) other Methuselahs?\b|\bother Methuselahs\b|\b(?:another|that) Methuselah\b|\bhigh bidder\b/i.test(s)) return 'others'; if(/\b(?:each|every|any|all|a|each chosen) Methuselahs?\b|\bMethuselahs (?:can|may|must|burn)\b/i.test(s)) return 'all';
    if((k==='his' ? /\byour prey\b/i : /^your prey\b/i).test(s)) return 'prey'; if((k==='his' ? /\byour predator\b/i : /^your predator\b/i).test(s)) return 'pred'; if(/^An? \w+ suffering\b|\b(?:this|that|the) (?:vampire|minion|ally)['\u2019]s controller\b/i.test(s)) return 'host';
    return k==='his' ? (/^(?:Each|Every|Any|All|An?) /.test(s) ? 'all' : 'host') : /\bany (?:ready )?vampire can\b/.test(s) ? 'all' : 'me';
  }
  function applies(s, m){                                                                        // is what a sentence asks of the minion itself so? 'if X is ready', 'is in torpor', 'is unlocked during your discard phase', 'has fewer than 3 life'
    let x; if(!m) return true; if(/\b(?:[Ii]f|[Ww]hile) [^,.]{0,60}?\bis ready\b/.test(s) && m.zone!=='ready') return false; if(/\b[Ii]f [^,.]{0,60}?\bis in torpor\b|\bto move from torpor\b/.test(s) && m.zone!=='torpor') return false;
    if((x=/\b[Ii]f [^,.]{0,60}?\bis (un)?locked\b(?! at the (?:start|beginning) of your turn)/.exec(s)) && !!m.locked===!!x[1]) return false;
    x=/\bhas (?:(?:less|fewer) than (\d+)|(\d+) or (?:less|fewer)|only (\d+)) life\b/.exec(s); return !(x && m.life!=null && m.life>(x[1] ? x[1]-1 : +(x[2]||x[3])));
  }
  function phaseLines(text, phase, o){
    const out=[], q=o||{}, up=t=>t.charAt(0).toUpperCase()+t.slice(1); if(!/ phases?\b|\bturn\b|\byour unlock\b|\binstead of unlocking\b/.test(String(text||''))) return out;
    sents(text).forEach(s0=>{
      if(/^\[MERGED\]/.test(s0) && !q.merged) return; const but=/^(?:\[[^\]]+\]\s*)*As (?:(?:\[[^\]]+\])+ )?above, but /.test(s0), s=up(s0.replace(LABEL,'').replace(/^\[MERGED\] /,'').replace(/^(?:\[[^\]]+\]\s*(?:or\s+)?)+/,'').replace(/^As (?:(?:\[[^\]]+\])+ )?above, (?:but|and) /,'')), turn=/\b(?:unlock|master|minion|influence|discard) phase/.test(s), grp=/^(?:(?:Any|Each|Every) |Burn this card at the end of th)/.test(s); if(HOWTO.test(s)) return;
      const x=s.replace(/\b(?:[Uu]ntil|before) [^,.;]*?\b(?:unlock|master|minion|influence|discard) phases?\b/g,'').replace(/\b(?:start|beginning) of your turn\b/g, turn ? '' : 'your unlock phase').replace(/^During your unlock,/,'During your unlock phase,').replace(/\bexcept (?:in |during )?the \w+ phase\b/,'').replace(/\binstead of unlocking\b(?![^.]*\bunlock phase)/,'during their unlock phase').replace(/(\btransfers?) this turn\b/,'$1 in your influence phase').replace(/(?<!until )\bat the end of (?:the|this|your(?: next)?) turn\b/g, grp ? "each Methuselah's discard phase" : 'your discard phase');   // the turn begins with the unlock phase and ends with the discard phase [rulebook:4-detailed-turn-sequence]
      const re=/((?:[\w\u2019'-]+ ){1,5})(unlock|master|minion|influence|discard) phases?\b/g; let m, i=0, hit=null;
      while(!hit && (m=re.exec(x))){ let next=false; const pre=m[1].replace(/\b(the )?(next|own) $/, (_,t,w)=>{ next=w==='next' && !t; return t||''; }), w=WHOSE.find(y=>y[0].test(pre)); if(!w || (next && i++)) continue; i++;
        const late=/\b[Aa]fter (?:the end of )?(?:your|the|this|each Methuselah['\u2019]s) $/.test(x.slice(0, m.index)+pre), ph=late && m[2]==='minion' ? 'influence' : m[2]; if(ph===phase) hit={ txt:s, who:/^(?:his|one)$/.test(w[1]) ? whom(w[1], s) : w[1], next }; }                                                              // 'After the end of your minion phase': when the next one begins
      if(but && turn && /\bburn this card\b/i.test(s)) for(let j=out.length-1;j>=0;j--) if(/\bburn this card\b/i.test(out[j].txt)) out.splice(j,1);
      if(but && (m=/^Without the option to (\w+)\b/.exec(s))){ const no=new RegExp('\\bcan '+m[1]+'\\b'); for(let j=out.length-1;j>=0;j--) if(no.test(out[j].txt)) out.splice(j,1); return; }
      if(!hit){ if(but && !turn && out.length && /\b(?:gain|move|burn|unlock)\b/.test(s)) out[out.length-1].txt+=' '+s0.replace(/^(?:\[[^\]]+\]\s*)+(?=As )/,''); return; }                                                                                          // 'As above, but this vampire can gain 2 blood.': the level changes the sentence before it
      if(but && /^During (?:any|each) \w+ phase\.$/.test(s)){ const y=out[out.length-1]; if(y){ y.who='all'; y.txt+=' '+s0.replace(/^(?:\[[^\]]+\]\s*)+(?=As )/,''); } return; }   // 'As above, but during any unlock phase.'
      if((hit.next && q.own) || !applies(s, q.m)) return;
      hit.you=/\byou (?:can|may|must|get|gain|choose|burn|cannot)\b/i.test(s); hit.to=/\b(?:that|each|every|any|a|other|another|chosen)(?: other)? Methuselahs?\b(?!['\u2019]s)|^Methuselahs\b|\bhigh bidder\b|\b(?:he or she|they)\b|^(?:Each|Every|Any|All|An?) |\bany ready vampire\b/i.test(s) || (/^(?:prey|sides)$/.test(hit.who) && /\byour prey\b(?!['\u2019]s)/i.test(s)) || (/^(?:pred|sides)$/.test(hit.who) && /\byour predator\b(?!['\u2019]s)/i.test(s));
      hit.came=CAME.test(s); hit.later=/\byour next turn\b/.test(s); out.push(hit); });
    return out;
  }
  function phaseText(text, phase){ return phaseLines(text, phase).map(x=>x.txt).join(' ')||null; }   // all of it in one string, or null
  function noReplace(text){                                                                      // 'Do not replace until ...' -- null, or the moment it is replaced [rulebook:drawing-cards]
    const m=/(?<!")Do not replace (until |as long as )?([^."]*)/.exec(String(text||'')); return m ? (m[1]||'')+m[2].trim() : null;
  }

  /* ---------- 10. Playing a card ----------
     Who plays it, at which levels, what it costs and who pays, whom it is played on, where it ends up and when it is replaced: all of it
     from what is printed (KRCG's types, cost, requirement icons and the regular text). It says what the rules expect; the table decides.
     A card is { name, types, text, disciplines, any (any one of them will do), clans, path, pool, blood, conv }.
     A minion is { name, vampire, imbued, zone, locked, fresh, blood (or life), cap, title, sect, clans, path, disc, as (the Disciplines an
     ally plays 'as a vampire'), text (its own, and what is on it), acting (it is its own action: from torpor it may still play modifiers
     on it [rulebook:torpor]) }. */
  const MEANS=['Action','Political Action','Equipment','Retainer','Ally','Power'];                 // the types an action card can have [rulebook:action-cards]
  const DISC={ abo:'Abombwe', ani:'Animalism', aus:'Auspex', cel:'Celerity', chi:'Chimerstry', dai:'Daimoinon', dem:'Dementation', dom:'Dominate', for:'Fortitude', mel:'Melpominee', myt:'Mytherceria', nec:'Necromancy', obe:'Obeah', obf:'Obfuscate', obl:'Oblivion', obt:'Obtenebration', pot:'Potence', pre:'Presence', pro:'Protean', qui:'Quietus', san:'Sanguinus', ser:'Serpentis', spi:'Spiritus', str:'Striga', mal:'Maleficia', tem:'Temporis', tha:'Blood Sorcery', thn:'Thanatosis', val:'Valeren', vic:'Vicissitude', vis:'Visceratika', flight:'flight', def:'Defense', inn:'Innocence', jud:'Judgment', mar:'Martyrdom', red:'Redemption', ven:'Vengeance', viz:'Vision' };
  const TAG={ action:'ACTION', modifier:'ACTION MODIFIER', reaction:'REACTION', combat:'COMBAT' };
  function part(types, now){                                                                     // the part a card plays at this moment. now: { act: whose action is under way ('mine', 'theirs', 'after' = mine, just resolved, or null), fight: a minion of mine is in combat, turn: it is my turn }
    const T=types||[], n=now||{}, has=t=>T.indexOf(t)>=0;
    if(has('Master')) return 'master'; if(has('Event')) return 'event'; if(has('Conviction')) return 'conviction';
    const act=MEANS.some(has); if(!act && !has('Action Modifier') && !has('Reaction') && !has('Combat')) return null;
    if(n.fight && has('Combat')) return 'combat';
    if((n.act==='mine' || (n.act==='after' && !act)) && has('Action Modifier')) return 'modifier';
    if(n.act==='theirs' && has('Reaction')) return 'reaction';
    if(act) return 'action';
    return n.turn ? (has('Action Modifier') ? 'modifier' : has('Combat') ? 'combat' : 'reaction') : (has('Reaction') ? 'reaction' : has('Combat') ? 'combat' : 'modifier');
  }
  function byMinion(p){ return p==='action' || p==='modifier' || p==='reaction' || p==='combat'; }   // [rulebook:minion-cards] a minion plays these; [rulebook:master-cards] [rulebook:advanced-rules-event-card] [rulebook:2-conviction] the Methuselah plays a master, an event and a conviction
  function said(text, at, own){                                                                  // what a card says when it is played at this level (at: the level's Disciplines, or the whole mode): the lines for every level, and its own, with the ones it builds on ('As above', 'As [thn] above'). own: only the level's own line. No level given: all of it. Several levels as one (join): the line of each
    const mode=at && !Array.isArray(at) ? at : null, key=((mode ? mode.at : at)||[]).join(']['), pre=[], L=[]; String(text||'').split('\n').forEach(l=>{ const m=LV.exec(l.trim()); if(!m){ if(!L.length && l.trim()) pre.push(l.trim()); return; } const at1=(m[1].match(/\[([^\]]+)\]/g)||[]).map(x=>x.slice(1,-1)).filter(x=>!CLASS.test(x)); L.push({ at:at1, k:at1.join(']['), body:m[2] }); });
    if(!L.length) return own && key ? [] : pre; if(mode && mode.of) return (own ? [] : pre).concat(mode.of.map(k=>L[k] && L[k].body).filter(Boolean)); let i=mode && L[mode.i] && L[mode.i].k===key ? mode.i : key ? L.findIndex(x=>x.k===key) : -1; if(i<0 && key) i=L.findIndex(x=>x.at.indexOf(key)>=0); if(i<0) return pre.concat(own ? [] : L.map(x=>x.body)); if(own) return [L[i].body];
    const out=[]; for(let g=0; i>=0 && g<6; g++){ const b=L[i].body, r=/(?:^|\. |^:\s*|\u24b9 )As ((?:\[[^\]]+\])+) above/.exec(b); out.unshift(b); i=r ? L.findIndex(x=>'['+x.k+']'===r[1]) : /(?:^|\. |^:\s*|\u24b9 )As above/.test(b) ? i-1 : -1; }
    return pre.concat(out);
  }
  function usable(text, p, types){ return modes(text, types).filter(m=>m.reflex || ((!m.tag || !TAG[p] || m.tag.indexOf(TAG[p])>=0) && (!m.part || !TAG[p] || m.part===p))); }   // the modes of a card with more than one type that belong to the part it plays now ('[myt] [REACTION] +1 intercept.'). A reflex belongs to every part

  /* the minion that may play it ------------------------------------------------- */
  function players(text, p, at){                                                                 // printed exceptions to the usual player: { other: 'only'|true, locked: 'only'|true, open: must be unlocked, torpor: 'only'|true, out: 'only'|true (not in the combat), blocker, hunt }. A combat card for one who stands outside is played from torpor too, unless it says 'ready' [advanced:5.3.2] [LSJ 20020416]. With a level: what that level says and the lines for all of them; each effect asks only for its own [LSJ 20011204-3]
    const o={}, J=said(text, at).join(' '); J.split(/(?<=\.)\s+/).forEach(s=>{ if(/\bas another one (?:you control )?in combat\b|\bcombat involving another [^.]*? you control\b/.test(s)) o.out='only'; if(/\bas another one who has just been blocked\b|\bwhen a non-Seraph [^.]* is acting\b/.test(s)) o.other='only'; if(/\bRequires an? ready unlocked\b/.test(s) || /(?:^|\. )Lock this (?!reacting\b)[\w ]*? (?:to|and) /.test(s+' ') && p==='modifier') o.open=true; const m=/(Only |only |Not |not )?usable (?:during [^.;]*? )?by (?:a|an|any) ([^.;]*)/i.exec(s); if(!m || /^not/i.test(m[1]||'')) return; const v=/^only/i.test(m[1]||'') ? 'only' : true, w=m[2];
      if(/\bother than (?:the|a|this) acting\b|\bnon-acting\b/.test(w)) o.other=v; else if(/\bacting or not\b/.test(w)) o.other=true; if(/\bunlocked\b/.test(w)) o.open=true; else if(/\blocked\b/.test(w)) o.locked=v; if(/\bin torpor\b/.test(w)) o.torpor=v; if(/\bnot involved in\b/.test(w)){ o.out=v; if(p==='combat' && /\bvampire\b/.test(w) && !/\bready\b/.test(w)) o.torpor=o.torpor||true; } if(/\bwho has blocked\b|\bblocking (?:vampire|minion)\b/.test(w)) o.blocker=v; });
    if(p==='reaction' && /\bwakes\b/.test(J)) o.locked=o.locked||true;                            // 'This vampire wakes': it is for a locked one
    if(p==='action' && /\bhunt action\b|(?:^|\. |\u24b9 )Hunt\b|\bto hunt(?= with |\.)/.test(J)) o.hunt=true;            // the card is the hunt itself [advanced:3.7.2.2]
    return o;
  }
  /* what a minion is, beyond its printed Disciplines. A trait stands as a word of its own in its text ('Sabbat. Black Hand:', 'Tremere slave.') or is given by a card on it ('This Sabbat vampire is Black Hand.'); a text that only speaks of others does not give it */
  const TRAITS='Black Hand|Red List|Seraph|Inquisitor|infernal|slave|sterile|scarce', BREEDS='mortal|ghoul|mage|werewolf|wraith|zombie|animal|changeling|demon|mummy|dhampir|imbued|monster';
  function isA(w, m){
    const t=String(m.text||''), k=String(w).toLowerCase(); if(new RegExp('^(?:'+TRAITS+')$','i').test(w)) return new RegExp('(?:^|[.:]\\s+|\\n)(?:[A-Z][\\w]+ (?:antitribu )?){0,4}'+w+'(?: Seraph)?\\s*(?:[.:]|$)','im').test(t.replace(/^(?:Advanced,? |\[MERGED\] ?)/gm,'')) || new RegExp('(?:^|[.,]\\s+|\\n|\\band )(?:This (?:[A-Z]\\w+ (?:antitribu )?)*(?:vampire|minion|Anarch|Gargoyle)|The (?:[A-Z]\\w+ )*(?:vampire|minion) with this card|The chosen minion|[Hh]e or she|[Tt]hey)?(?:(?!\\b(?:[Ii]f|can|may|could|not|unless)\\b)[^.\\n]){0,60}?\\b(?:is|are|becomes|become|is now)(?: now)? (?:an? )?(?:clanless and )?'+w+'\\b','m').test(t);
    if(k==='monster') return m.vampire || !!(m.vampire===false && !m.imbued && !/\b(?:mortal|animal)\b/i.test(breed(t)));                                       // [rulebook:monster]: neither a mortal nor an animal; vampires are monsters
    if(k==='imbued') return !!m.imbued; if(k==='mortal') return !!m.imbued || (!m.vampire && /\bmortal\b/i.test(breed(t)));                                       // [rulebook:1-imbued]: an imbued is a mortal
    return !m.vampire && new RegExp('\\b'+k.replace(/s$/,'')+'\\b','i').test(breed(t));
  }
  function breed(t){ const m=/^\s*(?:\[[^\]]+\]\s*)*(?:Requires [^.\n]*\.\s*)?([^.\n]*? with (?:\d+|X) (?:life|\w+))/.exec(String(t||'')); return m ? m[1] : ''; }   // the type line of an ally: 'Unique ghoul with 3 life'
  function bars(t){                                                                              // what a minion's own text, or a card on it, forbids it: { act, play:[part], disc:[abc], anyDisc, equip, weapon, retainer, ally, political, block }. Only plain sentences: one with a condition is the table's
    const o={ play:[], disc:[] }; String(t||'').split(/\n|(?<=[.:])\s+/).forEach(s=>{ const m=/^(?:\[[^\]]+\] ?)*(?:As (?:(?:\[[^\]]+\])+ )?above, (?:and|but) )?(?:This|The|He|She|It|They|Bearer|[A-Z])(?![^.]*\b(?:unless|until|if|when|while|during|other than|except|this turn|this action|this combat|again|opposing|steal|contested)\b)[^.]*?\bcannot ([^.]*)/i.exec(s); if(!m || /^(?:\[[^\]]+\] ?)*(?:Minions|Vampires|Allies|Younger|Older|Princes|Other|Any|Each|All|Non|You|If|While|When|Methuselahs|Weapons|Cards|Damage|Strikes)\b/.test(s) || /^(?:Toreador|Allies|[A-Z][a-z]+s) (?:and [^.]*? )?cannot block\b/.test(s)) return; const w=m[1];
      if(/^(?:act|take actions|perform actions)\b(?! (?:requiring|directed))/.test(w)) o.act=true; if(/\bplay action cards\b/.test(w)) o.play.push('action'); if(/\bplay reaction cards\b|\bplay reaction\b/.test(w)) o.play.push('reaction'); if(/^play cards(?: or| and|$)/.test(w)) o.all=true; if(/\bcards (?:requiring|that require) (?:any |1 or more )?Disciplines\b/.test(w)) o.anyDisc=true;
      if(/\buse cards requiring\b/.test(w)) (w.match(/\[([a-z]{3})\]/g)||[]).forEach(x=>o.disc.push(x.slice(1,4))); if(/\bhave (?:or use )?(?:retainers or )?equipment\b|\buse equipment\b/.test(w)) o.equip=true; if(/\buse weapons\b/.test(w)) o.weapon=true; if(/\bretainers\b/.test(w)) o.retainer=true; if(/\brecruit allies\b/.test(w)) o.ally=true; if(/\bperform political actions\b/.test(w)) o.political=true; if(/\bblock\b(?! (?:\w+ )*(?:vampires|undirected|actions|minions|allies|primogen|Nosferatu|that))/.test(w)) o.block=true; });
    return o;
  }
  function need(text, at){                                                                       // 'Requires a ready Sabbat vampire with capacity 7 or more.' -> { raw, ready, titles, titled, sects, words, breeds, clans, not:{ titled, sects, words }, min, max }. null: nothing printed. With a level: only the lines for all and its own, for an effect asks only for its own [LSJ 20011204-3]
    const m=/\bRequires (?:an?|this) ([^.]+)\./.exec(said(text, at).join('\n')); if(!m) return null; const raw=m[1].replace(/ (?:and|with) (?:(?:\d+|\w+) )?(?:other )?Gehenna cards? in play\b.*$/,'').replace(/,? and (?=[^,]*\bin play\b).*$/,''); if(/\bGehenna\b|\bin play\b|\bin combat\b/.test(raw)) return null;
    const o={ raw, titles:[], sects:[], words:[], breeds:[], not:{ sects:[], words:[] } }; let t=raw;
    t=t.replace(/\bnon-(titled|Camarilla|Sabbat|[Aa]narch|Independent|Laibon|sterile|Red List|infernal|Black Hand)\b,?/g,(x,w)=>{ if(w==='titled') o.not.titled=true; else if(/^(Camarilla|Sabbat|[Aa]narch|Independent|Laibon)$/.test(w)) o.not.sects.push(w.charAt(0).toUpperCase()+w.slice(1)); else o.not.words.push(w); return ''; });
    if(/\bready\b/.test(t)) o.ready=true; if(/\bimbued\b/.test(t)) o.imbued=true; if(/\btitled\b/.test(t)) o.titled=true;
    if(/\bcity title\b/.test(t)) o.titles.push('prince','baron','archbishop');                    // [advanced:5.8.3]
    (t.match(/\b(?:prince|baron|justicar|primogen|archbishop|bishop|cardinal|regent|priscus|Inner Circle|magaji|kholo)\b/gi)||[]).forEach(x=>o.titles.push(x.toLowerCase()));
    (t.match(/\b(?:Camarilla|Sabbat|[Aa]narch|Independent|Laibon)\b/g)||[]).forEach(x=>o.sects.push(x.charAt(0).toUpperCase()+x.slice(1)));
    (t.match(new RegExp('\\b(?:'+TRAITS+')\\b','gi'))||[]).forEach(x=>o.words.push(x)); if(/\bflight\b/i.test(t)) o.words.push('flight'); (t.match(new RegExp('\\b(?:'+BREEDS+')\\b','gi'))||[]).forEach(x=>{ if(!/^imbued$/i.test(x)) o.breeds.push(x.toLowerCase()); });
    let c; if((c=/capacity (?:of )?(\d+) or more/.exec(t))) o.min=+c[1]; else if((c=/capacity above (\d+)/.exec(t))) o.min=+c[1]+1; else if((c=/capacity (\d+) or less/.exec(t))) o.max=+c[1]; else if((c=/capacity (?:less than|below) (\d+)/.exec(t))) o.max=+c[1]-1; else if((c=/of capacity less than (\d+)/.exec(t))) o.max=+c[1]-1;
    if(/\bvampire\b/.test(t) || o.titles.length || o.titled || o.min || o.max) o.vampire=true; return o;
  }
  /* 'Karl can play cards requiring a justicar as if he were a justicar.': he meets it to play the card, and is none for anything else [advanced:1.6.4]. Mine too, when the text says 'You and ...' (a master) */
  function asIf(m){                                                                              // which clans, sects and titles does this minion meet by such a sentence? m.seat: its Methuselah plays the card
    const o={ clans:[], sects:[], titles:[], any:'' }; String(m.text||'').split(/\n|(?<=[.:])\s+/).forEach(s=>{ if(/^\[MERGED\]/.test(s) || /^While\b/.test(s)) return; const k=/\bcan play (minion )?cards requiring (.+?) as if (?:he|she|they|[A-Z]\w+|that)/.exec(s); if(!k || (m.seat && (k[1] || !/\b[Yy]ou\b/.test(s.slice(0, k.index))))) return; const w=k[2];
      if(/\ba sect and\/or clan\b/.test(w)) o.any='sect clan'; else if(/\ba title or a sect\b/.test(w)) o.any='sect title'; clansIn(w).forEach(c=>o.clans.push(c)); (w.match(/\b(?:Camarilla|Sabbat|Anarch|Independent|Laibon)\b/g)||[]).forEach(c=>o.sects.push(c)); (w.match(/\b(?:prince|baron|justicar|primogen|archbishop|bishop|cardinal|regent|priscus|Inner Circle|magaji)\b/gi)||[]).forEach(c=>o.titles.push(c.toLowerCase())); });
    return o;
  }
  function asMet(card, m){                                                                       // 'Winter can recruit a changeling ally as if he met the requirements of playing that card.': clan, Discipline, title and all, for that one play [LSJ 20101013] [ANK 20190228]
    const k=/\bcan recruit an? ([a-z]+) ally as if (?:he|she|they) met the requirements of playing that card\b/.exec(String(m.text||'')); return !!k && (card.types||[]).indexOf('Ally')>=0 && new RegExp('\\b'+k[1]+'\\b','i').test(breed(card.text));
  }
  function meets(n, m){                                                                          // does this minion meet a printed requirement? Only what can be seen is held against it
    if(!n || m.met) return true; const ti=String(m.title||'').toLowerCase(), A=asIf(m), sect=x=>m.sect===x || A.sects.indexOf(x)>=0 || /sect/.test(A.any), tit=x=>ti.indexOf(x)>=0 || A.titles.indexOf(x)>=0 || /title/.test(A.any);
    if(/ or non-titled\b/.test(n.raw)) return n.sects.some(sect) || !ti;                            // 'a Laibon or non-titled vampire'
    if((n.breeds||[]).length && !n.vampire) return n.breeds.some(b=>isA(b, m)); if((n.vampire || (n.sects.length && !m.sect && !m.asSect)) && !m.vampire) return false; if(n.imbued && !m.imbued) return false;
    if(n.titles.length && !n.titles.some(tit) && !(n.sects.length && !n.titled && n.sects.some(sect) && / or /.test(n.raw))) return false;
    if(n.titled && !ti) return false; if(n.not.titled && ti) return false;
    if(n.sects.length && !n.titles.length && (m.sect || m.asSect) && !n.sects.some(x=>sect(x) || m.asSect===x)) return false; if(m.sect && n.not.sects.indexOf(m.sect)>=0) return false;
    if(n.words.some(w=>w==='flight' ? !flies(m) : !isA(w, m)) || n.not.words.some(w=>isA(w, m))) return false;
    if(m.cap && ((n.min && m.cap<n.min) || (n.max && m.cap>n.max))) return false; return true;
  }
  function sectOf(text){ const m=/^(?:Advanced,? )?(?:\[MERGED\] ?)?(Camarilla|Sabbat|Anarch|Independent|Laibon)\b/.exec(String(text||'').trim()); return m ? m[1] : null; }   // a vampire's text begins with its sect; the sects it mentions further on are other vampires'
  function asVampire(text){                                                                      // which cards a minion plays 'as a vampire' [rulebook:advanced-rules-allies]: [{ d (the Discipline), only (a part), not (a type), sect }]. A sentence about one card that lies on it says nothing about the hand
    const o=[]; String(text||'').split(/\n|(?<=\.)\s+/).forEach(s=>{ if(!/\b(?:can|may) play\b[^.]*\bas an? [^.]*\bvampire\b/.test(s) || /^Alternatively\b|\bThe acting minion\b/.test(s)) return; let d=(s.match(/\[([a-z]{3})\]/g)||[]).map(x=>x.slice(1,4)); if(!d.length && /\bthat Discipline\b/.test(s)) d=((String(text).match(/level of [A-Z][A-Za-z ]+ \[([a-z]{3})\]/)||[]).slice(1));
      const only=/\bplay (?:an? )?(combat|strike|reaction|action modifier) cards?\b/.exec(s), not=/\bplay non-(action|ally|combat|reaction) cards\b/.exec(s), an=/\bas an Anarch vampire\b/.test(s); [...new Set(d)].forEach(x=>o.push({ d:x, only:only ? (/^(?:combat|strike)$/.test(only[1]) ? 'combat' : only[1]==='reaction' ? 'reaction' : 'modifier') : undefined, not:not ? not[1] : undefined, sect:an ? 'Anarch' : undefined })); });
    return o;
  }
  function flies(m){ return (m.disc||[]).indexOf('FLIGHT')>=0 || /(?:^|[.:]\s+|\n|\bhas |\bgets )(?:[A-Z]\w+ )*flight \[FLIGHT\]/i.test(String(m.text||'').split('\n').filter(l=>!/\bOnce\b/.test(l)).join('\n')); }   // [rulebook:flight]: a trait, not a Discipline
  function lets(m){                                                                              // the powers that are no Disciplines, and a Discipline a card lends for playing: 'This vampire may play cards that require Striga [str].' A second copy gives the superior level
    const o=[]; String(m.text||'').split(/\n|(?<=\.)\s+/).forEach(s=>{ const k=/^(?:This|The) [^.]*?\b(?:may|can) play cards (?:that require|requiring) (?:basic )?[A-Z][\w ]*? \[([a-z]{3})\](?! as\b)/.exec(s); if(k){ const j=o.indexOf(k[1]); if(j<0) o.push(k[1]); else o[j]=k[1].toUpperCase(); } }); return o;
  }
  function has(m, d, card, p){                                                                   // [rulebook:disciplines] superior includes inferior; an ally has only what it plays 'as a vampire', and that at the basic level [rulebook:advanced-rules-allies]
    if(d==='FLIGHT') return flies(m); const D=(m.disc||[]).concat(lets(m)), l=String(d).toLowerCase(); if((m.vampire || m.imbued) && D.some(x=>{ x=String(x); return x===d || x.toLowerCase()===l && (d===l || x===x.toUpperCase()); })) return true; return d===l && !!viaAs(m, l, card, p);
  }
  function viaAs(m, d, card, p){ const T=(card && card.types)||[]; return (m.as||[]).map(x=>typeof x==='string' ? { d:x } : x).find(x=>x.d===d && (!x.only || !p || x.only===p) && !(x.not && (x.not===p || T.some(t=>t.toLowerCase()===x.not))))||null; }
  function mayUse(mode, m, card, p){ const at=(mode && mode.at)||[]; if(!at.length) return true; if(m.vampire && at.length && /\bplay cards that require a Discipline as though (?:he|she|they) has the basic level of that Discipline\b/.test(String(m.text||''))){ const L=at.filter(d=>!has(m,d,card,p)); if(!L.length || (L.length===1 && L[0]===String(L[0]).toLowerCase())) return true; }   // one Discipline at a time [advanced:1.6.4] [LSJ 20011217]
    if(mode.any) return at.some(d=>has(m,d,card,p)); return at.every(d=>has(m,d,card,p)) && (m.vampire || m.imbued || at.length<2); }   // 'as a vampire' lends one Discipline at a time [advanced:1.6.4]
  function discNames(L, any){ const n=(L||[]).map(d=>DISC[String(d).toLowerCase()]||String(d)); return n.length>1 ? n.slice(0,-1).join(', ')+(any ? ' or ' : ' and ')+n[n.length-1] : n[0]||''; }
  function an(w){ return (/^[aeiou]/i.test(w) ? 'an ' : 'a ')+w; }
  function asFor(card, m, p, at){ return m.vampire || !(m.as||[]).length ? null : (at && (at.at||[]).length ? at.at : card.disciplines||[]).map(d=>viaAs(m, String(d).toLowerCase(), card, p)).find(Boolean)||null; }   // the sentence that lets an ally play this card 'as a vampire'
  function bleeds(card, m, p, at){ return !!m.vampire || !!asFor(card, m, p, at); }                // can it pay a blood cost? An ally has life, and pays blood with it only for a card it plays as a vampire [advanced:5.5.1] [advanced:5.5.3]
  function onlyOne(text, at, name){                                                              // 'A vampire can have only one archetype.', 'A Methuselah can have only one Augury of Testville.': [{ on: whom it is said of, what: the kind of card; '' = this card itself }]. One who has it may not have another, so it cannot be played for them [LSJ 20070530]
    const o=[], n=x=>String(x||'').toLowerCase().replace(/^(?:the|an|a) /,'').replace(/ card$/,'').trim(); said(text, at).forEach(l=>sents(l).forEach(s=>{ const m=/^\(?An? ([A-Za-z]+(?: [a-z]+)?) (?:can|may) have only (?:one|1) (.+?)\.?\)?$/.exec(s.replace(/ in play(?=\.?$)/,'')); if(m) m[2].split(/ and only (?:one|1) /).forEach(x=>{ if(!/ counters?$/.test(x)) o.push({ on:m[1].toLowerCase(), what:n(x)===n(name) || n(x)===n(name).split(':')[0] ? '' : x }); }); })); return o;
  }
  function ofKind(what, text){ return new RegExp('(?:^|[.:\\]] ?)(?:unique )?'+what+'\\.','i').test(String(text||'').split('\n').slice(0,2).join(' ')); }   // 'Master: archetype.', 'Unique location. Haven.', 'Vehicle.': does a card call itself that?
  function musters(text, at){                                                                    // what a card asks of its Methuselah or of the table beyond the one minion of need(): 'Requires 2 or more ready vampires who follow the Path of ...', 'Requires both Ministry and Tremere.', 'Requires at least one Gehenna card in play and a ready Seraph.' -> [{ n, want (so many of mine) or gehenna (so many such cards in play; 'others': of other Methuselahs), raw }] [rulebook:requirements-for-playing-cards]
    const W={ one:1, two:2, three:3 }, o=[], mine=(n, x, raw)=>{ const w=want(x); if(w.kind!=='other' && !w.left) o.push({ n, want:w, raw }); }; sents(said(text, at).join('\n')).forEach(s=>{ const r=/\bRequires (.+?)\.?$/.exec(s); if(!r) return; let t=r[1], m;
      if((m=/^(?:at least )?(\d+|one|two|three)(?: or more)?(?: other)? Gehenna (cards?|events?)( controlled by other Methuselahs)? in play\b(?: and (an? .*))?/.exec(t))){ o.push({ n:W[m[1]]||+m[1], gehenna:m[3] ? 'others' : 'all', raw:'Gehenna '+m[2].replace(/s$/,'') }); if(m[4]) mine(1, m[4], m[4].replace(/^an? /,'')); }
      else if((m=/^both (.+?) and (.+)$/.exec(t))) [m[1], m[2]].forEach(x=>mine(1, 'a ready '+x, 'ready '+x)); else if((m=/^(\d+) or more (ready .+)$/.exec(t))) mine(+m[1], 'a '+m[2].replace(/\bvampires\b/,'vampire').replace(/ who follow /,' who follows '), m[2]); }); return o;
  }
  function onceAGame(text){ return /(?:^|[.\n] ?)Only one [^.]*? can be played(?: or \w+)? in a game\b/.test(String(text||'')); }
  function slaveTo(text){ const m=new RegExp('(?:^|[.:]\\s+|\\n)'+CLAN.source+' slave(?=[.:]|$)','m').exec(String(text||'')); return m ? clansIn(m[1])[0]||'' : ''; }   // 'Tremere slave.': the clan it serves [rulebook:slave]
  function atOnce(text, at){ return /\bcan perform actions the turn (?:it|he|she|they) (?:is|are) recruited\b/.test(at===undefined ? String(text||'') : said(text, at).join('\n')); }   // an ally that need not wait a turn; with a level: when it was recruited at that one [rulebook:effect-in-recruit-ally]
  function lacks(card, m, p, o){                                                                 // why this minion cannot play this card now, by the rules: [] or short reasons, the hardest first. o: { x: the X it is played for, blood: what it costs with everything in play (bill), when that is known }. A card with several levels is open when one of them is
    const M=usable(card.text, p); if(!M.length) return misses(card, m, p, null, o); const R=M.map(k=>misses(card, m, p, k, o)); return R.some(r=>!r.length) ? [] : R.slice().sort((a,b)=>a.length-b.length)[0];
  }
  function ofVampires(card, p, lv, at){                                                          // 'This vampire gains blood ...': the words 'this vampire' are a requirement, printed nowhere else [LSJ 20040605]; an ally that plays cards 'as a vampire' meets it [advanced:5.5.3]. A Discipline or a clan asks for more, and is told of instead; on a card that lies on somebody else 'this vampire' is that one, and only 'this acting vampire' the player
    if(at || (card.disciplines||[]).length || (card.clans||[]).length || /Equipment|Retainer|Ally|Political|Master|Event/.test((card.types||[]).join())) return false; const J=said(card.text, lv).join(' '); if(/\b[Tt]his (?:acting|reacting) vampire\b|\bOnly usable by an? (?:[\w-]+ )*?vampire\b/.test(J)) return true; const U=puts(card.text, lv, p, card.types); return /\b[Tt]his vampire\b/.test(J) && !(U && U.to!=='self');
  }
  function misses(card, m, p, mode, o){                                                     // ... at this level
    if(p==='action' && asMet(card, m)) m=Object.assign({}, m, { met:true, clans:(m.clans||[]).concat(card.clans||[]), disc:(m.disc||[]).concat((card.disciplines||[]).map(d=>String(d).toUpperCase())), path:card.path||m.path });
    const out=[], T=card.types||[], lv=mode && ((mode.at||[]).length || mode.tag) ? mode : null, at=lv && (lv.at||[]).length ? lv : null, P=players(card.text, p, lv), n=need(card.text, lv), B=bars(m.text), as=asFor(card, m, p, at), vamp=m.vampire || !!as;
    if(T.indexOf('Political Action')>=0 && p==='action' && !vamp) out.push('is not a vampire');                              // [rulebook:political-action-cards] [advanced:5.5.3]
    if(T.indexOf('Power')>=0 && !m.imbued) out.push('is not an imbued');                                                     // [rulebook:3-power]
    if(at){ if(!mayUse(at, m, card, p)){ const S=usable(card.text, p).filter(k=>(k.at||[]).length); out.push('has no '+(S.every(k=>(k.at||[]).length===1) ? discNames([...new Set(S.map(k=>k.at[0].toLowerCase()))], true) : discNames(S.slice().sort((a,b)=>a.at.length-b.at.length)[0].at, S[0].any))); } }
    else if((card.disciplines||[]).length && !(card.any ? card.disciplines.some(d=>has(m,String(d).toLowerCase(),card,p)) : card.disciplines.every(d=>has(m,String(d).toLowerCase(),card,p)))) out.push('has no '+discNames(card.disciplines, card.any));
    if((card.clans||[]).length && !(m.clans||[]).some(c=>card.clans.indexOf(c)>=0)){ const A=asIf(m); if(!A.clans.some(c=>card.clans.indexOf(c)>=0) && !/clan/.test(A.any)) out.push('is not '+card.clans.join(' or ')); }
    if(card.path && m.path!==card.path && !(m.path===undefined && m.vampire)) out.push('does not follow the Path of '+String(card.path).replace(/^(?:the )?(?:Path of )?/i,''));   // [advanced:5.7.6] the icon is a requirement; undefined: nobody looked
    if(!meets(n, as && as.sect ? Object.assign({}, m, { asSect:as.sect, vampire:true }) : as ? Object.assign({}, m, { vampire:m.vampire || !!(n && n.vampire && !n.titles.length && !n.titled && !n.sects.length) }) : m)) out.push('is not '+an(n.raw.replace(/^ready,? /,'')));
    else if(!vamp && !(m.as||[]).length && !/\bas an? (?:[\w-]+ )*vampire\b/.test(m.text||'') && ofVampires(card, p, lv, at)) out.push('is not a vampire');
    if(B.all) out.push('cannot play cards'); else if(p==='action' && B.act) out.push('cannot act'); else if(B.play.indexOf(p)>=0) out.push('cannot play '+p+' cards'); if(p==='action'){ const loc=isPlace(card); if(T.indexOf('Equipment')>=0 && !loc && (B.equip || (B.weapon && /\bweapon\b/i.test(String(card.text).split('\n')[0])))) out.push('cannot have '+(B.equip ? 'equipment' : 'weapons')); if(T.indexOf('Retainer')>=0 && B.retainer) out.push('cannot have retainers'); if(T.indexOf('Ally')>=0 && B.ally) out.push('cannot recruit allies'); if(T.indexOf('Political Action')>=0 && B.political) out.push('cannot perform political actions'); }   // [advanced:3.7.3.3] [advanced:3.7.4.1]
    { const D=at ? at.at.map(d=>String(d).toLowerCase()) : (card.disciplines||[]).map(d=>String(d).toLowerCase()); if(D.length && (B.anyDisc || D.some(d=>B.disc.indexOf(d)>=0))) out.push('cannot play cards that require '+(B.anyDisc ? 'a Discipline' : discNames(D.filter(d=>B.disc.indexOf(d)>=0)))); }
    const b=o && o.blood!==undefined ? int(o.blood) : Math.max(0, card.blood==='X' ? int(o && o.x) : int(card.blood)+ownPrice(card, lv));                          // [rulebook:requirements-for-playing-cards]: only with enough blood; an ally has life, and pays with it only when it plays the card as a vampire [advanced:5.5.1] [advanced:5.5.3]
    if(b>0 && !vamp) out.push('has no blood to pay with'); else if(b>int(m.blood)) out.push('has '+int(m.blood)+(m.vampire ? ' blood' : ' life')+', it costs '+b);
    const torp=m.zone==='torpor'; if(torp && !P.torpor && !(p==='modifier' && m.acting)) out.push('is in torpor'); else if(!torp && P.torpor==='only') out.push('is not in torpor');
    if(p==='action'){ if(m.fresh && !atOnce(m.text)) out.push('came into play this turn'); if(m.locked && !P.locked) out.push('is locked'); else if(!m.locked && P.locked==='only') out.push('is not locked'); else if(m.vampire && !torp && int(m.blood)<=0 && !m.locked && !P.hunt) out.push('has no blood and must hunt'); }   // [rulebook:3-minion-phase] [rulebook:effect-in-recruit-ally]; only a ready vampire has to hunt [rulebook:who-can-hunt]
    else if(p==='reaction'){ if(m.locked && !P.locked) out.push('is locked'); else if(!m.locked && P.locked==='only') out.push('is not locked'); }                                                                       // [rulebook:reaction-cards]
    else if(P.open && m.locked) out.push('is locked');
    return out;
  }
  /* 'More than one Discipline can be used to play this card.': every level its player has, at once */
  function several(text){ return /\bMore than one Discipline can be used to play this card\b/.test(String(text||'')); }
  function join(M){                                                                              // those levels as one: the numbers add up, the rest is what any of them says
    if(M.length<2) return M[0]||null; const o={ of:M.map(m=>m.i) }; M.forEach(m=>Object.keys(m).forEach(k=>{ const v=m[k]; if(k==='i' || k==='any') return; if(k==='at') o.at=(o.at||[]).concat(v); else if(typeof v==='number' && /^(?:st|bl|ic|red|votes|extra|prevent)$/.test(k)) o[k]=(k==='bl' && m.isBleed && o.isBleed!==undefined ? o[k]||0 : o[k]||0)+v; else if(o[k]===undefined || v===true) o[k]=v; })); return o;
  }

  /* what it costs ------------------------------------------------- */
  function cost(card, p){                                                                        // { pool, blood, conv, x: 'pool'|'blood'|'conv'|null, late }: late = an action's cost, paid when the action succeeds; every other card is paid for as it is played [advanced:1.7.1]
    const c=card||{}, X=['pool','blood','conv'].find(k=>String(c[k]).toUpperCase()==='X')||null, n=k=>X===k ? 0 : Math.max(0, parseInt(c[k],10)||0);
    return { pool:n('pool'), blood:n('blood'), conv:n('conv'), x:X, late:p==='action' };
  }
  function ownPrice(card, at){                                                                   // what this level says about the card's own price: 'As above, but this card costs 1 fewer blood.', 'the cost to employ this retainer is reduced by 1 blood' -> -1
    const s=at ? said(card.text, at, true).join(' ') : '', m=/\bthis card costs (\d+) (?:fewer|less) blood\b|\bcost to (?:employ|recruit|equip) this \w+ is reduced by (\d+) blood\b/.exec(s); return m ? -(+(m[1]||m[2])) : 0;
  }
  /* What a card in play does to the price of others, for good: 'Cards requiring Quietus [qui] cost Izhim 1 fewer blood.', 'Combat cards cost Rex +1 blood.', 'Locations cost you 1 less blood or pool.', 'While Conrad is acting, reaction cards cost younger vampires
     1 additional blood.' One sentence is one rule: which cards, played by whom, how much. A sentence whose words are not all known here says nothing (it is the players' to apply), and so does a price that is locked, burned or chosen for. What adds to a cost is a cost, and discounts reach it [advanced:1.7.4]. */
  const TOLL=/^(.+?) costs? (?:((?:(?!\bcosts?\b).)*?) )?(?:([+-])(\d+)|(\d+|an?|one) (less|fewer|additional)) (pool or blood|blood or pool|blood or life|pool|blood)\b(.*?)\.?$/;
  function tolls(text){                                                                          // -> [{ n (+ or -), kind: 'pool'|'blood'|'any', sub, who, cond, tail }]
    const o=[]; String(text||'').split(/\n|(?<=\.)\s+/).forEach(s0=>{ let s=s0.replace(/^(?:\[[^\]]+\]\s*)+/,'').replace(/^As above, (?:and|but) /,''); if(/^\[MERGED\]/.test(s0) || !/\bcosts?\b/.test(s)) return;
      s=s.replace(/^[^.]*?: (?=[A-Z])/, x=>/\b(?:cost|can|may|gets?|is|are)\b/.test(x) ? x : ''); let cond=''; { const m=/^((?:While|If|When|In combat|During)\b[^,]*), (?:and )?(.*)$/.exec(s); if(m){ cond=m[1]; s=m[2]; } }
      s.split(/, and (?=[a-z][^,]* costs? )/).forEach(part=>{ const m=TOLL.exec(part.trim()); if(!m) return; let sub=m[1].replace(/^(?:the|The) /,'').replace(/^.*"(?=[A-Z])/,'').replace(/^This [^,]*? and (?=cards? (?:requiring|that) )/,''), who=(m[2]||'').trim(), tail=m[8].replace(/\(.*?\)/g,'').trim().replace(/^(?:, )?and .*$/,''); { const g=/^any ([A-Z][\w ]*?)'s (bleed actions)$/.exec(sub); if(g && !who){ who=g[1]; sub=g[2]; } } if(/\b(?:can|may|lock|locks|burn|chosen|chooses?|each|next|this action|that action|instead|action that|strikes?$|presses|cards? providing)\b/i.test(sub) || /^(?:Rescuing|Actions? to (?:put|rescue|become|burn)|leave torpor|Contesting|Frenzy|Strikes against|action to)/i.test(sub)) return;
        const n=m[4] ? +m[4]*(m[3]==='-' ? -1 : 1) : (/^\d/.test(m[5]) ? +m[5] : 1)*(m[6]==='additional' ? 1 : -1); o.push({ n, kind:/ or /.test(m[7]) ? (/life/.test(m[7]) ? 'blood' : 'any') : m[7], life:/life/.test(m[7]), sub, who, cond, tail, raw:s0.trim() }); }); });
    return o;
  }
  function tolled(t, c, x){                                                                      // does this rule reach this card? c: the card (types, text, disciplines, clans, pool, blood). x: { p, mode, who (the minion that plays it), by (the minion the text is on, or null), names (what the text calls it), mine (its controller plays the card), ready, acting, foe (it is the opposing combatant), at (the card is played on it), dir, bleed, act (an action is taken), src (an action without a card: whose ability it is) }
    const T=c.types||[], tx=String(c.text||''), p=x.p, D=(x.mode && (x.mode.at||[]).length ? x.mode.at : (c.disciplines||[])).map(d=>String(d)), low=D.map(d=>d.toLowerCase()), minion=byMinion(p), W=x.who, B=x.by; let s=t.sub, w=t.who, ok=true; const no=()=>{ ok=false; }, eat=(re, f)=>{ const m=re.exec(s); if(!m) return false; s=(s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim(); if(!f(m)) no(); return true; };
    /* when */
    if(t.cond){ if(/^(?:While|If) [^,]*?\bis ready\b(?! and\b)/.test(t.cond)){ const h=/^(?:While|If) (.*?) is ready\b/.exec(t.cond)[1].replace(/^<|>$/g,''); if(!(/^(?:he|she|it|they|bearer|the bearer|this .*)$/.test(h) || (x.names||[]).some(n=>n && n.toLowerCase()===h.toLowerCase()) ? x.ready : x.there && x.there(h))) return false; } else if(/^While [^,]*?\bis acting$/.test(t.cond)){ if(!x.acting) return false; } else if(/^When this \w+(?: \w+)? is acting or in combat$/.test(t.cond)){ if(!x.acting && !x.foe) return false; } else if(/^In combat$/.test(t.cond)){ if(!x.foe) return false; } else return false; }
    if(t.tail && !/^(?:to (?:equip|recruit|employ|play|recruit or employ|play on this vampire)|while this \w+(?: \w+)? is acting(?:, attempting to block or in combat)?|when in combat with [A-Z]\w+|unless .*)$/.test(t.tail)) return false; if(/^unless/.test(t.tail)) return false; if(/is acting$/.test(t.tail) && !x.acting) return false; if(/^while this .* attempting to block or in combat$/.test(t.tail) && !x.acting && !x.blocking && !x.foe) return false; if(/^when in combat/.test(t.tail) && !x.foe) return false; if(/on this vampire$/.test(t.tail) && !x.at) return false; if(/^to (?:equip|recruit|employ)/.test(t.tail) && !x.act) return false;   // a discount on the action reaches no card that comes in without one [advanced:1.7.3]
    /* which cards */
    if(eat(/^<([^>]+)>(?: and <([^>]+)>)? cards?$/, m=>[m[1],m[2]].indexOf(c.name)>=0) || eat(/^Cards named <?([^<>]+?)>?$/, m=>m[1]===c.name) || (x.names && x.names.indexOf(s)>=0 && eat(/^.+$/, ()=>c.name===x.card))){ if(!ok) return false; }
    else if(/^this card$/i.test(s)){ if(!x.own || !w) return false; s=''; } else if(x.own) return false;                              // own: the text of the card that is being paid for. It makes the others cheaper once it is in play, not itself
    else {
      eat(/^Actions directed at (?:him|her|it|them|this (?:attached )?\w+(?: \w+)?|[A-Z\u00c0-\u00de][\w\u00c0-\u017f]+)$/, ()=>p==='action' && !!x.at && !x.mine) || eat(/^Other Methuselahs' actions (?:targeting|that target) .*$/, ()=>p==='action' && !!x.at && !x.mine) || eat(/ targeting (?:this (?:minion|vampire)|[A-Z\u00c0-\u00de][\w\u00c0-\u017f]+)$/, ()=>!!x.at);
      eat(/ (?:that|which) do not require [A-Z][\w ]*? \[([a-z]{3})\]/, m=>low.indexOf(m[1])<0);
      eat(/(?: (?:requiring|that require)| require) (?:1 or more |any )?Disciplines(?: at the superior level)?/, m=>/superior/.test(m[0]) ? D.some(d=>/^[A-Z]{3}$/.test(d)) : D.length>0); eat(/ requiring a Discipline/, ()=>D.length>0);
      eat(/ (?:requiring|that require) (.+)$/, m=>{ const L=m[1], tr=(L.match(/\[([a-z]{3})\]/g)||[]).map(d=>d.slice(1,4)).concat(/^[A-Z][a-z]+$/.test(L) ? Object.keys(DISC).filter(d=>DISC[d]===L) : []), cl=clansIn(L.replace(/(?:[A-Z]\w+ )+\[[a-z]{3}\]/g,' ')), sc=/\b(Camarilla|Sabbat|Anarch|Independent|Laibon)\b/.exec(L); return tr.some(d=>low.indexOf(d)>=0) || cl.some(k=>(c.clans||[]).indexOf(k)>=0) || (!!sc && /\bRequires an? [^.]*/.test(tx) && need(tx) && need(tx).sects.indexOf(sc[1])>=0); });
      eat(/^(?:[A-Z]\w+ )+\[([a-z]{3})\](?= cards)/, m=>low.indexOf(m[1])>=0); eat(/ that cost blood$/, ()=>c.blood==='X' || int(c.blood)>0); eat(/^Locations?(?: cards)?$|^a location$/i, ()=>isPlace(c)); eat(/^A haven played on or by [A-Z\u00c0-\u00de][\w\u00c0-\u017f]+$/, ()=>/\b[Hh]aven\./.test(String(c.text).split('\n')[0]) && (!!x.at || !!(W && B && W===B)));
      eat(/^Non-electronic, non-vehicle, non-weapon equipment cards$/i, ()=>T.indexOf('Equipment')>=0 && !/\b(?:electronic|vehicle|weapon)\b/i.test(tx)); eat(/^Non-weapon equipment$/i, ()=>T.indexOf('Equipment')>=0 && !/\bweapon\b/i.test(tx)); eat(/^Equipment(?: cards)?$/i, ()=>T.indexOf('Equipment')>=0); eat(/^Weapons$/i, ()=>T.indexOf('Equipment')>=0 && /\bweapon\b/i.test(tx.split('\n')[0]));
      eat(/^([A-Z][a-z]+)s \(allies and retainers\)$/, m=>/Ally|Retainer/.test(T.join()) && new RegExp('\\b'+m[1]+'\\b','i').test(breed(tx))) || eat(/^Allies and retainers$|^Allies or retainers$/i, ()=>/Ally|Retainer/.test(T.join())) || eat(/^(\w+) allies$/, m=>T.indexOf('Ally')>=0 && new RegExp('\\b'+m[1]+'\\b','i').test(breed(tx))) || eat(/^Allies$/i, ()=>T.indexOf('Ally')>=0) || eat(/^Retainers$/i, ()=>T.indexOf('Retainer')>=0) || eat(/^changelings$/i, ()=>/Ally|Retainer/.test(T.join()) && /\bchangeling\b/i.test(breed(tx)));
      eat(/^Actions to recruit or employ (\w+?)s$/, m=>/Ally|Retainer/.test(T.join()) && !!x.act && new RegExp('\\b'+m[1]+'\\b','i').test(breed(tx))) || eat(/^Recruit ally actions$/i, ()=>T.indexOf('Ally')>=0 && !!x.act);
      eat(/^Gehenna cards$/i, ()=>/^Gehenna\b/.test(tx)); eat(/^Combat cards$/i, ()=>p==='combat'); eat(/^Strike cards$/i, ()=>p==='combat' && !!(x.mode && x.mode.strike)); eat(/^Reaction cards$/i, ()=>p==='reaction'); eat(/^Action cards(?: and strike cards)?$/i, m=>(p==='action' && T.some(k=>MEANS.indexOf(k)>=0)) || (/strike/.test(m[0]) && p==='combat' && !!(x.mode && x.mode.strike))); eat(/^Master cards$/i, ()=>p==='master'); eat(/^Minion cards$/i, ()=>minion); eat(/^Non-combat cards$/i, ()=>p!=='combat' && minion);
      eat(/^Minion cards that change the target of a bleed action$/i, ()=>!!(x.mode && x.mode.bounce)); eat(/^Political actions$/i, ()=>p==='action' && T.indexOf('Political Action')>=0); eat(/^Bleed actions$/i, ()=>p==='action' && !!x.bleed); eat(/^Directed actions$/i, ()=>p==='action' && !!x.dir); eat(/^(Other )?[Nn]on-hunt actions$/, m=>p==='action' && !players(tx, p, x.mode).hunt && !(m[1] && x.src && (x.names||[]).indexOf(x.src)>=0)); eat(/^Actions performed by vampires in torpor$/, ()=>p==='action' && !!(W && W.vampire && W.zone==='torpor')); eat(/^Cards$/i, ()=>!!c.name);
      if(!ok || s) return false; }
    /* played by whom */
    if(!w) return true; const self=!!(W && B && W===B), mem=(re, f)=>re.test(w) && f();
    if((x.names||[]).some(n=>n && n.toLowerCase()===w.toLowerCase()) || /^(?:him|her|it|them|this (?:attached |acting )?(?:vampire|minion|ally|imbued|[A-Z]\w+(?: antitribu)?)|the bearer|the attached minion)$/.test(w) || (B && B.vampire && /^[A-Z\u00c0-\u00de][\w\u00c0-\u017f]+$/.test(w) && !clansIn(w).length)) return self;   // a name of its own, however it is spelled there
    if(w==='you') return !!x.mine; if(/^minions you control$/.test(w)) return !!x.mine && !!W; if(/^vampires you control$/.test(w)) return !!x.mine && !!(W && W.vampire); if(/^you and Anarchs you control$/.test(w)) return !!x.mine && (!W || W.sect==='Anarch');
    { const m=/^(slave )?(.+?)( you control)?$/.exec(w), k=m && clansIn(m[2]); if(k && k.length && m[2].replace(CLAN,'').trim()===''){ return !!W && (W.clans||[]).indexOf(k[0])>=0 && (!m[1] || isA('slave', W)) && (!m[3] || !!x.mine); } }
    if(/^(?:an opposing vampire|the opposing (?:vampire|minion))$/.test(w)) return !!x.foe && !!W && (/minion$/.test(w) || W.vampire); if(/^opposing younger vampires$/.test(w)) return !!x.foe && !!(W && W.vampire && B && W.cap<B.cap); if(/^other vampires$/.test(w)) return !!(W && W.vampire && W!==B); if(/^other minions$/.test(w)) return !!W && W!==B; if(/^monsters$/.test(w)) return !!W && isA('monster', W); if(/^younger vampires$/.test(w)) return !!(W && W.vampire && B && W!==B && W.cap && B.cap && W.cap<B.cap); if(/^that vampire$/.test(w)) return !!x.foe && !!(W && W.vampire);
    return false;
  }
  function toll(text, c, x){                                                                     // what one text in play does to this card's price: { pool, blood: what it adds, offPool, offBlood, offAny: what it takes off }
    const o={ pool:0, blood:0, offPool:0, offBlood:0, offAny:0 }; tolls(text).forEach(t=>{ if(!tolled(t, c, x)) return; if(t.n<0) o[t.kind==='any' ? 'offAny' : t.kind==='pool' ? 'offPool' : 'offBlood']-=t.n; else o[t.kind==='pool' || (t.kind==='any' && (c.pool==='X' || int(c.pool)>0)) ? 'pool' : 'blood']+=t.n; });
    if(x.who && x.who===x.by){ const k=/\bpays no blood costs for reaction cards requiring [^.]*/.exec(String(text||'')); if((x.p==='combat' && /\bdoes not burn blood to pay the cost of combat cards\b/.test(text)) || (k && x.p==='reaction' && (c.disciplines||[]).some(d=>k[0].indexOf('['+String(d).toLowerCase()+']')>=0))) o.offBlood+=99; }   // nothing at all
    if(x.who && x.who===x.by && x.p!=='modifier' && /\bNon-action modifier cards costing blood cost this vampire half as much blood\b/.test(String(text||''))) o.half=1;
    return o;
  }
  function bill(card, p, at, x, L){                                                              // the whole price: printed (X as chosen), what the level says, what the texts in play add, and then what they take off [advanced:1.7.2] [advanced:1.7.4]. L: the toll()s. -> cost() with { pool, blood } as they are paid, and was: { pool, blood } as printed
    const k=cost(card, p), sum=n=>(L||[]).reduce((a,t)=>a+int(t[n]),0), was={ pool:k.x==='pool' ? int(x) : k.pool, blood:k.x==='blood' ? int(x) : k.blood }; let pool=was.pool+sum('pool'), blood=Math.max(0, (sum('half') ? Math.floor(was.blood/2) : was.blood)+ownPrice(card, at))+sum('blood'), any=sum('offAny');
    pool=Math.max(0, pool-sum('offPool')); blood=Math.max(0, blood-sum('offBlood')); { const a=Math.min(pool, any); pool-=a; any-=a; blood=Math.max(0, blood-any); } return Object.assign({}, k, { pool, blood, was });
  }

  /* whom it is played on, and where it ends up ------------------------------------------------- */
  const CLAN=/\b(True Brujah|Banu Haqim|Harbingers? of Skulls|Daughters? of Cacophony|Blood Brothers?|(?:Brujah|Gangrel|Malkavian|Nosferatu|Salubri|Toreador|Tremere|Ventrue)(?: antitribu)?|Abominations?|Ahrimanes?|Akunanse|Baali|Caitiffs?|Gargoyles?|Giovanni|Guruhi|Hecata|Ishtarri|Kiasyd|Lasombra|Ministr(?:y|ies)|Nagaraja|Osebo|Panders?|Ravnos|Samedi|Tzimisce|Avengers?|Defenders?|Innocents?|Judges?|Martyrs?|Redeemers?|Visionar(?:y|ies))(?![\w'\u2019])/;
  function clansIn(t){ const o=[]; String(t||'').replace(new RegExp(CLAN.source,'g'), x=>{ o.push(x.replace(/^(Harbinger|Daughter)s /,'$1 ').replace(/^Ministries$/,'Ministry').replace(/^Visionaries$/,'Visionary').replace(/^(Blood Brother|Abomination|Ahrimane|Caitiff|Gargoyle|Pander|Avenger|Defender|Innocent|Judge|Martyr|Redeemer)s$/,'$1')); return x; }); return o; }   // the clans a phrase names, singular, whole ('Gangrel antitribu' is another clan than 'Gangrel')
  function isPlace(c){ const t=String(c.text||''), l=t.split('\n')[0]; return /\brepresents an? (?:unique )?location\b|\bIn play, this is an? (?:unique )?location\b/.test(t) || (((c.types||[]).indexOf('Master')>=0 || /\bdoes not count as equipment\b/.test(t)) && /(?:^|[.:] ?)(?:[Uu]nique )?[Ll]ocation\./.test(l)); }   // a location [rulebook:locations], or equipment that is one while in play [advanced:1.3.1]
  function thing(what, c){                                                                       // is this card in play (not a minion) what a text calls 'a location', 'an equipment', 'a retainer', 'a gun', 'a card'?
    const T=(c.types||[]).join(), l=String(c.text||'').split('\n').slice(0,2).join(' '); switch(what){ case 'location': return isPlace(c); case 'equipment': return /Equipment/.test(T) && !isPlace(c); case 'retainer': return /Retainer/.test(T); case 'weapon': return /Equipment/.test(T) && /\b[Ww]eapon\b/.test(l); case 'gun': return /Equipment/.test(T) && /\bgun\b/i.test(l); case 'hunting ground': return /\b[Hh]unting ground\b/.test(l); case 'haven': return /\b[Hh]aven\b/.test(l); case 'Gehenna': return /^Gehenna\b/.test(l); case 'card': return true; default: return new RegExp('\\b'+what+'\\b','i').test(l); }
  }
  /* 'a ready vampire you control', 'an ally or younger vampire', 'a location controlled by another Methuselah' -> { raw, kind: 'minion' | 'vampire' | 'ally' | 'other' (a card in play that is no minion) | 'mixed' | 'seat' (a Methuselah) | 'off' (something that is not on the table), side: 'mine' | 'prey' | 'predator' | 'beside' (either) | 'others',
     and what it has to be; any: the alternatives, when there are several; left: the words that were not understood -- with them the player is always asked } */
  const NOUN=/\b(minions?|vampires?|imbued|all(?:y|ies)|Methuselahs?|locations?|equipment|retainers?|weapons?|guns?|hunting grounds?|havens?|cards?|events?|members?|contracts?|vehicles?)\b/;
  function want(phrase){
    const raw=String(phrase||'').replace(/\s+/g,' ').trim(), o={ raw }; let t=' '+raw+' ', left=''; { const m=/^((?:an?|any|another) .*?) or (with|on) (an? .*)$/.exec(raw); if(m && !(m[2]==='on' && / on /.test(m[1]))) return either([want(m[1]), want(m[3])], raw); }   // 'a vampire with capacity 4 or less or with an ally'
    const cut=(re, f)=>{ const m=re.exec(t); if(!m) return false; t=t.slice(0, m.index)+' '+t.slice(m.index+m[0].length); f(m); return true; };
    if(/\buncontrolled (?:region|minion|vampire)\b|\bash heap\b|\bcrypt card\b|\b(?:hand|library|crypt)\b/.test(raw)){ o.kind='off'; o.side=/\byour (?:uncontrolled|ash|hand|library|crypt)\b|\byou control\b/.test(raw) ? 'mine' : /\byour prey's\b/.test(raw) ? 'prey' : /\byour predator's\b/.test(raw) ? 'predator' : undefined; return o; }
    if(/^(?:an?|another|any) Methuselah\b/.test(raw)){ o.kind='seat'; o.side='others'; return o; } if(/^(?:your|their) (prey|predator)$/.test(raw)){ o.kind='seat'; o.side=/prey/.test(raw) ? 'prey' : 'predator'; return o; }
    { const m=/^ ((?:an?|any) (?:[\w-]+ )*?(?:card|contract|haven|gun|equipment|location|retainer|weapon)s?(?: or (?:[\w-]+ )?(?:location|equipment|retainer))?)(?: played(?: by another Methuselah)?)? on ((?:an?|any|this) .*)$/.exec(t); if(m && !/^this /.test(m[2])){ const h=want(m[2]), k=want(m[1]); return Object.assign(k, { raw, side:h.side, on:h }, h.left ? { left:h.left } : {}); } if(m){ return Object.assign(want(m[1]), { raw, side:'mine', on:'self' }); } }
    /* whose */
    cut(/ (?:controlled by|from) (?:your|their) predator (?:and\/or|and|or) (?:your )?prey\b/, ()=>{ o.side='beside'; }) || cut(/ controlled by (?:your|their) predator\b/, ()=>{ o.side='predator'; }) || cut(/ controlled by (?:your|their) prey\b/, ()=>{ o.side='prey'; }) || cut(/ of your prey's(?= vampires?\b)/, ()=>{ o.side='prey'; }) || cut(/ (?:controlled by (?:another Methuselah|another vampire|other Methuselahs|the target of the action)|that another Methuselah controls|(?=in another Methuselah's torpor)|played by another Methuselah)\b/, ()=>{ o.side='others'; }) || cut(/ controlled by any Methuselah\b/, ()=>{}) || cut(/ controlled by a Methuselah\b.*/, ()=>{ left+='controlled by a certain Methuselah '; });
    if(!o.side && (cut(/ (?:you control|they control(?= *$))\b/, ()=>{ o.side='mine'; }) || cut(/ in your ready region\b/, ()=>{ o.side='mine'; }) || / your ready region\b/.test(t) || /^one of your\b/.test(raw))) o.side='mine';
    cut(/ (?:in|from) (?:another Methuselah's )?torpor(?: region)?\b/, ()=>{ o.zone='torpor'; }); cut(/ in play\b/, ()=>{}); cut(/ from the game\b/, ()=>{}); cut(/ that (does not )?requires? (?:an? )?([A-Z]\w+(?: antitribu)?)\b/, m=>{ o[m[1] ? 'notreq' : 'req']=m[2]; }); cut(/ in combat\b/, ()=>{ o.fight=true; });
    cut(/ other than (?:the|this) (?:acting )?(?:vampire|minion)\b/, ()=>{ o.other=true; }); cut(/ of the same (clan|sect) as this (?:acting )?vampire\b/, m=>{ o.same=m[1]; }); cut(/ who follows the Path of ((?:the )?[A-Z][\w ]*?)(?= *$)/, m=>{ o.path=m[1].trim(); });
    cut(/ who do(?:es)? not (?:already )?have a title\b| without a title\b/, ()=>{ o.titled=false; }) || cut(/ with a (city )?title\b/, m=>{ o.titled=true; if(m[1]) o.titles=['prince','baron','archbishop']; });
    let c; if(cut(/ (?:with|of|whose|and) (?:an? )?capacity (?:of |is )?(\d+) or (more|less)\b/, m=>{ o[m[2]==='more' ? 'min' : 'max']=+m[1]; }) || cut(/ (?:with|of|whose) (?:an? )?capacity (?:is )?(below|less than|above) (\d+)\b/, m=>{ o[m[1]==='above' ? 'min' : 'max']=+m[2]+(m[1]==='above' ? 1 : -1); }) || cut(/ (?:of|with|whose) (?:an? )?capacity (?:of |is )?(\d+)\b,?/, m=>{ o.min=o.max=+m[1]; })){}
    cut(/ with 0 or 1 blood\b/, ()=>{ o.maxBlood=1; }); cut(/ who has any amount of blood\b/, ()=>{ o.minBlood=1; }); cut(/ with (superior )?[A-Z][\w ]*? \[([A-Za-z]{3})\]/, m=>{ o.disc=[m[2]]; });
    { const m=/ who (?:is|are) not (.+?) *$/.exec(t); if(m && !/\b(?:at full|older|younger|enslaved)\b/.test(m[1])){ t=t.slice(0, m.index)+' '; const N=word(' '+m[1].replace(/,? or |, /g,' ')+' '); ['clans','sects','titles','words'].forEach(k=>{ if((N[k]||[]).length) o['not'+k]=(o['not'+k]||[]).concat(N[k]); }); if(N.left) left+=N.left; } }
    { const m=/ (?:who|whose|that|when|with|as|from|of) .*$/.exec(t.replace(/ of (?=Skulls|Cacophony)/g,'_of_')); if(m){ const x=t.slice(m.index); t=t.slice(0, m.index)+' '; left+=x.trim()+' '; } }
    /* what: the alternatives */
    let A=/ or | and\/or /.test(t) ? t.trim().split(/,? (?:or|and\/or) |, /) : [t.trim().replace(/, /g,' ')]; A=A.map(a=>({ art:/^(?:on )?(?:an?|any|another|one|the)\b/.test(a), t:' '+a.replace(/^(?:on )?(?:an?|any|another|one|the) /,'').trim()+' ' })).filter(a=>a.t.trim()); if(/^another\b/.test(raw)) o.other=true;
    const last=[...A].reverse().map(a=>(NOUN.exec(a.t)||[])[1]).find(Boolean); A=A.map((a,i)=>{ const w=word(a.t); if(!w.noun && last && !(w.clans||w.titles||[]).length && !/^(?:locations?|equipment|cards?)$/.test(last)) w.noun=last; if(!a.art && i) ['ready','locked','unique'].forEach(k=>{ if(A[0] && w[k]===undefined && A[0].w) w[k]=A[0].w[k]; }); a.w=w; return a; }).map(a=>a.w);
    A.forEach(w=>{ const n=String(w.noun||'').replace(/ies$/,'y').replace(/([^s])s$/,'$1'); w.kind=n==='minion' ? 'minion' : n==='imbued' ? 'minion' : n==='vampire' || n==='member' ? 'vampire' : n==='ally' ? 'ally' : n==='Methuselah' ? 'seat' : n ? 'other' : (w.breeds||[]).length ? 'minion' : (w.clans||w.sects||w.titles||[]).length || w.titled!==undefined || w.words ? 'vampire' : 'other'; if(n==='imbued') w.breeds=['imbued']; if(w.kind==='other') w.what=w.gehenna ? 'Gehenna' : n||'card'; delete w.gehenna; if(w.left) left+=w.left+' '; delete w.left; delete w.noun; });
    if(A.length===1) Object.assign(o, Object.assign({}, A[0], o)); else { const K=[...new Set(A.map(w=>w.kind))], M=K.every(k=>/^(?:minion|vampire|ally)$/.test(k)); o.kind=K.length===1 ? K[0] : M ? 'minion' : 'mixed'; o.any=A; }
    left=left.replace(/\b(?:the|a|an|of|to|this|that|with|and|is|his|her|their|him|them|ready|region|control|one|your)\b/gi,' ').replace(/[\s,()]+/g,' ').trim(); if(left) o.left=left; return o;
  }
  function word(t){                                                                              // the adjectives and the noun of one alternative; left: what is no known word
    const w={}; let s=' '+t+' '; const cut=(re, f)=>{ const m=re.exec(s); if(!m) return false; s=s.slice(0, m.index)+' '+s.slice(m.index+m[0].length); f(m); return true; }, add=(k,x)=>{ (w[k]=w[k]||[]).push(x); };
    while(cut(/ [Nn]on-(titled|unique|Caitiff|Black Hand|Red List|Seraph|infernal|sterile|Inquisitor|Camarilla|Sabbat|[Aa]narch|Independent|Laibon|[a-z]+|[A-Z]\w+(?: antitribu)?)\b,?/, m=>{ const x=m[1]==='anarch' ? 'Anarch' : m[1]; if(x==='titled') w.titled=false; else if(x==='unique') w.unique=false; else if(/^(?:Camarilla|Sabbat|Anarch|Independent|Laibon)$/.test(x)) add('notsects', x); else if(clansIn(x).length) add('notclans', clansIn(x)[0]); else if(new RegExp('^(?:'+TRAITS+'|'+BREEDS+')$','i').test(x)) add('notwords', x); else w.left=(w.left||'')+' non-'+x; })){}
    while(cut(new RegExp(' '+CLAN.source.replace(/^\\b/,'')), m=>add('clans', clansIn(m[0])[0]))){} while(cut(/ (Camarilla|Sabbat|Anarchs?|anarch|Independent|Laibon)\b/, m=>add('sects', m[1].charAt(0).toUpperCase()+m[1].slice(1).replace(/s$/,'')))){}
    while(cut(/ (prince|baron|justicar|Inner Circle(?: member)?|archbishop|bishop|priscus|cardinal|regent|primogen|magaji|kholo)s?\b/i, m=>add('titles', m[1].toLowerCase().replace(/ member$/,'')))){} while(cut(new RegExp(' ('+TRAITS+')\\b','i'), m=>add('words', m[1]))){}
    cut(/ other\b/, ()=>{ w.other=true; }); cut(/ titled\b/, ()=>{ w.titled=true; }); cut(/ unlocked\b/, ()=>{ w.locked=false; }) || cut(/ locked\b/, ()=>{ w.locked=true; }); cut(/ ready\b/, ()=>{ w.ready=true; }); cut(/ younger\b/, ()=>{ w.younger=true; }) || cut(/ older\b/, ()=>{ w.older=true; }); cut(/ unique\b/, ()=>{ w.unique=true; }); cut(/ Gehenna\b/, ()=>{ w.gehenna=true; });
    cut(new RegExp(NOUN.source.replace(/^\\b/,' ')), m=>{ w.noun=m[1]; }); while(cut(new RegExp(' ('+BREEDS+')s?\\b','i'), m=>add('breeds', m[1].toLowerCase()))){}
    const r=s.replace(/\b(?:the|a|an|any|another|one|of|and|or|on)\b/g,' ').replace(/[\s,]+/g,' ').trim(); if(r) w.left=((w.left||'')+' '+r).trim(); return w;
  }
  const KEEPS=/(?:^|[.:] ?)(?:[Uu]nique )?(?:[Ll]ocation|[Tt]rophy|[Dd]iscipline|[Ww]atchtower|hunter-list)\.(?= |$)/;   // a master that names itself something that stays: 'Unique location.', 'Master. Trophy.', 'Requires a ready Anarch. Unique location.'
  const USES=/\b(?:lock|unlock|burn|steal|move|with|on|from|onto|to|of|while|as|when|if) this (?:card|location)\b|\bthis (?:card|location)(?:['\u2019]s| is| has| gets| comes| enters| leaves| in play)\b|\bYou (?:may|can) use a master phase action to\b/i;   // ... or speaks of itself on the table: 'You can lock this card to ...', 'the vampire with this card'. 'The card' is another one
  const NOUSE=/\b(?:replace|replacing|play|playing|cancels?|cost of|resolution of|resolve|copy of|damage from) this card\b|\bthis card (?:is|as it is) (?:played|playable)\b|\bthis card as it is played\b|\bthis card has no effect\b|\b(?:move|remove) this card from (?:your ash heap|the game)\b/gi;   // words about its being played, which every card may have
  function stays(text, at){                                                                      // does it stay in play although it does not say 'put this card in play'? [rulebook:master-cards-in-library-cards]. In doubt it stays: a card too many on the table is a drag away, one in the ash heap is lost to the game
    return KEEPS.test(String(text||'').split('\n')[0].trim()) || USES.test(said(text, at).join('\n').replace(NOUSE,' '));
  }
  function perhaps(U){ return !!(U && U.when) && !/\breferendum\b|^this action succeeds$/.test(U.when); }                    // where a card goes hangs on something nobody knows yet ('if this vampire does not block this action, put this card on them'): a vampire that has one may play it all the same, and one too many is burned [ANK 20260805, usenet.krcg.org/t/vekn-83144/#m9]. Not a referendum's passing [LSJ 20040730-2], nor an action's own success
  const PUT=/\b(?:[Pp]ut|[Pp]lace) this card(?: (?:with|and) [^.;]*?(?: on it)?)? (on|onto|in|into) ([^.;]*)|\bthis card is put (on|onto|in|into) ([^.;]*)|\bGive this card (to) ([^.;]*)|(?:^|\. |\bbut )[Pp]lay (on) ((?:an?|any) [^.;]*)/;
  function puts(text, at, p, types){                                                             // where the card goes: { to: 'self' (the minion that plays it) | 'actor' (the acting minion of somebody else's action) | 'foe' (the opposing minion) | 'chosen', want | 'seat' (another Methuselah's side) | 'play' }, or null: it is used once and goes to the ash heap. locked: it comes in locked; gone: it leaves the game; when: a condition the player has to answer
    const T=types||[], S=said(text, at), own=said(text, at, true), J=S.join(' '); if(T.indexOf('Equipment')>=0 || T.indexOf('Retainer')>=0){ const m=/^(?:\[[^\]]+\] )?Put [^.()]*? on ((?:a|any) (?:ready )?(?:minion|vampire)\b[^.()]*)/m.exec(S.join('\n')); return m ? { to:'chosen', want:want(m[1].replace(/ (?:and|with|to)\b.*$/,'')) } : { to:'self' }; } if(T.indexOf('Ally')>=0 || T.indexOf('Event')>=0) return { to:'play' }; if(T.indexOf('Power')>=0) return { to:'self' }; if(T.indexOf('Conviction')>=0) return { to:'chosen', want:want('an imbued you control') };
    const chain=[own.join(' ')].concat(S.filter(x=>own.indexOf(x)<0).reverse()); let r=null; for(const b of chain){ if(b && (r=place(b, J, p, T, text, at))) break; }      // its own line first: 'As above, but put this card on ...'
    if(!r) return /\bRemove this card from the game\b/.test(own.join(' ')||J) ? Object.assign({ to:'gone' }, /\bRemove this card from the game, even if the action\b[^.]*\bfails\b/.test(J) ? { even:true } : null) : /\b(?:this card|it) becomes? an? (?:ally|retainer|equipment)|\bThis card represents? /.test(J) || stays(text, at) ? { to:'play' } : null; return r;
  }
  function place(b, J, p, T, text, at){
    const m=PUT.exec(b); if(!m) return null; const prep=m[1]||m[3]||m[5]||m[7], w0=m[2]||m[4]||m[6]||m[8], rest=b.slice(m.index), pre=b.slice(0, m.index).replace(/\([^)]*\)/g,'').split(/(?<=\.)\s+/).pop(); if(m[7] && !/\bwith this (?:card|vampire|minion)\b/.test(J)) return null;
    const o={}, k=/(?:^|\b)[Ii]f ([^.]*?),? (?:(?:you|this \w+|he or she) (?:can|may) )?$/.exec(pre), z=/ after action resolution if ([^.]*)/.exec(rest), vote=T.indexOf('Political Action')>=0;        // 'if' in front of it: the player is asked. An action card is put where it goes when its action succeeds, so 'if successful' says nothing new there; a modifier and a referendum's card wait for it
    if(k && !(p==='action' && !vote && /\bsuccessful\b/.test(k[1]))) o.when=k[1].split(/, (?=this |you |they )/)[0]; else if(/\b(?:Successful referendum means|referendum (?:is successful|passes|succeeds))\b/i.test(pre)) o.when='this referendum passes'; else if(z) o.when=z[1];
    if(/^(?:play|[^,.]*,) locked\b/.test(w0)) o.locked=true; const go=(to, w)=>Object.assign({ to }, w ? { want:w } : {}, o), theirs=()=>go('seat', want('another Methuselah'));
    if(m[5]) return /^(?:another Methuselah|a Methuselah)\b/.test(w0) ? theirs() : /^the controller of the acting minion\b/.test(w0) ? go('actorSeat') : go('play');
    if(/^in/.test(prep)) return /^play in your uncontrolled region\b/.test(w0) ? Object.assign(go('play'), { unc:true }) : /^your ready region\b/.test(w0) ? go('play') : !/^play\b/.test(w0) ? null : /\bunder the control of the acting minion's controller\b/.test(rest) ? go('actorSeat') : /\bunder (?:the control of|another|that) /.test(rest) || /\bcontrolled by (?:the chosen|another|that) Methuselah\b/.test(w0) ? theirs() : go('play');
    const w=w0.replace(/ (?:and (?!\/or)|to represent\b|to make\b|to give\b|with (?!(?:an? )?capacity|superior |a title|[A-Z][\w ]*? \[)|after |then |instead\b|as a |\(|, (?:and|if|then|with|whether|unlock)).*$/,'').replace(/,? locked$/,'').trim(), them=/^(?:him or her|them|her|him)\b/.test(w);
    if(them && /\bthis (?:acting |reacting )?(?:vampire|minion)\b(?!.*\b(?:that|the chosen|the opposing|the acting) )/.test(pre)) return go('self');                       // 'if this vampire does not block, put this card on them'
    if(/^the action card\b/.test(w)) return go('chosen', want('a card in play')); if(/^(?:the|this) opposing\b/.test(w)) return go('foe'); if(/^(?:the|this) acting\b/.test(w)) return go(p==='reaction' || p==='master' ? 'actor' : 'self'); if(p==='reaction' && !/\b[Cc]hoose /.test(J) && (/^that (?:vampire|minion)\b/.test(w) || (them && /\b[Tt]he (?:hunting|acting) /.test(pre)))) return go('actor'); if(/^this\b/.test(w) || /^the vampire who brought/.test(w)) return go('self');
    if(them && p==='action' && !/\b[Cc]hoose |\bthe chosen\b|\u24b9/.test(J)) return go('self'); if(/^the vampire\b/.test(w) && p==='combat') return go('self'); if(/^(?:an?|any|another|one|1) /.test(w)){ const x=want(w), h=/ with (at least \w+|no) ([A-Z][\w' ]*?)(?: and (at least \w+|no|\w+) ([A-Z][\w' ]*?))?$/.exec(w0); if(h && w0.indexOf(w+' with ')===0){ x.raw=w0; [[h[1], h[2]], [h[3]||'', h[4]]].forEach(k=>{ if(k[1]) (x.wears=x.wears||[]).push({ name:k[1], n:k[0]==='no' ? 0 : COUNT[k[0].replace('at least ','')]||int(k[0].replace('at least ',''))||1 }); }); } return go('chosen', limit(x, text)); }          // 'a Laibon with at least three Aye and three Orun', 'a Laibon with no Aye and no Pallid': cards that lie on it, by name
    return them || /^(?:that|the chosen|the target|the (?:vampire|minion|ally|location|weapon|Sabbat vampire))\b/.test(w) ? go('chosen', limit(named(w, J)||want('a minion'), text)) : go('play');
  }
  const COUNT={ a:1, one:1, two:2, three:3, four:4, five:5 };
  function limit(w, text){                                                                       // a limit that is printed in a sentence of its own: 'Cannot be put on a vampire with superior Dominate [DOM].', 'Not usable on an infernal minion.'
    const L=[]; String(text||'').split(/\n|(?<=\.)\s+/).forEach(s=>{ const m=/^(?:This card )?(?:[Cc]annot be (?:put|placed|played) on|Not usable on) (an? [^.]*)\.?$/.exec(s.trim()); if(m) m[1].split(/, (?:nor |or )?(?=an? )|,? (?:nor|or) (?=an? )/).forEach(x=>{ const y=want(x); if(!y.left) L.push(y); }); }); if(L.length) w.nots=L; return w;
  }
  const PICK=/\b(?:[Cc]hoose|[Ff]orce|(?:[Cc]ancel|[Cc]hange) the votes and ballots of|blood from this \w+ to|[Uu]nlock this [\w ]*? and|[Mm]ove [^.;]*? from the blood bank to|[Mm]ove|[Ff]rom|[Gg]ive|[Uu]nlock|[Ll]ock|[Bb]urn|[Ss]end|[Ss]teal|[Rr]escue|[Rr]emove|[Tt]ake control of|[Aa]dd (?:up to )?(?:\d+|X) (?:blood|life|blood or life)(?: from the blood bank)? to|[Pp]ut (?:this card )?on(?:to)?|[Pp]ut 1 \w+ counter on|(?:damage|blood|life|counters?) (?:on|to)|(?:[Ee]nter|enters) combat with(?: and lock)?|\u24b9) ((?:an?|any|another|one of your) [^.;(]*)/g;
  function phrase(x){                                                                            // the object of a verb, cut where the sentence goes on
    return x.replace(/(?<!\bwith 0),? or (?:burn|lock|take|move|send|steal|put|unlock|give|do|inflict|equip|choose|\d+ (?:life|blood))\b.*$/,'').replace(/ [+\u2212-](?:\d|X).*$/,'').replace(/ (?:and (?!\/or)|to (?!the target)|with this\b|with (?!(?:an? )?capacity|superior |a title|a locked|0 or|[A-Z][\w ]*? \[)|gains?\b|gets?\b|burns?\b|until\b|for each\b|for the\b|who entered\b|if\b|as\b|then\b|into\b|instead\b|equal\b|during\b|since\b|by\b(?<!controlled by)(?<!played by(?= another Methuselah))).*$/,'').replace(/,(?! (?:non-|an? |or |[a-z]+ or |justicar|equipment|retainer|location|ally|mortal|ghoul|mage|wraith|zombie|werewolf|mummy|demon|changeling|[A-Z]\w+(?: antitribu)?(?:, | or ))).*$/,'').replace(/,\s*$/,'').trim();
  }
  const TAKES=/^(?:[Ss]teal|[Tt]ake control of)\b/;                                               // what you steal or take control of is somebody else's
  function objects(J){ const L=[]; let m; const re=new RegExp(PICK.source,'g'); while((m=re.exec(String(J||'')))){ const x=phrase(m[1]); re.lastIndex=m.index+m[0].length-m[1].length+(/\b(?:blood|life|pool|counters?)\b/.test(x) && / from an? /.test(x) ? 1 : Math.max(1, x.length)); if(/^(?:an?|any|another|one of your) \S/.test(x)){ const rest=/^[^.;]*/.exec(J.slice(m.index))[0].slice(m[0].length-m[1].length+x.length), w=/\bash heap\b/.test(rest) && /\b(?:from|in) (?:your|any|an|another|his|her|their)\b[^,]*\bash heap\b/.test(rest) && !/\b(?:to|into) (?:your|their|its) [^,]*ash heap\b/.test(rest) || /\bburned (?:from play )?since\b/.test(rest) ? { raw:x, kind:'off', side:/\byour ash heap\b/.test(rest) ? 'mine' : undefined } : want(x); if(TAKES.test(m[0]) && !w.side && w.kind!=='off') w.side='others'; L.push({ w, at:m.index, x }); } } return L; }
  function lies(s){ return s.replace(/^((?:\u24b9 )?(?:Steal|Burn|Move)) (?:an? )?(equipment|retainer|weapon) from (?=an? )/,'$1 an $2 on '); }   // 'Steal equipment from an ally.': the equipment is what it is aimed at
  function orders(J){ return String(J||'').split(/\n|(?<=[.:])\s+/).map(s=>s.replace(/^(?:Lock this|This \w+ burns? \d+ blood) (?:[^.]*? )?to (?=(?:unlock|lock|burn|give|add|move) an)/,'\u203a ').replace(/^\u203a (\w)/, (x,c)=>c.toUpperCase()).replace(/^An? ([^.]*? you control) gets \+.*$/,'Choose an $1.')).map(lies).filter(s=>/^(?:\u24b9 )?(?:Choose|Unlock|Lock|Burn|Send|Steal|Rescue|Remove|Take control of|Add|Move|Give|Put 1|Force|(?:Cancel|Change) the votes and ballots of)\b(?! (?:to|this (?!\w+(?: \w+)? and another)|it|during|for|when|if|instead|and burn)\b)/.test(s)).join(' '); }   // what happens as it is played: sentences that begin with an order. 'You can lock this card to ...' is said by a card that is in play
  function real(w){ return !!w && !(w.kind==='other' && !w.any && (!w.what || w.what==='member' || (w.what==='card' && (w.left || !/\bcards?\b/.test(w.raw))))) && !/\bcard by name\b/.test(w.raw) && !/^(?:an?|any|another) (?:Discipline|title|city|clan|sect|round|number|combat|action|card (?:name|type)|circle|referendum|deck|token|counter|path)\b/i.test(w.raw); }
  function aimed(J){ const x=objects(J).find(k=>real(k.w) && k.w.kind!=='off' && k.w.kind!=='seat'); return x ? x.w : null; }   // the first thing in play a text chooses: 'Choose a ready vampire.', 'from a vampire you control', the object of a directed action
  function named(w, J){                                                                          // 'that vampire', 'the chosen Toreador': the nearest thing of that kind the text named before
    const n=(/\b(?:that|chosen|target|the) ((?:[A-Z]\w+ ?)+(?:antitribu)?|vampire|minion|ally|location|justicar|weapon|equipment)/.exec(w)||[])[1]||'', i=J.indexOf(w), L=objects(J).filter(k=>real(k.w) && k.w.kind!=='seat'), B=L.filter(k=>i<0 || k.at<i), key=n.trim().toLowerCase(), hit=[...B].reverse().find(k=>key && k.x.toLowerCase().indexOf(key)>=0)||B[B.length-1]||L[0], out=/\bafter you move (an? [^.]*?) from your uncontrolled region to your ready region\b/.exec(J); if(hit && hit.w.kind==='off' && out && hit.x.indexOf(out[1])===0) return Object.assign(want(out[1]+' you control'), { ready:true }); if(hit) return hit.w; { const z=[...J.slice(0, i<0 ? undefined : i).matchAll(/\b(an? [^.;,]*?\b(?:vampire|minion|ally|location)\b(?: controlled by [a-z ]+? Methuselah| you control)?)/g)].filter(q=>!key || q[1].toLowerCase().indexOf(key)>=0).pop(); if(z) return want(z[1].replace(/^.* (?:at|on) (?=an? )/,'')); }
    if(clansIn(n).length) return want('a '+n.trim()); return n ? want('a '+n.trim().toLowerCase()) : null;
  }
  const ELSE=/\bor (?:\u24b9 )?(?:to )?(?:put|move|burn|equip|unlock|lock|steal|send|choose|give|add|do|inflict|take|remove|enter|search|draw|gain|bleed|play|employ|recruit|cancel)\b|\bAlternatively\b|\b[Aa]lso usable\b|\binstead\b/;   // the card has something else to do, too
  function mustName(text, at, p, types, w){                                                      // is the one it names (w, of aim or pollWant) one it cannot do without? 'A card whose text names the object it acts on cannot be played when no such object exists' [advanced:1.6.5]. Not when it has another thing to do, when it lies on the table by itself, waits for something, names just any card (a vampire is one), or says more of it than is understood here
    if(!w || w.left || w.kind==='seat' || w.kind==='off' || (w.any||[w]).some(a=>a.what==='card' && !a.on && !w.on)) return false; const vote=(types||[]).indexOf('Political Action')>=0, U=puts(text, at, p, types); if(U && !vote && (U.to!=='chosen' || U.when || p==='modifier' || p==='reaction')) return false;
    const L=sents(said(text, at).join('\n')), i=U ? L.findIndex(s=>s.indexOf(w.raw)>=0) : -1; return !ELSE.test((i<0 ? L : L.slice(0, i+1)).join(' '));
  }
  function pollSeat(text, at){ const m=/(?:^|[.\n] ?)Choose a Methuselah who has (more|less|fewer) pool than you\b/.exec(said(text, at).join('\n')); return m ? (m[1]==='more' ? 'more' : 'less') : ''; }   // a referendum that chooses a Methuselah by the pool: with nobody like that it cannot be called [advanced:3.7.5.2]
  function brings(text){                                                                          // a master that brings a minion's card into play without an action: 'Lock a ready unlocked Anarch you control. That Anarch recruits or employs an ally or retainer from your hand (...). This is not an action and cannot be blocked.' -> { kinds: the types it may be, lock }, or null
    const t=String(text||''), m=/^That \w+ (recruits or employs an ally or retainer|recruits an ally|employs a retainer) from your hand\b[^.]*\. This is not an action\b/.exec(t.slice(Math.max(0, t.search(/\bThat \w+ (?:recruits|employs) /)))); return m ? { kinds:/^r.*\bor retainer/.test(m[1]) ? ['Ally','Retainer'] : /ally/.test(m[1]) ? ['Ally'] : ['Retainer'], lock:/\bLock a ready unlocked [^.]* you control\./.test(t) } : null;
  }
  function pair(text){ const m=/\bChoose two (ready [A-Z]\w+(?: antitribu)?) you control, put this card in play, and lock one of the two\b/.exec(String(text||'')); return m ? want('a '+m[1]+' you control') : null; }   // Toreador Grand Ball: two of yours, one stays locked and the other cannot be blocked
  const GOOD=[/\b(?:gets|has|gains|[Tt]hey (?:get|gain)|to get) (?:\+\d|1 level|one level|superior|an? (?:additional|optional)|\d+ additional|flight|enough blood|(?:a|\d+) blood|the same amount of blood)/,/\b(?:1|one) level of\b|\bcapacity increases\b|\b[Aa]dd (?:up to )?\d+ (?:additional )?(?:blood|life)\b|\bcosts? this \w+ (?:-\d|\d+ (?:less|fewer))|\bto have \d+ additional capacity\b|\bthat ally is not burned\b/,
    /\bcan (?:prevent|unlock)\b|\bto prevent \d|\b[Uu]nlock an?(?:other)?\b|\b[Rr]escue\b|\b[Gg]ive (?:this|that|the|an?|any|another) [^.]*?\+\d/,/\b(?:cannot|must burn \d+ (?:blood|pool)[^.]*? to) (?:attempt to )?block (?:the actions of )?th(?:is|at) (?!acti)[^.]*|\bthe blocking minion's controller burns \d+[^.]*/,
    /\b(?:may|can) play (?:other copies|cards that require|combat cards)\b|\bThis [^.]*?\b(?:can|may) (?:enter combat with an?y? |lock any\b|lock this card to\b)|\bmove \d+ blood from this vampire to their pool\b/,/\bto represent (?:the |an? )?[^.;]*?\btitle\b[^.;]*|\b(?:The (?:attached|chosen) \w+|The \w+ with this card|He or she|They) (?:can|may) enter combat with (?:an?|any) (?!(?:attached|chosen)\b)[^.;]*|\bis a (?:Seraph|Templar)\b|\bany vampire attempting to block (?:that|the chosen) vampire burns \d+ blood\b|\bIf a vampire blocks this vampire, the blocking vampire burns \d+ blood\b|\bif the \w+ with this card is ready, you (?:may|can)\b|\b[Tt]heir controller gains pool\b|\binflicts \+\d damage\b|\binstead return it to your hand\b/];
  const POLLS=/[^.\n]*\bcannot cast votes(?: or ballots)?\b[^.\n]*\.|\bIn this referendum, [^.\n]*\.|\bBlood hunts cannot be called (?:on|against) [^.\n]*\.|[^.\n]*\bcannot commit diablerie\b[^.\n]*\.|\bVampires attempting to block (?:the attached|this) [^.\n]*\./g;   // what a card that goes on somebody says of others, of its own referendum, or that is no great harm
  function helps(text, at){                                                                      // does it do good to the one it is played on? Then mine come first on the list; anybody's vampire is still a legal target [rulebook:targeting-of-cards]. What the text says for it is taken out before the harm is looked for ('Allies cannot block this Anarch.' forbids others something), and so is what the acting minion gets
    const J=said(text, at).join(' ').replace(POLLS,' ').replace(/\b[Tt]h(?:e|is) acting [^.;]*?(?:gets?|gains?|has) [^.;]*|\bThis card does(?: not|n't) unlock as normal|\b(?:This|That|The) [^.]*?(?:can|may) burn (?:this card|\d+ blood)[^.]*\./g,' '), rest=GOOD.reduce((t,re)=>t.replace(new RegExp(re.source,'g'),' '), J);
    return rest!==J && !/-\d+ (?:bleed|stealth|intercept|strength|vote)|\bcannot\b|\bburns \d|\btakes \d+ (?:unpreventable )?(?:environmental )?damage\b|\bdoes(?: not|n't) unlock\b|\bloses\b/.test(rest);
  }
  /* 'Enter combat with': only ready minions fight, and never two of the same Methuselah's [rulebook:combat] */
  function aim(text, at, p, types){                                                              // 'As above, but the vampire need not be younger.'
    let w=aimAt(text, at, p, types); const own=said(text, at, true).join(' ');
    if(p==='action') said(text, at).forEach(l=>{ const sw=/^As (?:above|(?:\[[^\]]+\] ?)+above), (but|or) ((?:enter combat with|burn|move|steal|lock|unlock|send) (?:an?|any) [^.]*)/.exec(l), x=sw && (firstOf(sw[2])||{}).w; if(!x || x.kind==='seat' || x.kind==='off') return;          // 'As [spi] above, but enter combat with any ready minion controlled by another Methuselah.': that one instead of the lower level's; 'or move a card ...': either
      if(/^enter combat/.test(sw[2])){ x.ready=true; if(!x.side) x.side='others'; } w=limit(sw[1]==='or' && w ? either([w, x]) : x, text); });
    if(w && w.kind!=='seat' && /\bneed not be younger\b|\bcan be the same age or older\b/.test(own)){ delete w.younger; (w.any||[]).forEach(a=>delete a.younger); } return w;
  }
  function aimAt(text, at, p, types){                                                              // whom the player has to name as the card is played: a want, or null. [rulebook:targeting-of-cards]
    const S=said(text, at), own=said(text, at, true).join(' '), J=S.join(' '), T=types||[]; if(T.indexOf('Political Action')>=0) return null;                          // what a referendum chooses belongs to its terms, after the action succeeded [rulebook:1-choose-the-terms]
    const w=puts(text, at, p, T); if(w && (w.to==='chosen' || w.to==='seat')){ if(p==='action' && w.want && !w.want.side && /\u24b9 Enter combat with an? /.test(J)){ w.want.side='others'; w.want.ready=true; } return w.want; } if(p==='combat' || p==='conviction') return null;
    if(p==='modifier' || p==='reaction'){                                                               // 'Choose a younger vampire. The chosen vampire cannot block this action.', 'Give another ready minion +1 intercept.'
      if(/\bapply the following effect\b/.test(J)) return null; const pick=x=>{ const c=/(?:^|\. |\b(?:but|and) )([Cc]hoose (?:an?|any|another) [^.]*)/.exec(x), L=c ? objects(c[1]) : objects(orders(x)), k=L.find(o=>real(o.w)); return !k || k.w.kind==='seat' || k.w.kind==='off' || k.w.kind==='other' || /\b(?:acting|blocking|opposing|this (?:vampire|minion|\w+ing))\b/.test(k.w.raw) || (k.w.left && /\bcontrolled by the target\b/.test(k.w.raw)) ? null : k.w; }; let u=null; for(const l of S.slice().reverse()) if((u=pick(l))) break; return u ? limit(u, text) : null; }
    if(T.indexOf('Equipment')>=0 || T.indexOf('Retainer')>=0 || T.indexOf('Ally')>=0) return null;
    const bl=BLEED.exec(own)||BLEED.exec(J); if(bl) return /\b(?:any|a) Methuselah\b/.test(bl[1]) ? { raw:'any Methuselah', kind:'seat', side:'others' } : /\byour predator or prey\b/.test(bl[1]) ? { raw:'your predator or prey', kind:'seat', side:'beside' } : null;
    if(p==='action'){                                                                                    // a directed action is taken at somebody [rulebook:3-minion-phase]: what its first sentence names -- a minion, a card, or only a Methuselah
      if(/\ball Methuselahs are chosen\b/.test(own)) return { raw:'every Methuselah it names', kind:'seat', side:'all' };
      const mark=x=>/\bAlternatively\b[^.]*\u24b9/.test(x) || !OWN_D.test(x) ? -1 : x.search(OWN_D), line=mark(own)>=0 && !/\u24b9 As (?:above|\[)/.test(own) ? own : J, i=mark(line), first=(orders(own)||orders(J)||own||J).split(/(?<=\.)\s+/)[0]; if(i>=0){ const S2=line.slice(i+2).split(/(?<=\.)\s+/), x=lies('\u24b9 '+S2[0].trim()).slice(2), x2=S2.slice(0,2).join(' '); if(EVERY.test(x2)) return { raw:'every Methuselah it names', kind:'seat', side:'all' };
        const w1=union('\u24b9 '+x.replace(/^\s+/,''), / or $/.test(line.slice(0, i)) ? orders(line.slice(0, i).replace(/ or $/,'.')) : '')||(firstOf(x)||{}).w; if(w1 && w1.kind!=='off'){ if(/Enter combat with/.test(x)){ (w1.any||[w1]).forEach(a=>{ if(a.kind!=='other') a.ready=true; }); w1.ready=true; if(!w1.side) w1.side='others'; } return limit(w1, text); }
        if(/\b(?:[Yy]our|their) prey\b/.test(x2) || (w1 && w1.side==='prey')) return { raw:'your prey', kind:'seat', side:'prey' }; if(w1 && w1.kind==='off' && w1.side==='mine') return null; return { raw:'a Methuselah', kind:'seat', side:'others' }; }
      if(/^(?:Each other Methuselah (?!can\b|chooses\b)|(?:Lock|Burn|Take control of) all\b)/.test(own) || /^(?:Lock|Burn|Take control of) all\b/.test(first)) return { raw:'every Methuselah it names', kind:'seat', side:'all' };       // an action with several targets is directed at every Methuselah controlling one of them [advanced:3.1.5]
      const c=/ and ([Cc]hoose (?:an?|any|another) [^.]*)/.exec(J), u=union(orders(own))||union(orders(J))||(c ? union(c[1]) : null); return u && u.kind!=='off' && !/\b(?:acting|this)\b/.test(u.raw) ? limit(u, text) : null; }
    if(p==='master') return limitOr(aimed(orders(J))||(z=>z ? want(phrase(z[1])) : null)(/(?:^|\. )Play on (an? [^.;,]*)/.exec(J)||/\bits controller chooses (an? [^.;,]*? they control)\b/.exec(J)), text)||(/\b[Cc]hoose (?:a|any|another) Methuselah\b/.test(J) && !stays(text, at) || /\bput this card in play and choose a Methuselah\b|\bpool to a Methuselah\b|\bwith another Methuselah\b/i.test(J) ? { raw:'a Methuselah', kind:'seat', side:'others' } : null); return null;
  }
  const BLEED=/(?:^|\. |\u24b9 |\bor )[Bb]leed\b(?! actions?\b)([^.]*)/, EVERY=/\b(?:[Ee]ach other Methuselah|[Ee]ach Methuselah's hand|[Bb]urn all\b[^.]*\bcontrolled by other Methuselahs|[Aa]ll (?:other )?Methuselahs|[Ll]ock all|[Aa]ll younger|one or more|(?:X-1|up to \w+) \w+ or [^.]*and\/or prey)\b/;
  function union(x, more){                                                                       // the object of the first order in x; with ' or ' between two of them, either: 'Send a Toreador into torpor or burn a location that requires a Toreador'. more: what stands in front of the sign, which is not directed (free) and may well be done to one of mine: 'Unlock a younger vampire or \u24b9 burn a location.'
    const get=t=>objects(t).filter(k=>real(k.w) && k.w.kind!=='seat'), L=get(x), A=[]; if(more) get(more).slice(0,1).forEach(k=>A.push(Object.assign({}, k.w, { free:true }))); L.forEach((k,i)=>{ if(!i || (A.length===i+(more ? 1 : 0) && / or /.test(x.slice(L[i-1].at, k.at)) && !/ and |\. /.test(x.slice(L[i-1].at, k.at)))) A.push(k.w); }); if(!A.length) return null; if(A.length===1 || A[0].kind==='off') return A[0];
    return either(A);
  }
  function either(A, raw){                                                                       // one of several wants
    const side=A.every(w=>w.side===A[0].side) ? A[0].side : undefined, alt=[]; A.forEach(w=>(w.any||[w]).forEach(a=>alt.push(Object.assign({}, a, { side:side ? undefined : w.side, zone:w.zone, min:a.min||w.min, max:a.max||w.max, req:w.req, notreq:w.notreq, on:w.on })))); const K=[...new Set(alt.map(a=>a.kind))];
    return { raw:raw||A.map(w=>w.raw).join(' or '), side, kind:K.length===1 ? K[0] : K.every(k=>/^(?:minion|vampire|ally)$/.test(k)) ? 'minion' : 'mixed', any:alt, left:A.map(w=>w.left||'').join(' ').trim()||undefined };
  }
  function limitOr(w, text){ return w ? limit(w, text) : null; }
  function firstOf(x){ const m=/\b((?:an?|any|another) [^.;(]*)/.exec(x), w=m && want(phrase(m[1])); return w && real(w) ? { w } : null; }
  function counters(text, at, x){ const s=starts(text, at, x); return s && !s.each ? s.n : 0; }     // how many counters it starts with
  function starts(text, at, x){                                                                  // what a card has on it as it comes into play: { n, kind:'counter'|'blood'|'life', each }, or null. 'Put this card in play with 4 counters.', '... with 4 blood.', 'Put 5 blood on this card when it is played.', '... and move 5 blood from the blood bank to this card.', 'it becomes a mortal ally with 1 life'. x: the X it was played for ('move 2X blood'). each: 'Each Ravnos you control' = one for each of them. Any other number that has to be counted first is the player's
    const W={ a:1, an:1, one:1, two:2, three:3, four:4, five:5 }, num=v=>{ const m=/^(\d*)X(?:\+(\d+))?$/.exec(v); return m ? (int(x)>0 ? (+m[1]||1)*int(x)+int(m[2]) : 0) : W[v]||int(v); }, N='(\\d+|\\d*X(?:\\+\\d+)?|an?|one|two|three|four|five)'; let o=null;
    said(text, at).forEach(l=>sents(l).forEach(s=>{ let m, n; if(/\bwhere X is\b/.test(s)) return;
      if((m=/\bin(?:to)? play with (?:1|a) (counter|blood)(?: on it)? for each ((?:[A-Z][\w']+(?: antitribu)?)(?: and [A-Z][\w']+)?) you control\b/.exec(s))){ o={ n:1, kind:m[1], each:'Each '+m[2]+' you control' }; return; }
      if(!(m=/\b(?:[Pp]ut|[Pp]lace|[Cc]omes into play)\b[^.]*?\bwith (\d+) (?:\w+ )?(counter)s?\b(?! (?:on it )?for each)/.exec(s)||/\b[Pp]ut this card in(?:to)? play with (\d+) (blood)(?=[.;])/.exec(s))) m=new RegExp('(?:^|\\band |, )(?:[Pp]ut|[Mm]ove) '+N+' (?:(blood)(?: counters?)?|(?:\\w+ )?counters?)(?: from the blood bank)? (?:on|to) (?:this card|the [A-Z][\\w ]*?)(?: when it is played)?[.]?$').exec(s);
      if(m && !/^(?:During|When|Whenever|After|Each|For each|If (?!this (?:action|referendum)))\b/.test(s)){ n=num(m[1]); if(n) o={ n, kind:m[2]==='blood' ? 'blood' : 'counter' }; }
      else if((m=/\b(?:[Tt]his card (?:then )?represents|(?:this card|it) becomes) an? [^.;]*?\bally with (\d+) life\b/.exec(s)) && !/^(?:During|While|After)\b/.test(s)) o={ n:+m[1], kind:'life' }; })); return o;
  }
  function pollWant(text, at, types){                                                            // whom a referendum chooses: that is one of its terms, set before the polls open [advanced:3.7.5.2]. { want, put (the card goes on that one when it passes) }, or null: several at once, a Methuselah or a clan are the caller's to write down
    if((types||[]).indexOf('Political Action')<0) return null; const U=puts(text, at, 'action', types); if(U && U.to==='chosen'){ if(U.want && !(U.want.sects||[]).length && /\brepresent the unique Camarilla title of [A-Z][\w ]* Justicar\b/.test(String(text||''))) U.want.sects=['Camarilla']; return { want:U.want, put:true }; }   // only a Camarilla vampire can be chosen for a Justicar, whether the card says so or not [LSJ 20041026]
    const m=/(?:^|[.\n] ?)Choose (an? [^.;,]*)/.exec(said(text, at).join('\n')), w=m && !/\band an?\b|\bor (?:a )?(?:retainer|location)\b/.test(m[1]) ? want(m[1]) : null; return w && /^(?:vampire|minion|ally)$/.test(w.kind) ? { want:w, put:false } : null;
  }
  function unfit(w, m, side, by){                                                                // why this minion is not what the text wants: [] or short reasons. side: 'mine' | 'prey' | 'predator' | 'beside' (prey and predator at once) | 'others'; by: the minion that plays it. Only what can be seen is held against it
    if(!w) return []; if(w.kind==='other' || w.kind==='seat' || w.kind==='off') return ['is a minion']; const top=whose(w, side), out=top ? [top] : []; if(w.other && by && by===m) out.push('plays it'); if(w.zone==='torpor' && m.zone!=='torpor') out.push('is not in torpor');
    const R=(w.any||[w]).filter(a=>a.kind!=='other' && a.kind!=='seat').map(a=>traitsOf(a, w, m, by, side)); const best=R.sort((a,b)=>a.length-b.length)[0]; if(best) out.push(...best); else out.push('is a minion');
    (w.nots||[]).forEach(n=>{ if((n.any||[n]).some(a=>!traitsOf(a, n, m, by, side).length)) out.push(n.disc ? 'has '+(/^[A-Z]{3}$/.test(n.disc[0]) ? 'superior ' : '')+discNames(n.disc) : 'is '+n.raw); }); return [...new Set(out)];
  }
  function whose(w, side){                                                                       // on whose side it has to be
    if(!w.side || w.side==='all') return ''; if(w.side==='mine') return side==='mine' ? '' : 'is not yours'; if(side==='mine') return 'is yours'; if(w.side==='prey') return side==='prey' || side==='beside' ? '' : 'is not your prey\u2019s'; if(w.side==='predator') return side==='predator' || side==='beside' ? '' : 'is not your predator\u2019s'; if(w.side==='beside') return side==='prey' || side==='predator' || side==='beside' ? '' : 'is neither your prey\u2019s nor your predator\u2019s'; return ''; }
  function traitsOf(a, w, m, by, side){                                                                // one alternative (a) of a want (w) against a minion
    const out=[], v=!!m.vampire, get=k=>a[k]!==undefined ? a[k] : w[k], some=(L, f)=>(L||[]).some(f); if(a.kind==='vampire' && !v) return ['is not a vampire']; if(a.kind==='ally' && (v || m.imbued)) return ['is not an ally']; if(a!==w){ const x=whose(a, side); if(x) out.push(x); if(a.zone==='torpor' && m.zone!=='torpor') out.push('is not in torpor'); if(a.other && by && by===m) out.push('plays it'); }
    if(some(a.breeds, x=>true) && !some(a.breeds, x=>isA(x, m))) out.push('is no '+a.breeds.join(' or ')); if(get('ready') && m.zone!=='ready') out.push('is in torpor'); if(get('locked')===true && !m.locked) out.push('is not locked'); if(get('locked')===false && m.locked) out.push('is locked');
    if(v || a.kind!=='minion'){ const cap=int(m.cap); if(cap){ const lo=get('min'), hi=get('max'); if((lo && cap<lo) || (hi && cap>hi)) out.push('has capacity '+cap); if(by && by.cap && m!==by){ if(get('younger') && cap>=by.cap) out.push('is not younger'); if(get('older') && cap<=by.cap) out.push('is not older'); } else if(by && m===by && (get('younger') || get('older'))) out.push('plays it'); } }
    const ti=String(m.title||'').toLowerCase(), tit=x=>x==='bishop' ? /\bbishop\b/.test(ti) : ti.indexOf(x)>=0; if(get('titled')===true && !ti && !(a.titles||[]).length) out.push('has no title'); if(get('titled')===false && ti) out.push('has a title'); if((a.titles||w.titles||[]).length && !(a.titles||w.titles).some(tit)) out.push('is no '+(a.titles||w.titles).join(' or ')); some(get('nottitles'), x=>tit(x) && out.push('is '+an(x)));
    const cl=m.clans||[]; if((a.clans||[]).length && !a.clans.some(x=>cl.indexOf(x)>=0)) out.push('is not '+a.clans.join(' or ')); some(get('notclans'), x=>cl.indexOf(x)>=0 && out.push('is '+x)); if((a.sects||[]).length && m.sect!==undefined && a.sects.indexOf(m.sect)<0) out.push('is not '+a.sects.join(' or ')); some(get('notsects'), x=>m.sect===x && out.push('is '+x));
    some(a.words, x=>!isA(x, m) && out.push('is not '+x)); some(get('notwords'), x=>isA(x, m) && out.push('is '+x)); if(get('disc') && !get('disc').some(d=>has(m, d))) out.push('has no '+discNames(get('disc'))); if(w.path && m.path!==undefined && m.path!==w.path.replace(/^the /i,'')) out.push('does not follow the Path of '+w.path.replace(/^the /i,'')); if(w.maxBlood!==undefined && int(m.blood)>w.maxBlood) out.push('has '+int(m.blood)+' blood'); if(w.minBlood && int(m.blood)<w.minBlood) out.push('has no blood');
    if(by && m!==by && w.same==='clan' && !cl.some(x=>(by.clans||[]).indexOf(x)>=0)) out.push('is of another clan'); if(by && m!==by && w.same==='sect' && m.sect!==by.sect) out.push('is of another sect'); if(a.unique===true && /\b[Nn]on-unique\b/.test(m.text||'')) out.push('is not unique'); return out;
  }
  function suits(w, m, side, by){ return !unfit(w, m, side, by).length; }
  function hosted(h, c, side, by){ return h==='self' ? !!(by && c.host===by) : !!c.host && !unfit(h, c.host, side, by).length; }                // 'a card on an ally or younger vampire': c.host is the minion it lies on
  function asks(c, x){ return (c.clans||[]).indexOf(x)>=0 || (c.disciplines||[]).some(d=>(DISC[String(d).toLowerCase()]||'')===x); }
  function unfitThing(w, c, side, by){                                                               // the same for a card in play that is no minion. c: { types, text, clans }
    const L=(w.any||[w]).filter(a=>a.kind==='other'); if(!L.length) return ['is no minion']; const top=whose(w, side), out=top ? [top] : [], ok=L.some(a=>!whose(a, side) && !(a.on && c.host!==undefined && !hosted(a.on, c, side, by)) && thing(a.what||'card', c) && !(a.breeds||[]).some(b=>!new RegExp('\\b'+b+'\\b','i').test(breed(c.text))) && !(a.req && !asks(c, a.req)) && !(a.notreq && asks(c, a.notreq)) && !(a.unique===false && /\b[Uu]nique\b/.test(String(c.text||'').split('\n')[0])));
    if(w.on && !hosted(w.on, c, side, by)) out.push('lies on somebody else'); if(!ok) out.push('is no '+[...new Set(L.map(a=>a.what||'card'))].join(' or ')); return out;
  }

  /* What a successful action card leaves for its player to do: 'Add 3 blood to a younger vampire in your uncontrolled region.' Without what announced the action and what has been done by then (the bleed, the combat, the card's own place), and without what the card says once it lies in play */
  const DONE=/^(?:\+\d+ stealth )?(?:[\w-]+ ){0,2}action\.?$|^(?:Requires|Usable|Only (?:usable|one)|Not usable|Do not replace|You (?:may|can)(?:not)? (?:not )?play|Unique|Frenzy|Trifle|Contract|Boon|Title|Condemnation|More than one Discipline|An? (?:vampire|minion|Methuselah|Laibon|Black Hand vampire) can (?:have|play|perform)|Hunt(?: at \+\d+ hunt)?\.|Bleed(?:(?! and )[^.])*\.$|As (?:\[[^\]]+\] ?)*above, (?:but )?(?:bleed )?(?:at|with|for) (?:an additional )?\+\d+ (?:bleed|stealth|hunt)\.$|As (?:\[[^\]]+\] ?)*above, but this is an? \+\d+ stealth action\.$|The bleed is |The acting vampire leaves torpor\.$|Leave torpor\.$|This (?:card|bleed|is|action) |If more than \d+ pool is bled\b|Remove this card from the game\.|If (?:this action|the vampire|this hunt) is blocked\b|If the blocking minion\b)|\b(?:cannot block this action|during this action|is announced)\b|\bthis action is at \+\d+ stealth\b/i;
  const HEAD=/^(?:Master|Event|Out-of-turn|Trifle|Discipline|Path|Location|Haven|Archetype|Investment|Watchtower|Hunter-list|Advancement|Condemnation|Contract|Boon|Title|Unique|Gehenna|Transient|Inconnu|Government|Presence|Corruption|Regnant)\b[\w :,-]{0,40}[.:]$/i;   // 'Master: unique location.': what the card is, not what it does
  const ALSO=/\b[Pp]ut this card (?:on|in|under)\b.*?(?:,? (?:and|to|then) (you can )?|, )(?=(?:move|add|gain|burn|unlock|lock|draw|search|look|put|give|steal|choose|remove|take|send|discard|name)\b)(.*)$/;                                                                             // 'Put this card on a vampire you control and move 2 to 5 blood from that vampire to your pool.'
  const ATONCE=/^(?:[Yy]ou (?:can|may) )?(?:[Ss]earch your (?:hand|library|crypt)\b|[Mm]ove (?:up to )?\d+ blood from (?:the acting vampire|the bank) to this\b|put a master Discipline card from your hand on this new\b)|^Burn all other \w+ cards on this minion\b|^As (?:\[[^\]]+\] ?)*above, and (?:unlock this (?:acting )?(?:vampire|minion)\b|burn \d+ blood from any vampire\b)/;   // behind the card's own place, and still for now: 'Move up to 2 blood from the acting vampire to this new vampire.'
  const EVENT=/^(?:(?:this|that|the (?:acting|attached)) (?:\w+ )?(?:vampire|minion|ally|[A-Z]\w+) (?:takes|burns|gains|loses|unlocks|locks)|(?:he or she|they) (?:takes?|burns?|gains?|loses?|become Anarch|unlocks?|locks?)|(?:put|move|burn|lock|unlock|draw|search|add|gain|pay)|if this \w+ has \w+ copies)\b/;            // what follows its place behind a semicolon: '; this vampire takes 1 unpreventable damage' happens, '; you still control this card' is so
  const FOUGHT=/\b(?:that|this|resulting) combat\b|\bfirst round of combat\b|\bthe combat begins\b|\bstrike\b/, BEHIND=/\bat the end of (?:that|the|this) (?:combat|action)\b|\bafter (?:that |the )?combat\b/i;                                                      // what was for the combat, and what comes behind it
  function leaves(text, at, p, types, o){                                                          // o.fought: the card led to a combat, and that is over: what it says of the combat itself is no longer to do
    const U=puts(text, at, p||'action', types), out=[], cap=s=>s.replace(/^As (?:\[[^\]]+\] ?)*above, and (?=\w)/,'').replace(/^\w/, c=>c.toUpperCase()); let stop=false, hurt=false; if(p==='master' && U && !/\b[Pp]ut this card\b|\bthis card is put\b/.test(said(text, at).join(' '))) return '';   // a location: what it says is for as long as it lies in play
    said(text, at).join(' ').replace(/\u24b9 /g,'').replace(/\bmaster: (?=Discipline)/g,'master ').split(/(?<=[.:])\s+(?=[A-Z+])/).forEach(x=>{ const s=x.trim(); if(!s) return; if(stop){ if(ATONCE.test(s) || (hurt && /\bthis (?:\w+ )?damage\b/.test(s))) out.push(cap(s)); return; }
      if(/\b[Pp]ut this card\b|\bthis card is put\b/.test(s)){ if(U){ stop=true; const b=s.replace(/,? ?(?:and )?[Pp]ut this card\b.*$/,'').trim(), C=s.slice(s.search(/\b[Pp]ut this card\b|\bthis card is put\b/)).split(/; (?![^()]*\))/); if(/\bwhen you$/.test(b)) out.push(s); else if(b.length>8 && !/^As |^If |^In either case|\b(?:or|to|and|then|you can|you may)$/.test(b)) out.push(b.replace(/,$/,'')+'.'); const r=ALSO.exec(C[0]); if(r && !/\bcounters? on this card\b|\bfrom the blood bank to this card\b|\bthis card on\b/.test(r[2])) out.push((r[1] ? 'You can '+r[2] : cap(r[2])).replace(/\.?$/,'.')); C.slice(1).forEach(k=>{ if(!EVENT.test(k)) return; out.push(cap(k).replace(/\.?$/,'.')); if(/\bdamage\b/.test(k)) hurt=true; }); } return; }
      const y=s.replace(/^As (?:\[[^\]]+\] ?)*above, and (\w)/, (_, c)=>c.toUpperCase()).replace(/^Diablerize an? [^.,]*, and (\w)/, (_, c)=>c.toUpperCase()); if(/^Diablerize an? [^.,]*\.$/.test(y) || HEAD.test(y) || DONE.test(y) || /^Enter combat with an? [\w ,-]*(?:vampire|minion|ally)(?: controlled by [^.]*)?\.$/.test(y)) return; if(!out.length && /^As (?:\[[^\]]+\] ?)*above, but\b/.test(y)) return; out.push(y); });   // 'As above, and gain 1 pool.': the lines it builds on stand before it. 'As above, but ...' with nothing before it: what it changes has been done
    let L=o && o.fought ? out.filter(s=>BEHIND.test(s) || !(FOUGHT.test(s) || /^Enter combat with\b|^As (?:\[[^\]]+\] ?)*above\b/.test(s))) : out;
    L=L.filter((s, i)=>!(/^X is (?:the|equal|half)\b/.test(s) && !L.some((y, j)=>j!==i && /\bX\b/.test(y))));                                                                 // what X is, when nothing that is left has an X in it: it was the price
    if(o && o.fought){ if(L.every(s=>/^Choose\b/.test(s))) L=[]; } else if(L.length===1 && /^Choose\b/.test(L[0])){ const W=aim(text, at, p||'action', types), m=/^Choose ([^.;]*)\.$/.exec(L[0]); if(W && m && W.kind!=='off' && W.raw===want(phrase(m[1])).raw) L=[]; }   // 'Choose a vampire.' and nothing more: that was asked when the card was played
    return L.join(' ');
  }

  function stillSo(s, x){                                                                         // 'if only one combatant is ready': is that so now? x: { me, foe }: is this one ready. null: it asks nothing of them
    if(/\bif only one combatant is ready\b/.test(s)) return x.me!==x.foe; if(/\bif this (?:acting )?\w+ is ready and the opposing \w+ is not\b/.test(s)) return x.me && !x.foe; if(/\b[Ii]f this (?:acting )?\w+ is not ready\b/.test(s)) return !x.me; return null;
  }

  /* a minion's own way into combat ------------------------------------------------- */
  const RUSH=/\b(?:can|may|must)\b([^.;]*?)\benter combat with ([^.;]*?) as an? (?:\+(\d+) stealth )?(?:\u24b9 )?action(?: that costs (\d+) (blood|life|conviction))?/;
  const RUSH_A=/^(?:\[[^\]]+\]\s*)*As an? (?:\+(\d+) stealth )?(?:\u24b9 )?action(?: that costs (\d+) (blood|life|conviction))?, (.+?) (?:can|may)([^.;]*?) enter combat with ([^.;]*)/, RUSH_T=/^(?:\[[^\]]+\]\s*)*(.+?) (?:can|may) (?:take|perform) an? (?:\+(\d+) stealth )?(?:\u24b9 )?action to enter combat with ([^.;]*)/;
  const RUSHED=/^(?:this|that|the attached|the|him or her|him|her|them)\b(?!.*\b(?:prey|another)\b)(?: (?:vampire|minion|imbued|attached \w+))?(?: with this (?:card|equipment|retainer|location))?$/;   // 'the attached minion', 'him or her': the one who is attacked, not one who may attack
  function rushSay(text, f){                                                                     // the first sentence that lets somebody enter combat by an action: { st, cost, pay, want, who, twice: a vampire of no more than twice its own capacity, ask: what else it asks ('burn the Edge'), plus: more stealth against some ({ who, st }) }
    let out=null; String(text||'').split(/\n|(?<=\.)\s+/).some(s=>{ if(/^\[MERGED\]/.test(s)) return false; const s0=s; s=s.replace(LABEL,''); let m, r=null; if((m=RUSH_A.exec(s))) r={ who:m[4], ask:m[5], at:m[6], st:m[1], cost:m[2], pay:m[3] }; else if((m=RUSH_T.exec(s))) r={ who:m[1], ask:'', at:m[3], st:m[2] }; else if((m=RUSH.exec(s))) r={ who:s.slice(0, m.index), ask:m[1], at:m[2], st:m[3], cost:m[4], pay:m[5] }; if(!r) return false;
      const who=r.who.replace(/^(?:\[[^\]]+\]\s*)+/,'').trim().replace(/^.*[:;] /,'').replace(/^.*, (?:and )?/,''), at=r.at.replace(/ (?:if|unless|until|during|and) .*$/,''), two=/ no more than twice (?:his|her|their|its) capacity\b/; if(!f(who, at)) return false; const ask=String(r.ask||'').replace(/\bto have [A-Z]\w+ attempt\b/,' ').replace(/\b(?:to|also|each|attempt)\b/g,' ').replace(/\s+/g,' ').trim().replace(/ and$/,'').replace(/^burn it$/, x=>/^If you control the Edge\b/.test(s) ? 'burn the Edge' : x); out={ st:+(r.st||0), cost:+(r.cost||0), pay:r.pay||null, want:want(at.replace(two,'')), who, raw:s0.trim() }; if(two.test(at)) out.twice=true; if(ask) out.ask=ask; const plus=/; if that (?:vampire|minion) is (?:an? )?([A-Z][\w ]*?), this is an? \+(\d+) stealth action\b/.exec(s); if(plus) out.plus={ who:plus[1], st:+plus[2] }; return true; }); return out; }
  const MANY=/^(?:Any|any|Each|Every|All|Minions|Vampires|[A-Z]\w+ (?:antitribu )?vampires|Titled vampires|Anarchs|A ready|Brujah antitribu|[Tt]he chosen)\b/;
  function rushes(text, on){                                                                     // 'This ally can enter combat with a minion as a (D) action.' -> { st, cost, pay, want }, or null. on: the text stands on a card the minion bears ('The bearer can ...', 'The vampire with this card may ...'), else it is its own
    return rushSay(text, (who, at)=>!MANY.test(who) && !/^(?:During|If)\b/.test(who) && !RUSHED.test(at) && (on || !/\b(?:bearer|employer|with this (?:card|retainer|equipment)|attached)\b/.test(who)));
  }
  function rushedBy(text, name){                                                                 // what somebody's text, or a card on them, lets others do: 'Minions can enter combat with this vampire as a +1 stealth (D) action.' -> { st, cost, pay, who }
    const first=String(name||'').split(/[ ,]/)[0]; const r=rushSay(text, (who, at)=>MANY.test(who) && (RUSHED.test(at) || (!!first && at===first))); if(r) r.want={ raw:r.want.raw, kind:'minion' }; return r;
  }
  function rushOne(text){                                                                        // a card on somebody that lets one vampire alone into combat with them: 'Choose a ready Banu Haqim you control and put this card on ... The chosen Banu Haqim can enter combat with the attached minion', 'The acting vampire can ...'. pick: whom to choose from; null: the one who took the action
    const r=rushSay(text, (who, at)=>/^[Tt]he (?:chosen|acting)\b/.test(who) && RUSHED.test(at)); if(!r) return null; const m=/\b[Cc]hoose ((?:an?|any) [^.]*?) and put this card on\b/.exec(String(text||'')); r.pick=/^[Tt]he acting/.test(r.who) ? null : want(m ? m[1].replace(/^any /,'a ') : 'a minion'); r.want={ raw:r.want.raw, kind:'minion' }; return r;
  }
  function rushAll(text){ return rushSay(text, (who, at)=>MANY.test(who) && !/\bchosen\b/i.test(who) && !RUSHED.test(at) && /^(?:a|an|any) /.test(at)); }   // a card in play that gives it to many: 'Each ready minion you control can enter combat with a minion controlled by your prey as a (D) action.'
  function among(who, m, mine){                                                                  // is this minion one of 'Any Independent or Anarch Banu Haqim', 'Sabbat vampires', 'Each ready minion you control'? mine: the card that says so is its own Methuselah's
    const w=String(who||''); if(/\byou control\b/.test(w) && !mine) return false; if(/\bcontrolled by another Methuselah\b/.test(w) && mine) return false; if(/\bvampires?\b/.test(w) && !m.vampire) return false; if(/\btitled\b/i.test(w) && !/\bnon-titled\b/i.test(w) && !m.title) return false; if(/\bmonsters?\b/.test(w) && !isA('monster', m)) return false; if(/\bready\b/.test(w) && m.zone==='torpor') return false;
    const nt=/\bnon-([A-Z]\w+)/.exec(w); if(nt && (m.sect===nt[1] || (m.clans||[]).indexOf(nt[1])>=0 || isA(nt[1], m))) return false; const t=w.replace(/\bnon-[A-Z]\w+/,''), sc=(t.match(/\b(?:Camarilla|Sabbat|Anarchs?|Independent|Laibon)\b/g)||[]).map(x=>x.replace(/s$/,'')), cl=clansIn(t), tr=(t.match(new RegExp('\\b(?:'+TRAITS+')\\b','g'))||[]), br=(t.match(/\b(?:werewolf|wraith|zombie|ghoul|mage|changeling)\b/gi)||[]);
    return (!sc.length || sc.indexOf(m.sect)>=0) && (!cl.length || cl.some(x=>(m.clans||[]).indexOf(x)>=0)) && (!tr.length || tr.some(x=>isA(x, m))) && (!br.length || br.some(x=>isA(x, m)));
  }

  /* when it is replaced ------------------------------------------------- */
  const LATER=[[/^until after combat/,'combat'],[/^until after th(?:e|is) action/,'action'],[/^until (?:after|the end of) (?:the|this) (?:current )?turn/,'turn'],[/^until your (?:next )?unlock phase/,'unlock'],[/^until your (?:next )?discard phase/,'discard'],[/^until your influence phase/,'influence'],[/^as long as this card is in play/,'inPlay'],
    [/^until a vampire commits diablerie/,'diablerie'],[/^until a Methuselah is ousted/,'oust'],[/^until your prey is ousted/,'preyOust'],[/^until a vampire successfully hunts/,'hunt'],[/^until a vampire moves from torpor/,'untorpor'],[/^until a titled vampire goes to torpor/,'titledTorpor'],[/^until a vampire becomes a liaison/,'liaison'],[/^until after you discard your hand/,'handGone']];
  function replaceWhen(text){ let r=noReplace(text); if(!r || r==='until ' || r==='until') return null; r=r.replace(/^th(?:is|ese) cards? /,''); const x=LATER.find(l=>l[0].test(r)); return { when:x ? x[1] : 'told', raw:r }; }   // null: at once [rulebook:drawing-cards]. Else the moment printed on it; 'told' = the player says when
  /* what a card in play does to the replacement of the others, in the sentences the printed cards use. of: whose cards -- 'me' (its controller's), 'self' (played by the minion it is printed on), 'host' (by the minion it lies on), 'all'.
     turn: played in that player's own turn; free: while it is unlocked; acting: while it acts; act: during an action; types, disc, minion: which cards; how: discarded in that phase, not played; empty: also over when somebody's hand is empty;
     burn: nothing is drawn, a counter on it is burned instead -- and it is one card of the hand size per counter */
  const HOLDS=[
    [/\b[Ww]hile (?:he|she|it|this \w+) is unlocked, you do not replace cards you play during your turn (until (?:he|she|it) locks or your turn ends)\b/, { when:'locks', of:'me', turn:true, free:true }],
    [/\b[Cc]ombat cards [^.\n]{2,30}? plays are not replaced (until your next unlock phase)\b/, { when:'unlock', of:'self', types:['Combat'] }],
    [/\b[Ww]hen [^.,\n]{2,30}? is acting, you do not replace any cards you play (until the end of the action)\b/, { when:'action', of:'me', acting:true }],
    [/\bDuring an action, cards minions play requiring 1 or more Disciplines are not replaced (until the end of that action or until a Methuselah's hand is empty)\b/, { when:'action', of:'all', act:true, minion:true, disc:true, empty:true }],
    [/\b[Tt]his minion's controller doesn't replace cards played by this minion (until the end of the action)\b/, { when:'action', of:'host', act:true }],
    [/\bbut the cards are not replaced (until the discard phase of that turn)\b/, { when:'discard', of:'host', act:true }],
    [/\b[Cc]ards discarded this way are not replaced (until the master phase)\b/, { when:'master', of:'all', how:0 }],
    [/\bWhen a Methuselah uses a discard phase action to discard a card, [^.\n]{2,12} (?:doesn't|do not|don't) draw to replace that card (until [^.\n]{2,12} next unlock phase)\b/, { when:'unlock', of:'all', how:4 }],
    [/\b[Ee]ach time you would replace a card other than this card, (instead burn 1 counter from this card)\b/, { when:null, of:'me', burn:1 }]
  ];
  function holds(text){ const t=String(text||''), L=[]; HOLDS.forEach(h=>{ const m=h[0].exec(t); if(m) L.push(Object.assign({ raw:m[1] }, h[1])); }); return L; }
  function due(e, now){                                                                          // the card's own clause and every delay a card in play, or the action itself, has put on it: they stack, and the longest wins out [LSJ 20070320-1]. A delay ends with the card that imposed it [advanced:1.9.2]. e.also: [{ when, by (that card, if it is in play), empty }]; now.here(by), now.free(by): is it still in play, is it unlocked
    return (!e.when || ripe(e, now)) && (e.also||[]).every(h=>(h.by && now.here && !now.here(h.by)) || (h.empty && !!now.empty) || (h.when==='locks' ? now.turn!==e.turn || !(now.free && now.free(h.by)) : ripe(Object.assign({}, e, { when:h.when }), now)));
  }
  function ripe(e, now){                                                                         // has the moment of one delay come? e: { when, turn, phase, act (the action it waits for, null until one is seen), prey, outs, seen }. now: { turn, mine (my turn), phase, act: { n, step }|null, over (the outcome has stood its time), fight, inPlay, outs, preyOut }
    const later=now.turn!==e.turn, moved=later || now.phase!==e.phase;
    switch(e.when){
      case 'combat': return e.act==null ? (!now.fight && moved) : (!now.act || now.act.n!==e.act || now.act.step!=='fight');   // after the combat it was played in
      case 'action': return e.act==null ? moved : (!now.act ? true : now.act.n!==e.act || (now.act.step==='over' && !!now.over));     // when the action has ended, after all its combats [advanced:1.9.2] and everything played after its resolution
      case 'turn': return later;
      case 'unlock': return now.mine && now.phase>=0 && later;                                     // before anything unlocks [advanced:1.9.2]
      case 'discard': return now.mine && now.phase===4 && (later || e.phase!==4);
      case 'influence': return now.mine && now.phase===3 && (later || e.phase!==3);
      case 'master': return later || now.phase>0;                                                   // discarded in the unlock phase
      case 'inPlay': return !now.inPlay;
      case 'oust': return int(now.outs)>int(e.outs);
      case 'preyOust': return !!now.preyOut;
      case 'diablerie': case 'hunt': case 'untorpor': case 'titledTorpor': case 'liaison': return !!e.seen;
      case 'handGone': return !!e.seen;
      default: return false;
    }
  }

  /* ---------- 10b. When a card may be played ----------
     moment(text, mode) -> what the lines for every level, and this level's own, say about the moment. amiss(moment, now) sets it beside the
     table and says why this is not it: [] or short reasons, each a clause of its own ('nobody is bleeding you') or about the minion that plays
     it ('is not the one that blocks'). Words nobody here understands give no reason, and a reason forbids nothing.
     A moment: { kind:[...], notKind:[...] (RULES.ACTS), dir:'you' (you, or a card you control) | 'any', undir, announced (as the action is
       announced), attempt (a block is attempted), declined (after blocks are declined), would (the action would be successful), blocked:'before' |
       'success' (the block succeeds, and has locked the blocker) | 'after' (its resolution), by:'me' (the one that blocks or has blocked), vote,
       polling, unvoted (before votes are cast), after:{ out:'success'|'blocked'|'lost'|'any', ref:'passed'|'failed', fight }, anyTime,
       acting, blocker, notActing, notBlocker (wants, without their side: of:'me'|'another'|'predator'|'prey' says whose it is), foe, notFoe (wants: whom its combatant fights), notBy (not by the blocker), vampire (only for one), idle (usable without an action), fight (or during a combat),
       once:'action'|'turn'|'unlock'|'game', whole (once for everybody, not for each minion), pays:{ blood, pool, edge, x:'blood'|'pool' (X of it, named as it is played) }, or:[...moments: any one of them],
       and what it is good for in it: st, ic, bl, limited, early, red, votes, zero, stOpt (the level's numbers), noRef (the referendum is cancelled), noFight (so is the combat after the block), wake, unlocks, blocks (its minion attempts to block), rouse:{ want, how:'wake'|'unlock'|'block', ic } (another
       one does), gives (a want: who gets the intercept), minus (off the blocker's intercept), fails (the attempt fails; failsFor: only that of such a minion), ends (the action ends), bounce, to:'predator2' (your
       predator's predator), cast (votes of its own), against (and only against), cancel (a card as it is played; 'only': and nothing else) }
     now: { p:'modifier'|'reaction'|'combat', me (my seat), T, a (the action, also one that is just over), late (its last window has closed), fight (a minion of mine is in a
       combat), begun (the counters of the combat stand open), need:'stealth'|'intercept'|null (what the side that is behind needs), regular (a card has been
       played that does not say 'as the action is announced'), limited (a limited bonus is in this bleed), who, acting, blocker (minions as lacks() takes them), awake (who counts as
       unlocked), blood (what the card costs who), foe (in a combat: the minion opposing who), struck (and its strike is chosen), edge, purse (my pool), turn (its number), plays:[{ card, by (seat), cid, n (the action), turn }] (a seat's own only from its last unlock phase on) } */
  const linesAt=(text, mode)=>said(text, mode);                                        // what is said at this level: the one place that asks
  const MK=[['bleed',/\b(?:bleeds?|bleeding|bled)\b/],['hunt',/(?<!\bblood )\bhunt(?:s|ing)?\b/],['equip',/\bequip\b/],['recruit',/\brecruit\b/],['employ',/\bemploy\b/],['political',/\bpolitical action\b|\breferendum\b|\bpolling step\b/],['diab',/\bdiablerie action\b|\bcommit diablerie\b|\bdiableri[sz]/],['theft',/\bto steal a\b/]];
  const AT_YOU=/\b(?:at|against|bleeding|bleeds) you\b|\bare being bled\b|\b(?:at|against) (?:this (?:vampire|minion)\b|(?:a|an|another) [^,]*? you control\b)/;
  const THEN=/\bafter (?:the )?(?:action )?resol(?:ution|ving)\b|\bafter a successful\b|\bat the end of an?\b|\bthe action was (?:successful|blocked)\b|\bis successful\b|\bsuccessfully (?:bleeds|hunts)\b|\bon a successful\b|\breferendum (?:passe[sd]|fails)\b|\bafter (?:a )?combat\b|\bcombat\b[^,]*? ends\b/;
  function clause(x){                                                                             // what follows 'Only usable': the moment it means, {} when it speaks of none
    const o={}, K=MK.filter(k=>k[1].test(x)).map(k=>k[0]), q=re=>(re.exec(x)||[])[1], set=(k, ph)=>{ if(!ph || o[k] || /\baction\b/.test(ph)) return; const raw=ph.replace(/ bleeding you$| \(.*$|\.$/,'').trim(), w=want(raw), h=/\byou control\b|\bcontrolled by (another|your (?:predator|prey))\b/.exec(ph); if(w.kind==='other') return; delete w.side; if(h) w.of=h[1] ? h[1].replace('your ','') : 'me'; o[k]=w; };
    if(/\bnon-bleed\b/.test(x)) o.notKind=['bleed']; else if(K.length) o.kind=K;
    if(/\bundirected\b/.test(x)) o.undir=true; else if(AT_YOU.test(x)) o.dir='you'; else if(/\bdirected\b/.test(x)) o.dir='any';
    if(/\bis announced\b/.test(x)) o.announced=true; if(/\bafter blocks are declined\b/.test(x)) o.declined=true; if(/\bany time before the action is resolved\b/.test(x)) o.anyTime=true;
    if(/\battempt(?:s|ing) to block\b/.test(x)){ o.attempt=true; set('blocker', q(/\b(?:if|when) (an? [^,]*?) (?:is )?attempt(?:s|ing) to block\b/)); if(/^when attempting\b/.test(x)) o.by='me'; }
    else if(/\bafter block resolution\b/.test(x)) o.blocked='after';
    else if(/\b(?:would|about to) (?:be successful|successfully|hunt successfully)\b/.test(x)) o.would=true;
    else if(THEN.test(x)){ const t=o.after={ out:/\(successful(?:ly)? or not\)/.test(x) ? 'any' : /\bunsuccessful\b/.test(x) ? 'lost' : /\bblocked\b|\bfrom a block\b|\ba blocking minion\b/.test(x) ? 'blocked' : /\bcombat\b/.test(x) ? 'any' : /\bsuccessful(?:ly)?\b/.test(x) ? 'success' : 'any' }; if(/\breferendum passe[sd]\b|\bsuccessful referendum\b/.test(x)) t.ref='passed'; else if(/\breferendum fails\b/.test(x)) t.ref='failed'; if(/\bcombat\b/.test(x)) t.fight=true; }
    else if(/\bbefore block resolution\b|\bis (?:successfully )?blocked\b|\bblocks\b(?! are)|\bhas blocked\b|\babout to enter combat\b/.test(x)){ o.blocked=/\bsuccessfully blocks\b/.test(x) ? 'success' : 'before'; if(/\babout to enter combat\b/.test(x)) o.about=true; }
    else if(/\b(?:referendum|polling step)\b/.test(x)){ o.vote=true; if(/\bpolling step\b/.test(x)) o.polling=true; if(/\bbefore (?:any )?votes\b/.test(x)) o.unvoted=true; }
    if(/\bthis (?:\w+ )*?(?:(?:successfully )?blocks|has blocked)\b/.test(x)) o.by='me';
    [/\b(?:if|when|after) (an? [^,]*?) (?:is|are) (?:acting|bleeding|hunting|performing|taking)\b/, /\b(?:if|when|after) (an? [^,]*?) (?:would |is about to )?successfully (?:bleeds?|hunts?)\b/, /\bbled by (an? [^,.]*)/, /\b(?:if|when) (an? [^,]*?) attempts to commit\b/, /\bthis (?:\w+ )*?(?:blocks|has blocked) (an? [^,]*)/, /\benter combat with (an? [^,]*)/, /\b(?:if|when) (an? [^,(]*?) is blocked\b/].forEach(re=>set('acting', q(re)));
    set('blocker', q(/\b(?:if|when) (an? [^,]*?) (?:successfully )?blocks\b/)||q(/\bblocked by (an? [^,]*)/)); return o;
  }
  const MOMENTS=new Map();
  function moment(text, mode){
    const tx=String(text||''), key=tx+'\u0000'+(mode ? [(mode.at||[]).join(']['), mode.tag||'', mode.i===undefined ? '' : mode.i, mode.of||''].join('|') : '-'), got=MOMENTS.get(key); if(got) return got;
    const M={}, md=mode||{}, up=(md.at||[]).some(d=>/^[A-Z]{3}$/.test(d)), L=(mode ? linesAt(tx, mode) : tx.split('\n').filter((l, i, A)=>!A.slice(0, i+1).some(x=>LV.test(x.trim())))).join('\n').split(/\n|(?<=\.\)?)\s+/), has1=o=>Object.keys(o).length>0;
    const add=o=>{ Object.assign(M, o); }, TIME=['announced','attempt','declined','would','blocked','about','vote','polling','unvoted','after','by'], ALL=TIME.concat(['kind','notKind','dir','undir','acting','blocker','or']);
    L.forEach(s=>{
      const m=/(?:^|[ ,(])(?:([Oo]nly|[Nn]ot|[Aa]lso|but|and|[Oo]r) )?(?:[Uu]sable|[Pp]lay(?= (?:when|as|after|before|during|if)\b)) (.*)$/.exec(s), how=m ? String(m[1]||'').toLowerCase() : ''; if(!m) return; const x=m[2], by=/^by (?:an? |any )?(.*?)(?=,? (?:during|if|when|after|before)\b|$)/.exec(x), rest=by ? x.slice(by[0].length).replace(/^,? /,'') : x;
      if(how==='not'){ const k=MK.filter(z=>/^during an? /.test(x) && z[1].test(x)).map(z=>z[0]); if(k.length) M.notKind=(M.notKind||[]).concat(k); if(/^by a blocking\b/.test(x)) M.notBy=true; const w=/^if the (acting|blocking) minion is (an? older vampire)\b/.exec(x); if(w) M[w[1]==='acting' ? 'notActing' : 'notBlocker']=want(w[2]); if(/\bonly two Methuselahs left\b/.test(x)) M.three=true; return; }
      if(/^even (?:if|though) there is no action\b/.test(x)){ M.idle=true; return; } if(!how && /^(?:during|after) combat\b/.test(x)){ M.fight=true; return; } if(how==='also') return;
      const P=rest.split(/,? or (?=(?:during|on|if|when|as|after|is the target|a referendum)\b)/).map(clause), o=P.length>1 ? (P.every(has1) ? { or:P } : {}) : P[0];
      if(by && how==='only' && /^(?:(?!other\b)\w+,? )*?vampire\b/.test(by[1])) M.vampire=true; if(by && /\bwho has blocked\b|\bblocking (?:vampire|minion)\b|\bwho successfully blocks\b/.test(by[1])){ o.by='me'; if(!o.blocked) if(/^blocking\b/.test(by[1])) o.attempt=true; else o.blocked=/\bsuccessfully\b/.test(by[1]) ? 'success' : 'after'; }
      if(how==='or'){ const was={}; ALL.forEach(k=>{ if(M[k]!==undefined){ was[k]=M[k]; delete M[k]; } }); if(has1(o)) M.or=[was, o]; else M.free=true; return; }   // '... Or play when a monster plays an action card.': two moments, or one of them nobody can see
      if(how!=='only' && how!=='' && has1(o)) TIME.forEach(k=>{ delete M[k]; });      // 'As above, but usable any time before the action is resolved.': the level before's moment no longer binds
      if(how===''  && by && !/^Play\b/.test(s)) return; add(o);
    });
    /* what its effect needs, where no line says when */
    ['st','ic','bl','red','votes','bounce','early','limited','zero','stOpt'].forEach(k=>{ if(md[k]) M[k]=md[k]; }); const J=L.join(' '); if(/\bis now bleeding\b/.test(J)) M.bounce=true; if(M.bounce && /\bpredator['\u2019]s predator\b/.test(J)) M.to='predator2';   // 'The acting minion is now bleeding the chosen Methuselah.'
    if(!M.or && !M.free){ if(md.red || md.zero==='bl' || M.bounce){ if(!M.kind) M.kind=['bleed']; if(!M.dir && !/\bagainst any Methuselah\b/.test(J)) M.dir='you'; if(M.bounce) M.declined=true; } if(md.votes && !M.vote && !M.after) M.vote=true; }
    { const m=/\b[Tt]he (?:blocking|chosen) (?:minion|vampire|ally) gets -(\d+) intercept\b/.exec(J); if(m){ M.minus=+m[1]; if(!M.announced) M.attempt=true; } } if(/\bthat attempt fails?\b|\bThe block attempt fails\b/i.test(J)){ M.fails=true; const m=/\bIf (an? [^.,]*?) is currently attempting to block\b/.exec(J); if(!m) M.attempt=true; else { M.failsFor=want(m[1]); delete M.failsFor.side; } }
    if(/\b[Tt]his (?:\w+ )?(?:vampire|minion|[A-Z]\w+|primogen) (?:burns \d+ blood to unlock and attempt|(?:unlocks and )?attempts) to block\b/.test(J)) M.blocks=true; if(/\b[Tt]his (?:\w+ )?(?:vampire|minion|imbued) wakes\b/.test(J)) M.wake=true; if(md.unlock || /\b[Tt]his (?:\w+ )?(?:vampire|minion|[A-Z]\w+|primogen) (?:unlocks|burns \d+ blood to unlock)(?=\.| and )|(?:^|\. )Unlock this (?:\w+ )?(?:vampire|minion)\b/.test(J)) M.unlocks=true; { const st=/\bif this action is blocked, (lock the blocking minion and )?end the action before block resolution\b/.exec(J); if(st) M.stop=st[1] ? 'lock' : true; else if(/\b(?:[Tt]he action ends|[Ee]nd the action|[Tt]he action is not successful)\b/.test(J)) M.ends=true; } if(M.ends && /\b[Uu]nlock the acting (?:minion|vampire|ally)\b/.test(J) && !/\bdo not unlock the acting\b/.test(J)) M.frees=true; if(/(?:^|\. )Burn the acting (?:minion|vampire|ally)\b/.test(J)) M.slays=true; { const m=/\bthe bleed amount is (\d+) or more\b/.exec(J); if(m) M.least=+m[1]; }   // frees: it ends the action, and the acting minion unlocks. slays: it burns the acting minion. least: for a bleed of so much or more. stop: once this action is blocked it ends there, before the block is resolved ('lock': and the blocker locks)
    { const m=/\bChoose (an?(?:other)? [^.]*? you control)\. The chosen \w+ (wakes\b|can play reaction cards and attempt to block as though unlocked|unlocks and attempts to block)/.exec(J)||/\bto unlock (an?(?:other)? [^.;]*? you control); that \w+ (attempts to block)(?: with \+(\d+) intercept)?/.exec(J)||/\bto unlock (another ready [^.;]*)(\.)/.exec(J); if(m) M.rouse={ want:Object.assign(want(m[1]), { side:'mine' }), how:/^(?:wakes|can play)/.test(m[2]) ? 'wake' : /block/.test(m[2]) ? 'block' : 'unlock', ic:+(m[3]||0) }; }
    if(md.ic){ const m=/\b[Gg]ive (an?(?:other)? [^.+]*?)(?: \(even this one\))? \+\d+ intercept\b/.exec(J)||/(?:^|\. )(An? [^.+]*? you control) gets \+\d+ intercept\b/.exec(J); if(m) M.gives=want(m[1].charAt(0).toLowerCase()+m[1].slice(1)); }
    if(md.low) M.low=md.low; if(md.votes && /\b(?:[Tt]his (?:\w+ )*?\w+|[Yy]ou) (?:gets?|gains?) \+?\d+ votes?\b(?! for each\b)|(?:^|\. )Gain \d+ votes?\b/.test(J)) M.cast=md.votes; if(/\bvotes against the referendum\b/.test(J)) M.against=true;
    if(/\bignoring the normal prey, predator or target restrictions\b/.test(J)) M.anyone=true; if(/\b[Cc]ancel (?!this card\b)[^.]*? as it is played\b/.test(J)) M.cancel=true; { const m=/\b[Cc]ancel (?!this card\b)([^.]*?) as (?:it|that card) is played\b/.exec(J); if(m && /\b(?:action|minion|library|frenzy|non-combat|a|that) cards?\b/.test(m[1]) && !/\bwould (?:change|retarget)\b/.test(m[1])) M.cancelAct=/\block (?:the|that) acting minion\b/.test(J) ? 'lock' : true; }   // cancelAct: ... an action card, too. 'lock': '... and lock the acting minion'
    if((M.st || M.ic) && /\b[Pp]ut this card on this (?:\w+ )?(?:vampire|minion)\. (?:[^.]*\. )?This (?:vampire|minion) gets \+\d+ (?:stealth|intercept)\b/.test(J)) M.early=true;       // what it always has from now on is not asked for whether it is needed [LSJ 20011214-2]
    L.forEach(s=>{ let m; if((m=/\b(?:can|may) play only one [^.]*?(at superior )?(?:each (action|turn)|between their (unlock) phases)\b/.exec(s)) && (!m[1] || up)) M.once=m[2]||m[3]; else if((m=/^Only one [^.]*? (?:can|may) be played (?:at (superior|\[\w+\]) )?(?:each (action|turn)|in a (game))\b/.exec(s)) && !/\bmultiplier\b/.test(s) && (!m[1] || (m[1]==='superior' ? up : (md.at||[]).indexOf(m[1].slice(1,-1))>=0))){ M.once=m[2]||m[3]; M.whole=true; }
      if((m=/^(?:Burn|(?:Instead, t|T)his \w+ burns) (\d+|X) (blood|pool) to\b/.exec(s))) M.pays=Object.assign(M.pays||{}, m[1]==='X' ? { x:m[2] } : { [m[2]]:+m[1] }); if(/^Burn the Edge to\b/.test(s)) M.pays=Object.assign(M.pays||{}, { edge:true }); });
    if(M.acting && M.acting.younger && /\bbut the acting (?:vampire|minion) can be the same age or older\b/.test(J)) M.acting=Object.assign(want('a vampire'), { side:undefined, of:M.acting.of });   // 'As above, but the acting vampire can be the same age or older.': the level before asks for a younger one, this one does not
    if(M.cancel && !M.idle && !M.or && !M.bounce && !/\band\/or\b|\bAlternatively\b/.test(J) && !['st','ic','bl','red','votes','zero','man','press','strike','prevent','extra','extraX','fist'].some(k=>md[k])) M.cancel='only';      // it does nothing else
    { const m=/\busable [^.]*?\bother than the acting ([^.,;]+?)(?= (?:if|when|during|before|after)\b|[.,;])/.exec(J); if(m && !M.acting && !/^(?:minion|vampire)(?:'s\b|$)/.test(m[1])){ const w=want('a '+m[1]); if(w.kind!=='other' && !w.left){ delete w.side; M.acting=w; } } }   // 'other than the acting wraith or zombie ally': it is for the action of such a one
    if(/(?:^|\. )Cancel the referendum\b/.test(J)) M.noRef=true; if(/(?:^|\. )Cancel the resulting combat\b/.test(J)) M.noFight=true;
    if(/\bcombat with\b|\bagainst\b|\bopposing (?:vampire|ally)\b/i.test(J)){ L.forEach(s=>{ const m=/^(?:\[[^\]]+\] ?)*(Only|Not) usable (?:[^.;]*? )?(?:in combat with|against) (an? [^.;]+?)\.?$/.exec(s), w=m && want(m[2]); if(!w || w.kind==='other' || w.left || w.side==='mine') return; delete w.side; (w.any||[]).forEach(x=>{ if(x.breeds && x.kind==='vampire') w.kind=x.kind='minion'; }); M[m[1]==='Only' ? 'foe' : 'notFoe']=w; });      // 'Only usable in combat with an ally or younger vampire.'
      const m=/\bOnly usable [^.;]*?\bthe opposing (vampire|ally)\b|(?:^|[.\]] )(?:The o|O)pposing (vampire) burns \d+ blood\b|\bStrike: (?:ranged\. )?(?:burn|send|diablerize|put this card on|burn one [^.]*? on) the opposing (vampire|ally)\b(?! to torpor or\b| or\b)|\bgains? blood equal to [^.;]*\bthe opposing (vampire)\b/i.exec(J); if(m && !M.foe) M.foe=want((m[1]||m[2]||m[3]||m[4]).toLowerCase()==='ally' ? 'an ally' : 'a vampire'); }      // ... or all it does is done to the opposing vampire: with none there it cannot be played [advanced:1.6.5] [PIB 20121028]
    MOMENTS.set(key, M); return M;
  }
  /* A number that hangs on something: '+1 bleed, with an additional +1 bleed if this vampire is Toreador', '+2 stealth if this is an undirected action, otherwise +1 stealth', 'If the acting vampire is Sabbat, this vampire
     gets an additional +1 intercept.' -> [{ k: 'st' | 'ast' | 'ic' | 'bl' | 'votes', was: the number without it (undefined: the level's own), add: so much more | to: so much in all, when: the condition, in the card's words }] */
  const UNIT={ stealth:'st', intercept:'ic', bleed:'bl', vote:'votes', votes:'votes' }, HANGS=new Map(), NONE=[], IFS=/\b[Ii]f\b|\bagainst the controller of\b/;
  function hangs(text, mode){
    const tx=String(text||''); if(!IFS.test(tx)) return NONE; const key=tx+'\u0000'+(mode ? [(mode.at||[]).join(']['), mode.tag||'', mode.i===undefined ? '' : mode.i, mode.of||''].join('|') : '-'), got=HANGS.get(key); if(got) return got; const out=[], put=(k, was, add, to, when)=>{ out.push({ k:UNIT[k]||k, was:was===undefined ? undefined : +was, add:add===undefined ? undefined : +add, to:to===undefined ? undefined : +to, when:when.replace(/ \(limited\)$/,'').trim() }); };
    linesAt(tx, mode).join(' ').split(/(?<=\.)\s+/).forEach(x=>{ let m;
      if((m=/(?:^|\] )\+(\d+) (stealth|intercept|bleed|votes?), with an additional \+(\d+) \2 if ([^.]+)\./.exec(x))) put(m[2], m[1], m[3], undefined, m[4]);
      else if((m=/(?:^|\] )\+(\d+) (stealth|intercept|bleed|votes?), \+(\d+) \2 if ([^.]+)\./.exec(x))) put(m[2], m[1], undefined, m[3], m[4]);
      else if((m=/(?:^|\] )\+(\d+) (stealth|intercept|bleed|votes?) if ([^.]+?), otherwise \+(\d+) \2\b/.exec(x))) put(m[2], m[4], undefined, m[1], m[3]);
      else if((m=/^This action is at \+(\d+) stealth if ([^.]+)\./.exec(x))) put('ast', undefined, undefined, m[1], m[2]);
      else if((m=/^If ([^.]+?), this (?:is an? |action is at )\+(\d+) stealth\b/.exec(x))) put('ast', undefined, undefined, m[2], m[1]);
      else if((m=/^If ([^.]+?), this (?:vampire|minion|ally) gets an additional \+(\d+) (stealth|intercept|bleed|votes?)\b/.exec(x))) put(m[3], undefined, m[2], undefined, m[1]);
      else if((m=/^This action gets \+(\d+) bleed against (the controller of [^.]+)\./.exec(x))) put('bl', undefined, m[1], undefined, 'you are bleeding '+m[2]); });
    HANGS.set(key, out); return out;
  }
  function filled(text, mode, x, yes){                                                            // the level's numbers once X is known: '+X bleed', '+2X+1 votes', 'reduce a bleed against you by 2X+1'. A copy of the mode, without its 'ask'. yes(when) -> true, false or null: does what a number hangs on hold? What nobody can tell stands in 'maybe'; asked again, it starts from the level's own numbers ('raw')
    if(!mode) return mode; { const H=yes ? hangs(text, mode) : NONE; if(H.length){ const o=Object.assign({}, mode, { raw:mode.raw||{ st:mode.st, ast:mode.ast, ic:mode.ic, bl:mode.bl, votes:mode.votes } }); delete o.ask; delete o.maybe; H.forEach(h=>{ const n=h.was===undefined ? o.raw[h.k] : h.was, r=yes(h.when), v=r===true ? (h.to===undefined ? (n|0)+h.add : h.to) : n; if(v===undefined) delete o[h.k]; else o[h.k]=v; if(r===null || r===undefined) (o.maybe=o.maybe||[]).push(h); }); mode=o; } }
    if(!mode.ask || x===null || x===undefined) return mode; const J=linesAt(text, mode).join(' '), o=Object.assign({}, mode); let hit=false; const num=m=>(m[1] ? +m[1] : 1)*int(x)+(+m[2]||0);
    [['st','stealth'],['ic','intercept'],['bl','bleed'],['votes','votes?']].forEach(([k,w])=>{ const L=J.match(new RegExp('\\+\\d*X(?:\\+\\d+)? '+w+'\\b','g')); if(L){ o[k]=num(/\+(\d*)X(?:\+(\d+))?/.exec(L[L.length-1])); hit=true; } }); const r=/[Rr]educe [^.]*bleed[^.]* by (\d*)X(?:\+(\d+))?/.exec(J); if(r){ o.red=num(r); hit=true; } if(hit) delete o.ask; return o;
  }
  function counts(text, mode){                                                                   // 'ask' is left: the number is counted on the table ('+1 bleed for each ready vampire of the enslaving clan you control'), and there is no X to pay for -> { k, unit }: what the player is asked for, or null. k 'x': the X of 'Burn X pool to reduce a bleed against you by 2X+1', which is paid as it is named
    if(!mode || !mode.ask) return null; const J=linesAt(text, mode).join(' '); let m; if(mode.strike || mode.prevent) return null; if((m=/\bBurn X (blood|pool) to\b/.exec(J))) return { k:'x', unit:m[1] }; if((m=/\+(?:\d*X(?:\+\d+)?|\d+) (stealth|intercept|bleed|votes?)\b/.exec(J))) return { k:UNIT[m[1]], unit:m[1].replace(/^vote$/,'votes') }; return /\b[Rr]educe [^.]*\bbleed\b/.test(J) || /\bbleed amount is reduced\b/.test(J) ? { k:'red', unit:'less bleed' } : null;
  }
  function xSays(text, mode){                                                                     // what X is for, where the price is X: { txt: the sentences of this level that speak of it, count: how the table finds it out when the card says what it is -- 'copies' (of this card, that I control), 'ash' (of this card, in my ash heap), 'seats' (Methuselahs in the game), 'cap' (the target's capacity), a number -- or undefined: the player chooses }
    const L=said(text, mode).join(' ').split(/(?<=\.)\s+/).filter(s=>/(?:^|[^A-Za-z])X(?![A-Za-z])/.test(s) && !/\bX must be\b/.test(s)), J=L.join(' ').replace(/\u24b9 /g,''), m=/^X is (\d+)\.$/.exec(L[0]||''), c=m ? +m[1] : /\bX is the number of copies of this card you control\b/.test(J) ? 'copies' : /\bX is the number of [^.]*? in your ash heap\b/.test(J) ? 'ash' : /\(X\) represents the number of Methuselahs currently in the game\b/.test(J) ? 'seats' : /\bvampire with capacity of X\b/.test(J) ? 'cap' : undefined;
    return J ? { txt:J.length>260 ? J.slice(0,258)+'\u2026' : J, count:c } : null;
  }
  function choices(text){ const m=/\bX must be ((?:\d+, )*\d+ or \d+)\b/.exec(String(text||'')); return m ? m[1].split(/, | or /).map(Number) : null; }   // 'X must be 1, 2 or 3.' -> [1, 2, 3]
  const KIND={ bleed:'a bleed', hunt:'a hunt', equip:'an action to equip', recruit:'an action to recruit', employ:'an action to employ', political:'a political action', diab:'a diablerie', theft:'an action to steal' };
  function justPlayed(a, me){                                                                         // has somebody else played a card in this action since my last word? One that cancels 'as it is played' is for that moment and no other [advanced:1.8.1]
    for(let i=(a.log||[]).length; i-->0;){ const x=a.log[i]; if(x.by===me) return false; if(x.card) return true; } return !!a.card && a.by!==me;
  }
  function amiss(M, now){                                                                         // -> [reasons]; the one that is true of the whole table, whoever plays the card, stands first and is its property 'all'
    const n=now||{}, a=n.a||null, T=n.T||{}, R=[], all=x=>{ if(R.all) R.push(x); else R.unshift(R.all=x); return R; }, own=x=>{ R.push(x); return R; }; if(!M) return R;
    if(M.or){ const L=M.or.map(o=>{ const c=Object.assign({}, M, o); if(!o.or) delete c.or; return amiss(c, n); }); return L.find(r=>!r.length)||L[0]; }
    if(n.p==='combat' && !n.fight) return all('there is no combat'); const just=()=>M.cancel!=='only' || !a || !n.me || n.struck || justPlayed(a, n.me), price=()=>{ if(!M.pays) return; const c=int(M.pays.blood)+int(n.blood), w=n.who; if(w && M.pays.blood){ if(!w.vampire && !(w.as||[]).length) own('has no blood to pay with'); else if(int(w.blood)<c) own('has '+int(w.blood)+(w.vampire ? ' blood' : ' life')+', it takes '+c); } if(M.pays.edge && n.edge===false) all('you do not have the Edge'); if(M.pays.pool && n.purse!==undefined && int(n.purse)<int(M.pays.pool)) all('you have '+int(n.purse)+' pool, it takes '+int(M.pays.pool)); };   // 'Burn 1 blood to prevent all damage ...': a cost in the text. Who cannot pay it cannot play the card [ANK 20210226]
    if(n.p==='combat'){ const f=n.foe, rel=w=>w.younger || w.older || (w.any||[]).some(x=>x.younger || x.older); if(f && M.foe && !suits(M.foe, f, 'mine', n.who)) (rel(M.foe) ? own : all)('the opposing minion is not '+M.foe.raw); else if(f && M.notFoe && suits(M.notFoe, f, 'mine', n.who)) (rel(M.notFoe) ? own : all)('the opposing minion is '+M.notFoe.raw); if(!just()) all('nobody has just played a card'); price(); return R; }
    const mod=n.p==='modifier', K=M.kind||[], bled=!mod && M.dir==='you' && K.length===1 && K[0]==='bleed', t=M.blocked==='after' ? { out:'blocked' } : M.after||null, poll=M.vote && !t, none=x=>all(bled ? 'nobody is bleeding you' : poll ? 'there is no referendum' : x);
    if(!a) return M.idle ? R : none('there is no action'); const over=a.step==='over', lone=!!a.loose;                                           // lone: a stage somebody opened by hand, with no action announced
    if(!lone && mod!==(a.by===n.me)) return M.idle ? R : none(mod ? 'the action is not yours' : 'it is your own action'); if(over && n.late) return M.idle ? R : none('that action is over');
    if(over && !t && !(M.cancel && !M.attempt && !M.vote && !M.blocked)) return M.wake ? R : none('the action is over');                                                                             // what does not say 'after' is played before the resolution [rulebook:action-modifier-cards]; a wake still opens the window behind it [LSJ 20091123]
    /* which action */
    const vague=/^cardU?$/.test(a.kind) && !a.card, is=k=>k===a.kind || (k==='diab' && a.kind==='diabO') || (vague && !/^(?:bleed|hunt|political)$/.test(k)), names=L=>L.map(k=>KIND[k]).join(' or ');
    if(!lone){ if(K.length && !K.some(is)) return none('the action is not '+names(K)); if(mod && M.bl && !M.st && !K.length && !M.blocked && !t && a.kind!=='bleed') return all('the action is not a bleed'); if((M.notKind||[]).some(k=>k===a.kind)) return all('the action is '+KIND[a.kind]);
      if(M.dir==='you' && !a.open && (a.tg||[]).indexOf(n.me)<0) return none('the action is not directed at you'); if(M.dir==='any' && !a.dir && !a.open) return all('the action is not a directed one'); if(M.undir && a.dir) return all('the action is a directed one'); }
    if(M.three && (T.live||[]).length<3) return all('only two Methuselahs are left'); if(M.low && n.pool>M.low) return all('the target has '+n.pool+' pool');                                                                  // '+3 bleed if the target Methuselah has 9 or fewer pool'
    /* when in it */
    const st=mod && M.st, ic=!mod && M.ic && !M.blocks, needs=!!(st||ic||M.bl||M.red||M.bounce||M.attempt||M.declined||M.would||M.announced||M.blocks), left=(a.order||[]).filter(s=>!(a.no||{})[s] && s!==(mod ? 0 : n.me));
    if(over && t){
      if(t.fight && !a.fight) return all('there has been no combat'); if(t.out==='blocked' && a.out!=='blocked') return all('the action was not blocked'); if(t.out==='success' && a.out!=='success') return all(a.out==='blocked' ? 'the action was blocked' : 'the action was not successful'); if(t.out==='lost' && a.out==='success') return all('the action was successful');
      if(t.out==='success' && K.indexOf('bleed')>=0 && a.kind==='bleed' && int(a.amt)<=0) return all('the bleed came to nothing');                 // [rulebook:effect]
      if(t.ref && (!a.ref || a.out!=='success')) return all('there has been no referendum'); if(t.ref && carried(a)!==(t.ref==='passed')) return all('the referendum did not '+(t.ref==='passed' ? 'pass' : 'fail'));
    } else if(over) return R; else if(t) return all(a.step==='fight' ? 'the combat is not over yet' : 'the action is not over yet');
    else if(a.step==='fight'){
      const block=!!a.fight && a.fight.via==='block'; if(n.begun || (!block && !M.about)) return M.fight || M.cancel ? R : all('a combat is under way');           // neither a modifier nor a reaction is played in a combat [advanced:4.1.3]
      if(block && !M.blocked && (needs || M.vote)) return all('the action is blocked');
    } else if(M.blocked) return all('the action is not blocked');
    else if(a.step==='vote'){ if(!M.vote && needs) return all('the referendum is under way'); if(M.polling && !lone && a.ref && !a.ref.txt && !a.ref.votes.length) return all('the polls are not open yet'); if(M.unvoted && a.ref && a.ref.votes.some(v=>v.seat!==a.by)) return all('votes have been cast'); }
    else {
      if(M.vote) return all(a.ref ? 'the referendum has not begun' : 'there is no referendum'); const att=a.step==='attempt';
      if(M.announced && !M.anyTime && (att || a.tries || n.regular || (a.step!=='block' && (a.order||[]).length))) return all('the action is past its announcement');   // before any other modifier or reaction, and before the blocks [advanced:2.2]
      if(M.attempt && !att) return all('nobody is attempting to block'); if((M.declined || M.would) && att) return all('a block is being attempted'); if((M.declined || M.would) && a.step==='block' && left.length) return all('somebody may still block');   // playing it declines the block for the one who plays it [advanced:3.3.2]
      if(M.would && a.kind==='bleed' && int(a.amt)<=0) return all('the bleed is reduced to nothing');                                            // [advanced:3.4.3]
      if(st && !M.early && !M.announced && !M.stOpt){ if(!att) return all('nobody is attempting to block'); if(n.need!=='stealth') return all('no more stealth is needed'); }   // only when it is needed [rulebook:stealth-and-intercept-resolution] [advanced:3.2.1]
      if(ic && !M.early && !(a.step==='block' && !(a.no||{})[n.me] && (a.open || (a.order||[]).indexOf(n.me)>=0))){ if(!att || !a.att || (a.att.by!==n.me && !(M.gives && !/\byou control\b/.test(M.gives.raw)))) return all('none of yours is attempting to block'); if(n.need!=='intercept') return all('no more intercept is needed'); if(a.att.by===n.me && a.att.cid && n.who){ if(!M.gives && n.who.id!==a.att.cid) own('does not block'); else if(M.gives && M.gives.other && n.who.id===a.att.cid) own('cannot give it to itself'); } }   // only a blocking minion adds intercept, and only to itself unless the card says whom it is for [rulebook:stealth-and-intercept-resolution]. At 'Do you block?' it is kept for the attempt (stgPlayed)
      if(M.blocks){ if(a.step!=='block' && !att) return all('the blocks are over'); if((a.no||{})[n.me]) return all('you have declined to block'); if(att && a.att && a.att.by!==n.me) return all('another block is being attempted'); if(!M.anyone && !a.open && (a.order||[]).indexOf(n.me)<0) return all('you may not block this action');   // it does not lift who may block [ANK 20180623] [LSJ 20010714-2]
        const b=a.bar && a.bar.who, w=n.who; if(b==='minions') return all('minions cannot block this action'); if(w && ((b==='vampires' && w.vampire) || (b==='allies' && !w.vampire))) own('cannot block this action'); if(w && (a.failed||[]).some(x=>x.cid===w.id)) own('has failed to block this action'); }
    }
    if(M.limited && n.limited) all('this bleed has a limited bonus already');                                                                   // [rulebook:limited]
    /* and who is in it */
    const theirs=(w, s)=>w.of==='me' ? s===n.me : w.of==='predator' ? s===predatorOf(T, n.me) : w.of==='prey' ? s===preyOf(T, n.me) : w.of!=='another' || s!==n.me, rel=w=>!!(w.younger || w.older), say=(w, x)=>(rel(w) ? own : all)(x), who=n.who, B=n.blocker, bs=a.att ? a.att.by : a.blocker ? a.blocker.by : 0;
    if(M.acting && !lone){ if(!theirs(M.acting, a.by)) all('the acting minion is not '+(M.acting.of==='predator' ? 'your predator\u2019s' : M.acting.raw)); else if(n.acting && !suits(M.acting, n.acting, 'mine', who)) say(M.acting, 'the acting minion is not '+M.acting.raw); } if(M.notActing && n.acting && who && suits(M.notActing, n.acting, 'mine', who)) own('the acting minion is '+M.notActing.raw);
    if(M.blocker && B && !(theirs(M.blocker, bs) && suits(M.blocker, B, 'mine', who))) say(M.blocker, 'the blocking minion is not '+M.blocker.raw); if(M.notBlocker && B && who && suits(M.notBlocker, B, 'mine', who)) own('the blocking minion is '+M.notBlocker.raw);
    if(who && M.vampire && !who.vampire && !(who.as||[]).length) own('is not a vampire');
    if(who && !mod){ const mine=!!B && bs===n.me && B.id===who.id; if(M.by==='me' && !mine) own('is not the one that blocks'); if(M.notBy && mine) own('is blocking'); }   // a card for one who 'successfully blocks' finds its player locked [advanced:5.2.3], and it is that one's to play by its own words [ANK 20190708]
    price();
    if(!just()) all('nobody has just played a card');                                                                                       // 'as it is played': at once [advanced:1.8.1]
    if(M.once && n.card){ const P=(n.plays||[]).filter(x=>x.card===n.card && (M.whole || (who && x.by===n.me && x.cid===who.id))); if(M.once==='action' ? P.some(x=>x.n===a.n) : M.once==='turn' ? P.some(x=>x.turn===n.turn) : M.once==='unlock' && P.length) (M.whole ? all : own)(M.whole ? 'one has been played this '+M.once : 'has played one this '+(M.once==='unlock' ? 'round' : M.once)); }
    return R;
  }

  /* ---------- 11. Reading the table ----------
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
    [/^(.+?) is blocked \u2014 (.+?)(?: \[[^\]]*\])?: (?:(.+?)['\u2019]s )?(.+?) is locked; the action ends unsuccessfully\.$/, m=>({ k:'endAction', name:m[1], card:m[2], to:m[3]||null, obj:m[4], blk:true })],   // Mirror Walk [THA]: the blocker is locked by the card [ANK 20191204]
    [/^(.+?) is blocked \u2014 (.+?)(?: \[[^\]]*\])?: .+; the action ends unsuccessfully\.$/, m=>({ k:'endAction', name:m[1], card:m[2] })],
    [/^(.+?)['\u2019]s action ends unsuccessfully\.$/, m=>({ k:'endAction', name:m[1], card:null })],
    [/^(.+?) fails \(([^()]+)\)\.$/, m=>({ k:'endAction', name:m[1], card:m[2] })],
    [/^(.+?) locks (.+?) \u2014 (.+?)(?: \[([A-Za-z+\]\[ ]*)\])? is cancelled \(its cost is still paid\)\.$/, m=>({ k:'cancelCard', name:m[1], by:m[2], card:m[3], lvl:m[4]||null })],   // a cancelled action card: the action is not performed. A bot names the card with its level ('Some Song [ANI]')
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
    [/^(.+?) enters combat with (.+?)'s (.+?) \((?!(?:G\d+(?: ADV)?|ANY|ADV)\))((?:[^()\[\]]|\((?:G\d+(?: ADV)?|ANY|ADV)\))+?)(?: \[([A-Za-z+\]\[]+)\])?\)\.$/, m=>({ k:'act', kind:'rush', name:m[1], to:m[2], obj:m[3], card:m[4], lvl:m[5]||null })],   // the source may be the vampire itself, whose name has a bracket of its own: 'Vamp (G6) enters combat with Ann's Nana (G2) (Vamp (G6)).'
    [/^(.+?) plays Deep Song \[ANI\] \u2014 rushes (.+?)'s (.+?)\.$/, m=>({ k:'act', kind:'rush', name:m[1], to:m[2], obj:m[3], card:'Deep Song', lvl:'ANI' })],
    [/^(.+?) plays (.+?)(?:: burns the Edge)? \u2014 (\d+) pool damage to (.+?)\.$/, m=>({ k:'act', kind:'card', name:m[1], card:m[2], n:+m[3], to:m[4], pool:true })],
    [/^(.+?) plays (.+?) \[([A-Za-z+\]\[ ]+)\] \u2014 on (.+?)(?: \(\+\d+ strength\))?\.$/, m=>({ k:'act', kind:'cardU', name:m[1], card:m[2], lvl:m[3], verb:'on', obj:m[4]==='themselves' ? m[1] : m[4] })],   // a bot's action card, with what it is for: on a minion, a retainer employed or equipment fetched by the card, a card put in play
    [/^(.+?) plays (.+?) \[([A-Za-z+\]\[ ]+)\] \u2014 (?:employs|fetches) (.+?)\.$/, m=>({ k:'act', kind:'cardU', name:m[1], card:m[2], lvl:m[3], verb:'for', obj:m[4] })],
    [/^(.+?) plays (.+?) \u2014 puts it in play\.$/, m=>({ k:'act', kind:'cardU', name:m[1], card:m[2] })],
    [/^(.+?) equips (.+?)\.$/, m=>({ k:'act', kind:'equip', name:m[1], card:m[2] })],
    [/^(.+?) employs (.+?)\.$/, m=>({ k:'act', kind:'employ', name:m[1], card:m[2] })],
    [/^(.+?) recruits (.+?)(?: \[([A-Za-z+\]\[ ]*)\])?\.$/, m=>({ k:'act', kind:'recruit', name:m[1], card:m[2], lvl:m[3]||null })],   // a bot writes 'recruits Some Ally [].' for an ally that needs no Discipline
    [/^(.+?) plays (.+?)(?: \[([A-Za-z+\]\[ ]+)\])? \u2014 (\d+) blood onto an uncontrolled vampire\.$/, m=>({ k:'act', kind:'cardU', name:m[1], card:m[2], lvl:m[3]||null })],
    // stealth and intercept in words (the counters hold the numbers)
    [/^(.+?) (?:plays|burns|locks) (.+?)(?: \[([A-Za-z+\]\[ ]*)\])?(?: \([^()]*\))?: \+(\d+) (stealth|intercept)\.$/, m=>({ k:'boost', name:m[1], card:/^\d+ (?:blood|life|pool)\b/.test(m[2]) ? null : m[2], lvl:m[3]||null, n:+m[4], what:m[5] })],
    // combat
    [/^(.+?) (?:locks and )?is the acting minion this combat \((.+?)\)\./, m=>({ k:'first', name:m[1], card:m[2] })],
    [/^Combat: (\d+) vs (\d+) damage dealt\.$/, m=>({ k:'fightOver', a:+m[1], b:+m[2] })],
    [/^Combat ends \u2014 (.+?)\.$/, m=>({ k:'cmb', what:'ends', card:m[1] })],
    [/^(.+?) maneuvers to (close|long)(?: \((.+)\))?\.$/, m=>Object.assign({ k:'cmb', what:'maneuver', name:m[1], r:m[2] }, m[3] ? { by:m[3] } : null)],   // in brackets what grants it: a card, the vampire's own text
    [/^(.+?) presses to (continue|end)(?: \((.+)\))?\.$/, m=>Object.assign({ k:'cmb', what:'press', name:m[1], d:m[2] }, m[3] ? { by:m[3] } : null)],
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
    [/^(.+?) plays (?!with an open hand\b)([^\u2014]+?)(?: \[([A-Za-z+\]\[ ]+)\])?(?:\.(?: Target: (.+)\.)?| \u2014 on (.+)\.)$/, m=>({ k:'play', name:m[1], card:m[2], lvl:m[3]||null, tref:m[4]||m[5]||null })],
    [/^(.+?) (?:was played|played on (.+?))\.(?: Target: (.+)\.)?$/, m=>({ k:'play', name:null, card:m[1], on:m[2]||null, tref:m[3]||null })]
  ];
  /* What the bots say of the V5 library's cards (bot v0.7.0). Every one of these lines has a dash or a colon in it, so read() tries them only on a line that has one -- and before the rows above, which take some of
     them for something else. A `term` is what an action asks of those who answer it, said just before the announcement (or while the action is under way) and good for that action only. */
  const G2=[
    // the two announce lines of a card action: 'undirected: WHAT', 'at NAME's X: WHAT'
    [/^(.+?) (plays|uses) (.+?)(?: \[([A-Za-z+\]\[ ]*)\])? \u2014 undirected: (.+)\.$/, m=>({ k:'act', kind:'cardU', name:m[1], uses:m[2]==='uses', card:m[3], lvl:m[4]||null, txt:m[5] })],
    [/^(.+?) (plays|uses) (.+?)(?: \[([A-Za-z+\]\[ ]*)\])? \u2014 at (.+): ([^:]+)\.$/, m=>{ const x=/^(.+?)['\u2019]s (.+)$/.exec(m[5]); return { k:'act', kind:'card', name:m[1], uses:m[2]==='uses', card:m[3], lvl:m[4]||null, to:x ? x[1] : m[5], obj:x ? x[2] : null, txt:m[6] }; }],   // the target's name may hold a colon, what the card does never does
    [/^(.+?) (?:recruits|employs|brings) (.+?)(?: \[([A-Za-z+\]\[ ]*)\])?(?: into play)? \([^()]*: not an action, cannot be blocked\)\.$/, m=>({ k:'play', name:m[1], card:m[2], lvl:m[3]||null, txt:'not an action' })],
    [/^(.+?) plays ([^\u2014]+?) \u2014 on (.+?), chosen: (.+)\.$/, m=>({ k:'play', name:m[1], card:m[2], lvl:null, tref:m[3], chosen:m[4] })],   // ... and the one of mine that alone may attack with it (Priority Contract)
    // what the action asks
    [/^(.+?) \u2014 (.+?)['\u2019]s (.+?) cannot (block|play reaction cards) this action\.$/, m=>({ k:'term', t:m[4]==='block' ? 'noBlock' : 'noReact', card:m[1], to:m[2], obj:m[3] })],
    [/^(.+?) \u2014 (minions|vampires)(?: without ([A-Z][a-z]+))? burn (\d+) blood( or life)? to attempt to block this action\.$/, m=>({ k:'term', t:'toll', card:m[1], who:m[2], no:m[3]||null, n:+m[4], life:!!m[5] })],
    [/^(.+?) \u2014 (minions|vampires|allies|[A-Z][a-z]+s|titled vampires|vampires with capacity \d+ or less|minions without [\w ]+?) get [\u2212-](\d+) intercept this action\.$/, m=>({ k:'term', t:'malus', card:m[1], who:m[2], n:+m[3] })],
    [/^(.+?) \u2014 (reaction cards cost|the next reaction card this action costs) \+(\d+) blood or life(?: this action)?( and are not replaced until it ends)?\.$/, m=>({ k:'term', t:m[2].charAt(0)==='t' ? 'nextCost' : 'reactCost', card:m[1], n:+m[3], hold:!!m[4] })],
    [/^(.+?) \u2014 vampires with capacity (\d+) or less cannot block this action\.$/, m=>({ k:'term', t:'capMax', card:m[1], n:+m[2] })],
    [/^(.+?) \u2014 ((?:titled|non-[a-z]+) vampires(?: with capacity \d+ or less)?|minions without [\w ]+?) cannot block this action\.$/, m=>({ k:'term', t:'bars', card:m[1], who:m[2] })],                                       // the client's own, for a group no bot has a line for; folk() tells who is in it
    [/^(.+?) \u2014 minions burn the top card of their library to attempt to block this action\.$/, m=>({ k:'term', t:'mill', card:m[1], n:1 })],
    [/^(.+?) \u2014 minions cannot unlock this action\.$/, m=>({ k:'term', t:'noUnlock', card:m[1] })],
    // what ends an attempt or the action, or takes it up again
    [/^(.+?) plays (.+?): cancels the block attempt by (.+?) \u2014 (.+?) is locked and cannot try again\.$/, m=>({ k:'cancelBlock', name:m[1], card:m[2], to:m[3], obj:m[4], lock:true })],
    [/^(.+?) plays (.+?)(?: \[([A-Za-z+\]\[ ]*)\])?: the action of (.+?) ends( and they unlock)?; no combat\.$/, m=>({ k:'cut', name:m[1], card:m[2], lvl:m[3]||null, of:m[4], unlock:!!m[5] })],   // the blocker's own word (Obedience)
    [/^(.+?) burns (.+?): the action at (.+) fails\.$/, m=>({ k:'cut', name:null, card:m[2], of:null })],                    // ... and the target's Methuselah's
    [/^(.+?) plays ([^\u2014]+?) \u2014 (.+?) is burned \(the bleed of (\d+) is not successful\)\.$/, m=>({ k:'cut', name:null, card:m[2], of:m[3], burn:true, n:+m[4] })],   // ... who burns the acting minion with it (Archon Investigation)
    [/^(.+?) plays (.+?)(?: \[([A-Za-z+\]\[ ]*)\])?: the referendum is cancelled\.$/, m=>({ k:'cut', name:m[1], card:m[2], lvl:m[3]||null, of:null, ref:true })],
    [/^(.+?) burns \d+ blood \((.+?)\): the action continues with \+(\d+) stealth, as if unblocked\.$/, m=>({ k:'goesOn', name:m[1], card:m[2], n:+m[3] })],
    [/^(.+?) \(([^()]+)\): (.+?)['\u2019]s (.+) is stunned\.$/, m=>({ k:'stun', name:m[1], card:m[2], to:m[3], obj:m[4] })],   // what a strike's card does once the combat is over
    // a combat outside an action, a poll that only one sect votes in
    [/^(.+?) fights (.+?)['\u2019]s (.+) \(([^()]+)\) \u2014 combat begins\.$/, m=>({ k:'fights', name:m[1], to:m[2], obj:m[3], card:m[4] })],
    [/^(.+?) \u2014 only (.+?) vampires cast votes in this referendum\.$/, m=>({ k:'only', card:m[1], sect:m[2] })],
    [/^(.+?) strikes with (.+?) \[([A-Za-z+\]\[ ]+)\]: (.+)\.$/, m=>({ k:'cmb', what:'strike', name:m[1], lab:m[2] })],
    // 'plays CARD [LVL]: WHAT IT DOES.': the card's name ends at the colon. A name that has a colon of its own goes on with a capital ('Second Tradition: Domain'); cardNamed() settles the rest. A number of stealth or intercept has its own row above
    [/^(.+?) plays (.+?)(?: \[([A-Za-z+\]\[ ]*)\])?: (?!\+\d+ (?:stealth|intercept)\.$)([a-z+\u2212\d](?:(?!\. Target: )[^\u2014])*|.+?['\u2019]s stealth is 0)\.$/, m=>({ k:'play', name:m[1], card:m[2], lvl:m[3]||null, txt:m[4] })]
  ];
  const HEARD=[[/^(?:i have )?(?:no votes(?: from me)?|(?:i )?abstain)$/, { k:'abstain' }], [/^no blocks?$/, { k:'say', p:'No block' }], [/^no reactions?$/, { k:'say', p:'No reaction' }], [/^(?:i )?pass$/, { k:'say', p:'Pass' }], [/^it resolves$/, { k:'say', p:'It resolves' }], [/^(?:i )?block$/, { k:'say', p:'Block!' }]];
  function hear(msg){                                                                            // chat that is an answer: a bot's 'No votes from me.', or a quick phrase somebody typed out. The whole message or nothing
    const x=String(msg||'').trim(), q=/^(?:[^:]{1,40}: )?(.+?)\. Block\?(?= |$)/.exec(x);       // ... or a bot's announcement: 'Lenny plays Some Card [pot] (+2 stealth). Block? \u2014 say ...'
    if(q){ const m=/^(.+?) (?:plays|uses|recruits|equips|employs|takes|enters|rescues|calls|hunts|bleeds|attempts|rushes)\b/.exec(q[1]), c=/ (?:plays|uses) (.+?)(?= \[| \(| at .+ \u2014| \u2014|$)/.exec(q[1]), l=/ \[([A-Za-z+\]\[ ]+)\]/.exec(q[1]), s=/\+(\d+) stealth/.exec(q[1]); return m ? { k:'asks', name:m[1], card:c ? c[1] : null, lvl:l ? l[1].replace(/\+/g,'][') : null, st:s ? +s[1] : null, txt:q[1] } : null; }
    const t=x.toLowerCase().replace(/\s*[.!]+$/,''), h=HEARD.find(y=>y[0].test(t)); return h ? Object.assign({}, h[1]) : null;
  }
  function read(line){
    const t=String(line||'').trim().replace(/^[^\u2014]{1,24}? combat \u2014 (?=\S)/,'');              // a bot's own combat lines begin with 'NAME combat \u2014 '
    if(/^Undo\b/.test(t)) return null;                                                              // 'Undo. (Nana hunts.)' quotes the line it takes back
    for(const L of (/: | \u2014 /.test(t) ? [G2,G] : [G])) for(const g of L){ const m=g[0].exec(t); if(m){ const f=g[1](m); if(f.lvl) f.lvl=f.lvl.replace(/\+/g,']['); return f; } } return null;   // a bot writes a level of two Disciplines as [dom+pro], a person's line as [dom][pro]
  }
  function cardNamed(f, isCard){                                                                     // where does the card's name in a fact end? isCard(name), the caller's card list, settles it: 'Some Sword: Some Ally may block ...' and 'Some Doll on Some Vampire' go on after the name, 'Second Tradition: Domain' does not
    if(!f || !f.card) return f; if(f.txt) for(let P=(f.card+': '+f.txt).split(': '), n=P.length, w; n>1 && (w=P.slice(0,n).join(': ')).length>f.card.length; n--) if(isCard(w)){ f.card=w; f.txt=P.slice(n).join(': '); if(!f.txt) delete f.txt; return f; } if(isCard(f.card)) return f;   // the longest first: 'Shakar' and 'Shakar: the Hunt' are two cards. 'Praxis Seizure: Paris: Nana becomes the prince' has a colon of its own and one behind it
    const w=f.card; for(let n=w.length; n>0; n--){ const c=w.startsWith(': ',n) ? 'txt' : w.startsWith(' on ',n) ? 'tref' : null; if(c && isCard(w.slice(0,n))){ f.card=w.slice(0,n); if(!f[c]) f[c]=w.slice(n+(c==='txt' ? 2 : 4)); break; } } return f;
  }
  function termsText(deltas, T){                                                                 // { seat: -3 } -> 'Viktor \u22123, Lisa \u22121' -- the shape every bot reads its stake from (PROTOCOL section 12)
    const p=[]; Object.keys(deltas||{}).map(Number).sort((a,b)=>a-b).forEach(s=>{ const d=int(deltas[s]); if(d && T.name[s]) p.push(T.name[s]+' '+(d<0 ? '\u2212' : '+')+Math.abs(d)); });
    return p.length ? p.join(', ') : 'no pool changes';
  }
  function readTerms(txt, T){                                                                    // ... and back
    const out={}; String(txt||'').split(/, /).forEach(x=>{ const m=/^(.+?) ([\u2212+-])(\d+)$/.exec(x.trim()); if(!m) return; const s=seatNamed(T, m[1]); if(s) out[s]=int(out[s])+(m[2]==='+' ? 1 : -1)*(+m[3]); });
    return out;
  }

  /* A group of minions as a card names it, in the words the lines of section 12 have for it: 'Titled vampires', 'Minions without Temporis [tem]', 'allies and younger vampires' -> ['titled vampires'], ['minions without Temporis'], ['allies', 'younger'].
     null: words nobody here knows. folk(): is this minion one of them? */
  function crowd(x){
    const o=[]; for(const p of String(x||'').replace(/ \[[A-Za-z]{3,6}\]/g,'').split(/ and (?=(?:younger )?vampires\b)/)){ let m; const w=p.replace(/^[A-Z](?=[a-z-]* )/, c=>c.toLowerCase());
      if(/^(?:minions|vampires|allies)$/i.test(w)) o.push(w.toLowerCase()); else if(/^younger vampires$|^vampires younger than this (?:\w+ )?[A-Z]?\w+$/.test(w)) o.push('younger'); else if(/^(?:Anarchs|(?:camarilla|sabbat|independent|laibon) vampires)$/.test(w)) o.push(w==='Anarchs' ? w : w.charAt(0).toUpperCase()+w.slice(1)); else if(/^titled vampires$|^minions without titles$/.test(w)) o.push(w);
      else if((m=/^((?:non-[a-z]+ )?vampires) with capacity (?:less than (\d+)|(\d+) or less)$/.exec(w))) o.push(m[1]+' with capacity '+(m[2] ? m[2]-1 : m[3])+' or less'); else if((m=/^minions without ((?:superior )?[A-Z]\w+(?: [A-Z]\w+)*(?: or [A-Z]\w+)*|flight or [A-Z]\w+)$/.exec(w))) o.push('minions without '+m[1]); else return null; }
    return o.length ? o : null;
  }
  function folk(who, m){
    const w=String(who||''); let x; if(!w || w==='minions') return true; if(w==='vampires') return !!m.vampire; if(w==='allies') return !m.vampire; if(w==='Anarchs') return m.sect==='Anarch'; if((x=/^([A-Z]\w+) vampires$/.exec(w))) return !!m.vampire && m.sect===x[1]; if(w==='titled vampires') return !!(m.vampire && m.title); if(w==='minions without titles') return !m.title;
    if((x=/^(?:non-([a-z]+) )?vampires with capacity (\d+) or less$/.exec(w))) return !!m.vampire && !!m.cap && m.cap<=+x[2] && !(x[1] && isA(x[1], m));
    if((x=/^minions without (superior )?(.+)$/.exec(w))) return !x[2].split(' or ').some(n=>n==='flight' ? flies(m) : (m.disc||[]).some(d=>DISC[String(d).toLowerCase()]===n && (!x[1] || d===String(d).toUpperCase()))); return /^[A-Z][a-z]+s$/.test(w) && m.sect===w.slice(0,-1);
  }
  /* A card's own words for what its action asks of those who answer it, as terms. `aim`: the minion the card chooses is meant (the caller names it); `younger`: the vampires younger than the one that plays it (the caller knows its capacity).
     Only what the lines of section 12 can say: a sentence with a condition of its own ('Non-zombie allies', 'Minions with any corruption counters') is left to the table. */
  function demands(text, at){
    const J=said(text, at).join(' '), o=[], pick=/\b[Cc]hoose (?:a|an|any) /.test(J), put=(re, f)=>{ const m=re.exec(J); if(m) o.push(f(m)); }, ALL='(?:^|[.\\])] |, and )', all=(re, f)=>{ const R=new RegExp(re, 'g'); let m, r=null; while((m=R.exec(J))){ R.lastIndex=m.index+1; const x=f(m); if(x) r=x; } return r; };   // all: the last sentence of its kind counts, for a level says after the one it builds on what it changes
    if(pick){ put(/\b(?:[Tt]he chosen|[Tt]hat) (?:vampire|minion|ally) cannot block this action\b/, ()=>({ k:'noBlock', aim:true })); put(/\b(?:[Tt]he chosen|[Tt]hat) (?:vampire|minion|ally) cannot play reaction cards(?: \([^)]*\))? (?:during )?this action\b/, ()=>({ k:'noReact', aim:true })); }
    const G='((?:[A-Z][a-z-]*|allies|minions)(?: [^.,;]*?)?)', no=all('(?:^|[.\\])] |, and |, but )'+G+' cannot block this (?:action|minion)\\b', m=>crowd(m[1])), by=/\bcannot be blocked by (allies|vampires)(?: this action| until the end of this action)?(?=[.,;]|$)/.exec(J);
    (no||(by ? [by[1]] : [])).forEach(w=>{ let m; o.push(/^(?:minions|vampires|allies)$/.test(w) ? { k:'bar', who:w } : w==='younger' ? { k:'capMax', younger:true, n:0 } : (m=/^vampires with capacity (\d+) or less$/.exec(w)) ? { k:'capMax', n:+m[1] } : { k:'bars', who:w }); });
    put(/\b([Mm]inions|[Vv]ampires)(?: without ([A-Z][a-z]+) \[[a-z]{3}\])? must burn (\d+) blood( or life)? to attempt to block(?: this action)?(?= \(|[.,;]|$)/, m=>({ k:'toll', who:m[1].toLowerCase(), no:m[2]||null, n:+m[3], life:!!m[4] }));
    { const L=all('(?:^|[.\\])] |, and )'+G+' get -(\\d+) intercept(?: this action| during this action| when attempting to block this action)?(?=[.,;]|$)', m=>(w=>w && { w, n:+m[2] })(crowd(m[1]))), more=/\bbut those minions get -(\d+) intercept\b/.exec(J); if(L) L.w.forEach(w=>o.push({ k:'malus', who:w==='younger' ? 'vampires' : w, n:more ? +more[1] : L.n, younger:w==='younger'||undefined })); }
    put(/\b[Rr]eaction cards cost \+(\d+) blood or life\b/, m=>({ k:'reactCost', n:+m[1], hold:/\bthose cards are not replaced until the end of the action\b/.test(J) }));
    put(/\bthe next reaction card played this action costs \+(\d+) blood or life\b/, m=>({ k:'nextCost', n:+m[1] }));
    if(!o.some(x=>x.k==='capMax')) put(new RegExp('(?:'+ALL+'|, and [a-z-]+ allies and )[Vv]ampires with capacity (?:less than (\\d+)|(\\d+) or less) cannot block this action\\b'), m=>({ k:'capMax', n:m[1] ? m[1]-1 : +m[2] }));
    put(/\b[Mm]inions cannot unlock\b/, ()=>/\bDuring this action\b/.test(J) ? { k:'noUnlock' } : null); return o.filter(Boolean);
  }
  function termSays(x, own){                                                                     // ... and the line they go out in, after 'CARD \u2014 '. own: whose minion, and its name
    switch(x.k){
      case 'noBlock': return own+' cannot block this action'; case 'noReact': return own+' cannot play reaction cards this action'; case 'bar': case 'bars': return x.who+' cannot block this action';
      case 'toll': return (x.who||'minions')+(x.no ? ' without '+x.no : '')+' burn '+x.n+' blood'+(x.life ? ' or life' : '')+' to attempt to block this action'; case 'malus': return (x.who||'minions')+' get \u2212'+x.n+' intercept this action';
      case 'reactCost': return 'reaction cards cost +'+x.n+' blood or life this action'+(x.hold ? ' and are not replaced until it ends' : ''); case 'nextCost': return 'the next reaction card this action costs +'+x.n+' blood or life';
      case 'capMax': return 'vampires with capacity '+x.n+' or less cannot block this action'; case 'mill': return 'minions burn the top card of their library to attempt to block this action'; case 'noUnlock': return 'minions cannot unlock this action'; default: return '';
    }
  }

  /* ---------- 12. The current action ----------
     One action at a time [rulebook:summary-of-the-course-of-an-action]. Its steps:
       block      the Methuselah order[at] decides whether to attempt to block
       attempt    a minion attempts to block; stealth and intercept are added by the side that is behind
       open       nobody blocks (any more): the acting Methuselah may still play modifiers, then gives the word
       react      the word is given on a bleed: its target may still reduce or bounce it
       vote       the political action succeeded: terms, votes, the count
       fight      a combat, from a block or an 'enter combat' action
       over       out = success (nobody blocked it) | blocked | ended. A success may still come to nothing: why = 'zero' (the bleed was reduced to 0), or carried() is false
     The state is a plain object; step() returns a new one and never touches the old. */
  function fresh(){ return { turn:0, phase:null, n:0, act:null, bar:null, said:null, terms:null, did:[] }; }
  function did(st, by, m, what){                                                                 // has this minion spent this action this turn? One bleed, one political action, and one action with the same card, even after it unlocks [rulebook:who-can-bleed] [rulebook:who-can-take-a-political-action] [rulebook:who-can-perform-an-action-by-default]
    return !!(m && ((st && st.did)||[]).find(x=>x.by===by && !x.twin && (x.cid && m.cid ? x.cid===m.cid : !!x.name && x.name===m.name) && (what==='bleed' || what==='political' ? x.kind===what : !!what && x.card===what)));
  }
  function unmade(L, a){ const i=(L||[]).map(x=>x.by===a.by && x.name===a.name && x.cid===a.cid && x.card===a.card).lastIndexOf(true); return i<0 ? L||[] : L.filter((x, j)=>j!==i); }   // what did() remembers of this action is forgotten: a canceled action may be attempted again [advanced:3.5.1]
  function playedBefore(act, m, card){ const id=m && (m.cid||m.id); return !!(act && act.log && m && act.log.some(x=>x.what==='play' && x.card===card && (x.cid && id ? x.cid===id : x.name===m.name))); }   // the same minion plays the same action modifier or reaction card once an action, whatever the level [rulebook:reaction-cards] [rulebook:1-action-is-announced]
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
    act.terms=(st.said||[]).filter(x=>x.by===by && x.ph===st.phase); act.lvl=f.lvl||null; act.uses=!!f.uses; act.does=f.txt||null; if(f.noFight) act.noFight=true; if(f.most) act.most=int(f.most);   // terms: what the action asks of those who answer it; does: what a bot's own line says the card does
    if(!act.order.length) act.step='open';
    return act;
  }
  function over(a, out, why){ a.step='over'; a.out=out; a.why=why||null; a.att=null; if(out==='success' && a.most && a.kind==='bleed') a.amt=Math.min(a.amt, a.most); }   // most: 'If more than 1 pool is bled with this action, ignore the excess.'
  function carried(a){ const r=a && a.ref; return !!r && (r.auto || !r.done || r.done.ok); }        // the referendum of a finished political action passed
  function settle(a){                                                                             // after a decline: the next Methuselah in the order, or nobody is left to block
    while(a.at<a.order.length && a.no[a.order[a.at]]) a.at++;
    a.step=a.at<a.order.length ? 'block' : 'open';
  }
  function fightDone(a, out){ if(a.back){ a.step=a.back; a.back=null; a.fight=null; } else over(a, out, 'fight'); }   // a combat inside an action (inner) gives the action back
  function land(a){                                                                              // the action succeeds
    if(a.ref && !a.ref.done){ a.step='vote'; a.ref.open=true; return; }
    if((ACTS[a.kind]||{}).fight && !a.fight){ a.step='fight'; a.fight={ a:{ seat:a.by, name:a.name, cid:a.cid }, b:{ seat:a.tg[0]||0, name:a.obj, cid:null }, via:'action' }; return; }
    over(a, 'success', a.kind==='bleed' && a.amt<=0 ? 'zero' : null);                          // nobody blocked it: it is successful and its cost is paid, whatever became of its effect [rulebook:3-resolve-the-action]. Only the pool, the Edge and 'if the bleed is successful' ask for 1 or more [rulebook:effect]
  }
  const SAYS={ 'No block':'noBlock', 'No reaction':'nothing', 'Pass':'pass', 'No':'pass', 'It resolves':'word', 'Block!':'shout', 'Any blocks?':'any', 'Hold on\u2026':'hold' };
  function step(st0, by, f, T){
    if(!f) return st0;
    const st=Object.assign({}, st0), a=st.act ? Object.assign({}, st.act, { no:Object.assign({}, st.act.no), hush:Object.assign({}, st.act.hush), log:st.act.log.slice(-40),
      ref:st.act.ref ? Object.assign({}, st.act.ref, { votes:st.act.ref.votes.slice(), heard:Object.assign({}, st.act.ref.heard) }) : null, att:st.act.att ? Object.assign({}, st.act.att) : null }) : null;
    if(a) st.act=a;
    const live=a && a.step!=='over', mine=live && by===a.by;
    const note=x=>{ if(live) a.log.push(Object.assign({ by }, x)); };
    if(live && !mine && (f.types||[]).indexOf('Reaction')>=0 && (a.terms||[]).some(x=>x.k==='nextCost' && !x.used)) a.terms=a.terms.map(x=>x.k==='nextCost' && !x.used ? Object.assign({}, x, { used:by }) : x);   // 'the next reaction card this action': this was it, whoever played it
    switch(f.k){
      case 'turn': return Object.assign(fresh(), { turn:int(f.seat), n:st.n });
      case 'phase': if(by===st.turn || !st.turn){ st.phase=f.p; if(live && a.step!=='fight' && !(f.keep && a.step==='react')) over(a, a.word || a.step==='open' ? 'success' : 'ended', 'phase'); st.bar=null; } return st;   // leaving a phase ends the action in progress. keep (players who do not share a screen): but the bled Methuselah has the impulse now, and may still reduce or bounce it [rulebook:impulse]
      case 'passTurn': if(live){ if(a.step==='react') land(a); else over(a,'ended','turn'); } return st;
      case 'bar': st.bar={ by, card:f.card, who:f.who }; if(live && mine) a.bar=st.bar; return st;
      case 'term': {                                                                             // for the action under way while it can still be blocked or answered, else for the next one this seat announces, as `bar` is
        const x={ by, k:f.t, src:f.card, seat:f.to ? seatNamed(T, f.to) : 0, name:f.obj||null, who:f.who||null, no:f.no||null, n:int(f.n), life:!!f.life, hold:!!f.hold }; if(f.to && !x.seat) return st;
        const now=mine && a.step!=='fight', L=now ? a.terms||[] : (st.said||[]).filter(y=>y.by===by && y.ph===st.phase); if(L.some(y=>y.k===x.k && y.src===x.src && y.seat===x.seat && y.name===x.name && y.who===x.who)) return st;   // a bot says its terms again when a blocked action goes on
        x.ph=st.phase; if(now) a.terms=L.concat([x]); else st.said=L.concat([x]); return st; }
      case 'terms': st.terms={ by, card:f.card, txt:f.txt }; if(live && mine && a.ref){ a.ref.card=f.card; a.ref.txt=f.txt; if(a.step==='open') land(a); } return st;
      case 'act': {
        if(mine && a.cont && a.kind===f.kind && (!a.name || !f.name || a.name===f.name)){ a.cont=false; if(f.kind==='bleed') a.amt=int(f.n); st.bar=null; st.said=null; return st; }   // the blocked action that goes on is announced again: the same action, and nobody who declined to block it is asked again [ANK 20190116]
        if(f.kind==='bleed' && live && a.kind==='bleed' && a.name===f.name && f.to){             // the same minion's bleed at a new target: a bounce re-announced; the new target may block [rulebook:who-may-attempt-to-block]
          const s=seatNamed(T, f.to);
          if(s && s!==a.tg[0]){ a.tg=[s]; a.amt=int(f.n); a.order=blockOrder(T, a.by, [s]); a.at=0; a.no={}; a.hush={}; a.att=null; a.bounced=int(a.bounced)+1; settle(a); return st; }
          if(s===a.tg[0]){ a.amt=int(f.n); return st; }
        }
        if(live && a.step==='fight' && by!==a.by) return st;                                      // another seat's words during a combat start nothing
        { const m={ name:f.name, cid:f.cid }, k=f.kind==='bleed' || f.kind==='political' ? f.kind : null, again=f.twin ? null : (k && did(st, by, m, k)) ? k : (f.card && did(st, by, m, f.card)) ? 'card' : null;
          st.act=begin(st, by, f, T); st.n=st.act.n; st.bar=null; st.said=null; st.terms=null; if(again) st.act.again=again; st.did=(st.did||[]).concat([{ by, name:f.name||null, cid:f.cid||null, kind:st.act.kind, card:f.card||null, twin:f.twin||undefined }]).slice(-60); } return st; }
      case 'add': if(live && a.kind==='bleed'){ a.amt=f.total>0 || !f.n ? int(f.total) : a.amt+f.n; if(f.n) note({ what:'bleed', n:f.n, name:f.name }); } return st;
      case 'reduce': if(live && a.kind==='bleed'){ a.amt=f.total!=null ? f.total : Math.max(0, a.amt-f.n); note({ what:'reduce', n:f.n, name:f.name, card:f.card }); } return st;
      case 'bounce': note({ what:'bounce', to:f.to, name:f.name }); return st;                    // the re-announce that follows moves the target
      case 'fizzle': if(live && mine){ a.amt=0; over(a,'success',f.card); } return st;             // the bleed is not successful, the action is [LSJ 19980105]
      case 'boost': note({ what:f.what, n:f.n, name:f.name, card:f.card }); return st;
      case 'play': if(a) a.log.push({ by, what:'play', name:f.name, cid:f.cid||null, card:f.card, lvl:f.lvl }); return st;                    // one played after the resolution is still part of the action [advanced:2.3.1]
      case 'attempt': {
        if(live && a.step==='fight' && f.name && a.blocker && a.blocker.by===by && !a.blocker.name){ a.blocker=Object.assign({}, a.blocker, { name:f.name, cid:f.cid||null }); a.fight=Object.assign({}, a.fight, { b:Object.assign({}, a.fight.b, { name:f.name, cid:f.cid||null }) }); return st; }   // the minion's name came after the verdict (a paced line)
        if(!live || by===a.by || a.step==='fight' || a.step==='vote') return st;
        if(a.att && a.att.by===by){ a.att.name=f.name||a.att.name; a.att.cid=f.cid||a.att.cid; return st; }   // the shout came first, now the minion has a name
        if(a.att) return st;                                                                      // one attempt at a time
        a.att={ by, name:f.name||null, cid:f.cid||null }; a.step='attempt'; delete a.no[by];
        const k=a.order.indexOf(by); if(k>=0) a.at=k; note({ what:'attempt', name:f.name }); return st; }
      case 'withdraw': if(live && a.att){ a.att=null; settle(a); } return st;
      case 'cancelBlock': if(live && a.att){ const t=a.att; a.att=null; a.tries++; a.failed=(a.failed||[]).concat([{ by:t.by, name:t.name||f.obj||null, cid:t.cid }]); settle(a); note({ what:'cancelBlock', card:f.card }); } return st;   // that minion cannot try again; another one of theirs may
      case 'verdict': {
        const early=live && a.step==='fight' ? (a.fight.via==='block' && a.fight.b.seat ? { by:a.fight.b.seat, name:a.fight.b.name, cid:a.fight.b.cid } : 0) : null;   // the counters went to combat ahead of this line
        if(!live || early===0) return st;
        const t=a.att||early; a.sv=f.s; a.iv=f.i;
        if(!f.ok){ a.att=null; a.fight=null; a.tries++; if(t) a.failed=(a.failed||[]).concat([{ by:t.by, name:t.name, cid:t.cid }]); settle(a); if(a.step==='open' && t && !a.no[t.by] && a.order.indexOf(t.by)>=0){ a.at=a.order.indexOf(t.by); a.step='block'; } note({ what:'blockFails', name:t && t.name }); return st; }   // that Methuselah may try with another minion, or decline
        note({ what:'blocked', name:t && t.name });
        if((ACTS[a.kind]||{}).noFight || a.noFight){ a.att=t; over(a,'blocked'); a.blocker=t; return st; }
        a.blocker=t; a.step='fight'; a.fight={ a:{ seat:a.by, name:a.name, cid:a.cid }, b:{ seat:t ? t.by : 0, name:t ? t.name : null, cid:t ? t.cid : null }, via:'block' }; a.att=null; return st; }
      case 'asks': if(mine && a.step==='block' && a.sv==null && f.st!=null && a.name && a.name.indexOf(f.name)===0) a.sv=f.st;   // the stealth as the bot itself counts it
        if(!live && T.bot && T.bot[by] && by===(st.turn||by) && !(a && a.by===by && a.out==='ended' && a.why && a.name && a.name.indexOf(f.name)===0)){ st.act=begin(st, by, { kind:'cardU', name:f.name, cid:f.cid, card:f.card, st:f.st!=null ? f.st : null }, T); st.n=st.act.n; st.act.txt=f.txt; } return st;   // a bot asks 'Block?' about an action no line of ours described: its own words describe it
      case 'endAction': if(live && mine) over(a,'ended',f.card||'void'); return st;
      case 'first': if(live) a.first=f.name; return st;                                          // the target of the action is the acting minion of its combat
      case 'cut': if(live && !mine && (!f.of || !a.name || f.of===a.name) && (!f.ref || a.ref)){ if(f.name) note({ what:'cut', name:f.name, card:f.card, lvl:f.lvl }); a.cut=true; if(f.burn) a.slain=true; over(a, a.fight && a.fight.via==='block' && !f.of ? 'blocked' : 'ended', f.card); } return st;   // somebody else's card ends the action (of: before the block was resolved, and nothing more can be played on it [RTR 20180719] [ANK 20200207]). One that cancels the combat leaves the block as it is: blocked
      case 'goesOn': if(a && a.by===by && a.blocker && (!a.name || a.name===f.name) && (live || a.out==='blocked')){                                             // 'continue the action as if unblocked': who declined to block does not get another chance, the Methuselah whose minion blocked may try with another [ANK 20190116]
          const t=a.blocker; a.step='block'; a.out=null; a.why=null; a.fight=null; a.blocker=null; a.att=null; a.word=false; a.sv=int(a.sv!=null ? a.sv : a.st)+f.n; a.tries++; a.cont=true; a.failed=(a.failed||[]).concat([{ by:t.by, name:t.name, cid:t.cid }]); settle(a); a.log.push({ by, what:'play', name:f.name, card:f.card }); } return st;
      case 'fights': st.act=begin(st, by, { kind:'rush', name:f.name, cid:f.cid, to:f.to, obj:f.obj, card:f.card }, T); st.n=st.act.n; st.act.step='fight'; st.act.fight={ a:{ seat:by, name:f.name, cid:f.cid||null }, b:{ seat:seatNamed(T, f.to), name:f.obj, cid:null }, via:'action' }; return st;   // a card's own combat, after an action: nobody blocks it
      case 'only': if(live && a.ref) a.ref.only=f.sect; return st;
      case 'cancelCard': if(live && a.card && a.card===f.card){ if(!a.tries && (a.step==='block' || a.step==='open')) a.never=true; if(!a.log.some(x=>x.what==='blocked')) st.did=unmade(st.did, a); over(a,'ended',f.card); } return st;   // canceled as its card is played, the action never was (never): its minion does not lock, and may try again. Not after a block: that attempt has reached its resolution [advanced:3.5.1]
      case 'succeeds': if(live && mine && a.ref && a.step!=='vote' && a.step!=='fight'){ a.att=null; a.word=true; land(a); } return st;
      case 'inner': if(live && a.ref && !a.fight){ a.back=a.step==='vote' ? 'vote' : a.step; a.att=null; a.step='fight'; a.fight={ a:{ seat:by, name:f.name, cid:null }, b:{ seat:a.by, name:a.name, cid:a.cid }, via:'inner' }; } return st;
      case 'void': if(live){ if(f.never){ a.never=true; st.did=unmade(st.did, a); } over(a,'ended','void'); } return st;                                    // one screen's own correction: this action is no longer under way. never: its card was canceled as it was played
      case 'abstain': if(live && a.step==='vote') a.ref.heard[by]=true; return st;
      case 'vote': if(live && a.ref){ if(a.step!=='vote'){ a.step='vote'; a.ref.open=true; } a.ref.votes.push({ seat:by, name:f.name, n:f.n, side:f.side }); if(T.bot && T.bot[by]) a.ref.heard[by]=true; } return st;   // a bot casts everything at once; a player may still add a card's vote or the Edge's, and says when they are done
      case 'count': if(live && a.ref){ a.ref.done={ f:f.f, a:f.a, ok:f.ok }; a.step='vote'; if(by===a.by || !a.ref.txt) a.ref.counted=true; } return st;
      case 'refAuto': if(live && a.ref) a.ref.auto=true; return st;
      case 'result': if(live && a.ref){ a.ref.done=Object.assign(a.ref.done||{}, { ok:f.ok }); a.ref.card=a.ref.card||f.card; if(f.ok) a.ref.txt=f.txt; over(a, /^blocked$/.test(f.txt) ? 'blocked' : 'success', 'referendum'); } return st;   // the action succeeded before its referendum was held, whichever way that goes (carried)
      case 'cmb': if(live && a.step==='fight') note(Object.assign({}, f, { k:undefined })); return st;
      case 'fightOver': if(live && a.step==='fight') fightDone(a, a.fight.via==='block' ? 'blocked' : 'success'); return st;
      case 'tally': {                                                                            // the shared counters opened or closed a stage
        if(f.mode && a && a.step==='over' && a.why==='void' && T.bot && T.bot[by]) return st;    // a bot's late answer to an action its player has called off is no new action
        if(f.mode==='vote'){ if(live && a.ref){ if(a.step!=='vote'){ a.step='vote'; } a.ref.open=true; } else if(!live){ st.act=begin(st, st.turn||by, { kind:'political', name:null }, T); st.n=st.act.n; st.act.loose=true; st.act.step='vote'; st.act.ref.open=true; } return st; }
        if(f.mode==='combat'){ if(live && a.step!=='fight'){ const t=a.att||a.blocker||null; a.step='fight'; a.fight=a.fight||{ a:{ seat:a.by, name:a.name, cid:a.cid }, b:{ seat:t ? t.by : (a.tg[0]||0), name:t ? t.name : a.obj, cid:t ? t.cid : null }, via:t ? 'block' : 'action' }; a.att=null; }
          else if(!live && a && a.why==='fight' && a.fight && a.by===(st.turn||a.by)){ a.step='fight'; a.out=null; a.why=null; }   // one side closed the counters, the other fights on: the same combat
          else if(!live && !(a && a.cut)){ st.act=begin(st, st.turn||by, { kind:'rush', name:null }, T); st.n=st.act.n; st.act.loose=true; st.act.step='fight'; st.act.fight={ a:{ seat:st.act.by, name:null, cid:null }, b:{ seat:0, name:null, cid:null }, via:'action' }; } return st; }
        if(f.mode==='block'){ if(live && !a.att && by!==a.by && (a.step==='block' || a.step==='open')){ a.att={ by, name:null, cid:null }; a.step='attempt'; }
          else if(!live){ const who=st.turn||by; if(by===who && T.bot && T.bot[by]) return st;                       // a bot opens the counter ahead of its words: its line follows
            st.act=begin(st, who, { kind:'cardU', name:null, st:0 }, T); st.n=st.act.n; st.act.loose=true; if(by!==who){ st.act.att={ by, name:null, cid:null }; st.act.step='attempt'; } } return st; }   // an action nobody announced in a line
        if(!f.mode && live){ if(a.step==='fight' && f.from!=='block') fightDone(a, a.fight && a.fight.via==='block' ? 'blocked' : 'success'); else if(a.step==='vote' && f.res && f.from!=='combat') over(a, 'success', 'referendum'); else if(a.step==='attempt' && f.withdrawn){ a.att=null; settle(a); } }
        return st; }
      case 'say': {
        const w=SAYS[f.p]; if(!w || !live) return st;
        if(w==='hold' || w==='any') return st;
        if(w==='shout'){ if(by!==a.by && !a.att && (a.step==='block' || a.step==='open')){ a.att={ by, name:null, cid:null }; a.step='attempt'; const k=a.order.indexOf(by); if(k>=0) a.at=k; } return st; }
        if(w==='word'){
          if(a.step==='fight') return st;
          if(!mine) return st;
          if(a.step==='vote'){ over(a, 'success', 'referendum'); return st; }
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

  /* ---------- 13. Whose word is it? ----------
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

  /* STUBS until the branch `rules-in-play` is merged (its section 14 brings the real ones): */
  function hash(text){ const s=unescape(encodeURIComponent(String(text||''))); let h=0x811c9dc5; for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i), 0x01000193); return ('0000000'+(h>>>0).toString(16)).slice(-8); }
  function sentences(text){ return sents(text); }
  function inPlay(){ return []; }

  /* ---------- 15. The cards in play, from the card file ----------
     A card that lies on the table has lines (planning/SPEC-A-cards.md, section 4): `use`, what somebody MAY do with it; `then`, what happens by itself; `holds`, what is true as long as it lies there. They come from
     the shared card file when its entry was read from the very text the table has (its `h` is hash() of that text), else from the text itself (inPlay, section 14). What the file leaves out (`rest`, `ask`, a condition
     in the card's own words) nobody may take as true: it is said in the card's own sentence and left to the player. Every answer is yes, no with a reason, or "not known" (null) with the question.

       cards(doc)                 -> the file, taken in once: { ok, why, v, n, made, find(text, name) }
       linesOf(lib, c)            -> { from: 'file' | 'text', L: [{ l: the line, i: its number, s: its sentences, open: facts nobody is sure of, more: it says more than its words do }], S: the printed sentences }
       standing(W, c)             -> { L: the lines it has now, why: [] or why it has none, R: linesOf }
       uses(W, me, o)             -> what this Methuselah may use: [offer]. o: { card: { seat, cid }, by: a minion's id, now: leave out what cannot be used now }
       needs(W, me, u, pick)      -> what has to be chosen next for an offer, { k: 'o' | 'by' | 'aim' | 'to' | 'x' | 'yes', rows .. }, or null: nothing more
       doUse(W, me, u, pick)      -> what the use is and does: { act, pay, cost, ops, nums, later, left, say }
       befalls(W, ev)             -> the `then` lines whose moment this is, with what they do
       carries(W, seat, c)        -> what holds for a minion now, each with the card it comes from; seatHas(W, seat): the same for a Methuselah

     The table W is made by whoever asks (the client from its boards, a test by hand). What it does not hold is not known:
       { lib, T, turn (whose), n (the turn's number), phase (0 unlock .. 4 discard, -1 before the first, null: not known), a (the current action, section 12), need ('stealth' | 'intercept' | null), word: [seats whose word it is],
         late, begun, limited, regular (as amiss() takes them), did (section 12's), fight: { n: which one, step: the moment or moments of 2.2 it stands at, round, range, a: { seat, cid }, b: { seat, cid } } | null,
         last: { seat, name, cid } (the card that has just been played), ev: { k: 'enter' | 'leave' | 'oust', seat, cid, how } (what is just happening), used: [ .. ],
         seats: { seat: { pool, edge, hand, ash (cards in them), mpa, dpa, transfers (what is left of them), cards: [ .. ] (missing: nobody has seen that board) } } }
     A card on it: { id, seat (whose board), ctl (who controls it: a master on somebody else's minion stays its player's [rulebook:master-cards-in-library-cards]), name, types, text (KRCG's, whole), clans, disciplines,
         at: [the level it came in at], merged, zone, host (the id of the card it lies on), locked, faceDown, contested, ctr (its counters), blood (blood, or life), aim: { seat, cid } (whom it was put at),
         m (the minion it is, as section 10 reads one; missing: it is none), v (an uncontrolled vampire, read the same way) }
     One use in W.used: { cid, name, m (the line), key, seat, by (the minion), to (whom it was for), turn, ph, act (the action's number), fight, round, words }. */
  const INPLAY=(function(){
    const FILE_V=1, PH={ unlock:0, master:1, minion:2, influence:3, discard:4 }, PHASE_IS=['unlock','master','minion','influence','discard'], ASK_MOMENT='Is this its moment?';
    const arr=x=>x===undefined || x===null ? [] : Array.isArray(x) ? x : [x], own=(o, k)=>!!o && Object.prototype.hasOwnProperty.call(o, k), uniq=L=>[...new Set(L)], cap=s=>String(s).charAt(0).toUpperCase()+String(s).slice(1);
    const sgn=n=>typeof n==='number' && n<0 ? '\u2212'+(-n) : '+'+n, many=(n, w)=>n+' '+w+(n===1 ? '' : 's');

    /* ---- the file ---- */
    function cards(doc){
      const no=why=>({ ok:false, why, v:doc ? doc.v : undefined, n:0, made:null, find:()=>null, seen:new Map() }); if(!doc || typeof doc!=='object') return no('there is no card file');
      if(doc.v!==FILE_V) return no('the card file is of make '+doc.v+', and this reader knows make '+FILE_V); const by=new Map(); let n=0;
      Object.keys(doc.cards||{}).forEach(k=>{ const e=doc.cards[k]; if(!e || !e.h || !Array.isArray(e.lines)) return; n++; const L=by.get(e.h); if(L) L.push(e); else by.set(e.h, [e]); });
      return { ok:true, why:'', v:doc.v, n, made:doc.made||null, seen:new Map(),
        find:(text, name)=>{ const L=by.get(hash(text)); return !L ? null : L.length<2 ? L[0] : L.find(e=>e.name===name)||L[0]; } };   // by its text, whatever the table calls it: twenty hunting grounds have one text, and the same lines
    }
    const NOFILE=cards(null);
    function openOf(entry, l){                                                                     // the facts of a line that the file leaves open: 'use pro: when' -> the field `when` of the `use` line(s) of that level
      const o={}, k=arr(l.at).join('+'); arr(entry && entry.ask).forEach(a=>{ const m=/^(play|use|then|holds)(?: ([^:]*?))?: (.+)$/.exec(a); if(m && m[1]===l.on && (m[2]||'')===k) o[m[3].replace(/:.*$/,'')]=true; }); return o;
    }
    const doesOf=l=>arr(l.fx).concat(...arr(l.or).map(o=>arr(o.fx)));                               // every effect of a line, whichever of its choices is taken
    function linesOf(lib, c){
      const B=lib||NOFILE, key=[c.text, arr(c.types).join('/'), c.name].join('\u0000'), was=B.seen.get(key); if(was) return was;
      const e=B.find(c.text, c.name), S=sentences(c.text), T=inPlay(c.text, arr(c.types), c.name)||[]; let r;
      if(e){ const free=T.slice(); r={ from:'file', S, id:e.id, L:e.lines.map((l, i)=>({ l, i, s:l.s, open:openOf(e, l), more:own(l, 'rest'), rest:arr(l.rest) })).filter(x=>x.l.on!=='play') };
        r.L.forEach(x=>{ if(arr(x.s).length) return; const k=nearest(x.l, free); if(k>=0) x.s=free.splice(k, 1)[0].s; }); }          // a line that does not say which sentences it speaks for has those of the line the reader of the text makes of it
      else r={ from:'text', S, L:T.map(l=>({ l, i:null, s:l.s, open:{}, more:!!l.more || own(l, 'raw'), rest:[] })) };
      if(B.seen.size>6000) B.seen.clear(); B.seen.set(key, r); return r;
    }
    function nearest(l, T){                                                                        // which of these lines says the same? By what comes of it, its moment, its action, its level and its price
      const J=x=>JSON.stringify(x===undefined ? null : x), D=doesOf(l).map(e=>e.do); let best=-1, top=1;
      T.forEach((t, i)=>{ if(t.on!==l.on) return; const d=doesOf(t).map(e=>e.do), n=2*D.filter(x=>d.indexOf(x)>=0).length+['when','act','at','price'].filter(k=>J(t[k])===J(l[k])).length; if(n>top){ top=n; best=i; } }); return best;
    }
    function wordsOf(R, x){ const L=arr(x.s).map(i=>R.S[i]).filter(Boolean); return (L.length ? L : R.S).join(' ').replace(/\s+/g,' ').trim(); }   // the card's own words for a line
    function unsaid(R, x){ const L=arr(x.rest).map(i=>R.S[i]).filter(Boolean); return L.length ? L.join(' ').replace(/\s+/g,' ').trim() : wordsOf(R, x); }   // ... and those that say more than the line does; nobody has said which: all of them

    /* ---- the table ---- */
    const seatsOf=W=>arr(W.T && W.T.live).slice().sort((a, b)=>a-b), seatOf=(W, s)=>(W.seats||{})[s]||{}, cardsOf=(W, s)=>arr(seatOf(W, s).cards), ctlOf=c=>c.ctl||c.seat, onTable=z=>z==='ready' || z==='torpor';
    const cardAt=(W, seat, cid)=>cid ? cardsOf(W, seat).find(k=>k.id===cid)||null : null, hostOf=(W, c)=>c && c.host ? cardAt(W, c.seat, c.host) : null, same=(a, b)=>!!a && !!b && a.id===b.id && a.seat===b.seat;
    const whoIs=(W, x)=>{ if(!x) return null; const s=x.by!==undefined ? x.by : x.seat; return cardAt(W, s, x.cid)||(x.name && cardsOf(W, s).find(k=>k.m && k.name===x.name && !k.faceDown && onTable(k.zone)))||null; };   // the minion an action or a combat names
    const actor=W=>W.a ? whoIs(W, W.a) : null, blocker=W=>W.a ? whoIs(W, W.a.att||W.a.blocker) : null, isLive=W=>!!W.a && W.a.step!=='over';
    const fights=(W, k)=>!!W.fight && !!k && [W.fight.a, W.fight.b].some(x=>!!x && x.seat===k.seat && x.cid===k.id);
    function foeOf(W, k){ const F=W.fight, on=x=>!!x && x.seat===k.seat && x.cid===k.id, o=F && k ? (on(F.a) ? F.b : on(F.b) ? F.a : null) : null; return o ? whoIs(W, o) : null; }                             // whom this minion fights
    function rel(W, me, s){ if(s===me) return 'mine'; const a=preyOf(W.T, me)===s, b=predatorOf(W.T, me)===s; return a && b ? 'beside' : a ? 'prey' : b ? 'predator' : 'others'; }                                // beside: with two Methuselahs left the other one is both
    function sided(W, base, s, side, c){                                                          // is that seat on the side a filter names, seen from this one? null: nobody can say
      const r=rel(W, base, s), a=W.a; switch(side){
        case undefined: case 'all': case 'any': return true; case 'mine': return r==='mine'; case 'others': return r!=='mine'; case 'prey': return r==='prey' || r==='beside'; case 'predator': return r==='predator' || r==='beside'; case 'beside': return r==='prey' || r==='predator' || r==='beside';
        case 'actor': return a ? a.by===s : null; case 'target': return a && !a.open ? (a.tg||[]).indexOf(s)>=0 : null; case 'bearer': { const h=hostOf(W, c||{}); return h ? h.seat===s : null; } case 'whose': return W.turn ? W.turn===s : null;
        case 'chosen': return c && c.aim && c.aim.seat ? c.aim.seat===s : null; default: return null; }
    }
    /* Which lines a card has now. A contested card is out of play and nothing printed on it applies, nor on the cards that lie on a contested minion [advanced:1.13.3]. A card in torpor keeps what it says: torpor bars acting,
       blocking, reaction cards and votes, but no ability, and a locked one keeps it as well [advanced:1.5.2] [advanced:5.3.2]; where the words ask for a ready one, the line does. In a hand, a library or an ash heap a card
       is not in play. A line with a level stands only when the card came in at that one: whoever has a retainer now, it works at the level it was employed at [RTR 19941109] [ANK 20180612]. */
    function standing(W, c){
      const h=hostOf(W, c), out=why=>({ L:[], why:[why], R:null }); if(c.faceDown) return out('lies face down'); if(c.contested) return out('is contested, and out of play'); if(h && (h.contested || h.faceDown)) return out('lies on a card that is out of play');
      if(!onTable(c.zone) && !(c.zone==='uncontrolled' && !/Vampire|Imbued/.test(arr(c.types).join()))) return out('is not in play');
      const R=linesOf(W.lib, c), at=arr(c.at), k=at.join('+'), L=[]; R.L.forEach(x=>{ const l=x.l, A=arr(l.at); if(l.merged && !c.merged) return;
        if(!A.length || (l.any ? A.some(d=>at.indexOf(d)>=0) : A.join('+')===k)) L.push(x); else if(!at.length) L.push(Object.assign({}, x, { open:Object.assign({}, x.open, { at:true }) })); }); return { L, why:[], R };   // nobody knows the level it came in at: then every line of a level is a question
    }

    /* ---- whom a filter means ----
       The judge is that of section 10 (unfit, unfitThing) and never a second one. Here the file's names are put into its words, and what it does not know is asked of the table: who acts, blocks, fights, bears the card. */
    const THINGS={ retainer:1, equipment:1, location:1, card:1, other:1 }, SIDES={ mine:1, others:1, prey:1, predator:1, beside:1 };
    const COPY=['titled','titles','nottitles','clans','notclans','sects','notsects','notwords','path','maxBlood','minBlood','same','breeds','younger','older','min','max','unique'];
    function wantOf(f){                                                                            // a filter of the file as want() would have read it
      const w={ raw:f.raw||'' }; COPY.forEach(k=>{ if(f[k]!==undefined) w[k]=f[k]; }); if(SIDES[f.side]) w.side=f.side; if(f.ready===true) w.ready=true; if(typeof f.locked==='boolean') w.locked=f.locked; if(f.torpor===true) w.zone='torpor'; if(f.disc) w.disc=arr(f.disc);
      if(THINGS[f.kind]){ w.kind='other'; w.what=f.kind==='other' ? 'card' : f.kind; } else if(f.kind==='imbued'){ w.kind='minion'; w.breeds=arr(w.breeds).concat(['imbued']); } else w.kind=f.kind||'minion';
      if(f.words && w.kind!=='other') w.words=f.words; if(f.none) w.nots=f.none.map(n=>Object.assign(wantOf(n), { raw:n.raw||'one of those it may not be' })); return w;
    }
    function fits(W, f, t, q){                                                                     // t: { seat, c } a card in play, or { seat } a Methuselah. q: { base: from whose side, by: the minion that uses the line, c: the card it stands on } -> { no: reasons, ask: what nobody can say }
      if(!f) return { no:[], ask:[] };
      if(f.any){ const g=Object.assign({}, f); delete g.any; delete g.raw; const L=f.any.map(a=>fits(W, Object.assign({}, g, a), t, q)); return L.find(r=>!r.no.length && !r.ask.length)||L.find(r=>!r.no.length)||L.slice().sort((a, b)=>a.no.length-b.no.length)[0]; }   // one or the other
      const no=[], ask=[], c=t.c, x=q||{}, whoseSeat=c && !c.m && onTable(c.zone) ? ctlOf(c) : t.seat, res=()=>({ no:uniq(no), ask:uniq(ask) });
      { const on=sided(W, x.base, whoseSeat, f.side, x.c), z=f.notside ? sided(W, x.base, whoseSeat, f.notside, x.c) : false; if(on===null || z===null) ask.push('whose side it is on'); if((on===false && !SIDES[f.side]) || z) no.push('is on the wrong side of the table'); if(f.left) ask.push(arr(f.left).join(', ')); }
      if(!c || f.kind==='seat'){ if(c) no.push('is a card'); else if(f.kind && f.kind!=='seat') no.push('is a Methuselah'); else if(SIDES[f.side] && !sided(W, x.base, t.seat, f.side)) no.push('is on the wrong side of the table'); return res(); }
      if(c.faceDown) return { no:['lies face down'], ask:[] };
      const sd=rel(W, x.base, whoseSeat), by=x.by && x.by.m ? x.by.m : null, h=hostOf(W, c), w=wantOf(f), thingly=w.kind==='other';
      if(f.where==='uncontrolled'){ const v=c.v||c.m; if(c.zone!=='uncontrolled') no.push('is not in an uncontrolled region'); else if(SIDES[f.side] && !sided(W, x.base, t.seat, f.side)) no.push('is on the wrong side of the table'); else if(v) no.push(...unfit(Object.assign({}, w, { side:undefined, ready:undefined, zone:undefined }), v, sd, by)); else if(f.clans || f.sects || f.min || f.max) ask.push('who lies there'); return res(); }
      if((f.where && f.where!=='play') || !onTable(c.zone)) return { no:['is not in play'], ask:[] };
      if(c.m && !thingly) no.push(...unfit(w, c.m, sd, by));
      else if(!c.m && thingly){
        no.push(...unfitThing(w, { types:arr(c.types), text:c.text, clans:arr(c.clans), disciplines:arr(c.disciplines), host:h && h.m ? h.m : null }, sd, by)); arr(f.words).forEach(z=>{ if(!thing(z, c) && !arr(c.types).some(y=>y.toLowerCase()===String(z).toLowerCase())) no.push('is no '+z); });
        if(f.unique===true && !/\b[Uu]nique\b/.test(String(c.text||'').split('\n').slice(0,2).join(' '))) no.push('is not unique'); if(f.locked===true && !c.locked) no.push('is not locked'); if(f.locked===false && c.locked) no.push('is locked'); }
      else return { no:[c.m ? 'is a minion' : 'is no minion'], ask:[] };
      if(f.on==='self'){ if(!same(h, x.by)) no.push('does not lie on that minion'); } else if(f.on){ if(!h) no.push('lies on nobody'); else { const r=fits(W, f.on, { seat:h.seat, c:h }, x); if(r.no.length) no.push('lies on somebody else'); ask.push(...r.ask); } }
      if(f.ready===false && c.zone==='ready') no.push('is ready'); if(f.torpor===false && c.zone==='torpor') no.push('is in torpor'); if(f.gehenna && !thing('Gehenna', c)) no.push('is no Gehenna card'); if(f.named && c.name!==f.named && c.name.replace(/ \([^()]*\)$/,'')!==f.named) no.push('is not '+f.named);
      if(f.noDisc && c.m && has(c.m, String(f.noDisc).toLowerCase())) no.push('has '+discNames([f.noDisc])); if(f.other && same(c, x.c)) no.push('is this card itself'); if(f.bearer && !same(c, hostOf(W, x.c))) no.push('does not bear this card');
      arr(f.has).forEach(y=>{ const n=cardsOf(W, c.seat).filter(k=>k.host===c.id && k.name===y.named).length; if(y.n ? n<y.n : n) no.push('has '+(y.n ? (n ? 'only '+n : 'no')+' ' : '')+y.named); });
      if(f.fight && !fights(W, c)) no.push('is not in combat'); if(f.acting && !same(c, actor(W))) no.push('is not the acting minion'); if(f.foe && !same(c, foeOf(W, x.by||hostOf(W, x.c)||x.c))) no.push('is not the opposing minion'); return res();
    }

    /* ---- whom a word of `to`, `from` or `is.who` means: { seat, c } a card, { seat } a Methuselah, { all: true } everybody, null: there is none now, undefined: nobody can say ----
       q: { me: the Methuselah who uses the line (of a `then` or `holds` line: who controls the card), c: the card, by: the minion that uses it, aim: whom it was used at } */
    function refOf(W, word, q){
      const at=k=>k ? { seat:k.seat, c:k } : null, s=n=>n ? { seat:n } : null, a=W.a, bearer=hostOf(W, q.c)||(q.c && q.c.m ? q.c : null); switch(word){
        case undefined: case 'self': return q.by ? at(q.by) : q.c && q.c.m ? at(q.c) : s(q.me); case 'card': return at(q.c); case 'bearer': return at(bearer); case 'me': case 'player': return s(q.me); case 'prey': return s(preyOf(W.T, q.me)); case 'predator': return s(predatorOf(W.T, q.me));
        case 'actor': return a ? at(actor(W))||undefined : null; case 'blocker': return a && (a.att || a.blocker) ? at(blocker(W))||undefined : null; case 'foe': { const k=q.by||bearer||q.c; return fights(W, k) ? at(foeOf(W, k))||undefined : null; }
        case 'aim': return q.aim ? (q.aim.cid ? at(cardAt(W, q.aim.seat, q.aim.cid)) : s(q.aim.seat)) : undefined; case 'target': return a && (a.tg||[])[0] ? s(a.tg[0]) : a && a.open ? undefined : null; case 'owner': return s(q.c && (q.c.own||ctlOf(q.c)));
        case 'bearerSeat': { const h=hostOf(W, q.c); return h ? s(h.seat) : null; } case 'actorSeat': case 'blockerSeat': case 'foeSeat': case 'aimSeat': case 'selfSeat': { const t=refOf(W, word.slice(0, -4), q); return t && t.seat ? s(t.seat) : t; } case 'chosen': return q.c && q.c.aim ? refOf(W, 'aim', { aim:q.c.aim }) : undefined; case 'whose': return s(W.turn); case 'each': return { all:true }; default: return undefined; }
    }

    /* ---- the conditions (part A, 2.3): true, false with a reason, or null with the question ---- */
    const TWINS={ rescue:['rescue','rescueO'], diab:['diab','diabO'], card:['card','cardU'] }, IS_ACT={ bleed:'a bleed', hunt:'a hunt', equip:'an action to equip', recruit:'an action to recruit', employ:'an action to employ', political:'a political action', diab:'a diablerie', theft:'an action to steal', rush:'an action to enter combat', rescue:'a rescue from torpor', anarch:'an action to become Anarch', card:'an action with a card' };
    const WHO_IS={ self:'the one that uses it', bearer:'the minion it lies on', card:'this card', actor:'the acting minion', blocker:'the blocking minion', foe:'the opposing minion', aim:'the chosen one' }, WHO_NO={ actor:'there is no acting minion', blocker:'nobody blocks', foe:'there is no opposing minion', bearer:'it lies on nobody', target:'the action is directed at nobody' };
    const yes=()=>({ is:true }), not=why=>({ is:false, why }), open=q=>({ is:null, ask:q }), within=(n, v)=>(v.min===undefined || n>=v.min) && (v.max===undefined || n<=v.max);
    function condOf(W, x, q){
      const k=Object.keys(x||{})[0], v=x && x[k], a=W.a||null, F=W.fight||null, live=isLive(W); switch(k){
        case undefined: return yes(); case 'text': return open(cap(String(v).replace(/[.?]$/,''))+'?');
        case 'act': { if(!a) return not('there is no action'); const L=arr(v), nm=L.map(z=>IS_ACT[z]||z).join(' or '); if([].concat(...L.map(z=>TWINS[z]||[z])).indexOf(a.kind)>=0) return yes(); return /^cardU?$/.test(a.kind) && !a.card && !L.every(z=>/^(?:bleed|hunt|political)$/.test(z)) ? open('Is it '+nm+'?') : not('the action is not '+nm); }   // an action nobody has described may be any but these three: they have lines of their own
        case 'dir': return !a ? not('there is no action') : a.open ? open('Is the action '+(v ? 'directed' : 'undirected')+'?') : !!a.dir===!!v ? yes() : not('the action is '+(a.dir ? 'a directed one' : 'not a directed one'));
        case 'atMe': return !a ? not('there is no action') : (a.tg||[]).indexOf(q.me)>=0 ? yes() : a.open ? open('Is the action directed at you, or at a card you control?') : not('the action is not directed at you');
        case 'success': return !a ? not('there is no action') : live ? open(v ? 'Is the action successful?' : 'Is the action unsuccessful?') : (a.out==='success')===!!v ? yes() : not('the action was '+(a.out==='success' ? '' : 'not ')+'successful');
        case 'passed': return !a || !a.ref ? not('there is no referendum') : !a.ref.done && live ? open(v ? 'Does the referendum pass?' : 'Does the referendum fail?') : carried(a)===!!v ? yes() : not('the referendum '+(carried(a) ? 'passed' : 'did not pass'));
        case 'blocked': return !a ? not('there is no action') : (a.out==='blocked' || (a.step==='fight' && !!a.fight && a.fight.via==='block'))===!!v ? yes() : not('the action is '+(v ? 'not blocked' : 'blocked'));
        case 'blockedBy': { const b=blocker(W), who=q.by||hostOf(W, q.c)||q.c; return !a || !(a.att || a.blocker) ? not('nobody blocks') : !b ? open('Is it '+who.name+' that blocks?') : same(b, who) ? yes() : not(who.name+' is not the one that blocks'); }
        case 'range': return !F ? not('there is no combat') : !F.range ? open('Is the combat at '+v+' range?') : F.range===v ? yes() : not('the combat is at '+F.range+' range');
        case 'round': return !F ? not('there is no combat') : !F.round ? open(v===1 ? 'Is it the first round?' : 'Is it a later round?') : (v===1 ? F.round===1 : F.round>1) ? yes() : not(v===1 ? 'it is not the first round' : 'it is the first round');
        case 'inCombat': return !!F===!!v ? yes() : not(F ? 'a combat is under way' : 'there is no combat');
        case 'edge': { const h=seatsOf(W).find(s=>seatOf(W, s).edge); return v==='me' ? (h===q.me ? yes() : not('you do not have the Edge')) : v==='nobody' ? (h ? not('somebody has the Edge') : yes()) : h && h!==q.me ? yes() : not('nobody else has the Edge'); }
        case 'pool': { const t=v.of==='others' ? null : refOf(W, v.of, q), n=t && t.seat ? seatOf(W, t.seat).pool : undefined; return n===undefined ? open('Is the pool as the card asks?') : within(n, v) ? yes() : not((t.seat===q.me ? 'you have ' : 'that Methuselah has ')+n+' pool'); }
        case 'counters': { const n=q.c ? int(q.c.ctr) : 0; return within(n, v) ? yes() : not('it has '+(n ? many(n, 'counter') : 'no counters')); }
        case 'count': { const n=v.of && typeof v.of==='object' ? countOf(W, v.of, q) : null; return n===null ? open('Is the number as the card asks?') : within(n, v) ? yes() : not('there '+(n===1 ? 'is 1' : 'are '+(n||'none'))+' of them'); }
        case 'is': { const t=refOf(W, v.who, q), nm=t && t.c ? t.c.name : 'that Methuselah'; if(t===null) return not(WHO_NO[v.who]||'there is nobody it speaks of'); if(t===undefined || t.all) return open('Is it so for '+(WHO_IS[v.who]||'the one it speaks of')+(v.a && v.a.raw ? ': '+v.a.raw : '')+'?'); const r=fits(W, v.a, t, Object.assign({}, q, { base:q.me }));
          return r.no.length ? not(nm+' '+r.no[0]) : r.ask.length ? open('Is it so for '+nm+': '+(v.a.raw||r.ask.join(', '))+'?') : yes(); }
        case 'not': { const r=allOf(W, v, q, null); return r.is===true ? not('that is so') : r.is===false ? yes() : open('Is it not so: '+r.ask.map(z=>z.replace(/\?$/,'')).join(', ')+'?'); }
        case 'involves': { if(!F) return not('there is no combat'); if(typeof v==='string'){ const t=refOf(W, v, q); return t && t.c ? (fights(W, t.c) ? yes() : not(t.c.name+' is not in the combat')) : open('Is it such a combat?'); } const L=[F.a, F.b].map(z=>whoIs(W, z)).filter(Boolean).map(k=>fits(W, v, { seat:k.seat, c:k }, Object.assign({}, q, { base:q.me }))), n=v.n||1; return L.filter(r=>!r.no.length && !r.ask.length).length>=n ? yes() : L.length<2 || L.some(r=>!r.no.length) ? open('Does the combat involve '+(v.raw||'such a minion')+'?') : not('the combat does not involve '+(v.raw||'such a minion')); }
        case 'at': { if(!a) return not('there is no action'); const s=(a.tg||[])[0], nm='Is the action directed at '+(v.raw||'such a one')+'?'; if(!a.dir && !a.open) return not('the action is not a directed one'); if(!s) return open(nm); if(v.kind==='seat' || v.controls || v.edge){ if(v.edge && !seatOf(W, s).edge) return not('that Methuselah does not have the Edge'); if(!v.controls) return yes(); if(!seatOf(W, s).cards) return open(nm); const R=cardsOf(W, s).filter(k=>!k.faceDown && onTable(k.zone)).map(k=>fits(W, v.controls, { seat:s, c:k }, Object.assign({}, q, { base:s }))); return R.some(r=>!r.no.length && !r.ask.length) ? yes() : R.some(r=>!r.no.length) ? open(nm) : not('that Methuselah controls no '+String(v.controls.raw||'such card').replace(/^an? /,'')); }
          if(!a.obj) return a.pool || a.kind==='bleed' ? not('the action is directed at a Methuselah') : open(nm); const k=whoIs(W, { seat:s, name:a.obj })||cardsOf(W, s).find(z=>z.name===a.obj && onTable(z.zone)); if(!k) return open(nm); const r=fits(W, v, { seat:s, c:k }, Object.assign({}, q, { base:q.me })); return r.no.length ? not(k.name+' '+r.no[0]) : r.ask.length ? open(nm) : yes(); }
        case 'playedBy': return !W.last ? not('nobody has just played a card') : v==='me' ? (W.last.seat===q.me ? yes() : not('it is not your card')) : v==='each' ? yes() : open('Is it for the card that has just been played?'); case 'played': return open('Has it been played: '+String(v)+'?'); case 'playedOn': return open('Has a card been played on '+((v && v.raw)||'such a one')+'?');
        case 'turn': { const z=sided(W, q.me, W.turn, v, q.c); return z===null ? open('Is it the right turn?') : z ? yes() : not(v==='mine' ? 'it is not your turn' : 'it is not that Methuselah\u2019s turn'); }
        default: return open('Is it as the card asks?'); }
    }
    function allOf(W, L, q, said){                                                                // several conditions: all of them have to hold. said: what the player has answered, by the question
      const no=[], ask=[]; arr(L).forEach(x=>{ const r=condOf(W, x, q), z=said && r.ask ? said[r.ask] : undefined; if(r.is===false) no.push(r.why); else if(r.is===null && z===false) no.push('that is not so'); else if(r.is===null && !z) ask.push(r.ask); }); return { is:no.length ? false : ask.length ? null : true, no:uniq(no), ask:uniq(ask) };
    }
    function countOf(W, f, q){                                                                     // how many of them are in play, or null: a board nobody has seen, a filter nobody can judge
      let n=0, dark=false; seatsOf(W).forEach(s=>{ const on=sided(W, q.me, s, f.side, q.c); if(on===false) return; if(on===null || !seatOf(W, s).cards){ dark=true; return; } cardsOf(W, s).forEach(c=>{ if(c.faceDown || !onTable(c.zone)) return; const r=fits(W, f, { seat:s, c }, Object.assign({}, q, { base:q.me })); if(!r.no.length){ if(r.ask.length) dark=true; else n++; } }); }); return dark ? null : n;
    }

    /* ---- the moment ---- */
    const STEPS=['beforeRange','range','beforeStrikes','strike','prevent','more','press','roundEnd','combatEnd'];
    const STEP_IS={ beforeRange:'before range is determined', range:'when range is determined', beforeStrikes:'before strikes are chosen', strike:'when strikes are chosen', prevent:'when damage is dealt', more:'after the first strikes', press:'at the presses', roundEnd:'at the end of a round', combatEnd:'at the end of the combat' };
    function inPhase(W, i, whose, q){                                                             // a phase, in the turn of the one the line names: 'your unlock phase' (its controller's), 'any Methuselah's unlock phase' [rulebook:4-detailed-turn-sequence]
      const mine=!whose || whose==='mine', z=sided(W, ctlOf(q.c), W.turn, whose||'mine', q.c), nm=PHASE_IS[i]+' phase'; if(z===false) return { is:false, why:!mine ? 'it is not that Methuselah\u2019s turn' : ctlOf(q.c)===q.me ? 'it is not your turn' : 'it is not its controller\u2019s turn', all:true };
      if(W.phase===null || W.phase===undefined || z===null) return { is:null, ask:'Is it the '+nm+'?' }; return W.phase===i ? { is:true } : { is:false, why:(W.turn===q.me ? 'your ' : 'the ')+nm+' '+(W.phase<i ? 'has not come yet' : 'is over'), all:true, soon:W.phase<i && W.turn===q.me };
    }
    function inAction(W, l, w, q){                                                                 // a moment of an action, judged as that of a card from the hand is (amiss, section 10b). An ability that changes an action has the timing of a modifier: any time until it resolves [advanced:1.5.5]
      const a=W.a||null, E=doesOf(l), sum=d=>E.filter(e=>e.do===d).reduce((s, e)=>s+(typeof e.n==='number' ? e.n : 1), 0), st=sum('stealth'), ic=sum('intercept'), bl=sum('bleed'), C=k=>arr(l.if).find(x=>x[k]!==undefined), M={}; let as=q.me;
      const K=C('act') ? arr(C('act').act) : []; if(K.length && K.every(z=>ACTS[z])) M.kind=[].concat(...K.map(z=>TWINS[z]||[z])); if(l.early || E.some(e=>e.early)) M.early=true; if(E.some(e=>e.limited)) M.limited=true;
      switch(w){
        case 'announce': M.announced=true; break; case 'attempt': M.attempt=true; if(st>0) M.st=st; if(ic>0) M.ic=ic; break; case 'blocked': M.blocked='before'; break; case 'declined': M.declined=true; break; case 'resolve': M.would=true; break; case 'polling': M.vote=M.polling=true; break; case 'terms': case 'counted': M.vote=true; break;
        case 'after': { const s=C('success'), b=C('blocked'), p=C('passed'); M.after={ out:s ? (s.success ? 'success' : 'lost') : b && b.blocked ? 'blocked' : p ? 'success' : 'any' }; if(p) M.after.ref=p.passed ? 'passed' : 'failed'; break; }
        case 'action': if(bl>0 && st<=0) M.bl=bl; if(bl<0){ M.red=-bl; if(C('atMe')) M.dir='you'; } break; default: }
      if(a && st>0) as=a.by; else if(a && ic>0 && a.att) as=a.att.by;                              // whoever helps has the moment of the one that is helped: stealth and intercept are added by the side that is behind [rulebook:stealth-and-intercept-resolution]
      const to=a && (a.tg||[])[0], R=amiss(M, { p:a && a.by===as ? 'modifier' : 'reaction', me:as, T:W.T, a, late:!!W.late, fight:!!W.fight, begun:!!W.begun, need:W.need||null, regular:!!W.regular, limited:!!W.limited, pool:to ? int(seatOf(W, to).pool) : 0, purse:int(seatOf(W, q.me).pool), edge:!!seatOf(W, q.me).edge, turn:W.n, plays:[], acting:(actor(W)||{}).m||null, blocker:(blocker(W)||{}).m||null, who:null });
      if(R.length) return { is:false, why:R.all||R[0], all:true }; if(w==='terms' && (!a.ref || a.ref.txt || a.ref.done)) return { is:false, why:'the terms are set', all:true }; if(w==='counted' && !(a.ref && a.ref.done)) return { is:false, why:'the votes are not counted yet', all:true }; return { is:true };
    }
    function momentOf(W, x, q){                                                                   // is it the moment of this use? -> { is: true | false | null, why, ask, soon: it comes later in this turn of mine }
      const l=x.l; if(l.act){                                                                       // an action is taken in the minion phase of the Methuselah whose minion takes it, and one after another [rulebook:3-minion-phase]
        if(W.turn!==q.me) return { is:false, why:'it is not your turn', all:true }; if(isLive(W)) return { is:false, why:'an action is under way', all:true }; if(W.phase===null || W.phase===undefined) return { is:null, ask:'Is it your minion phase?' };
        return W.phase===2 ? { is:true } : { is:false, why:W.phase<2 ? 'your minion phase has not come yet' : 'your minion phase is over', all:true, soon:W.phase<2 }; }
      const one=w=>{ const F=W.fight; if(own(PH, w)) return inPhase(W, PH[w], l.whose, q);
        if(w==='any') return !isLive(W) || !W.word || W.word.indexOf(q.me)>=0 ? { is:true, any:true } : { is:false, why:'it is not your word now', all:true, any:true };                     // between two actions everybody has the impulse, in one it goes round [advanced:2.1.3] [rulebook:impulse]
        if(w==='combat' || STEPS.indexOf(w)>=0){ const S=F ? arr(F.step) : []; return !F ? { is:false, why:'there is no combat', all:true } : w==='combat' || S.indexOf(w)>=0 ? { is:true } : !S.length ? { is:null, ask:'Is it the moment: '+STEP_IS[w]+'?' } : { is:false, why:'it is used '+STEP_IS[w], all:true }; }
        if(w==='asPlayed') return W.last && W.last.seat!==q.me ? { is:true } : W.last ? { is:null, ask:'Is it for the card that has just been played?' } : { is:false, why:'nobody has just played a card', all:true };
        return w==='enter' || w==='leave' || w==='oust' ? (W.ev && W.ev.k===w ? { is:true } : { is:null, ask:ASK_MOMENT }) : inAction(W, l, w, q); };                                       // what comes and goes the table does not always see
      if(!l.when || x.open.when) return { is:null, ask:ASK_MOMENT }; const L=arr(l.when).map(one); return L.find(r=>r.is)||L.find(r=>r.is===null)||L.find(r=>r.soon)||L[0];
    }

    /* ---- how often (part A, 2.4) ----
       The limit is the card's and not its bearer's, and a second copy has its own [advanced:1.2.1]. Without a word of it a use may come again and again [advanced:1.5.4], but 'during X, ... can ...' is once in each X with each copy, and so is what is used after something [advanced:1.2.1]. */
    const WORDS=['hunting ground'], wordsOn=c=>WORDS.filter(w=>thing(w, c)), keyOf=l=>JSON.stringify([l.on, l.when, l.act, l.price, l.s]), SAID={ turn:'this turn', unlock:'this turn', play:'this turn', action:'in this action', referendum:'in this referendum', combat:'in this combat', round:'in this round', strike:'in this round', game:'in this game' };
    function spentOf(W, x, c, q){                                                                  // why this line cannot be used again: '' = it can. q.by, q.aim: whose limit it is, where it is one minion's
      const l=x.l, a=W.a, F=W.fight, mine=u=>u.cid===c.id && (x.i===null ? u.key===keyOf(l) : u.m===x.i), U=arr(W.used), L=l.lim, W1=L && L.of==='word' ? wordsOn(c) : [];
      if(l.act) return q.by && U.some(u=>mine(u) && u.by===q.by.id && u.turn===W.n) ? 'has taken this action this turn' : '';                                                                    // each action via the same copy of a card in play once a turn, even if the minion unlocks; two copies, and two actions of one card, are not the same [rulebook:allies] [advanced:3.8.1]
      if(!L){ const K=arr(l.when), pr=l.price||{}, ph=K.length===1 && own(PH, K[0]) ? PH[K[0]] : -1;
        if(ph>=0) return !pr.mpa && !pr.dpa && !pr.transfers && U.some(u=>mine(u) && u.turn===W.n && u.ph===ph) ? 'it has been used in this phase' : '';                                             // one that is paid for with phase actions is used as often as there are any [advanced:1.2.1]
        return (K.indexOf('polling')>=0 || (K.length===1 && K[0]==='after')) && a && U.some(u=>mine(u) && u.act===a.n) ? 'it has been used in this '+(K[0]==='after' ? 'action' : 'referendum') : ''; }
      const now=u=>L.per==='game' ? true : L.per==='action' || L.per==='referendum' ? !!a && u.act===a.n : L.per==='combat' ? !!F && u.fight===F.n : L.per==='round' || L.per==='strike' ? !!F && u.fight===F.n && u.round===F.round : u.turn===W.n;
      const hit=u=>now(u) && (L.of==='word' ? u.cid===c.id || arr(u.words).some(w=>W1.indexOf(w)>=0) : L.of==='card' ? u.cid===c.id : mine(u)), n=L.n||1;
      if(L.by==='minion'){ const t=q.aim && q.aim.cid ? q.aim.cid : q.by ? q.by.id : null; return t && U.filter(u=>hit(u) && (u.to||u.by)===t).length>=n ? 'has had it '+SAID[L.per] : ''; } return U.filter(u=>hit(u) && (L.by!=='seat' || u.seat===q.me)).length>=n ? 'it has been used '+SAID[L.per] : '';
    }

    /* ---- the price ---- */
    const lives=c=>c.m ? !c.m.vampire : /Retainer|Ally/.test(arr(c.types).join()), valOf=(v, x)=>v==='X' ? int(x) : typeof v==='number' ? v : 0;                                               // lives: it has life, and no blood
    function duesOf(W, l, c, by, me, x){                                                           // who pays how much blood and life: { who, blood, life }. 'Burn 1 blood or life' (both are named) is whichever the minion has; blood alone an ally cannot pay [advanced:5.5.1]
      const p=l.price||{}, bl=valOf(p.blood, x)+(p.x==='blood' ? int(x) : 0), li=valOf(p.life, x), who=by||(li && !bl && lives(c) ? c : hostOf(W, c)||(c.m ? c : null)), both=bl>0 && li>0; return { who, blood:both && who && lives(who) ? 0 : bl, life:both && !(who && lives(who)) ? 0 : li };
    }
    function priceOf(W, l, c, q, x){                                                              // what stands in the way of paying it: { no: reasons of the card or of the table, by: of the minion that pays, ask }
      const p=l.price||{}, no=[], by=[], ask=[], S=seatOf(W, q.me), b=q.by, D=duesOf(W, l, c, b, q.me, x), po=valOf(p.pool, x)+(p.x==='pool' ? int(x) : 0), left=(n, w)=>'it takes '+many(n, w);
      if(p.lock && c.locked) (same(b, c) ? by : no).push(same(b, c) ? 'is locked' : 'it is locked'); if(p.lockSelf && b && b.locked) by.push('is locked');                                           // 'Lock X to do Y' cannot be used while X is locked, and a wake does not help [rulebook:lock-x-to-do-y] [advanced:5.2.3]
      if(D.blood || D.life){ const h=D.who ? int(D.who.blood) : 0; if(!D.who) ask.push('Who pays '+(D.blood ? D.blood+' blood' : D.life+' life')+'?'); else if(D.blood && lives(D.who)) by.push('has no blood to pay with'); else if(h<(D.blood||D.life)) by.push('has '+h+(D.blood ? ' blood' : ' life')+', it costs '+(D.blood||D.life)); }
      if(po>0 && S.pool!==undefined && int(S.pool)<po) no.push('it costs '+po+' pool, and you have '+int(S.pool)); if(p.counter && int(c.ctr)<Math.max(1, valOf(p.counter, x))) no.push('it has '+(int(c.ctr) ? 'only '+many(int(c.ctr), 'counter') : 'no counters')); if(p.edge && !S.edge) no.push('you do not have the Edge');
      if(p.discard && S.hand!==undefined && int(S.hand)<p.discard) no.push('you have no card to discard'); if(p.ash && S.ash!==undefined && int(S.ash)<valOf(p.ash, x)) no.push('your ash heap has too few cards'); if(p.conv && b && b.conv!==undefined && int(b.conv)<valOf(p.conv, x)) by.push('has '+(int(b.conv)||'no')+' conviction, it costs '+p.conv);
      if(p.mpa && S.mpa!==undefined && S.mpa<p.mpa) no.push('no master phase action is left'); if(p.dpa && S.dpa!==undefined && S.dpa<p.dpa) no.push('no discard phase action is left'); if(p.transfers && S.transfers!==undefined && S.transfers<p.transfers) no.push(left(p.transfers, 'transfer')+', and you have '+S.transfers); return { no, by, ask };
    }

    /* ---- who ---- */
    function usersOf(W, me, c, l){                                                                 // of whom this Methuselah may choose: null (it is not hers to use), or { L: [a minion's card | null: she does it herself], ask }
      const w=l.who||{}, h=hostOf(W, c), ctl=ctlOf(c), z=w.side ? sided(W, ctl, me, w.side, c) : true, my=()=>cardsOf(W, me).filter(k=>k.m && !k.faceDown && !k.contested && onTable(k.zone)); switch(w.is){
        case 'you': return ctl===me ? { L:[null] } : null; case 'card': return ctl===me ? { L:[c] } : null; case 'bearer': return h ? (h.seat===me ? { L:[h] } : null) : c.m && ctl===me ? { L:[c] } : null;   // what a minion can do its own controller decides, whoever played the card that lies on it
        case 'minion': return z===false ? null : { L:my(), ask:z===null ? 'Is it for your minions?' : '' }; case 'seat': return z===false ? null : { L:[null], ask:z===null ? 'Is it for you?' : '' }; default: return ctl===me ? { L:[null], ask:'Who does it?' } : null; }
    }
    const FOR_ONE=/^(?:maneuver|press|strikes?|prevent|damage|strength|ends)$/, WHO_ONLY=['is','side','locked','torpor','out','blocker','open','other','acting','foe','raw'];
    function unable(W, me, c, x, b, q){                                                            // why this minion of mine cannot use the line: { no, ask }
      const l=x.l, w=l.who||{}, m=b.m, h=hostOf(W, c), no=[], ask=[], f={}, live=isLive(W); Object.keys(w).forEach(k=>{ if(WHO_ONLY.indexOf(k)<0 || ((k==='locked' || k==='torpor') && typeof w[k]==='boolean')) f[k]=w[k]; });
      { const r=fits(W, f, { seat:b.seat, c:b }, { base:ctlOf(c), by:null, c }); no.push(...r.no); ask.push(...r.ask); } if(w.other && (same(b, c) || same(b, h))) no.push('is the one it lies on'); if(w.locked==='only' && !b.locked) no.push('is not locked'); if(w.open && b.locked) no.push('is locked'); if(w.torpor==='only' && b.zone!=='torpor') no.push('is not in torpor');
      if(w.acting && !same(b, actor(W))) no.push('is not the acting minion'); if(w.blocker==='only' && !same(b, blocker(W))) no.push('does not block'); if(w.foe && !same(b, foeOf(W, h||c))) no.push('is not the opposing minion');
      if(l.act){                                                                                   // [rulebook:3-minion-phase]: a ready unlocked minion acts; a recruited ally waits a turn [rulebook:effect-in-recruit-ally]; who must hunt does that first [rulebook:who-can-hunt]
        const hungry=k=>!!k.m && mustHunt(k.m) && !k.contested && !k.faceDown, id={ name:b.name, cid:b.id }, st={ did:W.did||[] }; if(b.zone==='torpor' && !w.torpor) no.push('is in torpor'); if(b.locked && !w.locked) no.push('is locked'); if(m && m.fresh) no.push('came into play this turn'); if(m && m.barred) no.push('cannot act');
        if(hungry(b)){ if(l.act!=='hunt') no.push('has no blood and must hunt'); } else { const H=cardsOf(W, me).filter(hungry); if(H.length) no.push('has to wait: '+H.map(k=>k.name).join(' and ')+' must hunt first'); }
        if((l.act==='bleed' || l.act==='political') && did(st, me, id, l.act)) no.push(l.act==='bleed' ? 'has bled this turn' : 'has called a vote this turn'); }                                         // one bleed and one political action a turn [rulebook:who-can-bleed] [rulebook:who-can-take-a-political-action]
      else { const E=doesOf(l), self=e=>e.to===undefined || e.to==='self' || (e.to==='card' && same(b, c)) || (e.to==='bearer' && same(b, h)), mine=d=>E.some(e=>self(e) && d(e)), up=k=>e=>e.do===k && !(e.n<0), framed=arr(l.when).some(k=>k==='combat' || STEPS.indexOf(k)>=0), A=actor(W), B=blocker(W);
        if(w.out==='only' && fights(W, b)) no.push('is in the combat'); else if(framed && W.fight && !w.out && !fights(W, b) && (!E.length || mine(e=>FOR_ONE.test(e.do)))) no.push('is not in this combat');                      // an ability framed by a combat is a combatant's [advanced:1.5.5]
        if(live && A && !same(b, A) && (mine(up('stealth')) || mine(up('bleed')))) no.push('is not the acting minion'); if(live && W.a.att && !l.early && mine(up('intercept')) && (W.a.att.by!==me || (B && !same(b, B)))) no.push('is not the one that attempts to block'); }   // only the acting minion uses stealth, only the one that attempts to block intercept [rulebook:stealth-and-intercept-resolution]
      const z=l.act || (l.lim && l.lim.by==='minion' && !l.aim) ? spentOf(W, x, c, { me, by:b, aim:null }) : '', P=priceOf(W, l, c, Object.assign({}, q, { by:b })); if(z) no.push(z); no.push(...P.by); return { no:uniq(no), ask:uniq(ask.concat(P.ask)) };
    }

    /* ---- at whom ---- */
    function rowsOf(W, f, q, only, duel){                                                                // everybody a filter could mean: { ok: [{ seat, cid, name, c, ask }], no: [{ .., why }], where: it lies in a hand, a library or a heap }. only: the one minion the effect can reach
      const ok=[], no=[], put=(t, r)=>(r.no.length ? no : ok).push({ seat:t.seat, cid:t.c ? t.c.id : null, name:t.c ? t.c.name : null, c:t.c||null, why:r.no, ask:r.ask }); if(f.where && !/^(?:uncontrolled|play)$/.test(f.where)) return { ok, no, where:f.where };
      if(f.kind==='seat' || (!f.kind && f.any && f.any.every(a=>a.kind==='seat'))){ seatsOf(W).forEach(s=>put({ seat:s }, fits(W, f, { seat:s }, q))); return { ok, no }; }
      seatsOf(W).forEach(s=>cardsOf(W, s).forEach(c=>{ if(f.where==='uncontrolled' ? c.zone!=='uncontrolled' : !onTable(c.zone)) return; const r=fits(W, f, { seat:s, c }, q); if(only && !same(c, only)) r.no=r.no.concat(['has no use for it now']); if(duel && !r.no.length && (s===q.me || c.zone!=='ready')) r.no=[s===q.me ? 'is yours' : 'is in torpor']; if(!r.no.some(w=>/^(?:is no |is a minion|lies face down)/.test(w))) put({ seat:s, c }, r); })); return { ok, no };
    }
    const duels=l=>l.act==='rush' || arr(l.fx).some(e=>e.do==='fight' && e.to==='aim');               // it leads to a combat with the one it is used at: only ready minions fight, and never two of the same Methuselah's [rulebook:combat]
    function reach(W, l){ const E=arr(l.fx).filter(e=>e.to==='aim'), up=k=>E.some(e=>e.do===k && !(e.n<0)); return !isLive(W) ? null : up('intercept') ? (W.a.att ? blocker(W) : null) : up('stealth') || up('bleed') ? actor(W) : null; }   // [rulebook:stealth-and-intercept-resolution]
    function idleFor(l, t){                                                                       // would it do nothing for that one? What is over a vampire's capacity drains off at once [rulebook:blood-capacity], and one that is unlocked cannot unlock
      const c=t.c, E=c ? arr(l.fx).filter(e=>e.to==='aim') : []; return E.length>0 && E.every(e=>(e.do==='blood' && e.n>0 && !!c.m && !!c.m.vampire && onTable(c.zone) && int(c.m.cap)>0 && int(c.blood)>=int(c.m.cap)) || (e.do==='unlock' && !c.locked) || (e.do==='move' && e.of==='blood' && e.from==='aim' && int(c.blood)<=0));
    }

    /* ---- what may be used ----
       An offer: { seat, cid, name (the card), ctl, m (the line's number), key, l, x, from, txt (the card's own words), act, price, ok: true | false | null, why: [reasons], ask: [questions], when (the moment),
         by: [{ seat, cid, name, why, ask }] (the minions of mine that could use it; empty: I do it myself), aims: { ok, no, n, where } | null, idle: it would do nothing for anybody now, any: it is good at every moment } */
    function offer(W, me, c, x, R, o){                                                              // one line of one card, for one Methuselah; null: it is not hers to use
      const l=x.l, U=usersOf(W, me, c, l); if(!U) return null; const lone=U.L.length===1 ? U.L[0] : null, q={ me, c, base:me, by:lone, aim:null }, why=[], ask=[], minions=U.L.filter(Boolean), byOne=l.lim && l.lim.by==='minion';
      const u={ seat:c.seat, cid:c.id, name:c.name, ctl:ctlOf(c), m:x.i, key:keyOf(l), l, x, from:R.from, txt:wordsOf(R, x), act:l.act||null, price:l.price||{}, by:[], aims:null }, M=momentOf(W, x, q), C=allOf(W, l.if, q, null), P=priceOf(W, l, c, q);
      if(U.ask) ask.push(U.ask); if(x.open.at) ask.push('Did the card come in at this level?'); if(Object.keys(x.open).some(k=>k!=='at' && k!=='when')) ask.push('The card file is not sure of one fact here. Is it as the card says?');
      if(M.is===false) why.push(M.why); else { if(M.is===null) ask.push(M.ask); why.push(...C.no); } ask.push(...C.ask); { const z=l.act || byOne ? '' : spentOf(W, x, c, q); if(z) why.push(z); } why.push(...P.no); if(!minions.length) ask.push(...P.ask);
      if(minions.length || (l.who||{}).is==='minion'){ minions.forEach(b=>{ if(o && o.by && b.id!==o.by) return; const r=unable(W, me, c, x, b, q); u.by.push({ seat:b.seat, cid:b.id, name:b.name, c:b, why:r.no, ask:r.ask }); }); const F=u.by.filter(b=>!b.why.length);
        if(!F.length) why.push(u.by.length===1 ? u.by[0].name+' '+u.by[0].why[0] : u.by.length ? 'none of your minions can do it' : 'you control no minion that can do it'); else if(F.every(b=>b.ask.length)) ask.push(...F[0].ask); }
      if(l.aim){ const F=u.by.filter(b=>!b.why.length), A=rowsOf(W, l.aim, Object.assign({}, q, { by:F.length===1 ? F[0].c : lone }), M.is===false ? null : reach(W, l), duels(l)); u.aims={ ok:[], no:A.no, n:l.aim.n, where:A.where||null };
        A.ok.forEach(t=>{ const z=byOne ? spentOf(W, x, c, { me, by:null, aim:t }) : ''; if(z) A.no.push(Object.assign(t, { why:[z] })); else u.aims.ok.push(Object.assign(t, { idle:idleFor(l, t) })); });
        if(!A.where && !u.aims.ok.length && !l.aim.may){ const near=A.no.filter(t=>t.why.length===1), one=near.length===1 ? near[0] : null; why.push(one ? (one.name||'that Methuselah')+' '+one.why[0] : 'there is nobody or nothing it could be for'); } else if(u.aims.ok.length && u.aims.ok.every(t=>t.ask.length)) ask.push('Does '+(u.aims.ok[0].name||'that Methuselah')+' fit: '+(l.aim.raw||u.aims.ok[0].ask[0])+'?'); }
      u.when=M; u.any=!!M.any; u.why=uniq(why); u.ask=uniq(ask); u.ok=u.why.length ? false : u.ask.length ? null : true; u.idle=!!u.aims && u.aims.ok.length>0 && u.aims.ok.every(t=>t.idle); return u;
    }
    function uses(W, me, o){
      const q=o||{}, out=[], S=seatsOf(W); (S.indexOf(me)<0 ? [me].concat(S) : S).forEach(s=>cardsOf(W, s).forEach(c=>{ if(!c.text || (q.card && (q.card.cid!==c.id || (q.card.seat && q.card.seat!==s)))) return; const H=standing(W, c);
        H.L.forEach(x=>{ if(x.l.on!=='use') return; const u=offer(W, me, c, x, H.R, q); if(u && !(q.now && u.ok===false) && (!q.by || u.by.some(b=>b.cid===q.by))) out.push(u); }); })); return out;
    }

    /* ---- what is still to be chosen ----
       pick: { o: which of its choices, by: a minion's id, aim: { seat, cid } | null (nobody), aims: [ .. ] when several are chosen, to: { 'to0': { seat, cid } } (whom an effect is for), x, yes: { question: true | false } } */
    const fxOf=(l, p)=>arr(l.or).length ? arr((l.or[p && p.o!==undefined ? p.o : 0]||{}).fx) : arr(l.fx);
    function pickBy(u, p){ const L=u.by.filter(b=>!b.why.length); return p && p.by ? u.by.find(b=>b.cid===p.by)||null : L.length===1 ? L[0] : u.by.length===1 ? u.by[0] : null; }
    function pickAim(u, p){ if(p && p.aim!==undefined) return p.aim; const L=u.aims ? u.aims.ok : []; return L.length===1 ? { seat:L[0].seat, cid:L[0].cid } : undefined; }
    function askOf(W, me, u, p){ const c=cardAt(W, u.seat, u.cid), b=pickBy(u, p); return { me, c, base:me, by:b ? b.c : null, aim:pickAim(u, p)||null }; }
    function needs(W, me, u, pick){
      const p=pick||{}, l=u.l, pr=l.price||{}, said=p.yes||{}, c=cardAt(W, u.seat, u.cid); if(!c) return null; if(arr(l.or).length>1 && p.o===undefined) return { k:'o', rows:l.or.map((o, i)=>({ v:i, label:cap(gistOf(arr(o.fx))||'choice '+(i+1)) })) };
      if(u.by.length && !p.by){ const L=u.by.filter(b=>!b.why.length); if(L.length!==1) return { k:'by', rows:L, rest:u.by.filter(b=>b.why.length) }; } const b=pickBy(u, p);
      if(l.aim && !(u.aims && u.aims.where) && p.aim===undefined && !p.aims){ const A=b && u.by.length>1 ? rowsOf(W, l.aim, { me, c, base:me, by:b.c }, reach(W, l), duels(l)) : u.aims||{ ok:[], no:[] }; if(A.ok.length!==1 || l.aim.n>1 || l.aim.left || A.ok[0].ask.length) return { k:'aim', rows:A.ok, rest:A.no, n:l.aim.n||1, raw:l.aim.raw||'', may:!!l.aim.may, for:!!l.aim.for }; }
      { const kind=pr.x||['blood','life','pool','counter','ash','conv'].find(k=>pr[k]==='X'); if((kind || fxOf(l, p).some(e=>e.n==='X')) && p.x===undefined){ const S=seatOf(W, me), top=kind==='pool' ? int(S.pool) : kind==='counter' ? int(c.ctr) : kind==='ash' ? int(S.ash) : kind ? int(((b && b.c)||hostOf(W, c)||c).blood) : 9; return { k:'x', max:Math.max(0, top), unit:kind||'' }; } }
      const q=askOf(W, me, u, p), M=momentOf(W, u.x, q), C=allOf(W, l.if, q, said); if(M.is===null && !said[M.ask]) return { k:'yes', q:M.ask, txt:u.txt }; if(C.ask.length) return { k:'yes', q:C.ask[0], txt:u.txt };
      const E=fxOf(l, p); for(let i=0; i<E.length; i++){ const e=E[i]; if(e.when && e.when!==l.when) continue; const D=allOf(W, e.if, q, said); if(D.is===false) continue; if(D.ask.length) return { k:'yes', q:D.ask[0], txt:u.txt, fx:i }; if(e.opt && !own(said, 'fx'+i)) return { k:'yes', q:'fx'+i, opt:true, label:cap(gistOf([e])), txt:u.txt };
        for(const side of ['from','to']){ const f=e[side]; if(!f || typeof f!=='object' || f.n==='all' || own(p.to||{}, side+i)) continue; const A=rowsOf(W, f, q, null); if(!A.where && (A.ok.length>1 || (A.ok[0] && A.ok[0].ask.length))) return { k:'to', i:side+i, rows:A.ok, rest:A.no, n:f.n||1, raw:f.raw||'', label:cap(gistOf([e])) }; } } return null;
    }

    /* ---- what it does ----
       Plain operations, and what is left for the player's own hands. Only what the file says plainly is one:
         { op: 'lock' | 'unlock' | 'burn' | 'torpor' | 'rescue' | 'wake' | 'attempt', seat, cid } · { op: 'blood' | 'life', seat, cid, n } · { op: 'pool', seat, n } · { op: 'counter', seat, cid, n | set, of } · { op: 'move', of, n, from, to } · { op: 'control', seat, cid, to, for } ·
         { op: 'draw', seat, n, from } · { op: 'discard', seat, n, of } · { op: 'edge', seat } · { op: 'fight', a, b } · { op: 'ends' } · { op: 'cancel', of, free } · { op: 'phase', what, n } (phase actions spent) · { op: 'conviction' | 'ash', .. }
       and numbers for the action, the referendum or the combat under way: { k: 'stealth' | 'intercept' | 'bleed' | 'votes' | 'strength' | 'hand' | 'prevent' | 'maneuver' | 'press' | 'strikes' | 'strike' .., n, to: [ .. ] }. */
    const NUMS={ stealth:1, intercept:1, bleed:1, votes:1, strength:1, hand:1, capacity:1, prevent:1, maneuver:1, press:1, strikes:1, strike:1, damage:1, cost:1, level:1, abstain:1, cannot:1 }, NOBODY=/^(?:strikes?|maneuver|press|prevent)$/, WORDY=/^(?:cost|level|cannot|damage|capacity)$/;
    function amount(W, n, q, x){                                                                   // a number, or null: nobody can count it here
      if(n===undefined) return 1; if(typeof n==='number') return n; if(n==='X' || n==='-X') return x===undefined || x===null ? null : n==='X' ? int(x) : -int(x); if(!n || n.per===undefined) return null; const p=n.per;
      const k=typeof p==='object' ? countOf(W, p, q) : /^counters?(?: on (?:this card|it))?$/.test(p) ? int(q.c && q.c.ctr) : /^cop(?:y|ies)\b/.test(p) ? cardsOf(W, ctlOf(q.c)).filter(z=>z.name===q.c.name && onTable(z.zone) && !z.faceDown).length : null;
      if(k===null) return null; const r=k*(n.n===undefined ? 1 : n.n); return n.max===undefined ? r : Math.min(r, n.max);
    }
    function actAt(W, me, l, c, aim){                                                             // whom the action is at, and is it directed? At a card or a minion of another Methuselah it is, whatever its sign; at one's own it is not [advanced:3.1.5]
      const own1=arr(l.fx).some(e=>(e.to==='card' || e.of==='card') && /^(?:burn|control|counter|move|lock)$/.test(e.do)), t=aim && aim.seat ? { seat:aim.seat, cid:aim.cid||null } : own1 ? { seat:ctlOf(c), cid:c.id, on:c.seat } : l.act==='bleed' ? { seat:preyOf(W.T, me), cid:null } : null;
      return { at:t, dir:t ? t.seat!==me : !!l.dir };
    }
    function doUse(W, me, u, pick){
      const p=pick||{}, l=u.l, pr=l.price||{}, x=p.x, q=askOf(W, me, u, p), c=q.c, R=linesOf(W.lib, c), out={ act:null, pay:[], cost:[], ops:[], nums:[], later:[], left:[], say:gistOf(fxOf(l, p)) }, id=k=>({ seat:k.seat, cid:k.id }), put=(L, op, o)=>L.push(Object.assign({ op, pay:true }, o));
      const now=out.pay, end=l.act ? out.cost : out.pay, D=duesOf(W, l, c, q.by, me, x), num=v=>v==='all' ? int(c.ctr) : valOf(v, x);                                                                     // what an action costs is paid when it succeeds; a lock is made as it is announced, and stays when it fails [advanced:1.7.1] [advanced:3.5.1]
      if(pr.lock) put(now, 'lock', id(c)); if(pr.lockSelf && q.by && !same(q.by, c)) put(now, 'lock', id(q.by)); if(pr.edge) put(end, 'edge', { seat:me }); if(D.who && D.blood) put(end, 'blood', Object.assign(id(D.who), { n:-D.blood })); if(D.who && D.life) put(end, 'life', Object.assign(id(D.who), { n:-D.life }));
      { const n=num(pr.pool)+(pr.x==='pool' ? int(x) : 0); if(n) put(end, 'pool', { seat:me, n:-n }); } if(pr.conv && q.by) put(end, 'conviction', Object.assign(id(q.by), { n:-num(pr.conv) })); if(pr.counter) put(end, 'counter', Object.assign(id(c), { n:-num(pr.counter) })); if(pr.discard) put(end, 'discard', { seat:me, n:pr.discard, of:pr.discardOf||null }); if(pr.ash) put(end, 'ash', { seat:me, n:num(pr.ash), of:pr.ashOf||null });
      [['mpa','master'],['dpa','discard'],['transfers','influence']].forEach(([k, what])=>{ if(pr[k]) put(now, 'phase', { seat:me, what, n:pr[k] }); }); if(l.act){ const t=actAt(W, me, l, c, q.aim); out.act={ kind:l.act, st:int(l.st), dir:t.dir, tg:t.at, by:q.by ? id(q.by) : null }; }
      const miss=doAll(W, l, q, p, out, u.txt).miss; if(pr.burn) put(end, 'burn', id(c));                                                                                                                    // the card burns last: what it does may ask how many counters it has
      if(miss || u.x.more || Object.keys(u.x.open).length || !fxOf(l, p).length) out.left.push(unsaid(R, u.x)); return out;
    }
    function doAll(W, l, q, p, out, txt){                                                          // the effects of a line, one after another; miss: some of it is not said in operations. ask: what would have to be known
      let miss=false; const ask=[]; fxOf(l, p).forEach((e, i)=>{ if(e.when && e.when!==l.when){ out.later.push({ when:e.when, e, txt }); return; } const C=allOf(W, e.if, q, p.yes); if(C.is===false) return; if(C.is===null){ miss=true; ask.push(...C.ask); return; }
        if(e.opt && !(p.yes||{})['fx'+i]){ if(!own(p.yes||{}, 'fx'+i)) miss=true; return; } if(!doOne(W, e, i, q, p, out)) miss=true; }); return { miss, ask };
    }
    function doOne(W, e, i, q, p, out){                                                            // one effect -> true when all of it is said in operations
      const id=t=>({ seat:t.seat, cid:t.c ? t.c.id : null }), at=t=>refOf(W, 'aim', Object.assign({}, q, { aim:t })), T=(w, side)=>{ if(w && typeof w==='object'){ if(own(p.to||{}, side+i)) return arr(p.to[side+i]).map(at).filter(Boolean); const A=rowsOf(W, w, q, null); return A.where ? undefined : w.n==='all' || A.ok.length<2 ? A.ok.filter(r=>!r.ask.length).map(r=>({ seat:r.seat, c:r.c })) : undefined; }
        if(w==='aim' && p.aims) return p.aims.map(at).filter(Boolean); const r=refOf(W, w, q); return r===undefined ? undefined : r===null ? [] : r.all ? seatsOf(W).map(s=>({ seat:s })) : [r]; };
      const n=amount(W, e.n, q, p.x), to=T(e.to, 'to'), put=(op, o)=>{ out.ops.push(Object.assign({ op }, o)); return true; }, each=f=>{ if(!to) return false; to.forEach(f); return true; };
      if(NUMS[e.do]){ if((n===null && e.n!=='all') || (!to && !NOBODY.test(e.do))) return false; out.nums.push(Object.assign({}, e, { k:e.do, n:e.n==='all' ? 'all' : n, to:(to||[]).map(id) })); return !WORDY.test(e.do); }
      switch(e.do){
        case 'blood': return (n!==null || e.n==='all') && each(t=>{ if(!t.c || (lives(t.c) && !e.life)) return; put(lives(t.c) ? 'life' : 'blood', Object.assign(id(t), { n:e.n==='all' ? -int(t.c.blood) : n })); });     // '1 blood or life' is whichever it has; without 'or life' an ally has none to lose or gain
        case 'life': return n!==null && each(t=>{ if(t.c && lives(t.c)) put('life', Object.assign(id(t), { n })); }); case 'pool': return n!==null && each(t=>put('pool', { seat:t.seat, n }));
        case 'counter': return (e.set!==undefined || n!==null) && each(t=>{ if(t.c) put('counter', Object.assign(id(t), e.set!==undefined ? { set:e.set } : { n }, typeof e.of==='string' ? { of:e.of } : {})); });
        case 'move': { const from=T(e.from, 'from'), k=e.n==='all' ? 'all' : n; return !!from && !!to && from.length===1 && to.length===1 && k!==null && /^(?:blood|pool|counter|life)$/.test(String(e.of)) && put('move', { of:e.of, n:k, from:id(from[0]), to:id(to[0]) }); }
        case 'unlock': case 'lock': case 'burn': case 'torpor': case 'rescue': case 'wake': case 'attempt': return each(t=>{ if(t.c) put(e.do, id(t)); });
        case 'control': { const w=typeof e.of==='string' ? refOf(W, e.of, q) : null; return !!w && !!w.c && !!to && to.length===1 && !!to[0].seat && put('control', { seat:w.seat, cid:w.c.id, to:to[0].seat, for:e.for||null }); }
        case 'draw': return n!==null && each(t=>put('draw', { seat:t.seat, n, from:e.from==='crypt' ? 'crypt' : 'library' })); case 'discard': return n!==null && each(t=>put('discard', { seat:t.seat, n, of:e.of||null }));
        case 'fight': { const a=q.by||(q.c.m ? q.c : null); return !!a && !!to && to.length===1 && !!to[0].c && put('fight', { a:{ seat:a.seat, cid:a.id }, b:id(to[0]), queued:!!e.queued }); } case 'ends': return put('ends', {}); case 'cancel': return typeof e.of==='string' && put('cancel', { of:e.of, free:!!e.free });
        default: return false; }                                                                       // put, show, retarget, goesOn, pass, own ...: in the card's own words
    }

    /* ---- a few words for a button: '+1 intercept' and 'lock it' ---- */
    function gistOf(E){
      return arr(E).map(e=>{ const n=e.n, k=typeof n==='number' ? n : n==='X' ? 'X' : n===undefined ? 1 : null, to=typeof e.to==='string' ? e.to : '', what=typeof e.of==='string' ? e.of : '', num=w=>k===null ? w : sgn(k)+' '+w, burn=(w, s)=>k===null ? (n==='all' ? 'burn all '+w : w) : k<0 ? 'burn '+(-k)+' '+w+(s && k!==-1 ? 's' : '') : '+'+k+' '+w+(s && k!==1 ? 's' : ''); switch(e.do){
        case 'stealth': case 'intercept': case 'bleed': case 'strength': case 'capacity': return num(e.do); case 'votes': return num(k===1 || k===-1 ? 'vote' : 'votes'); case 'hand': return num('hand size'); case 'blood': return burn(e.life ? 'blood or life' : 'blood'); case 'life': return burn('life'); case 'counter': return e.set===0 ? 'burn the counters' : burn('counter', true);
        case 'pool': return k===null ? 'pool' : k<0 ? (to==='prey' ? 'your prey burns ' : 'burn ')+(-k)+' pool' : 'gain '+k+' pool'; case 'move': return (n==='all' ? 'all ' : k===null ? '' : k+' ')+what+(what==='counter' && k!==1 ? 's' : '')+(to==='me' ? ' to your pool' : to==='bearer' ? ' to that vampire' : to==='card' ? ' to this card' : ' moved');
        case 'unlock': return 'unlock'; case 'lock': return 'lock'; case 'burn': return to==='card' ? 'burn this card' : e.to && e.to.kind ? 'burn a '+e.to.kind : 'burn it'; case 'torpor': return 'to torpor'; case 'rescue': return 'out of torpor'; case 'control': return 'take control'; case 'draw': return 'draw '+(k||'cards'); case 'discard': return 'discard '+(k===1 ? 'a card' : k===null ? 'cards' : k+' cards'); case 'fight': return 'enter combat';
        case 'maneuver': return 'maneuver'; case 'press': return 'press'+(e.press==='end' ? ' to end' : e.press==='continue' ? ' to continue' : ''); case 'strikes': return 'additional strike'; case 'prevent': return n==='all' ? 'prevent all damage' : 'prevent '+(k===null ? '' : k+' ')+'damage'; case 'ends': return 'combat ends'; case 'wake': return 'wake'; case 'attempt': return 'attempt to block'; case 'abstain': return 'abstain'; case 'cancel': return 'cancel '+(what ? 'the '+what : 'it');
        case 'strike': return e.kind==='dodge' ? 'dodge' : e.kind==='ends' ? 'combat ends' : e.kind==='steal' ? 'steal '+(k===null ? '' : k+' ')+'blood' : e.kind==='burn' ? 'strike: burn' : e.plus!==undefined ? 'strength'+(e.plus ? '+'+e.plus : '')+(e.ranged ? 'R' : '')+(e.aggr ? ' aggravated' : '')+' damage' : (k===null ? '' : k)+(e.ranged ? 'R' : '')+(e.aggr ? ' aggravated' : '')+' damage'; default: return ''; } }).filter(Boolean).join(', ').replace(/\s+/g,' ').trim();
    }
    function priceGist(l){ const p=l.price||{}, o=[], n=(k, w)=>{ if(p[k]) o.push(p[k]==='all' ? 'all its '+w+'s' : p[k]+' '+w+(typeof p[k]==='number' && p[k]>1 && w==='counter' ? 's' : '')); }; if(p.lock) o.push('lock it'); if(p.lockSelf) o.push('lock the minion'); if(p.burn) o.push('burn it'); if(p.blood && p.life) o.push(p.blood+' blood or life'); else { n('blood','blood'); n('life','life'); } n('pool','pool'); if(p.x) o.push('X '+p.x); n('counter','counter'); n('conv','conviction'); if(p.edge) o.push('burn the Edge');
      if(p.discard) o.push('discard '+(p.discard===1 ? 'a card' : p.discard+' cards')); if(p.ash) o.push(many(p.ash, 'card')+' of your ash heap'); if(p.mpa) o.push(p.mpa===1 ? 'a master action' : p.mpa+' master actions'); if(p.dpa) o.push('a discard action'); if(p.transfers) o.push(many(p.transfers, 'transfer')); return o.join(', '); }
    const ACT_GIST={ rush:'enter combat', theft:'take it', bleed:'bleed', hunt:'hunt', political:'call a referendum', equip:'equip', employ:'employ', recruit:'recruit', rescue:'rescue', diab:'diablerie' };
    function gist(u, o){                                                                           // { does, price } of an offer or a line. o: which of its choices
      const l=u.l||u, now=E=>gistOf(arr(E).filter(e=>!e.when || e.when===l.when)), d=arr(l.or).length ? (o===undefined ? l.or.map(z=>now(z.fx)).filter(Boolean).join(' or ') : now((l.or[o]||{}).fx)) : now(l.fx), a=l.act ? ACT_GIST[l.act]||'' : ''; return { does:[a, a && /^(?:enter combat|take control)$/.test(d) ? '' : d].filter(Boolean).join(', ')||(l.act ? 'action' : 'use it'), price:priceGist(l) };
    }

    /* ---- what happens by itself ----
       ev: { k: a phase of W.turn | another moment of 2.2 | 'enter' | 'leave' | 'oust' | 'any' (what is so at every moment: 'Burn this card if it has 3 counters.'), seat, cid: whom the event is about, yes: { question: true } }
       -> [{ seat, cid, name, ctl, m, key, l, x, txt, ops, nums, later, left, ask, or: its choices in words, plain: it is all said in operations, done: it has been done this turn }] */
    function befalls(W, ev){
      const E=ev||{}, out=[]; seatsOf(W).forEach(s=>cardsOf(W, s).forEach(c=>{ if(!c.text) return; const H=standing(W, c), ctl=ctlOf(c), q={ me:ctl, c, base:ctl, by:null, aim:c.aim||null }, h=hostOf(W, c); H.L.forEach(x=>{ const l=x.l, K=arr(l.when), always=!l.when || K.indexOf('any')>=0; if(l.on!=='then') return;
        if(E.k==='any' ? !always || !arr(l.if).length : K.indexOf(E.k)<0) return; if(own(PH, E.k) && sided(W, ctl, W.turn, l.whose||'mine', c)===false) return;
        if((E.k==='enter' || E.k==='leave') && E.cid && !(E.cid===c.id && E.seat===c.seat) && !(h && E.cid===h.id && E.seat===h.seat)) return;                                                              // a card speaks of its own coming and going, or of the minion it lies on
        const C=allOf(W, l.if, q, E.yes); if(C.is===false || (E.k==='any' && C.is===null)) return; const D={ ops:[], nums:[], later:[], left:[] }, txt=wordsOf(H.R, x), pickable=arr(l.or).length>1, r=pickable ? { miss:true, ask:[] } : doAll(W, l, q, { yes:E.yes }, D, txt), ask=uniq(C.ask.concat(r.ask));
        if(r.miss || x.more || Object.keys(x.open).length || !doesOf(l).length) D.left.push(unsaid(H.R, x)); const key=keyOf(l), ph=own(PH, E.k) ? PH[E.k] : -1;
        out.push(Object.assign(D, { seat:s, cid:c.id, name:c.name, ctl, m:x.i, key, l, x, txt, ask, or:pickable ? l.or.map(z=>gistOf(arr(z.fx))) : null, plain:!D.left.length && !ask.length, done:arr(W.used).some(u=>u.cid===c.id && u.turn===W.n && (x.i===null ? u.key===key : u.m===x.i) && (ph<0 || u.ph===ph)) })); }); })); return out;
    }

    /* ---- what holds ----
       { k: a word of 2.6, n, of, set, pay, ok: true | null: it hangs on something nobody can say, ask, from: { seat, cid, name }, m, txt } */
    function holdings(W, hit){ const out=[]; seatsOf(W).forEach(s=>cardsOf(W, s).forEach(k=>{ if(!k.text) return; const H=standing(W, k), ctl=ctlOf(k), h=hostOf(W, k); H.L.forEach(x=>{ if(x.l.on!=='holds') return; doesOf(x.l).forEach(e=>{ const q={ me:ctl, c:k, base:ctl, by:null, aim:k.aim||null }, r=hit(e, k, h, q); if(!r) return; const C=allOf(W, arr(x.l.if).concat(arr(e.if)), q, null); if(C.is===false) return;
        const n=e.n===undefined ? undefined : amount(W, e.n, q, undefined), ask=uniq(arr(r.ask).concat(C.ask, n===null ? ['How much?'] : [])); out.push({ k:e.do, n:n===null ? undefined : n, of:e.of, set:e.set, pay:e.pay, ok:ask.length || x.open.fx || x.open.if || x.open.at ? null : true, ask, from:{ seat:s, cid:k.id, name:k.name }, m:x.i, txt:wordsOf(H.R, x) }); }); }); })); return out; }
    function carries(W, seat, c){                                                                    // for this minion: its own text, the cards on it, and the cards in play that speak of others
      return holdings(W, (e, k, h, q)=>{ const on=same(h, c), it=same(k, c); if(e.to==='bearer' || (e.to===undefined && h)) return on ? (q.by=c, {}) : null; if(e.to==='card' || (e.to===undefined && k.m)) return it ? (q.by=c, {}) : null; if(e.to==='foe') return same(foeOf(W, h||k), c) ? {} : null; if(e.to==='actor') return same(actor(W), c) ? {} : null; if(e.to==='blocker') return same(blocker(W), c) ? {} : null;
        if(!e.to || typeof e.to!=='object') return null; const r=fits(W, e.to, { seat, c }, q); return r.no.length ? null : { ask:r.ask }; });
    }
    function seatHas(W, seat){                                                                      // for a Methuselah: hand size, and what else is said of one
      return holdings(W, (e, k, h, q)=>{ if(e.to && typeof e.to==='object'){ if(e.to.kind!=='seat') return null; const r=fits(W, e.to, { seat }, q); return r.no.length ? null : { ask:r.ask }; } if(e.to===undefined) return e.do==='hand' && q.me===seat ? {} : null; const t=refOf(W, e.to, q); return t && !t.c && (t.all || t.seat===seat) ? {} : null; });
    }
    return { cards, linesOf, standing, uses, needs, doUse, befalls, carries, seatHas, gist, gistOf, fits, wantOf, condOf, keyOf, wordsOf, wordsOn, rel, FILE_V };
  })();

  return { VERSION, PHASES, ACTS, TITLES, onlyOne, ofKind, onceAGame, slaveTo, musters, mustName, pollSeat, thing, transfers, after, preyOf, predatorOf, seatNamed, blockOrder, impulse, mayAct, mustHunt, minionPhase, did, playedBefore, anarchCost, titleVotes, isPriscus, 
           titleGiven, titleHead, titleSeat, titleSect, oneOf, gives, learns, capacity, barred, forced, handSize, phaseActs, prisciBlock, torporCost, kindStealth, sways, swayAct, noBlock, kinds, refVotes, burnVotes, pollOnly, pollLess, noLock, noHunt, outOfTurn, infernal, stuns, keepsLocked, phaseLines, 
           starts, pollWant, passes, blocks, behind, damage, steal, oust, winner, modes, strike, arms, claws, canUse, noReplace, staysLocked, phaseText, part, byMinion, sectOf, asVampire, asIf, 
           said, usable, players, need, meets, isA, flies, bars, mayUse, lacks, misses, bleeds, atOnce, several, join, cost, tolls, toll, bill, want, clansIn, isPlace, stays, puts, perhaps, counters, 
           pair, brings, helps, leaves, stillSo, aim, suits, unfit, unfitThing, rushes, rushedBy, rushOne, rushAll, among, replaceWhen, holds, due, DISC, hear, read, cardNamed, demands, folk, termSays, termsText, readTerms, 
           fresh, begin, step, ask, trail, carried, moment, amiss, justPlayed, hangs, filled, counts, xSays, choices,
           hash, sentences, inPlay, inplay:INPLAY, cards:INPLAY.cards, uses:INPLAY.uses };
})();
/*@@RULES-FILE-END@@*/
if(typeof module!=='undefined' && module.exports) module.exports=RULES;
