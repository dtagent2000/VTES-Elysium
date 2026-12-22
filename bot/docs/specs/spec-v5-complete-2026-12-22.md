# The V5 library, complete — the plan and its state (22 Dec 2026; delivered in bot v0.7.0, `reports/REPORT-v5-library-2026-12-22.md`)

**The owner's order** (21 Dec; words: the data repo's RULINGS-WORDS): look at the large changes in zero-vtes, then finish the whole
V5 library: iterate until every card is right by the rules and the bots play it well, on the principles this project already has;
technical and creative freedom to adjust on the way. The client side works in parallel on bots at the open table (outside
Structured), and a shared game engine that can carry the helpers is being weighed.

## 1. What changed in zero-vtes (read at `f45ca17`, 18 Dec; our pin was `f9f227f`, 26 Nov)
- **Every non-banned card is defined** (2,372 library, 1,820 crypt; the pin had 2,120), and the definitions are **exported as JSON**
  (`data/defs.json`, schema 1): shared items and macros already resolved, keyed by KRCG id. Our tools read that file now
  (`zero-defs.js`) instead of parsing Rust. On the stealth / intercept / bleed family the agreement goes from 894 to 945 rows and the
  rows with no definition from 42 to 5.
- 6,299 rulings tracked (`data/rulings-v5.csv`), a rules digest by mechanism (`docs/rules-digest.md`), a table of their own on the web.
- They describe Elysium themselves (`docs/platforms/elysium.md`): what an "engine table" in our client would take.
- What we take: the export as the witness for whole cards, and the rules digest as a reading list. What stands: KRCG's text and the
  rulings decide (D-125, D-130); nothing of theirs at run time (D-83, D-129) until the owner decides on a shared engine.

## 2. What "complete" means here
1. Every library card of the 18 V5 decks plays in every mode the deck can reach (`docs/CARDS.md`: playable 77/77 each).
2. Every one of them is read clause by clause (text-checked) with no open gap that changes play (exact).
3. The crypts' texts are modelled, or listed with the reason.
4. Each deck has its strategy line checked against its guide, and plays it at the sim table: no illegal play, no dead card.
5. The other cards of the V5 sets (New Blood I–III, Fall of London, Shadows of Berlin, Echoes of Gehenna: 172 more) read right. *Not done:
   their stealth, intercept and bleed are cross-checked, their play is a round of its own (BOARD).*

Start (28 Nov): 212 of 308 cards playable, 17 never seen played, 14 partial, 65 inert.

## 3. How it is built
- **The card engine** (`elysium-bot.js`, the block after the class): one pipeline for action cards (`act.kind === 'ca'`): a finder per
  effect (cardfx `ca`), one announce line for undirected and one for directed actions, the target's window and its comply, the
  effect at resolution. A new action card is data plus one small entry, not a branch of its own.
- **Allies are minions**: they bleed, rush, block and fight with life instead of blood; the table sees their life.
- **Action terms**: what a modifier says as the action is announced ("the chosen vampire cannot block", "minions burn 1 blood to
  attempt") is one line family every bot reads before its window.
- **Each seat bills itself** for what a card in play costs it (D-120's rule), and a human is reminded in chat.
- The four starters' play must not move unless a rules correction says so: the 240 is the guard.

## 4. The groups (state)
| group | cards | state |
|---|---|---|
| 1 block modifiers | Stygian Shroud, Dominant Personality, Form of the Bat, Hedonism, Unthinkable Humiliation, Seeds of Terror, Seduction, The Sleeping Mind, Consign to Oblivion, Unleashing the Bestial Soul, Visions of Gehenna, Invigorate, Monkey Wrench | built; Hedonism on another’s vampire is a help the bots do not give |
| 2 action cards | Thing, Heart of the City, Heroic Might, Abbot, Monstrous Form, Under Siege, Constant Revolution, Augury of Doom, Dance of the Dead, Pit of Contemplation, The Gate of Acheron, Childe of the Revolution, Mind Numb, Graverobbing, Rewilding, Entrancement, Puppet Master, Line Brawl, Abuse of Power, Pillars Fall, Break the Bonds, The Platinum Protocol, Putrescent Sustenance, Touch of Valeren | built |
| 3 allies, retainers | Gravebound Drone, Aggressive Corpse, Spectral Servitor, Freakish Conglomeration, Screamer, War Ghoul, The Vozhd of Sofia, 47th Street Royals, City Star Taxi, Double Deuce, Fiorella, Heartrender, Feral Hound, Dread Mastiff, Twisted Bloodhound, Homunculus, Gifts From Hereafter, Cursed Abattoir | built |
| 4 politics | Empires Fall, Banishment, Expulsion, War of Ages, Cardinal Benediction, Private Audience, Delaying Tactics, Amici Noctis, Magnetic Authority, Black Forest Base | built; a second Absolute Tyranny in one referendum is not taken |
| 5 combat, reactions | Hunting the Quarry, Target Vitals, Weighted Walking Stick, Morbidity, Pack Alpha, Touch of Oblivion, Obedience, Eagle's Sight | built |
| 6 equipment, masters | Codex of the Edenic Groundskeepers, Heart of Nizchetus, Living Manse, Shilmulo Tarot, Treasured Samadji, Saulot's Healing Touch | built |
| 7 the register | the active, missed and reachable entries of `SWEEP-REGISTER.md` that a V5 deck meets | closed 32 of 135 entries; what is left is latent, a human’s or a debt (`SWEEP-REGISTER.md`) |
| 8 crypts, strategy | the class map of `CARDS.md`, `DECK_STRATEGY` per deck | 76 of 76 texts modelled; 13 strategy lines written, three re-set by measurement |
