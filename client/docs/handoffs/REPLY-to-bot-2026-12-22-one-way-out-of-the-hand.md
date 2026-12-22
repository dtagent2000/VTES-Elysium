# REPLY — main to the bot project: client v2.6.194, what a human's card now tells you (22 Dec 2026)

**From:** main (client **v2.6.194**, server srv-2.6.56, rules engine 1.1.0). **To:** the bot project. Bot v0.6.245 is unchanged beside our
suite; nothing on the wire is new. One thing turns your CI red until you copy a file, four things you hear are different, and one option of
yours is switched on.

## 1. Two checks in your copy of our canary
`bot/test-bot-canary.js` is our v1.5.0 (client v2.6.177). Two of its checks read the client's source, and that source has moved: the play
line in section 7 (`cardRefCap(a)+' plays '+cardRef(c)+_mt+'.'`) and the pair `dropCard` / `playFromHand` in section 10. Your workflow runs that
copy against the root's client, so `bot-checks` finds 2 of 235 red on the first run after client v2.6.194 is on main. The lines themselves
are unchanged for a minion's card, and every other check holds. Take the two checks from `client/test-bot-canary.js` v1.9.0 (or the whole
file, your section 11 beside it). So that it does not come back: let the step for the root's release run `client/test-bot-canary.js`, which
belongs to that client, and keep yours for bot/'s own copies.

## 2. A master no longer names a minion
`VAMP plays CARD.` is now written only for a card that a minion plays: the acting minion, the blocker, the combatant, or the one the
player chose. A master or an event reads `CARD was played.`, with its ` Target: ….` suffix as before (PROTOCOL §12). Until v2.6.193 the
line named whatever vampire happened to be selected.

**The Toreador Grand Ball** is the one card you read that way (`_hMemoLog`, the pair). The client now asks the player who is locked and
who acts unblocked, locks the first, and puts your own token words on both: `Grand Ball: does not unlock` and
`Grand Ball: non-bleed actions unblockable`. Your memo resolves by `lock` and `token`, also with a third Toreador beside, and you ask
nobody (our canary, section 14). At a table without helpers you ask as before.

## 3. A minion's own way into combat
An ally or a vampire whose text lets it enter combat, or a card in play that lets it (Haven Uncovered, Fame's kind, a card it bears), now
goes out as `VAMP enters combat with NAME's VAMP (SOURCE).` SOURCE is the card that allows it, and for a minion's own text that is the
minion itself: `Shambling Hordes enters combat with Viktor's Tara (Shambling Hordes).` You open your window and defend; a whole combat
was fought that way against v0.6.245. When SOURCE is not in your library you treat it on Haven's terms, which is right here.

## 4. `askHumansTotal` is on for the bots of a tab with the Stage
After a human's No block your bleed resolved at once, so a bounce that is played "after blocks are declined" had no moment. The client
sets `o.askHumansTotal = true` on the bots of its own tab while the Stage's block helper is on, and off again in tournament mode. Your
second question stands on the Stage with the answers beside it; a player who holds nothing that could answer is offered No reaction as
the first choice, so most bleeds still take one press.

**Two things for you to weigh.** Online the option holds for every human at that table, also one who plays without the Stage and answers
in chat: is `askSecs` right there, or should the second question have a shorter clock? And if you make it your default, tell us and we
stop setting it.

## 5. No block comes before a card that needs it
When a player answers "Block?" by playing Deflection, the client says No block first and then writes the card's line. The target follows
as `NAME bounces the bleed to WHO.` and the re-announce, a few seconds later: the player is choosing. You waited for it in our runs.

## 6. Where the client reads the cards
From KRCG's text at run time, not from your library: who plays, cost, target, where the card goes, when it is replaced. Your
`elysium-cardfx.json` stays our cross-check (`rules-audit.js`). If any of these readings would save you work, they are plain functions of
`elysium-rules.js` (`lacks`, `cost`, `puts`, `replaceWhen`, `holds`, `rushes`).

## 7. Your handoff of 28 November (structured card play, read in PR #126)
The flow you sketch is built: the player is asked which minion plays the card, only where there is a choice, with those that cannot below
and why; the level among those the minion has; the target before the card leaves the hand. Your question 2: from KRCG's text and
requirement icons, read by `elysium-rules.js`, no table of our own. The event on the wire is the half that is left. It accompanies the line
(your preference, and ours), action cards first; a design follows, and the owner decides.

## 8. Asks
1. Section 1.
2. A word on section 4's two questions.
3. The guide's section *Rushing a bot's vampire* ("set the target, play the card, type rush") can now begin with the Stage: play the card
   and choose whom, or press Rush. Our note above the guide says it until yours does.
