# World 3 design sheet (the owner's, 2026-12-21)

This is the owner's own design for world 3 (the "Pool" world), copied as
they sent it, in pieces, on 2026-12-21. Their answers to questions are
at the end, followed by what Claude designed where the sheet was blank.
Everything here is coded but **not in the game yet** (`unreleased`, and
`learn13` / `passive15` for the levels above 10).

## Plants

### Tangle kelp (unlock 1)
- Hp: 80 · Attack: 12 · Speed: 9
- Ability and moves: blank on the sheet (designed by Claude, see below)

### Endurian (unlock 2)
- Hp: 130 · Attack: 8 · Speed: 4
- Ability: sharp: all contact moves done to endurian deal 1/8th damage to who dealt it
- Moves: blank on the sheet (designed by Claude, see below)

### Ice pea (in the pool path)
- Hp: 90 (raised to 110 by the owner on 2026-12-21, after bot rankings) · Attack: 6 · Speed: 10
- Ability: frost: 10% chance of chilling enemy on hit (no level 8)
- Basic attack: ice pea shot: 5 power, non contact cold attack
- Secondary: ice Ball: 8 power cold, non contact, enemy is chilled for 2 turns, 35 sun, 2 cd
- Third: Ice wall: every enemy is chilled for 2 turns, 25 sun, 2 cd
- Level 3: chilling inspiration. Give an ally power and guaranteed chill on next hit. 50 sun, 2cd
- Level 6: cold barrage: 5 power cold attack hits every enemy and 15% chance to brittle, 75 sun, 3cd
- Level 10: Snowball fury: 12 power cold spread attack that has a guaranteed 3 turn chill. 100 sun, 3cd

### Fire pea (in the not pool path)
- Hp: 80 · Attack: 10 · Speed: 12
- Ability: scorch: 10% chance to burn on hit, and all attacks melt ice floors (no level 8)
- Basic attack: fire pea shot: 5 power non contact fire attack
- Secondary: Fire wall: the torchwood move
- Third: Flare: torchwood move
- Level 3: flaming inspiration. Give an ally power and guaranteed burn on next hit. 50 sun, 2cd
- Level 6: Fire Barrage: 7 power fire attack that hits every enemy 75 sun, 3cd
- Level 10: Flame thrower: 12 power fire spread attack that has a guaranteed 3 turn burn. 100 sun, 3 cd

### Cat tail (rogue)
- Hp: 85 · Attack: 12 · Speed: 12
- Ability: poke: all attacks do 75% to hp and 25% shield if target has a shield. Also is always on lily pad
- Basic attack: bite: 5 power sharp contact
- Secondary: homing spike: 25 sun 2 cd. 7 power sharp attack that always hits and has a 15% to become zap tail free of charge and a 5% cat tail missile also for no greater cost
- Third: zap tail: 7 power electric sharp attack with a 10% stun chance. 50 sun
- Level 6: Cat tail missile
- Levels 3, 8, 10 and the missile's numbers: blank (designed by Claude)

### Dual pistol Acorn (secret)
- Beat 3 battles in less turns than him and the stage will appear; the turn requirements should just be a little faster than average
- Hp: 70 · Attack: 20 · Speed: 12
- Ability: high noon: will randomly pick an enemy to lock onto each turn
- Basic attack: dual shot: 4x2 blunt, no contact
- Secondary: reload: 25 sun, doesn't take up a turn, 0.5 cd (can't be used twice in the same turn). Reshuffles high noon
- Third: big shot: 50, 2cd, blunt non contact 16 power
- Level 3: crippling shot. 50 sun, 6 power, 1cd, disables the ability of the target for 2 turns
- Level 6: bounty: 0 sun, 4 cd, gives a 2 turn bounty to an enemy; if that enemy is taken down while the bounty is up you gain 100 sun
- Level 8: bullet rain: spread 5 power blunt non contact
- Level 10: come and get me: get an extra life for one turn and taunt, 100 sun, 2cd

