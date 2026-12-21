/* =====================================================================
   random.js: Random mode (owner, 2026-12-20).

   A save file can be started in Random mode with these toggles:
     unlocks    'off', 'rewards' (the plant each battle gives is shuffled)
                or 'all' (the 3 starting plants are random too)
     moves      every plant learns random moves from all plants' (and
                zombies') moves, no move given out twice
     abilities  the abilities (plus 5 zombie ones) are shuffled: no plant
                shares one, and a few are left out each game
     zombies    every zombie type is swapped for another everywhere it
                appears; bosses and rogues swap among themselves
     gimmicks   every battle with gimmicks (night, graves, hail, water) rolls
                new ones, as many as it had
     experimental  the things not in the game yet (world 3) join all
                of the pools above
   rollRandom() makes all those choices ONCE, when the file is started,
   and they're saved in the file (`progress.random`), so they never
   change while you play it.

   plantDef(id) is what the rest of the game asks for a plant's sheet:
   in a normal game it's simply PLANTS[id]; in Random mode it's a copy
   with the random ability, moves and the stat rules below. It must load
   BEFORE save.js, because save.js makes a fresh progress right away.

   Rules that come with the ability (owner's choices):
     - How many moves a plant learns follows its ability: Tough (Wal-nut)
       and Taste test (Chomper) have no level 8 move, Swarm (Puff shroom)
       has no third or level 8 move and brings only 3, Idol (Peconalith)
       learns 4 and always brings all of them.
     - Swarm on another plant: each puff has the plant's HP / 5 and its
       attack is / 3. Puff shroom WITHOUT Swarm: HP x5, attack x3.
     - Growth on another plant: it grows by Sun shroom's steps (HP x1,
       x1.67, x3.33; attack x1.75 at max growth). Sun shroom WITHOUT
       Growth: its max-growth stats (100 HP, 7 attack).
   ===================================================================== */

// Battles that give a plant, in world order. With random unlocks each
// one gives a shuffled plant instead.
const REWARD_BATTLES = Object.keys(BATTLES).filter(k => BATTLES[k].unlock);

// Experimental features (owner, 2026-12-21: "include experimental
// features in randomizer"): a Random file can choose to include the
// things that are coded but not in the game yet (`unreleased`, world 3):
// their plants, moves, abilities, zombies and statuses join the random
// pools, and water joins Random gimmicks. Without it they stay out.
const ALL_PLANTS = Object.keys(PLANTS);
const isExperimental = prog => !!(prog && prog.random && prog.random.experimental);

// plantList(): every plant a file can find (the Team screen and the save
// file list count these).
function plantList(prog = progress) {
  return isExperimental(prog) ? ALL_PLANTS : PLANT_ORDER;
}

// poolsFor(experimental): the pools Random mode picks from.
//   plants   the plants that get random kits and can be handed out
//   moves    every move a plant can learn, plus every zombie move (owner,
//            2026-12-20). Big puff's sun version comes with Big puff
//            (right-click), so it isn't in the pool on its own.
//   basics   free, no-cooldown attacks. With random moves a plant's first
//            move is always one of these, so it can always attack.
//   regular / big   the zombies Random zombies swaps (see below)
function poolsFor(experimental) {
  const plants = experimental ? ALL_PLANTS : PLANT_ORDER;
  const zombies = Object.keys(ZOMBIES).filter(id => experimental || !ZOMBIES[id].unreleased);
  // With experimental features the level 13 moves (`learn13`, world 3) join too.
  const kit = id => PLANTS[id].learn.concat(experimental ? PLANTS[id].learn13 || [] : []);
  const plantMoves = [...new Set(plants.flatMap(id => kit(id).map(([, m]) => m)))];
  const zombieMoves = [...new Set(zombies.flatMap(id => ZOMBIES[id].moves))].filter(m => !plantMoves.includes(m));
  const moves = plantMoves.concat(zombieMoves);
  return {
    plants, moves,
    basics: moves.filter(m => MOVES[m].power && !MOVES[m].sun && !MOVES[m].cd),
    regular: zombies.filter(id => !ZOMBIES[id].boss && !ZOMBIES[id].rogue && !ZOMBIES[id].grave),
    big: zombies.filter(id => ZOMBIES[id].boss || ZOMBIES[id].rogue),
  };
}
// The normal pools, without experimental features.
const NORMAL_POOLS = poolsFor(false);
const PLANT_MOVES = NORMAL_POOLS.moves.filter(m => PLANT_ORDER.some(id => PLANTS[id].learn.some(([, x]) => x === m)));
const RANDOM_POOL = NORMAL_POOLS.moves;
const BASIC_MOVES = NORMAL_POOLS.basics;

