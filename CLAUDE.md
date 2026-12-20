# Backyard Brawl: project handoff

This file holds everything a new Claude session, or a person, needs to keep working on this project. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide.

## What this is

**Backyard Brawl** is a free, turn-based **Plants vs. Zombies fan game** in ASCII art, made on 2026-11-23 from the owner's own design sheet: their plants, movesets, abilities, stats and zombies. You walk a map, fight waves of zombies with a team of up to 5 plants, level up and pick 4 moves per plant.

- **Owner:** the `imginova` GitHub account (Jake Harris's son), who also makes *Bare Bones Custom Night* (`C:\git\bbcn`) and *Lawn Legends* (`C:\git\pvz-rpg`, a different PvZ RPG). They're new to programming: explain changes in plain language and avoid jargon.
- **Where it lives:** its own folder, `C:\git\backyard-brawl` (owner's choice: "new game", not part of Lawn Legends). Public GitHub repository https://github.com/imginova/backyard-brawl (created by the owner on 2026-11-24); website https://imginova.github.io/backyard-brawl/ (see "Hosting").
- **Private Artifact link:** https://claude.ai/artifact/RptZCtsoUmiALyKRDiVrbR (only the owner and people they share it with through the page's Share menu can open it).
- **No build step, no dependencies, no sound files.** `index.html` works when double-clicked.

## Fan game rules (keep these)

- **It stays free.** No price, ads or donations.
- **It must say it's a fan game.** The title screen says "Free fan game. Not affiliated with PopCap Games or Electronic Arts."
- **Only the names are borrowed.** Every drawing, sound and number is original.

## Working agreements with the owner

- **Make a plan before big features**, and ask about genuinely ambiguous design choices (the owner answers well through multiple-choice questions). Small requests can be done directly.
- **Commit only when asked, and land changes with a pull request.** Work on a new branch from the latest `origin/main` (`git fetch` first: the owner may commit in the browser), commit as `imginova <107283216+imginova@users.noreply.github.com>` (set in this repo's local git config), push the branch and give the owner the compare link (`https://github.com/imginova/backyard-brawl/compare/main...<branch>?expand=1`) to click **Create pull request**, then **Merge**. This computer has no `gh` CLI. Never push straight to `main` (the only exception was the very first push into the empty repo). No work email may appear in files or commits.
- **Never wipe saved progress.** `loadProgress` in `save.js` keeps every saved key, even unknown ones; plants or moves the game doesn't know are skipped when used, never deleted. Test any save change with a fake old save.
- **After every change, republish the private Artifact link** (see Publishing).
- **Keep the split by job and keep the comments**, in the same beginner-friendly style.
- **The design sheet is the owner's.** Keep their stats, costs and wording. When a number has to change for balance, say so and write why next to it in the code (see "Changes from the sheet").

## How the game works

- **Map:** `LAWN_MAP` in `world.js`, a walkable ASCII map (owner's choice over a level path or a menu). Battles (`1`–`8`, `B`) sit on the only path, so they go in order. `R` (Rogue Bonk Choy) is an optional side battle. The secret Garlic battle `S` is behind a **suspicious bush** (`$`, drawn as a hedge `%` in a slightly lighter green) in the bottom hedge row (owner's choice: "hidden spot"). A sign near it hints at the thin hedge. Once the boss is beaten, gate `G` takes you to **world 2, the Night Yard** (see below).
- **Unlocks** (owner's choice: from story battles): battle 2 → Potato Mine, 4 → Chomper, 6 → Squash, 8 → Lightning Reed, Rogue → Bonk Choy, secret → Garlic. You start with Peashooter, Sunflower and Wal-nut. A new plant joins at your best plant's level (`JOIN_BELOW_BEST` 0; it was 1 until 2026-11-24, changed so plants found late still reach the cap by the boss) and goes straight into the team if there's room.
- **Battles** (`battle.js`): up to 5 plants against waves of up to 5 zombies. Each round everyone acts once, fastest first (ties random). **Damage = power × attack ÷ 5** (`DAMAGE_DIV`), with no random critical hits. **Sun** is one shared bank (owner's choice): start 50, +15 every round after the first (`SUN_INCOME`; it was 25 until the owner lowered it on 2026-11-24 so Sunflower matters more: at 10 the smart bot beat the boss only 10-17% of the time, so the owner picked 15), Sunflower's Sunny gives +25 on its own turn only, and "Soak up sun" skips a turn for +15. Plants heal 20% between waves and fully after a battle. Only a win gives XP: losing and giving up give none (owner, 2026-11-24; losing used to give half "for trying").
- **Statuses** last a number of the affected unit's own turns and tick down at the end of each of its turns. A unit buffing itself gets +1, so "Power for 2 turns" covers its next 2 turns. Poison 5% and Burn 6% of max HP at the end of its turn. Cooldowns are stored as cd + 1, because they also tick at the end of the turn they're used.
- **Damage types:** blunt, sharp, fire, explosion, electric and poison, plus contact / no contact and pierce. **Bite is sharp**, so Wal-nut's Tough (×0.75 unless sharp, fire or explosion) does **not** soften it. (It was blunt at first, the owner's choice, so Tough would work on it; on 2026-11-24 the owner asked "make bite sharp again".) Zombies' other moves (Bound, Tackle, Ball toss, Wind-up punch) are still blunt. Armor (zombies) and shields (plants) are the same bar and soak damage first. Heavy (Squash) sends half of a blunt hit past armor. (Chomper's old Iron jaw, sharp hits ×2 against armor, went with its rework.)
- **Chomper rework** (owner's new design, 2026-11-24; the old "armor ripper" kit fit a world 2 character the owner planned, Block buster). HP 70, attack 16, speed 7. **Taste test:** every Chomper hit on an enemy makes its later hits on that enemy 25% stronger (`TASTE_STEP`), adding up with no limit for the whole battle (`tasted` on the unit, shown as a "Tasted N" chip); each hit of Double bite counts, Acid spit counts as a hit, Spike weed doesn't. Moves: Bite (id `chomp_bite`, 6 sharp contact), Slobber (Brittle 2 turns: takes 50% more damage, `BRITTLE_MULT`; 25 sun, cd 2), Acid spit (half the enemy's current HP straight through armor, bosses and rogues too, owner's choice; 50 sun, cd 2), Lv3 Double bite (6×2 sharp contact, 50 sun, cd 3), Lv6 Spike weed (one enemy is Spiked for 3 of its turns: a 4-power sharp hit, `SPIKE_POWER`, at the end of each; 50 sun, cd 2), Lv10 Sharpen (Fired up, double damage, for 1 turn; 75 sun, cd 3). No level 8 move, like Wal-nut. Saved equips with the old moves are skipped (not deleted) and Chomper gets its new starting moves.
- **Levels:** capped at **6 in world 1** and **10 once the Night Yard is open** (`WORLD_CAPS` in `config.js`, worked out by `levelCap()` in `save.js` from the furthest world reached; it was one `MAX_LEVEL` until world 2; it was 10 until the owner redid world 1's levels on 2026-11-24: "you should be at level 6 by the end"), and stats never change. Moves are learned at 3, 6, 8 and 10 (Wal-nut has no level 8 move, on purpose), so the level 8 and 10 moves come in world 2. With that change every zombie's `xp` went to about 55% (basic 6, cone 8, bucket 10, pole 8, Football 33, Rogue 44) and battle 8's second wave lost a bucket (now `bucket, cone, pole`). In a fresh story playthrough the team reaches 3 after battle 3, 5 after battle 6 and 6 after battle 8, so the boss is fought at 6; a starter left on the bench the whole time reaches 6 at the boss.
- **Saves:** progress lives under the `store` key `save2` (`SAVE_KEY` in `save.js`). It was `save` until 2026-11-24, when the owner asked to reset everyone's progress once with the level redo. Moving to a new key starts everyone fresh without deleting anything: the old save is still in the browser as `backyardbrawl:save`. To reset everyone again some day, use a new key the same way; never delete old saves. Each plant equips 4 (owner's choice). XP: `xpToNext = 20 + 15 × level`; every plant you own gets the full XP of a won battle, bench included (owner, 2026-11-24; the bench used to get 40%, `BENCH_XP`), so nobody falls behind. The plants that fought (the team) get `TEAM_BONUS_XP` (25%) more on top (owner, same day: "bonus exp to everyone in the battle"); the win screen shows both lines.
- **Future worlds** (owner, 2026-11-24: "for the foreseeable future"). World 1 caps at 6, world 2 raises `MAX_LEVEL` to **10**, world 3 to **15** and world 4 to **20**, the highest level in the game (owner, 2026-12-17: "max level will be 20 which is world 4").
- **Levels above 10 are unlocked per plant** (owner, 2026-12-18). Going from 10 up to 15, and from 15 up to 20, has to be unlocked separately for **each** plant by beating stages. **The owner is designing those stages** ("I will now be making the levels"): epic-quest-style stages, main levels or optional levels. The aim: most main-game plants can reach 15 by the end of the main story, and **8 plants** can reach 20 by the end of the main game. Not built yet: it needs a per-plant level cap in the save (old saves must keep loading, see Saves) and a way for beating a stage to raise a plant's cap. Ask the owner which stages unlock which plants, and whether the world caps above still apply on top.
- Each world's battles' XP is tuned so beating every battle once gets to its cap around its boss (every owned plant gets the same XP, and lost battles give none). Tune the plain XP (what the bench gets) to the target; team plants get 25% more and just reach the cap a little sooner. The cap stops anyone going further, so the XP only has to be enough. Numbers to aim for: levels 6 → 10 need **530 XP** (110 + 125 + 140 + 155); 10 → 15 need **1,000 XP** (170 + 185 + 200 + 215 + 230); 15 → 20 need **1,375 XP**. Add up each battle's XP (the `xp` of every zombie in its waves) and adjust the zombies' `xp` or the waves until the world's total matches. World 1 for comparison: level 1 → 6 needs 325 XP, and the story path (1–8 and B) gives 361 (310 before the boss; it was 383 until the boss battle lost its warm-up wave on 2026-12-18, owner: "leaving the main wave"), plus the team bonus; the Rogue and secret battles add more, but the cap stops it. The new levels will need new moves to learn: ask the owner for them.
- **Refights** (owner, 2026-12-19, both worlds): a beaten battle stays on the map as a dimmed number (`t-beaten`) you can walk over; stepping onto it opens the "ready to fight?" box ("Already won. Fight again for 50% XP?"), and walking on dismisses it. A refight gives `REFIGHT_XP` (half, the owner's choice over full or none) of the battle's XP, plus the usual team bonus on that, and never gives the unlock again.
- **Lineup** (owner's request "add changing your lineup", then "reorder the team"): the Team screen lists the team in battle order with ^ / v buttons (`moveInTeam` in `save.js`); the battlefield shows plants in that order. It's only visual: zombies pick targets at random.
- **Zombie AI** (`aiAct`): uses a cooldown move when it's ready, otherwise a random move. Targets: Provoked → its Squash; else a taunting plant; else anyone. Pole Vaulter's Vault ignores both. Football Zombie's Charge: goes first in its first round, first attack ×1.25. Rogue Bonk Choy trains first, then throws its Wind-up punch. A zombie that picks Peconalith first sticks with it (its Idol says it "can't be redirected away from"). Cheer is only used when there's another zombie.

## World 2: the Night Yard (2026-12-19)

Built from the owner's world 2 sheet, saved word for word with their answers in [`notes/world-2-sheet.md`](notes/world-2-sheet.md). The owner then asked Claude to design **the levels** (the map and battles) and the missing moves of **Block buster** (with "a move that boosts contact moves") and **Torchwood**.

- **Map:** `NIGHT_MAP` in `world.js` (40 × 16). The Lawn's `G` leads here once the Lawn boss is beaten; `L` (drawn `<`) goes back. Each map remembers where you left it (`progress.world`, `progress.pos`, `progress.posBy`); a saved spot that isn't walkable any more goes back to that map's start (`fixPos`). **It branches** (owner, 2026-12-19: "make the graveyard less linear"; chose branching routes over an open graveyard or everything open): after battle 1 a north route (2, 3, 5, 7) and a south route (4, 6, 8, 9), in either order, each getting harder as it goes; both end at the Disco Zombie, which waits until all nine are beaten (`needs` on the battle, checked in `openPrebattle`). The keys stayed the same, so saves made on the first (straight) map still count. Battle keys are `'n' + tile` (`n1`–`n9`, `nB`, `nR`, `nS`) so they never clash with the Lawn's. The far `G` says "coming in a future update" once Disco Zombie is beaten.
- **Unlocks:** battle 1 → Puff shroom, 3 → Sun shroom, 5 → Fume shroom (all north), 8 → Block buster (south), Rogue Peconalith (`R`, in a frosty corner) → Peconalith, the Crypt (`S`) → Torchwood.
- **Torchwood's secret** (the owner's idea: "interact with the graves in an order"): four old graves `a b c d` (drawn like the other `+` graves) each show an epitaph with a year when you bump them. Visiting them **oldest first** (`PUZZLE_ORDER`: 1887, 1901, 1923, 1954) opens the crypt gate `x` below the path (`progress.graveSteps`, `progress.cryptOpen`; a wrong grave starts the count over). A sign by the start explains the legend.
- **Area effects** (battle flags): `night` (round sun 15 → 5, `NIGHT_SUN_CUT`), `graves` (2 graves stand with the zombies, never act, can be attacked and give XP. A grave is **all armor** (owner, 2026-12-20): 100 "stone" and `hp: 1` that hits never reach; every hit, piercing and Heavy ones too, goes into the stone, and it crumbles when the stone is gone. Armor buster and Pry off work on it; Acid spit and Explode take their share of the stone (`healthOf`). It had 100 HP until then; if any are still up when the last wave of a multi-wave battle comes, 2 random Zombie/Conehead/Buckethead join it) and `hail` (end of every round, a 1-power sharp hit from attack 10 = 2 damage to everyone but ice units and Peconalith). Shown in the "ready to fight?" box and the battle's top bar.
- **New types:** spore, luminous (Smite is now fire + luminous, `type2`) and ice. They have no special effect yet except that ice skips hail and Flame on.
- **Puff shroom:** attack **3**, as on the sheet. (The owner doubled it to 6 on 2026-12-20, then asked "go back to 3" after a test: with every plant at level 10 in the 7 hardest Night Yard fights, teams with Puff shroom won 67% at attack 3, second only to Sun shroom at 72%; 70% at 4, 72% at 5, 79% at 6.) One card whose HP is 20 per puff (`PUFF_HP`), shown as a segmented bar. Starts with 3, +1 after each of its turns, no limit (owner). Damage pops the front puff first and carries over; max HP shrinks with each popped puff (`syncPuffs`). Every puff uses its damaging moves on the same target. 3 move slots (`maxMoves`). Shroom shield moves one puff to an ally (10 shield, and the puff hits along at half power after each of that ally's attacks until the shield breaks). **Big puff** has two versions (`big_puff` free cd 3, `big_puff_sun` 30 sun); right-click switches, in battle or on the Team screen (owner's choice), saved per plant in `owned.alt`. Guard turns every puff but one into **one shared wall** (owner's choice) that takes hits for any plant (`B.wall`). Filled in: Swarm attack costs 50 sun, cd 2.
- **Sun shroom:** 3 stages (`SUN_STAGES`): 30 HP / 4 attack / 10 sun a turn, then 50 / 4 / 25, then 100 / 7 / 55, growing after 2 of its turns each. Growing adds the extra HP; Size sacrifice shrinks it back. Holo spore: a random plant without one gets an extra life (comes back at full HP once), 3 uses per battle (`uses`).
- **Fume shroom:** every attack pierces. Punish shroom only targets an enemy with a good status. Giant fume hits the target and the one next to it (`adjacent`).
- **Block buster:** Armor buster does 1.5× to armor (Demolish 2×) and keeps 25% of the armor it breaks as shield. Claude's moves: Knuckle up (the contact booster: every plant's contact moves +50% for 2 turns), Shatter (Brittle if it breaks the armor), Pry off (up to 40 armor off, half becomes its shield), Battering ram, Demolish.
- **Peconalith:** Idol: while it lives, anyone on its side who wilts comes straight back at full HP with no armor (owner: "full hp no armor"), any number of times. It can't be healed, is hail-proof, and always brings every move it knows (`fixedMoves`).
- **Torchwood:** Flame on boosts **the plant right after it in the lineup** (Claude's reading of "positioned in front of"): its non-contact, non-ice attacks turn to fire and do 1.5×. Claude's moves: Torch swipe, Stoke, Fire wall, Flare, Kindle (Flame on for the whole team for 1 turn), Smoke screen, Inferno.
- **Zombies:** Newspaper (50-armor paper; Rage gives Power and speed 15 when it breaks), the regular Football Zombie (`footballer`, separate from the Lawn boss), Skeleton (one extra life), Flag (Cheer: Power to another zombie), **Disco Zombie** (boss) and its Backup Dancers, **Rogue Peconalith** (310 × 2 = 620 HP, owner's "double"; its Idol brings its Newspapers back), Grave.
- **Filled in by Claude:** Shroom boost's Fast lasts 2 turns (so it reaches the next round's order); heals with no cost on the sheet have no cooldown; Guard and Swarm costs as above; Torchwood's position rule.

## World 2 balance (bot tests, 2026-12-19)

Same two bots as world 1, with the smart bot taught the new moves, random teams from the plants owned by then, at the levels players reach each battle.
- **Disco Zombie's Back up:** the sheet's "2 backup dancers every round" first meant 2 MORE every round; they piled up and the smart bot almost never won (1 in 6 playthroughs got past it in 40 tries). It now **tops up to 3 dancers** every round (`DANCER_MAX`; like the real PvZ Dancing Zombie refilling its dancers). At 2 the boss was too easy (smart 91%); at 3 it's smart 57–61%, careless 3–4% (world 1's boss: about 59% / 20%). Tell the owner if they meant something else.
- **Battles eased after testing:** 2 (`basic` instead of `cone` in wave 2), 7 (no night, no bucket), 8 (a cone and a basic instead of a bucket and a flag; one skeleton fewer), 9 (no second Football Zombie, no bucket). Now (smart / careless): 1 100/98, 2 94/66, 3 100/97, 4 99/88, 5 89/57, 6 91/65, 7 65/50, 8 78/45, 9 60/41, boss 59/3, Crypt 38/20.
- **Rogue Peconalith: smart 3–13%, careless 0%** at level 10 (world 1's rogue: about 29%). Its 620 HP, Idol and the Newspapers coming back make it very hard; left as the owner specified, and reported to them.
- **Idol is strong:** with Peconalith in the team the smart bot beats Disco Zombie 97% (61% without), battle 9 80% (67%), the Crypt 44% (38%). Reported to the owner; not changed.
- **XP:** the story path (1–9 and B) gives 552 XP (472 before the boss; 530 are needed for 6 → 10), so every plant, bench included, reaches 10 at the boss. New zombies' XP: Newspaper 7, Football 13, Skeleton 6, Flag 9, Disco 80, dancer 1, Rogue Peconalith 70, grave 4. Smart-bot playthroughs: 1–2 tries per battle, up to 6 on battle 9, boss in 1–2.
- **Error sweep:** 500 battles with random teams (all 15 plants, levels 1–10), random moves, every battle of both worlds: no errors, no stuck battles. Every new move was also checked by hand.
- **After the branching map:** each route's battles were tested at the lowest level a player can have there (that route first). Battle 9 then lost a Flag Zombie for a basic Zombie in wave 2 (smart 47% → 57% at level 7; 63% at level 9). Worst cases now: 2 92/69 (L6), 3 100/96 (L6), 5 83/67 (L7), 7 69/40 (L7), 4 99/89 (L6), 6 95/53 (L7), 8 85/39 (L7), 9 57/41 (L7). Smart-bot playthroughs in both orders: 1–4 tries per battle, everyone at level 10 by the boss.
- **Plant ranking (2026-12-20, owner asked "every character worst to best"):** every plant at level 10, forced into the team with 4 random others, smart bot, 70 battles in each of Moonlit Path, Tombstone Row, Midnight, Last Dance, Disco Zombie, Rogue Peconalith and the Crypt. Average win rate, worst to best: Peashooter 45, Fume shroom 48, Chomper 49, Lightning Reed 50, Torchwood 50, Potato Mine 51, Block buster 51, Sunflower 54, Garlic 54, Wal-nut 56, Squash 58, Bonk Choy 58, Peconalith 63, Sun shroom 72, Puff shroom 67 at attack 3 (79 at 6). Differences under about 6 are luck. The bot doesn't plan combos (Torchwood's lineup, Taste test, Knuckle up), so those plants may be better in a player's hands.

## Choices made while turning the sheet into code

These weren't on the sheet. They're in the plan the owner approved on 2026-11-23:
- Chain N = N more random enemies at full power. Conductor's extra chain is half power (`CONDUCTOR_PART`).
- Strong will = up to ×2 damage near 0 HP (`2 − hp/maxHp`).
- Drag down only lowers; on bosses and rogues it goes halfway.
- Explode's "removes 30%" = 30% of current HP (`EXPLODE_TAKE`), and Explode needs Potato Mine to be armed.
- Potato Mine's Armed (like Lawn Legends' Buried): armed at the start of each wave; the first enemy to hit it takes a 15-power explosion (`ARMED_POWER`). Lent mines (Lend a mine, Minefield) only go off on contact (12 power).
- **Snap** (old Chomper, removed in its rework) "always goes first this round" became "goes first NEXT round", because moves are picked after the round's order is set.
- **Triple shot** got a 2-turn cooldown (the sheet had only 50 sun), so it isn't simply a better Quick shot.
- Filled-in costs the owner OK'd: Gatling 100 sun / cd 4, Broad heal 50 / cd 3, Slam 25, Shell donate 25, Come at me 25, Piercing punch 50 / cd 2.
- Garlic's Lingering stench: poison gets +1 turn once per poisoning, as soon as the enemy has poison and another debuff.

## Changes from the sheet (balance, after bot tests)

- **Rogue Bonk Choy has 3× its sheet HP** (`ROGUE_HP` 3, so 450). With 150 HP the smart test bot beat it 84–100% of the time, against about 70% for Football Zombie, but rogues are meant to be stronger than the boss. At 3× it won about 42% (Football 68%) with level-7 teams.
- **The secret battle got a third wave** (`bucket, bucket, cone, pole`): with two waves the bot won 100%. Now about 64% at level 5 and 80% at level 7.
- **Defibrillator has a 3-turn cooldown instead of once per battle** (owner, 2026-11-24: "it isn't as strong as revival blessing"). It still costs 100 sun and revives one plant at 30% HP; Revival blessing stays once per battle.
- **Smite is a 34-power fire hit** (owner, 2026-12-19: "instead make smite a 34 power move"). It used to remove one enemy whatever its health, with bosses and rogues immune; now it hits anyone, armor first like any attack, for 122 at Solar Blaze's 18 attack, plus Blaze's burn. Still 200 sun and once per battle, shared with Revival blessing.

## Balance as tested (2026-11-23)

Two bots, both playing from the game's real rules and running battles synchronously in the browser pane: a **random** bot (random usable move and target) and a **smart** bot (scores moves by damage, heals when hurt, revives when plants are down). A fresh-save playthrough with the smart bot lost no battles before the boss, reached the boss at about level 6–8, and needed 0–9 tries for Football Zombie. Error sweeps (random teams at levels 1–10, random move sets, every battle, about 800 battles) found no errors and no stuck battles, and every move was used at least once. Smite and Flame shift were checked by hand. Plants only reach level 10 after the boss or side battles, so the level 10 moves are late-game.

**World 1 capped at level 6 (2026-11-24):** the bot scripts from 2026-11-23 were lost, so a new smart bot and random bot were written (same idea; absolute numbers don't match the older ones, so compare within one run). Fighting each battle at the level players now reach it versus the old level (random teams from the plants owned by then, 200 battles each): battles 1–8 stay at 100% for the smart bot. The random bot dropped on battle 8 (96% → 89%), so its second wave lost a bucket (back to 97%). Football Zombie: smart 54% → 59%, random 22% → 20%. Rogue and secret barely changed (level 6 and 7 have the same moves). A full fresh-save story with the real XP: no losses before the boss, which took 2–3 tries.

**Chomper rework (2026-11-24):** each move checked by hand in the browser (Bite 19 → 24 → 29 on one enemy, a new enemy back at 19; Double bite 19 + 24; Brittle bite 29; Acid spit cone 65 → 33 HP with the cone untouched, Football 100 → 50; spikes 13 three times, no Taste test; Sharpen 38 on the next turn only). Bots with Chomper always in the team, at the levels players reach each battle: battles 5–8 smart 100%, careless 87–100%; Football smart 51% (43% without Chomper), Rogue 13% (4%; Acid spit takes 225 of its 450 HP in one go), secret 75% (82%). The bots use Acid spit and Slobber only now and then, so a player who plans around Taste test will do better.

**Sun income lowered to 15 (2026-11-24):** those numbers were measured at +25 a round. With +15, level-7 random teams and the smart bot: Football Zombie ~34%, Rogue ~29%, secret ~41% (at +25 it was 91% / 42% / 89%). So the Rogue is now about as hard as the boss, not clearly harder.

**Basic zombies down to 65 HP (2026-11-24, owner's request):** Zombie, Conehead and Buckethead went from 80 to 65 HP (armor unchanged). Same test, side by side: boss 41% → 51%, secret 45% → 58%, Rogue about 24% either way, so the Rogue is clearly harder than the boss again. A smart-bot playthrough loses only to the boss (0-5 tries).

**Not checked by a person yet:** how it feels, the sounds, and whether the early battles are too easy (the smart bot never lost one).

## How the code is organized

Plain classic scripts (not modules), loaded in this order by `index.html`. Top-level names are shared, so **names must be unique across files**:

1. `helpers.js`: `$`, `store` (localStorage with try/catch, prefix `backyardbrawl:`), `pick`, `rand`, `chance`, `clamp`, `esc`, `shuffle`.
2. `config.js`: every tuning number.
3. `data.js`: `STATUS`, `DEBUFFS`, `MOVES` (fields explained at the top: `target`, `power`, `hits`, `type`, `contact`, `pierce`, `chain`, `sun`, `cd`, `once`, `heal`, `can`, `ok`, `after`, `use`, `blazeMove`), `PLANTS` (with `passive` flags and `learn` lists; Sunflower has a `blaze` form), `PLANT_ORDER`, `STARTERS`, `ZOMBIES`.
4. `world.js`: `LAWN_MAP`, `WALKABLE`, `SIGNS`, `BATTLES`, `NIGHT_MAP`, `NIGHT_SIGNS`, `PUZZLE_GRAVES`, `PUZZLE_ORDER`, `WORLDS`, `WORLD_ORDER`, `worldOpen`, `GATE_TEXT`.
5. `art.js`: `DRAWINGS` (art + ink color map + palette, like Lawn Legends), `BARE`, `spriteKey(u)`, `spriteHtml(id)`, `TITLE_ART`.
6. `sound.js`: `tone`, `sfx`, `setMuted`.
7. `save.js`: `progress`, `newProgress`/`loadProgress`/`saveProgress`, `teamIds`, `knownMoves`, `maxMovesOf`, `moveVersion`/`baseMove`/`switchVersion` (Big puff's two versions), `equippedBase`, `equipped`, `toggleMove`, `toggleTeam`, `moveInTeam`, `levelCap`, `giveXp`, `unlockPlant`.
8. `battle.js`: `B`, units (`makePlant`, `makeZombie`), rounds and turns (`nextRound`, `startTurn`, `endTurn`), `hit` (the damage pipeline, with mines and Static field as reactions), `addStatus`, special move helpers (world 2: `syncPuffs`, `lendPuff`, `puffGuard`, `growTo`, `sizeSacrifice`, `holoSpore`, `shatter`, `pryOff`, `hailStorm`, `torchBehind`, `riderHits`), `canUse`, `doMove`, the player's choices (`switchMoveVersion`), the zombie AI, `winBattle`/`loseBattle`/`giveUp`. `wilt` handles Idol and extra lives.
9. `render.js`: `moveMeta`, `render()` for the battle.
10. `screens.js`: `show`, title, map (`curWorld`, `battleKey`, `travel`, `renderMap`, `moveMap`, `visitGrave`, `areaText`, `openPrebattle`), Team screen, result overlay, How to play.
11. `input.js`: every click and key.
12. `main.js`: `boot()` and the `window.backyardBrawl` test hook (`.battle`, `.progress`, `.speed`).

### Gotchas

- `index.html` is a **page fragment** (no doctype/html/head/body) because the Artifact publisher wraps it. It keeps `<meta charset="utf-8">`, and `style.css` keeps the `[hidden]` rule, so double-clicking still works.
- Map rows must all be the same length (40).
- Drawings use `art\`...\`` (String.raw) and must end with a space; the ink must line up character by character with the art.
- `later()` in `battle.js` checks a battle token, so old timers never act on a new battle.
- Anything `newProgress()` calls must be a `function` declaration, not a `const`: `let progress = newProgress()` runs while `save.js` is still loading (a `const maxMovesOf` broke the page once).

## Testing

No Node.js or Python on this Windows computer. What worked:
- Build one all-in-one HTML file with Perl (inline `style.css` and the scripts), serve it with a small PowerShell `HttpListener` on `127.0.0.1`, and open it in the Claude app's browser pane.
- **Background tabs barely run timers**, so tests replace `later` with a queue and drain it in a loop (`runSync`), with `render = () => {}`. That runs about 400 battles a second.
- Use `store.set = () => {}` in test tabs so the owner's save in the same origin isn't overwritten.

## Hosting (the public website)

- GitHub Pages at https://imginova.github.io/backyard-brawl/. One-time setting on github.com: repo **Settings → Pages → Source = GitHub Actions**. The first merge (pull request #1) ran before that was set, so its deploy step failed; any later merge (or "Run workflow" on the Actions tab) deploys.
- `.github/workflows/deploy.yml` (copied from Lawn Legends) checks every script on every pull request and push, runs `tools/build.js`, and on a push to `main` deploys `dist/` (gitignored).
- `tools/build.js` wraps the `index.html` fragment in a real page, splitting it at `<main` (head material before, body after). It was not run locally (no Node.js on this computer); GitHub runs it.
- **Cache busting** (2026-11-24): GitHub Pages lets browsers keep files for 10 minutes (`Cache-Control: max-age=600`), so after the 65 HP merge the owner still got the old scripts. `build.js` now adds `?v=<first 12 characters of GITHUB_SHA>` to `style.css` and every script link in `dist/index.html`, so each deploy has new file addresses. The page itself can still be cached for up to 10 minutes, so a normal refresh (which re-checks the page) picks up a new version; a hard refresh (Ctrl+Shift+R) always does.

## Publishing (the private Artifact link)

The Artifact tool only publishes files under the session's working folder or its scratchpad. From a session started in `C:\git\backyard-brawl`, publish `index.html` with `files` mapping `style.css` and all 12 `js/*.js` to the same paths, and `url: https://claude.ai/artifact/RptZCtsoUmiALyKRDiVrbR` (read it first from a new session). The first publish came from a session in `C:\git\bbcn`, which copied the files into its scratchpad first.

## Not done yet

- Two areas (the Lawn and the Night Yard); the Night Yard's far gate promises more.
- World 2 hasn't been played by a person yet: how it feels, and the right-click on phones (a long press should open it).
- No refights after a battle is won, no shop, no Almanac.
