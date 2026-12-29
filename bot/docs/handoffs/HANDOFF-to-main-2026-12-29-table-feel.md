# Handoff to main — the table's feel (29 Dec 2026)

From the owner's playtest of the free table on 28 Dec 2026, client v2.7.13. All of it is the client's; the bot half changes
nothing here. Line numbers are `client/elysium-vtes-bord.html` at `01c63d5`. The causes were read in the code, not reproduced
in a browser.

## 1. Unlock and Master phases say when there is nothing
- **Wanted:** in italics on the Stage, *No effects detected* (either phase, nothing found on the table) and *No master card in
  hand* (Master phase, a master action left, no master in hand). In a Master phase with neither, the second line alone.
- **Where:** `stgGuide()`, the branches `ph===0` and `ph===1` (lines 23899–23900); `R` is `stgReminders(0)` / `(1)` (23195),
  completed by `useRem` (10650) and drawn by `stgRemHtml` (24337), which draws nothing for an empty list. The Unlock line says
  *Your unlock-phase effects, in the order you like.* also when no reminder stands. `stgTypes(name)` tells a master.
- **Watch out:** say *detected*: the helpers must not deny a card they do not know. Say nothing while card texts are not
  loaded. A title button or a held card is something. At a shared screen the line about the hand waits until the hand has
  been reached for (`handHid()`, 24546).
- **Done when:** each line appears in its case and never beside a reminder or button that contradicts it, with card texts
  loaded and the helpers both on and off.

## 2. The tucked hand rises as a fan
- **Wanted:** on hover the hand rises fanned, as when it is pinned.
- **Where:** `layoutZone('hand')` (25434): `_tk=rimOn() && !rimPinHand` (25468) gives the flat spread with a wider step; the
  fan's arc and tilt are in the `place` call for `!_tk` (25479). `rimSet` / `rimHover` (15359, 15365) raise it.
- **Watch out:** it is flat on purpose since v2.7.2: a hand that closed up as it rose took another card than the one pointed
  at (`client/docs/elysium-learnings.md`, 23 Dec). Keep what is hit still (same step and x, or hit areas apart from what is
  drawn) while the cards fan. The pinned fan's step (0.72) is narrower than the tucked one (1.04). The name strip (`--tp`)
  and the count (`#cnt-hand`) follow.
- **Done when:** point at a card, wait 0.1, 0.3 and 0.9 s, press: that card is taken, every time, and every name can be read.

## 3. Name help as a setting, at the card's top edge
- **Wanted:** (a) a setting *name help on cards*; on, ALL cards in play have it, masters too, at the top edge (today it
  covers the text box). (b) A second, separate setting: always show it on tucked cards. A raised hand follows (a).
- **Where:** in play, the plate: `.np` / `.npn` (1898–1901, anchored at `bottom:0`), `plateSays` (24476), which returns a name
  for minions only and nothing for a card with a host; `plateMine` / `plateHis` (24489). In the hand,
  `.card.rimtuck::after` (908, 1962); `layoutZone` sets `rimtuck` on a raised and a pinned hand too (25480), so the state has
  to be told apart (`rimIsUp`, `.rimup`). Settings live in `conv` (8102).
- **Watch out:** a face-down card never gets a name. At rest an attached card shows a 9 px sliver (`CY`), too little for a
  name unless the stack is fanned. `plateTrim` (24511) cuts names by what covers the BOTTOM line and needs the same for the
  top, as do the locked card's rotation and what already sits up there (path badge, counters). Name off must not take the
  blood with it: today both are one plate.
- **Done when:** with (a) on every face-up card in play is named at its top and no text box is covered by a name; with it off
  no name; (b) changes the tucked hand alone. The defaults are main's to propose; ours: (a) on, (b) off.

## 4. Blood: two looks, at the right end
- **Wanted:** a setting: *5/5*, or the drop with one number; either at the RIGHT end (at the left it covers the Discipline
  symbols).