## The level 15s (where each plant's cap goes from 10 to 15)

- **Peashooter (3-1):** 13: delay: puts zombies at the end of the turn cycle for this turn, 50 sun, 2 cd. 15 (secondary ability, 2 abilities at a time): pea barrage chance: has a 10% chance each turn (to fire 4 peas at the target)
- **Sunflower (3-2, the first level on the dry path):** 13: flare (the torchwood move). 15: vamp: 25% of damage dealt by sunflower is healed back to her, even in solar flare
- **Wall nut (3-3):** 13: Double shell donate: give 30 shield to 2 allies, 75 sun, 4 cd. 15: Big shell: battle starts with a 50 hp wall similar to guard
- **Potato mine (3-7):** 13: Big bang: 18 power armor piercing spread, 125 sun, 4cd. 15: Out with a bang: deals 8 power explosion to who took them out
- **Chomper (3-8):** 13: shatter. 15: armor buster
- **Bonk choy (twin footballs, epic quest, is what it sounds like):** 13: come and get me (100 sun, 2cd). 15: first impression: first attack of a wave does 1.5x damage
- **Peconalith (twin disco):** 13: big bash: 10 power spread move, 75 sun, 2 cd. Doesn't get a second ability
- **Cattail (twin shark scubas):** 13: needle barrage: 1x30 sharp, 75 sun, 0 cd. 15: :3: all attacks have a 3% chance to stun
- **Puffshroom (SWARM SWARM epic quest; the level is rogue peconalith but both enemies get swarm added alongside their standard ability; later: "give everyone swarm", your plants too, and puffs stop at 6):** 13: holo spore. Doesn't get any other abilities
- The other plants' level 13s and 15s: coming from the owner
- **Epic quests** have 2 conditions: beat Night (the Night Yard) and have the plant it is for unlocked.

## Zombies

This place has the 3 basics, flag, pole vault and the non-boss football, plus:

