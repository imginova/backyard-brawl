/* =====================================================================
   config.js: the tuning numbers. MOST BALANCE CHANGES HAPPEN HERE.

   If battles feel too long, too short, too easy or too hard, change a
   number in this file first. Every other file reads these names.
   ===================================================================== */

// ---- Sun: the team's shared resource ---------------------------------
// The whole team spends from ONE sun counter (owner's choice). Basic
// attacks are free; stronger moves cost sun.
const SUN_START = 50;    // sun at the start of a battle
// Sun added at the start of every round after the first. It was 25; the
// owner lowered it on 2026-11-24 so Sunflower's Sunny matters more. At 10
// a test bot beat Football Zombie only about 10-17% of the time (90% at
// 25), so the owner picked 15 (about 34%).
const SUN_INCOME = 15;
const SUNNY_SUN = 25;    // Sunflower's "Sunny" ability: extra sun on each of its turns
const WAIT_SUN = 15;     // "Soak up sun" (skipping a turn) gives this much
const SUN_MAX = 999;     // the counter never goes above this

const SAVE_FILES = 15;   // save files (owner, 2026-12-20: 5, then "increase save file max to 15"); see save.js

// ---- Team, moves and levels -------------------------------------------
const MAX_TEAM = 5;      // plants you can bring into a battle
const MAX_MOVES = 4;     // moves a plant can have equipped at once
// The highest level a plant can reach, per world. World 1 (the Lawn) stops
// at 6 (owner, 2026-11-24). Each new world raises it: world 2 (the Night
// Yard) to 10, world 3 to 15 and world 4 to 20, the highest level in the
// game (owner, 2026-12-17). Reaching a world (beating the boss before it)
// raises the cap for good; levelCap() in save.js works it out.
// Going past 10 (up to 15, then up to 20) also needs an unlock for EACH
// plant, earned by beating its stage (owner, 2026-12-18; the stages are
// `cap15` on the Pool's battles). A plant without one stays at PLAIN_CAP
// (owner, 2026-12-21: "stay at 10 for now"); capFor() in save.js works it
// out. Each world's battles give about enough XP to get there. See
// "Future worlds" in CLAUDE.md for the numbers.
const WORLD_CAPS = { lawn: 6, night: 10, pool: 15 };
const PLAIN_CAP = 10;
// Levels DON'T raise stats: every plant always has the stats from its
// sheet in data.js. Levels unlock moves (at levels 3, 6, 8 and 10), so the
// level 8 and 10 moves come in world 2.

// XP needed to go from `lvl` to `lvl + 1`. From level 10 on it's a flat
// XP_PAST_10 (owner, 2026-12-21: 120 each, so 10 -> 15 takes 600 XP; the
// old formula needed 1,000).
const XP_PAST_10 = 120;
const xpToNext = lvl => (lvl >= 10 ? XP_PAST_10 : 20 + 15 * lvl);
// The Pool's battles give 1.5x their zombies' XP (owner, 2026-12-21), so
// its story gives enough for the plants whose cap went to 15.
const POOL_XP_MULT = 1.5;
// SWARM SWARM (an epic quest): everyone there gets Swarm (the zombies, and
// since the owner's "give everyone swarm" your plants too) and stops
// growing at 6 puffs (owner, 2026-12-21; with no limit, bot teams never
// won). Puff shroom's own Swarm still has no limit.
const SWARM_FOE_MAX = 6;
// Only WINNING gives XP, and every plant you own gets all of it, even the
// ones on the bench (owner, 2026-11-24). Before that, losing gave half the
// XP "for trying" and the bench got 40%.
// The plants that fought (the team) also get this much extra on top, as a
// bonus: 0.25 = 25% more (owner, 2026-11-24: "bonus exp to everyone in the
// battle").
const TEAM_BONUS_XP = 0.25;
// Refights: a battle you've already won can be fought again (step onto
// it on the map) for this share of its XP (owner, 2026-12-19: half).
const REFIGHT_XP = 0.5;
// A newly unlocked plant joins this many levels below your best plant,
// so it isn't stuck at level 1 while everyone else is level 5. It was 1;
// it's 0 since 2026-11-24, so plants found late still reach the level cap
// by the end of the world, like everyone else.
const JOIN_BELOW_BEST = 0;
// Plants won in the Night Yard or the Pool join at this level instead
// (owner, 2026-12-21: first "level 1", then "actually have them start at
// level 5"). Lawn plants still join at your best plant's level.
const LATE_JOIN_LEVEL = 5;