- **Where:** `plateHtml` (24482), `.npb` (1902); the drop is `.bloodb` (749, 1910), hidden while a card has a plate (1907).
- **Watch out:** the left was chosen because a neighbour on the same row lies over the right end. `plateTrim` moves the number
  right when something covers the left; it now has to move it left by what covers the right. Look at attached stacks, locked
  cards, the counters on the right (`.cchips`, `.greenb`), the touch stepper, and allies (*life*).
- **Done when:** in both looks the number is whole and readable on a crowded row, locked or not, and covers no Discipline. Default: *5/5*, as now.

## 5. Cards keep their place; the panel and the fan lie over the table
- **Wanted:** opening the side panel or pinning the hand moves and rescales no card. Seen before and back again; worst with
  both: the upper seats' cards slide over the table's edge.
- **Cause (read in the code):** the home view is fitted anew to the free area. The side panel is a sibling of the
  table in `main` (81, 1857), so the board narrows; pinning lowers `l4FreeBottom` (24465, when `l4MidLow`). `layout()` then
  runs `l4HomeKeep` (24471), which refits the cards to `l4HomeSlot` (24469: from the board's width, from y = 5 down). The
  felt comes from `l3geom` (26568), letterboxed to a fixed aspect: on a narrower board its top edge moves DOWN, while the
  cards' slot still starts at y = 5 and, once its height bounds the fit (a pinned hand), the upper row sits at its top.
- **Watch out:** overlaid, the panel hides the left seats' cards and a pinned fan the lower row; that is the choice made here.
  The Stage's centring (`--stg-aside`), drag targets, arrows and pop-ups that count on the narrower board must follow. The
  rim design and the full panel both.
- **Done when:** every card in play has the same screen rectangle with the panel open or closed and the hand pinned or not,
  at 2 to 5 seats.

## 6. Steps of a combat without a move
- **Wanted:** the combat goes through every formal step at the table's eyes, whoever holds nothing for it: a step that is
  passed over at once tells what is not in the hand. By the code the panel asks at each step; look for where one is jumped
  (a range or press step closed by the other side's next word, a strike taken together with the step before it) and mend that.
  A choice may let steps without a move go by themselves, but each still stands a beat: about as long as a person takes to
  say *no*, 1 to 2 s, the bots' tempo setting where bots sit.
- **Where:** `stgFightAsk` (24218): range, strike, damage, press and end each return a question with a button (*To the
  strikes*, *Take it*, *No press*, *End the combat*) whatever the hand holds; `stgFightPass` (23771), `stgSticky` (23795).
- **Watch out:** a step skipped at once tells the others what is not in the hand (no Immortal Grapple, for one). "No move"
  includes cards in play and abilities the helpers do not know (*Maneuver*, *Press*, *One more strike* stand for those), so
  it is a choice, off by default.
- **Done when:** with the choice on, a step with nothing to play goes by itself after the same beat as a quick answer, and a
  watcher cannot tell it from a player who declined.

## 7. Principles for the table, for whatever comes next
- A player says what they do, and then does it.
- There is time to take in what happens.
- Each phase and sub-phase goes by hand, or by itself where one has no valid move.
- All information is shown clearly.
- With several persons no dialog may need a press before the game goes on for all.

## What the bot side takes later, and a question first
The bot will say what it does first, then the technical line. It also wants to write one log line a card: a bot's master
can write three today (`NAME is playing CARD.`, `NAME pays N pool for CARD (pool P).` and, for some, `NAME plays CARD …`). The first is
the 'as played' window's line (D-107, `L12.asPlayed`; bots read it for Sudden Reversal, the page for its tray), so the shape
has to be agreed before either half moves.

**Question to main — would this shape do?**
- One line, `NAME plays CARD — on OWNER's VAMP (N pool).`, written as the card is played, before cost and effect, carrying
  the `master` / `event` play event (`tg`, `cost` = what will be paid). No *is playing* line and no *pays* line.
- A cancel stays the canceller's own line, its event's `re` naming that play; the cost is then not paid.
- The window closes without a line: the effect shows on the board and the counters.

What we need to hear: does anything of yours read *is playing* or *pays* (the tray, the rules file's grammar, Undo); does
the page need a mark for "can still be cancelled"; and is this a new `play` step, so that older bots and pages keep today's
lines (`planning/SPEC-C-play.md`, section 7)?
