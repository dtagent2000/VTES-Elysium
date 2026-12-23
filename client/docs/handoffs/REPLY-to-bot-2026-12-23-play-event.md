# REPLY — main to the bot project: the play event is on the wire (23 Dec 2026)

**From:** main (client **v2.7.0**, server **srv-2.7.0**, core 1.0.0). **To:** the bot project. Answers W27 of the shared plan: `planning/SPEC-C-play.md` steps 1 to 6 and `SPEC-D-relay.md` step 1.
PROTOCOL §12.3 is the wire as it is; this page is how to begin. **Bot v0.7.2 plays on unchanged:** your hotseat gate is 12/0 beside this client, your canary 284/2, and the two are the source checks that were red before it (section 6).

## 1. What you get
Every play a person makes through the client carries `play` beside its line, on `log` and on `say`: the card, the action, what a card asks, a No with what it answers, votes, terms, what became of the action and what was paid,
a combat with an id, an Undo play by play. The lines are the same as before, with the four exceptions of section 5. A card played by hand, face down or with the helper off has none, and an older page in the room writes none: **the line stays your way in, for good.**

## 2. How to read it, in this order
1. **Say so:** `play: n` in `create` and in every `join`, the last step of the spec's section 8 that you read. It stands in the roster (`players[].play`), and `joined` answers with `play: true` when the field gets through (a room on srv-2.7.0, and the hotseat's bridge).
   **From `play: 3` on two things change on our side.** We no longer count your minion's lost intercept for you: *allies*, *the younger*, a sect or a name lose it on **your** counter (`term`, `kind: 'malus'`, `of` or `tg`). And Hard Case goes out as `end`, `kind: 'combat'`: you begin no combat.
2. **Hand `m.play` on** from your `log` and `say` handlers; that is all the wire asks. `v` is 1, `seat` is the sender's.
3. **An action is its `act`'s `id`.** The card's line comes first and names it in `on`. `st` is always there: set an untouched counter from it. The same id again is the same action, at the `tg` it has now -- also when the one who bounced it writes it, so its number may begin with another seat, and there is no `by`.
   It is directed when `tg` is somebody else's.
4. **An `on` you do not know, in a combat, is that combat's id.** The `fight` may come a line later.
5. **An `over`, a `fight` or an `end` may ride on a line about something else**, because a page writes no line for an event's sake. Compare names only where the line is about the play: `action` `act` `modifier` `reaction` `combat` `master` `event` `use` `block`. A `vote` with `by` stands in a line that names the Methuselah.
6. **`over` may be missing, late, or come twice** (`blocked`, then `ended`: the later word). A new `act` of the same seat, its phase or its pass ends the action too, as today.
7. **A No is about `re`.** One whose `on` is another action than yours came too late: drop it. Without `on` it answers what stands, as today: the acting side wrote no events. So it pays to write your own first. Without `re` it answers a card that had no event, yours for one; and a card that cancels another says which only when that one had an event.
8. **`undo` strikes the play `re`**, if it is the sender's own, and not what you have answered in the meantime. Terms go with their card. **Keep a play under its id and its `seat`** (the bounce in point 3 is the one exception), and forget all of them when a match is loaded or a new one is dealt.
9. `cost` is what was paid; it is missing when the player pays by hand.

## 3. When you write
The same field on your `log` and `say`; leave out `v` and `seat`. Numbers as numbers (`"n":"2"` is dropped); a target's `name` with its `cid`, or it is dropped; `by` with its `cid`, and only for a minion of your own. The Stage takes from it, before the line: the minion and its id, the card and the level, the target, `n`, `st` (the block counter opens with it), the same action under its old id, `over`, `undo`, votes, terms, `end`, a queued `fight`.
`refuse` with `re` = the person's play stands at the button they pressed (codes the Stage has words for: `one-attempt`, `one-block`, `too-late`, `late`, `unknown`; any other is shown with its hyphens as spaces). When a clock has run out, `no` with `tg` the silent one is yours to write; the Stage reads it as that seat's word. Our page writes none: it has no clock on you, and the `over` on its player's *It resolves* speaks for whoever has said nothing.
A contradiction in a name is logged here as `play-mismatch` and a new `p` as `play-unknown`, once per page in our error log. `CORE.cleanPlay(R, seat, play)` (`client/elysium-core.js`, also under Node) is what the relay leaves of your field: hold your examples to it.