// ---- Damage -----------------------------------------------------------
// damage = power x attack / DAMAGE_DIV, then the bonuses below.
// Example: Peashooter (attack 12) uses Pea shot (power 5):
//   5 x 12 / 5 = 12 damage. A Basic Zombie's Bite does the same.
// There are no random critical hits, so a plan works the way you expect.
const DAMAGE_DIV = 5;

// ---- Status effects (how strong each one is) --------------------------
const POWER_MULT = 1.5;    // "Power": 50% more damage
const RAGE_MULT = 2;       // Bonk Choy's "Come at me": double damage
const WEAK_MULT = 0.7;     // "Weak" (loses power): 30% less damage
const SLOW_MULT = 0.5;     // "Slowed": half speed
const BRITTLE_MULT = 1.5;  // "Brittle" (Chomper's Slobber): takes 50% more damage
const TASTE_STEP = 0.25;   // Chomper's Taste test: +25% damage on an enemy per earlier Chomper hit on it
const SPIKE_POWER = 4;     // Chomper's Spike weed: the hit at the end of each of the enemy's turns
const POISON_PART = 0.05;  // "Poison": loses 5% of max HP at the end of each of its turns
const BURN_PART = 0.06;    // "Burn": loses 6% of max HP at the end of each of its turns
const TOUGH_MULT = 0.75;   // Wal-nut's Tough: takes 3/4 damage (except sharp, fire, explosion)
const CHARGE_MULT = 1.25;  // Football Zombie's Charge: its first attack does 25% more
const CONDUCTOR_PART = 0.5;// Lightning Reed's Conductor: the extra chain does half power
const ARMED_POWER = 15;    // Potato Mine's Armed blast (explosion)
const MINE_POWER = 12;     // the blast of a mine lent to an ally (Lend a mine)
const DETONATE_POWER = 10; // each mine set off by Detonate
const STATIC_POWER = 4;    // Static field's zap on enemies that make contact
const EXPLODE_TAKE = 0.3;  // Explode also takes 30% of each enemy's current HP
const FAST_MULT = 1.5;     // "Fast" (Shroom boost): 50% more speed
const KNUCKLE_MULT = 1.5;  // "Knuckled up" (Block buster's Knuckle up): contact moves do 50% more
const ARMOR_BUST_MULT = 1.5; // Block buster's Armor buster: 50% more damage to armor
const ARMOR_BUST_KEEP = 0.25;// ...and 25% of the armor it breaks becomes its own shield
const TORCH_MULT = 1.5;    // Torchwood's Flame on (and Kindle): 50% more damage

// ---- World 2 plants (the owner's sheet, 2026-12-19) ----------------------
const PUFF_HP = 20;        // Puff shroom: HP of EACH puff (they share one health bar)
const PUFF_START = 3;      // puffs it starts a battle with (+1 after each of its turns, no limit)
const PUFF_SHIELD = 10;    // Shroom shield: the shield a lent puff gives its ally
const PUFF_RIDER = 0.5;    // ...and the lent puff hits along at half the ally's power
// Sun shroom grows through 3 stages, 2 of its own turns each.
const SUN_STAGES = [       // HP, attack, sun on each of its turns, Sunny spores' sun, Growing heal
  { hp: 30, atk: 4, sun: 10, spores: 15, heal: 0.10 },
  { hp: 50, atk: 4, sun: 25, spores: 30, heal: 0.25 },
  { hp: 100, atk: 7, sun: 55, spores: 70, heal: 0.50 },
];
const SUN_GROW_TURNS = 2;  // turns at a stage before it grows