// Zombie abilities a plant can get with random abilities (owner,
// 2026-12-20: "allow zombie abilities on plants"), keyed by the zombie
// they come from, worded for a plant. Strong will and Idol aren't here:
// Bonk Choy and Peconalith already bring them.
//   Vault on a plant "jumps over armor" and Back up calls dancers that
//   fight for you (the owner's choices); see doMove and nextRound.
// The levels a full kit learns its moves at (most plants): 1, 1, 1, 3, 6, 8, 10.
const FULL_KIT = PLANTS.peashooter.learn;

const ZOMBIE_ABILITIES = {
  pole:       { name: 'Vault', desc: 'Its first hit in each wave vaults over armor: it goes straight through armor and shields.', vault: true },
  footballer: { name: 'Charge', desc: 'It goes first in the first round of each wave, and its first attack in the wave does 1.25x damage.', charge: true },
  newspaper:  { name: 'Rage', desc: 'When its shield breaks, it gets Power and speed 15 for the rest of the battle.', rage: true, rageSpd: 15 },
  skeleton:   { name: 'Reanimate', desc: 'Has one extra life each battle: the first time it wilts, it gets right back up at full HP.', reanimate: true },
  disco:      { name: 'Back up', desc: 'At the start of every round it calls Backup Dancers to fight for you, up to 2. They act on their own and don\'t count as plants.', backup: true },
};

// Random zombies (owner, 2026-12-20): every regular zombie type is swapped
// for another (shuffled, so each type still shows up somewhere), and the
// big ones (the two bosses and the two rogues) are shuffled among
// themselves. The Backup Dancers are swapped too, so whoever calls backup
// calls whatever the dancers became. Graves aren't zombies: they stay.
// (`regular` and `big` in poolsFor; experimental zombies only with that option.)

// Random gimmicks (owner, 2026-12-21: "like zombies, each gimmick is
// rolled for each level that contains one"): a battle that has gimmicks
// gets the same number of them, each one rolled at random (no gimmick
// twice in one battle). Battles without gimmicks stay plain. Water was
// experimental until the Pool came out; it's a normal gimmick now.
const GIMMICKS = ['night', 'graves', 'hail', 'water'];
const EXPERIMENTAL_GIMMICKS = [];
const ALL_GIMMICKS = GIMMICKS.concat(EXPERIMENTAL_GIMMICKS);
const GIMMICK_BATTLES = Object.keys(BATTLES).filter(k => ALL_GIMMICKS.some(g => BATTLES[k][g]));

// battleDef(key): a battle as this file plays it (with its random
// gimmicks, if the file has them). The map and the battle both use it.
function battleDef(key, prog = progress) {
  const d = BATTLES[key];
  const g = prog && prog.random && prog.random.gimmickMap && prog.random.gimmickMap[key];
  if (!g) return d;
  const out = Object.assign({}, d);
  ALL_GIMMICKS.forEach(n => { out[n] = g.includes(n); });
  return out;
}

// The zombie that really shows up for a zombie in a battle's waves.
function zombieFor(id, prog = progress) {
  const r = prog && prog.random;
  return (r && r.zombieMap && r.zombieMap[id]) || id;
}