- **Ice cube zombie:** Hp 80 (+120 armor ice cube; makes water cold; if the water becomes hot the ice cube takes 1/8 per turn; takes 1.5x less from cold attacks and 1.5x more from fire; if the water is cold it heals 1/8 per turn). Attack 12, speed 8, no ability. Bite: power 5, sharp, contact
- **Scuba Zombie:** Hp 120, attack 12, speed 8. Water bodied: will always stay in water even if doing a ranged attack. Dive: will go underwater every other turn; only slamming attacks and water conditions can hurt him. Bite (5, sharp, contact), Bubble shot (blank, designed by Claude)
- **Zombie Bobsled team:** Hp N/A, attack 30, speed N/A. Crash: will charge then turn into 3 bobsled rider zombies (reskinned basics). Has a 30% chance of appearing every turn there's an ice floor
- **Zomboni:** Hp (200 in armor), attack 18, speed 6. Creates an icy floor upon appearance. Ram: 6 power blunt contact. Icy bash: 8 power, 2 cd, creates an icy floor
- **Dolphin rider:** Hp 80, attack 12, speed 14. Water bodied. Dolphin hop (blank, designed by Claude). Double bite: 2x5 sharp contact. Dolphin boomerang: blunt 6 power, chain 1
- **Zomboctopus:** Hp 100 (weak to ice), attack 14, speed 7. Water bodied. Tangle: 5 power blunt, 25% chance to slow
- **Shark scuba:** Hp 250, attack 18, speed 14. Water bodied. Dive (same as Scuba). Bite (5, sharp, contact). Bubble shot (Scuba's). Shark circle: will highlight an enemy in water, and if they are still in water by shark scuba's next turn they take 15 power. Shark dash: reskinned disco dash
- **Cattail (rogue):** Hp 165, attack 17, speed 17

## Gimmicks

- **Water:** All zombies start in water and can't leave unless to perform a non-contact attack, and re-enter upon using a contact attack. On the contrary, plants start out of the water unless doing a contact move, and the same applies as non-contact with zombies. Electric: if an electric move is used, all enemies in water take 1/4 of the damage given from that attack, even the target if they're in water. Hot water: 1.1x attack boost to all inside but also 1/16 health taken per turn. Cold water: 1.1x defense boost but 0.75 speed to all inside. (Later: fire attacks are 0.75x in water, when the attacker or the target is in it.)
- **Ice floor:** created by the Zomboni; spawns the Zombie Bobsled Team. (Later: the ice chills every plant but a Bold one.)

## The owner's answers

- Water temperature: fire heats it, cold cools it, until changed. Ice cube chills the water once, when it shows up; the 1/8 is of the ice cube (armor); fire/cold multipliers apply to the cube only.
- Icy floor: 3 rounds, Icy bash renews it. Crash: one random plant, 6 power, right away. One bobsled team at a time.
- Fire in water: weaker when the attacker or the target is in the water; 0.75x; it still heats the water.
- High noon: never the same enemy twice in a row.
- Dive: only Slam-named moves can hit a diving Scuba Zombie. Bubble shot and Dolphin hop: Claude designs them.
- Peashooter 15: the 10% fires 4 peas at the target. Double shell donate: you pick both plants.
- Rogue Cattail: 165 HP x3 (the usual rogue rule) = 495.
- Needle barrage works like Seed shot (needles at random enemies).

## Designed by Claude (the sheet was blank)

- **Tangle kelp:** Grip (each contact hit has a 25% chance to Slow 2 turns). Kelp lash (5 blunt contact), Ensnare (4 blunt contact, Slowed 2 turns; 25 sun, cd 2), Snare (skips its next turn, bosses and rogues Slowed 2 turns instead; 50 sun, cd 3), Lv3 Seaweed whip (6 blunt contact, chain 1; 50 sun, cd 2), Lv6 Riptide (6 blunt to every enemy, those in water Slowed 2 turns; 75 sun, cd 3), Lv8 Constrict (4x3 blunt contact, Weak 2 turns; 75 sun, cd 3), Lv10 Drag under (12 blunt contact; a regular zombie left at 30% HP or less is dragged under and taken down; 100 sun, cd 4).
- **Endurian:** Thorn jab (5 sharp contact), Bristle (taunt 2 turns; 25 sun, cd 3), Spiny shell (30 shield; 50 sun, cd 3), Lv3 Pungent (every enemy Weak 2 turns; 50 sun, cd 3), Lv6 Thorn burst (6 sharp to every enemy; 75 sun, cd 3), Lv8 Spike armor (2 turns of taunt, and Sharp sends back 1/2 instead of 1/8; 75 sun, cd 4), Lv10 Durian drop (16 sharp, Spiked 3 turns; 100 sun, cd 4).
- **Cattail:** Lv3 Spike volley (3 homing spikes of 4 at random enemies; 50 sun, cd 2), Lv6 Cat tail missile (14 explosion, homing; 75 sun, cd 3), Lv8 Nine lives (once per battle, an extra life; 100 sun), Lv10 Spike storm (2 homing spikes of 6 at every enemy; 100 sun, cd 4). "Always on a lily pad" = never in the water.
- **Rogue Cattail's moves:** Bite, Homing spike, Zap tail and Cat tail missile, with Poke and the lily pad.
- **Bubble shot:** 6 blunt, no contact, 20% chance Slowed 2 turns (25 sun, cd 2; zombies don't pay sun).
- **Dolphin hop:** goes first in the first round of each wave, and that first attack hops over shields.
- **Zomboctopus "weak to ice":** cold hits do 1.5x to it.
- **Shark scuba:** Shark circle has a 2-turn cooldown (and 50 sun for a plant in Random mode); its bite is sharp contact; a plant gets away by using an attack that doesn't make contact (that takes it out of the water). It's a regular zombie (not a boss), so Random zombies with experimental features can swap it in.