// Disco Zombie's Back up: every round it calls backup dancers until it has
// this many again. Calling 2 MORE every round (the first version) piled
// them up so fast that a test bot almost never beat it.
const DANCER_MAX = 3;
// A plant with Back up (a zombie ability in Random mode) calls dancers that
// fight for you, up to this many (owner, 2026-12-20).
const ALLY_DANCER_MAX = 2;

// ---- Area effects (some world 2 battles have them) -----------------------
const NIGHT_SUN_CUT = 10;  // Night: the round's sun is 10 lower (15 -> 5)
const GRAVE_HP = 100;      // Graves: each of the 2 graves is 100 armor ("stone"), with no HP behind it
// (Any grave still standing when the last wave comes turns into a zombie: spawnWave in battle.js.)
// Hail: a 1-power sharp ice hit (from attack 10, so 2 damage) to every
// non-ice unit at the end of each round. Armor soaks it like any hit.
const HAIL_POWER = 1;
const HAIL_ATK = 10;
// Newspaper Zombies are very weak to hail: it does this many times as much
// to them, 10 a round instead of 2 (owner, 2026-12-20: "significantly weak").
const HAIL_WEAK_MULT = 5;

// ---- Zombie moves that debuff (owner, 2026-12-20) -------------------------
const BONE_BRITTLE_CHANCE = 0.25;  // Bone toss: 25% chance the target is Brittle
const DISCO_STATUS_CHANCE = 0.15;  // Disco baller: 15% chance for EACH debuff on each plant it hits
const ZOMBIE_DEBUFF_TURNS = 2;     // how long those last (Stunned just skips 1 turn)

// ---- World 3 (coded but not in the game yet) -------------------------------
const BOUNTY_SUN = 100;     // Dual Pistol Acorn's Bounty: sun for taking the marked enemy down
// Dual Pistol Acorn's secret: win this many world 3 battles in fewer rounds
// than their `par` (set per battle; "a little faster than average", owner)
// and its stage appears. The wins are saved in progress.fastWins.
const ACORN_FAST_WINS = 3;

// Water (an area effect, owner 2026-12-21). Zombies start in the water and
// plants out of it; an attack that makes contact puts the attacker in the
// water, one that doesn't takes it out. Fire attacks make the water hot and
// cold attacks make it cold, until the other kind changes it back.
const WATER_SHOCK = 0.25;      // electric: everyone in the water on the target's side takes 1/4 of the hit
const WATER_HOT_ATK = 1.1;     // hot water: those in it do 10% more damage...
const WATER_HOT_DRAIN = 1 / 16;//   ...but lose 1/16 of their max HP at the end of each of their turns
const WATER_COLD_DEF = 1.1;    // cold water: those in it take 1/1.1 damage...
const WATER_COLD_SPEED = 0.75; //   ...but have 0.75x speed
// Fire is weaker in water (owner, 2026-12-21): 0.75x when the attacker or
// the target is in it (once, even if both are). It still heats the water.
const WATER_FIRE_MULT = 0.75;
// Ice Cube Zombie: its ice cube (armor) melts 1/8 a turn in hot water and
// refreezes 1/8 in cold; fire does 1.5x to the cube, cold 1/1.5.
const ICE_CUBE_MELT = 1 / 8;
const ICE_CUBE_FIRE = 1.5;

// Icy floor (world 3, owner 2026-12-21): the Zomboni makes it when it shows
// up and with Icy bash (only when there's no ice yet: Icy bash doesn't add
// rounds, owner 2026-12-21). It lasts ICE_ROUNDS rounds; at the start of each
// of them a Zombie Bobsled Team has a SLED_CHANCE chance to come, but only
// one team at a time (not while the last team's riders are still up).
const ICE_ROUNDS = 3;
const SLED_CHANCE = 0.3;
const SLED_ATK = 30;          // the bobsled's attack...
const SLED_POWER = 6;         // ...and its Crash: 6 power blunt contact on one random plant
const SLED_RIDERS = 3;        // then it splits into this many Bobsled Riders

