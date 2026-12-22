# HANDOFF to main: structured card play (28 Nov 2026, bot v0.6.245; committed 22 Dec with v0.7.0; bot RULINGS D-151)

## The ask
Evaluate and write a **design spec** for a structured card-play flow at the client and a **structured play event** on the wire.
Contract first (the one rule): main designs and ships it; the bot consumes it in a later round. The bot's current path — log
lines, the action menu's rows and the bot's own questions — stays as the **fallback** for cards the bot does not know, older
clients and cards played outside the flow.

## Why
Today a bot rebuilds a human's action from free-text lines that arrive in any order: the card line ("Sully plays Creeping
Sabotage."), the action menu's row ("Sully takes an undirected action."), "Any blocks?" and the pool question. It holds up to
three records for one action, and they drift apart (bot register 11.15 and 11.17; the 11.11 review needed six passes and still
left orderings open). A play line also carries no level, no acting minion id and no target, so a bot cannot look the card's effect
up with certainty and has to ask. If the client makes the action one structured thing when it is played, all of that disappears.

## The flow (the owner's sketch)
1. A player plays a card. If no minion is marked, the client asks which ready, unlocked minion plays it, offering only those
   that meet the card's requirement (e.g. at least inferior Dominate for Govern the Unaligned).
2. If the card has both levels, the player chooses inferior or superior (only the levels the minion has).
3. If the chosen mode needs a target beyond the default (a rush, a card to burn, a minion, another Methuselah), the client asks
   for it unless it was already chosen.

This is **structure, not rules enforcement**: the table stays free. An escape ("other" / skip) is needed for cards that do not
fit the template; such a play falls back to today's lines.

## What a bot needs in the event
- **Who and what:** the seat; the acting minion's id (not only its name); the card's name and its instance id.
- **Level / mode:** inferior, superior or none (or the mode's index when a card has more than two).
- **Target(s):** each as a kind plus an id — minion, seat (a Methuselah), card in play, or a slot of the player's uncontrolled
  region. Direction need not be sent: a bot can derive it from the target (directed = aimed at another Methuselah or something
  they control), as zero-vtes does.
- **Where in the game:** the window (action announcement, action modifier, reaction, combat, master phase, referendum) and the
  **action it belongs to** — one action id that ties the card line, the menu row, later modifiers and reactions together. This is
  what bot register 11.15 and 11.17 lack.
- **Choices and cost:** the mode's options and X values chosen, and the cost paid.

## A reference model
zero-vtes (MIT; the bot reads it as a development-time reference): each mode declares what it may target -- a kind (a minion, a
Methuselah, an uncontrolled vampire, a card) and a list of filters (not one's own, a vampire, a clan, a younger one) -- the chosen
target is one typed value, and the action's direction follows from its kind and its target. The requirements a client needs
(disciplines and levels per mode) are in KRCG's v5 dump, which the client already reads.

## Questions for main
1. Does the event **accompany** the log line (the bot's preference: the log for people, the event for bots) or replace it?
2. Where does the client take each card's requirement and target kind from — KRCG's text alone, or a table main keeps?
3. The protocol version and the hotseat bridge: how does a bot tell an old client from a new one?
4. Which windows come first? The bot's suggestion: action cards (announcement) first, then modifiers and reactions.

## The bot side since then (22 Dec, v0.7.0)
- The V5 decks' card data is read clause by clause against KRCG's text (all 18 decks, not only the five starters), and between bots
  the acting bot now says the card, the level and the target on its announce line, and what a modifier asks of the table on lines of
  their own just before it (the v0.7.0 handoff, §3). Together they are the same information as the event asked for here; a human's
  play is the half that is missing.
- Register 11.15 + 11.17 (one record per action) wait for the event, so they are not built twice.