// rollRandom({ unlocks, moves, abilities, zombies, gimmicks, experimental }):
// the random choices for a new file. Returns null for a normal game
// (everything off; experimental alone changes nothing to pick).
function rollRandom(opts) {
  const r = { unlocks: opts.unlocks || 'off', moves: !!opts.moves, abilities: !!opts.abilities, zombies: !!opts.zombies,
    gimmicks: !!opts.gimmicks, experimental: !!opts.experimental };
  if (r.unlocks === 'off' && !r.moves && !r.abilities && !r.zombies && !r.gimmicks) return null;
  const P = poolsFor(r.experimental);
  // Zombies: a shuffle of the regular ones and one of the big ones. With
  // experimental features the shuffle has more types than the battles
  // use, so some (new ones too) can show up in place of the old ones.
  r.zombieMap = {};
  if (r.zombies) {
    [P.regular, P.big].forEach(list => {
      const to = shuffle(list.slice());
      list.forEach((id, i) => { r.zombieMap[id] = to[i]; });
    });
  }
  // Gimmicks: each battle with gimmicks rolls the same number of new ones.
  r.gimmickMap = {};
  if (r.gimmicks) {
    const list = r.experimental ? ALL_GIMMICKS : GIMMICKS;
    GIMMICK_BATTLES.forEach(k => {
      const n = ALL_GIMMICKS.filter(g => BATTLES[k][g]).length;
      r.gimmickMap[k] = shuffle(list.slice()).slice(0, n);
    });
  }
  // Abilities: shuffle which ability each plant gets, from the plants'
  // abilities plus the zombies' (owner, 2026-12-20). There are more
  // abilities than plants, so each game a few are left out; none repeat.
  // `r.ability[id]` is whose ability it is (a plant or a zombie id).
  r.ability = {};
  const owners = shuffle(P.plants.concat(Object.keys(ZOMBIE_ABILITIES)));
  P.plants.forEach((id, i) => { r.ability[id] = r.abilities ? owners[i] : id; });
  // Moves: as many as the ability's owner learns, at the same levels.
  // The first is a basic attack; the rest are any moves from the pool.
  // No move is given out twice, to any plant (owner, 2026-12-20: "not
  // include repeat moves"); the pool has more moves than all the plants
  // learn together, so there are always enough.
  r.learn = {};
  if (r.moves) {
    // Each plant's basic attack is set aside first, so none run out.
    const basics = shuffle(P.basics.slice());
    const firsts = P.plants.map((id, i) => basics[i] || pick(P.basics));
    const pool = shuffle(P.moves.filter(m => !firsts.includes(m)));
    P.plants.forEach((id, n) => {
      // A zombie's ability has no move list, so the plant gets a full kit.
      const levels = (PLANTS[r.ability[id]] ? PLANTS[r.ability[id]].learn : FULL_KIT).map(([at]) => at);
      const rest = pool.splice(0, levels.length - 1);
      r.learn[id] = levels.map((at, i) => [at, i === 0 ? firsts[n] : rest[i - 1]]);
    });
  }
  // Unlocks: 'rewards' shuffles the plants the battles give; 'all' also
  // picks 3 random starters from every plant. With experimental features
  // the new plants join the shuffle, so a few of the usual rewards are
  // left out instead.
  r.starters = STARTERS.slice();
  r.rewards = {};
  if (r.unlocks !== 'off') {
    const extra = r.experimental ? ALL_PLANTS.filter(id => PLANTS[id].unreleased) : [];
    const plants = r.unlocks === 'all' ? shuffle(P.plants.slice()) : shuffle(REWARD_BATTLES.map(k => BATTLES[k].unlock).concat(extra));
    if (r.unlocks === 'all') r.starters = plants.splice(0, STARTERS.length);
    REWARD_BATTLES.forEach((k, i) => { r.rewards[k] = plants[i]; });
  }
  return r;
}

// The plant a battle gives (the shuffled one in Random mode).
function rewardFor(key, prog = progress) {
  const r = prog && prog.random;
  return r && r.unlocks !== 'off' && r.rewards[key] ? r.rewards[key] : BATTLES[key].unlock;
}

// The plant a file starts with.
function startersOf(random) {
  return random && random.starters ? random.starters : STARTERS;
}