// Ice pea and Fire pea (world 3, owner 2026-12-21).
const FROST_CHANCE = 0.1;     // Frost: each hit has a 10% chance to chill (Slowed)...
const SCORCH_CHANCE = 0.1;    // Scorch: ...or to burn
const PROC_TURNS = 2;         // how long those chills and burns last (Claude's pick)
const INSPIRE_TURNS = 2;      // Frosty / Fiery wait this long for the next hit (like Power)
const BARRAGE_BRITTLE = 0.15; // Cold barrage: 15% chance each enemy is Brittle

// World 3 "pool" plants and zombies (owner's sheet, 2026-12-21; the moves
// and abilities the sheet left blank were designed by Claude).
const SHARP_PART = 1 / 8;     // Endurian's Sharp: a contact hit on it sends 1/8 back
const SPIKY_PART = 1 / 2;     // ...1/2 while Spike armor is up (Claude's move)
const POKE_HP = 0.75;         // Cattail's Poke: 75% of a hit goes to HP, 25% to the shield
const HOMING_ZAP = 0.15;      // Homing spike: 15% chance of a free Zap tail...
const HOMING_MISSILE = 0.05;  // ...and 5% of a free Cat tail missile
const ZAP_STUN = 0.1;         // Zap tail: 10% chance to stun
const GRIP_SLOW = 0.25;       // Tangle kelp's Grip (Claude's): contact hits 25% Slowed
const DRAG_UNDER_PART = 0.3;  // Drag under (Claude's): takes down a regular zombie at 30% HP or less
const ICE_WEAK_MULT = 1.5;    // Zomboctopus is weak to ice: cold hits do 1.5x
const TANGLE_SLOW = 0.25;     // Zomboctopus's Tangle: 25% chance to slow
const BUBBLE_SLOW = 0.2;      // Bubble shot (Claude's): 20% chance to slow
const SHARK_CIRCLE_POWER = 15; // Shark circle: the bite if the circled plant stays in the water

// Level 13 moves and level 15 second abilities (world 3; nobody can reach
// them until world 3 opens).
const PEA_BARRAGE_CHANCE = 0.1;  // Peashooter 15: 10% chance its attack also fires...
const PEA_BARRAGE_SHOTS = 4;     // ...4 peas at the target
const VAMP_PART = 0.25;          // Sunflower 15: heals 25% of the damage it deals
const BIG_SHELL_WALL = 50;       // Wal-nut 15: battles start with a 50 HP wall
const BANG_POWER = 8;            // Potato Mine 15: Out with a bang
const IMPRESSION_MULT = 1.5;     // Bonk Choy 15: first attack of a wave does 1.5x
const MEOW_STUN = 0.03;          // Cattail 15 (:3:): every attack 3% chance to stun

// ---- Rogue plants --------------------------------------------------------
// Rogue plants are meant to be tougher than their area's boss (owner).
// With the sheet's 150 HP, a test bot beat Rogue Bonk Choy more often
// than Football Zombie (about 84-100% against 70%), so rogues get 3x the
// HP on their sheet (like Lawn Legends). Then the bot won about 42%.
// A rogue can set its own `hpMult` in data.js instead: Rogue Peconalith
// gets 2x (owner, 2026-12-19: "double").
const ROGUE_HP = 3;

// ---- Between waves -----------------------------------------------------
const WAVE_HEAL = 0.2;     // plants heal 20% of max HP between waves
// After a battle (won or lost) every plant is back to full health.

// ---- Speed of the battle animation (milliseconds) ---------------------
const DELAY_FOE = 650;     // pause before an enemy acts
const DELAY_NEXT = 250;    // pause between turns