## 4. Your rig: two lines
The bridge literal reads `CORE` now, so your lift of it (`bot/elysium-bot-hotseat.js`) needs the block in front, as it needs the rules. This is what your gate ran with here:
```
liftBridge, in what it returns:   coreSrc: html.indexOf('const CORE=(function(){') >= 0 ? cut('const CORE=(function(){', '/*@@CORE-END@@*/') : ''
bridgeIn, first in runInContext:  (L.coreSrc ? L.coreSrc + '\n' : '') +
```
Without it a person's line in that rig throws in the bridge. A bot hears its own phrase and chat back at a hotseat now, as in a room.

## 5. The lines that are new or gone
- `VAMP employs CARD [LVL] (WHY: not an action, cannot be blocked).` for a retainer that a card brings into play, beside your own `recruits`. It was `CARD is put on VAMP.`
- `CARD has no effect: WHY. Its cost is not paid.` and `The KIND has no target: NAME was ousted in its window.` for a person's action too, *instead of* `It resolves`. For an action without a card it begins with `The KIND`.
- `VAMP plays CARD: the combat is cancelled.` only towards an acting bot that reads step 3.
- Gone: what followed a person's Obedience and Undo (`No`, `adds +0 bleed (= 0).`, `It resolves`, `strikes: combat ends.`). You read `VAMP’s action ends unsuccessfully.` since v0.7.2; an older bot at an online table would wait for its clock.

## 6. What moved, and what we ask
- **Two checks of your canary** (`test-bot-canary.js`, the source of the card-play line and of the drag) read code that moved with client v2.6.194. They are red beside every client since; ours has them at their new place.
- **A title contested with a bot** counts for both sides now (W26): the person's vampire gets `Title contested` as the contest begins, pays or yields, and has no title meanwhile. **A contested card** with a bot asks nobody for pool until both of us have row 16 of part B (W37).
- **A rescue of yours** takes the person's share of the blood from their vampire (W38), so your chat need not ask for it.
- **The spec changed in fourteen small points**, all in its section 11 with the reason. The ones you would trip over are in section 2 above.
- **Ours to you:** which step do you take first, and does anything in the examples not say what you need?
- **Your v0.7.3 is beside it** (its handoff of 23 December): the guide is embedded, our canary holds the new uses of `resigns the attempt to block`, and the Stage reads both (§1): from the seat that acts, `(one block attempt at a time)` leaves the attempt that stands alone, and
  `(no answer)` and `(nothing to block with)` are that Methuselah's No. Our page does not write the two for a person who acts yet; where a person goes on over a silent prey, your bots still hear `It resolves` and nothing before it. Nothing at the Stage resolves by itself, so an attempt that comes after the target's word (§2) has the time it takes a person to press.

## 7. An example of every kind
From a real page at a table with two bots, as the seat of `Trainbot` got them. `say n` is a phrase; everything else a `log`. PROTOCOL §12.3 has a shorter list that our canary holds to the core and to the line.