// plantDef(id): a plant's sheet as this file sees it (see the top).
// Results are kept per file in `defCache`, so it's only worked out once.
let defCache = { prog: null, defs: {} };
function plantDef(id, prog = progress) {
  const r = prog && prog.random;
  if (!r || (!r.moves && !r.abilities)) return PLANTS[id];
  if (defCache.prog !== prog) defCache = { prog, defs: {} };
  if (defCache.defs[id]) return defCache.defs[id];
  const base = PLANTS[id];
  const zombie = ZOMBIE_ABILITIES[r.ability[id]];
  // A zombie's ability has no move list of its own: the plant gets a full
  // kit (moves at levels 1, 1, 1, 3, 6, 8 and 10).
  const owner = zombie ? { passive: zombie, learn: FULL_KIT } : PLANTS[r.ability[id] || id];
  const d = Object.assign({}, base, {
    passive: owner.passive,
    maxMoves: owner.maxMoves,        // Swarm: 3
    fixedMoves: owner.fixedMoves,    // Idol: always brings all
    learn: r.moves && r.learn[id] ? r.learn[id] : fitLearn(base.learn, owner.learn, id),
  });
  const p = d.passive;
  // Swarm's stats (each puff) and Puff shroom without it.
  if (p.swarm && id !== 'puffshroom') { d.hp = Math.max(1, Math.round(base.hp / 5)); d.atk = Math.max(1, Math.round(base.atk / 3)); }
  if (!p.swarm && id === 'puffshroom') { d.hp = base.hp * 5; d.atk = base.atk * 3; }
  // Sun shroom without Growth: its max-growth stats. (Other plants with
  // Growth grow from their own stats: see growTo in battle.js.)
  if (!p.growth && id === 'sunshroom') { d.hp = SUN_STAGES[SUN_STAGES.length - 1].hp; d.atk = SUN_STAGES[SUN_STAGES.length - 1].atk; }
  defCache.defs[id] = d;
  return d;
}

// Fill-in moves for the plants whose short kits come from their ability
// (Tough, Taste test, Swarm, Idol). When one of them gets a different
// ability with more move slots, these fill the empty slots (owner,
// 2026-12-20: "give reasonable replacements"). Picked by Claude from the
// existing moves to suit each plant. With their own ability they never
// show up, because the plant's own moves come first at every level.
const FILL_MOVES = {
  walnut:     [[8, 'big_shell']],                                        // a nut that shields its team
  chomper:    [[8, 'shatter']],                                          // a sharp bite that leaves armor Brittle, like Slobber
  puffshroom: [[1, 'shroom_boost'], [8, 'goop_shot']],                   // mushroom support, and a spore hit on everyone
  peconalith: [[1, 'shell_up'], [6, 'ground_pound'], [8, 'flatten']],    // stone: a shield, a slam on everyone, a crushing slam
};

// With random abilities but a plant's own moves: keep only the moves that
// fit the ability's levels (Idol learns at 1, 1, 3 and 10, so Peashooter
// with Idol keeps its first two level 1 moves and its level 3 and 10 ones).
// A plant with fill-in moves (FILL_MOVES) can use them for slots its own
// kit doesn't have (Wal-nut with Strong will gets a level 8 move).
function fitLearn(own, schedule, id) {
  // Its own moves first at each level, then its fill-ins (a stable sort).
  const left = own.concat(FILL_MOVES[id] || []).sort((a, b) => a[0] - b[0]);
  const out = [];
  schedule.forEach(([at]) => {
    const i = left.findIndex(([l]) => l === at);
    if (i >= 0) out.push(left.splice(i, 1)[0]);
  });
  return out;
}

// A short line about a file's Random mode, for the save file list.
function randomText(r) {
  if (!r) return 'Normal';
  const parts = [];
  if (r.unlocks === 'rewards') parts.push('random rewards');
  if (r.unlocks === 'all') parts.push('random plants');
  if (r.moves) parts.push('moves');
  if (r.abilities) parts.push('abilities');
  if (r.zombies) parts.push('zombies');
  if (r.gimmicks) parts.push('gimmicks');
  if (r.experimental) parts.push('experimental');
  return `Random (${parts.join(', ')})`;
}