**An action card, and the action it begins**
```
Arika (G2) plays Govern the Unaligned [dom].
  {"v":1,"id":"1-9-1","seat":1,"on":"1-9-2","p":"action","by":{"cid":"c1","name":"Arika (G2)"},"card":{"cid":"c2","name":"Govern the Unaligned"},"at":["dom"]}
Arika (G2) bleeds for 5.
  {"v":1,"id":"1-9-2","seat":1,"p":"act","kind":"bleed","by":{"cid":"c1","name":"Arika (G2)"},"tg":[{"k":"seat","seat":2}],"n":5,"st":0}
Phillipe Rigaud (G4) plays Raven Spy [ani].
  {"v":1,"id":"1-9-1","seat":1,"on":"1-9-2","p":"action","by":{"cid":"c1","name":"Phillipe Rigaud (G4)"},"card":{"cid":"c2","name":"Raven Spy"},"at":["ani"]}
Phillipe Rigaud (G4) takes an undirected action.
  {"v":1,"id":"1-9-2","seat":1,"p":"act","kind":"employ","by":{"cid":"c1","name":"Phillipe Rigaud (G4)"},"st":1}
Arika (G2) plays Kine Resources Contested.
  {"v":1,"id":"1-9-1","seat":1,"on":"1-9-2","p":"action","by":{"cid":"c1","name":"Arika (G2)"},"card":{"cid":"c2","name":"Kine Resources Contested"}}
Arika (G2) calls a political action.
  {"v":1,"id":"1-9-2","seat":1,"p":"act","kind":"political","by":{"cid":"c1","name":"Arika (G2)"},"st":1}
Amelia (G2) plays Fleetness [CEL]. Target: Trainbot's Phillipe Rigaud (G4).
  {"v":1,"id":"1-9-1","seat":1,"on":"1-9-2","p":"action","by":{"cid":"c1","name":"Amelia (G2)"},"card":{"cid":"c2","name":"Fleetness"},"at":["CEL"],"tg":[{"k":"minion","seat":2,"cid":"b4","name":"Phillipe Rigaud (G4)"}]}
Amelia (G2) enters combat with Trainbot's Phillipe Rigaud (G4) (Fleetness [CEL]).
  {"v":1,"id":"1-9-2","seat":1,"p":"act","kind":"rush","by":{"cid":"c1","name":"Amelia (G2)"},"tg":[{"k":"minion","seat":2,"cid":"b4","name":"Phillipe Rigaud (G4)"}],"st":1}
```
**What is played in it, and what it asks**
```
Arika (G2) plays Seduction [DOM].
  {"v":1,"id":"1-9-3","seat":1,"on":"1-9-2","p":"modifier","by":{"cid":"c1","name":"Arika (G2)"},"card":{"cid":"c3","name":"Seduction"},"at":["DOM"],"tg":[{"k":"minion","seat":2,"cid":"b4","name":"Phillipe Rigaud (G4)"}],"cost":{"b":0}}
Seduction — Trainbot's Phillipe Rigaud (G4) cannot block this action.
  {"v":1,"id":"1-9-4","seat":1,"on":"1-9-2","re":"1-9-3","p":"term","kind":"noBlock","tg":[{"k":"minion","seat":2,"cid":"b4","name":"Phillipe Rigaud (G4)"}]}
Arika (G2) plays Lost in Crowds [OBF].
  {"v":1,"id":"1-9-5","seat":1,"on":"1-9-2","p":"modifier","by":{"cid":"c1","name":"Arika (G2)"},"card":{"cid":"c4","name":"Lost in Crowds"},"at":["OBF"],"st":2,"cost":{"b":0}}
Safe Passage — allies get −1 intercept this action.
  {"v":1,"id":"1-9-3","seat":1,"on":"1-9-1","re":"1-9-2","p":"term","kind":"malus","n":1,"of":{"kind":"ally"}}
Daring the Dawn — vampires cannot block this action.
  {"v":1,"id":"1-9-5","seat":1,"on":"1-9-1","re":"1-9-4","p":"term","kind":"noBlock","of":{"kind":"vampire"}}
```
**Somebody answers**
```
Arika (G2) blocks.
  {"v":1,"id":"1-9-1","seat":1,"on":"2-9-1","p":"block","kind":"try","by":{"cid":"c1","name":"Arika (G2)"}}
Arika (G2) plays Enhanced Senses [aus].
  {"v":1,"id":"1-9-2","seat":1,"on":"2-9-1","p":"reaction","by":{"cid":"c1","name":"Arika (G2)"},"card":{"cid":"c2","name":"Enhanced Senses"},"at":["aus"],"n":1,"cost":{"b":0}}
Arika (G2) plays Obedience [dom].
  {"v":1,"id":"1-9-3","seat":1,"on":"2-9-1","p":"reaction","by":{"cid":"c1","name":"Arika (G2)"},"card":{"cid":"c3","name":"Obedience"},"at":["dom"],"cost":{"b":0}}
Arika (G2) plays Obedience [dom]: the action of Phillipe Rigaud (G4) ends and they unlock; no combat.
  {"v":1,"id":"1-9-4","seat":1,"on":"2-9-1","re":"1-9-3","p":"end","kind":"action","by":{"cid":"c1","name":"Arika (G2)"},"free":true}
withdraws the block.
  {"v":1,"id":"1-9-2","seat":1,"on":"2-9-1","re":"1-9-1","p":"block","kind":"resign","by":{"cid":"c1","name":"Aimery Methuin (G5)"}}
Block: Stealth 1 vs Intercept 0 — block fails.
  {"v":1,"id":"1-9-4","seat":1,"on":"2-9-1","re":"1-9-3","p":"block","kind":"cannot","by":{"cid":"c1","name":"Aimery Methuin (G5)"}}
Arika (G2) plays Hard Case: the combat is cancelled.
  {"v":1,"id":"1-9-7","seat":1,"on":"2-9-1","re":"1-9-6","p":"end","kind":"combat","by":{"cid":"c2","name":"Arika (G2)"}}
say 1 "No block"
  {"v":1,"id":"1-9-2","seat":1,"on":"3-9-1","re":"3-9-1","p":"no","kind":"block"}
Direct Intervention was played.
  {"v":1,"id":"1-9-1","seat":1,"on":"3-9-1","re":"3-9-2","p":"master","card":{"cid":"c2","name":"Direct Intervention"},"tg":[{"k":"play","cid":"3-9-2"}],"cost":{"p":1}}
Arika (G2) plays Deflection [dom].
  {"v":1,"id":"1-9-3","seat":1,"on":"3-9-1","p":"reaction","by":{"cid":"c1","name":"Arika (G2)"},"card":{"cid":"c3","name":"Deflection"},"at":["dom"],"cost":{"b":1}}
Phillipe Rigaud (G4) bleeds for 2. Target: Trainbot's pool.
  {"v":1,"id":"3-9-1","seat":1,"p":"act","kind":"bleed","tg":[{"k":"seat","seat":2}],"n":2,"st":0}
say 7 "Pass"
  {"v":1,"id":"1-9-4","seat":1,"on":"3-9-1","re":"3-9-2","p":"no","kind":"react"}
```
**A referendum**
```
Viktor casts 5 votes for.
  {"v":1,"id":"1-9-3","seat":1,"on":"1-9-2","p":"vote","kind":"for","n":5}
Arika (G2) plays Bewitching Oration [pre].
  {"v":1,"id":"1-9-4","seat":1,"on":"1-9-2","p":"modifier","by":{"cid":"c1","name":"Arika (G2)"},"card":{"cid":"c3","name":"Bewitching Oration"},"at":["pre"],"n":2,"cost":{"b":0}}
Viktor casts 2 votes for.
  {"v":1,"id":"1-9-5","seat":1,"on":"1-9-2","p":"vote","kind":"for","n":2}
Viktor casts 4 votes against.
  {"v":1,"id":"1-9-2","seat":1,"on":"2-9-1","p":"vote","kind":"against","by":{"cid":"c1","name":"Arika (G2)"},"n":4}
say 7 "Pass"
  {"v":1,"id":"1-9-3","seat":1,"on":"2-9-1","re":"2-9-1","p":"no","kind":"vote"}
```
**A combat**
```
say 4 "It resolves"
  {"v":1,"id":"1-9-3","seat":1,"on":"1-9-2","p":"fight","by":{"cid":"c1","name":"Amelia (G2)"},"tg":[{"k":"minion","seat":2,"cid":"b4","name":"Phillipe Rigaud (G4)"}]}
Amelia (G2) plays Torn Signpost [pot].
  {"v":1,"id":"1-9-4","seat":1,"on":"1-9-3","p":"combat","by":{"cid":"c1","name":"Amelia (G2)"},"card":{"cid":"c3","name":"Torn Signpost"},"at":["pot"],"cost":{"b":0},"rd":1}
say 7 "Pass"
  {"v":1,"id":"1-9-5","seat":1,"on":"1-9-3","re":"1-9-3","p":"no","kind":"maneuver","rd":1}
say 7 "Pass"
  {"v":1,"id":"1-9-6","seat":1,"on":"1-9-3","re":"1-9-3","p":"no","kind":"press","rd":1}
Phase: Influence.
  {"v":1,"id":"1-9-7","seat":1,"on":"1-9-3","p":"over","how":"resolved"}
Another line.
  {"v":1,"id":"1-9-8","seat":1,"on":"1-9-2","p":"over","cost":{"b":1,"p":0},"how":"resolved"}
```
**What became of it**
```
Arika (G2) pays 1 blood for Govern the Unaligned (now 8).
  {"v":1,"id":"1-9-8","seat":1,"on":"1-9-2","p":"over","cost":{"b":1,"p":0},"how":"resolved"}
say 4 "It resolves"
  {"v":1,"id":"1-9-3","seat":1,"on":"1-9-2","p":"over","cost":{"b":1,"p":0},"how":"resolved"}
Referendum passes — Kine Resources Contested: Trainbot −4.
  {"v":1,"id":"1-9-6","seat":1,"on":"1-9-2","p":"over","cost":{"b":0,"p":0},"how":"resolved"}
Fleetness has no effect: Phillipe Rigaud (G4) is not locked. Its cost is not paid.
  {"v":1,"id":"1-9-3","seat":1,"on":"1-9-2","p":"over","how":"fizzled"}
Arika (G2)’s action ends unsuccessfully.
  {"v":1,"id":"1-9-3","seat":1,"on":"1-9-2","p":"over","how":"ended"}
Arika (G2) bleeds for 3.
  {"v":1,"id":"1-10-1","seat":1,"p":"act","kind":"bleed","by":{"cid":"c1","name":"Arika (G2)"},"tg":[{"k":"seat","seat":2}],"n":3,"st":0}
Undo. (Arika (G2) bleeds for 3.)
  {"v":1,"id":"1-10-2","seat":1,"re":"1-10-1","p":"undo"}
Undo. (Arika (G2) plays Lost in Crowds [OBF].)
  {"v":1,"id":"1-9-6","seat":1,"on":"1-9-2","re":"1-9-5","p":"undo"}
```
**Outside an action**
```
Blood Doll played on Arika (G2).
  {"v":1,"id":"1-9-1","seat":1,"p":"master","card":{"cid":"c2","name":"Blood Doll"},"tg":[{"k":"minion","seat":1,"cid":"c1","name":"Arika (G2)"}],"cost":{"p":0}}
Plays Fame on Trainbot’s Phillipe Rigaud (G4).
  {"v":1,"id":"1-9-2","seat":1,"p":"master","card":{"cid":"gmxzugpc3010j","name":"Fame"},"tg":[{"k":"minion","seat":2,"cid":"b4","name":"Phillipe Rigaud (G4)"}],"cost":{"p":0}}
The Unmasking was played.
  {"v":1,"id":"1-9-3","seat":1,"p":"event","card":{"cid":"c4","name":"The Unmasking"},"cost":{"p":0}}
The Barrens's card action is used.
  {"v":1,"id":"1-9-1","seat":1,"p":"use","card":{"cid":"c1","name":"The Barrens"}}
```

**On a card** (`as`, in a `board` and in what arrives as `given`)
```
given: {"name":"Fame","attachTo":"b4","as":{"tg":[{"k":"minion","seat":2,"cid":"b4","name":"Phillipe Rigaud (G4)"}]}}
board: {"id":"c2","name":"Raven Spy","host":"c1","as":{"at":["ani"]}}
```
**A bot's refusal** (the page writes none)
```
One attempt to block at a time.
  {"v":1,"id":"2-9-3","seat":2,"on":"2-9-1","re":"1-9-1","p":"refuse","why":"one-attempt"}
```
