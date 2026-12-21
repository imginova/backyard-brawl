/* =====================================================================
   world.js: the maps (the Lawn, the Night Yard and the Pool), their battles and
   what they unlock.

   The map is a list of text rows. Each character is one tile:
     #  fence           "  tall grass      T  tree       ~  pond
     H  your house      %  hedge           :  path       .  short grass
     @  where you start (path)
     1-8  story battles (in order)    B  boss (Football Zombie)
     R  rogue plant (optional)        S  secret battle (optional)
     $  the "suspicious bush": looks like a hedge, but you can walk
        through it (it's drawn a slightly different green)
     ?  a sign (bump into it to read it)
     G  the gate to the next area
   Walls: everything except : . @ $ and beaten battles. A battle you
   haven't beaten blocks the path, so the story goes in order.
   ===================================================================== */

const LAWN_MAP = [
  '########################################',
  '#HHH""""T"""""""""T""""""""~~~~"""T""""#',
  '#HHH""""""""""""""""""""""~~~~~"""R""""#',
  '#.@::::1::::::::2::::::::::3:::::::::::#',
  '#?""T"""""""""""""""""""T""~~""""""""":#',
  '#""""""""T"""""""""""""""""""""""T"""":#',
  '#"::::::6::::::::::5:::::::::::4:::::::#',
  '#":"""""T""""""""""""~~~"""""""""""""""#',
  '#":?"""""""""""""""""""""""""""""""""""#',
  '#"::::7::::::::::8::::::::::::B::::::G"#',
  '#%%%$%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%#',
  '#""".S"""""""""""""""""""""""""""""""""#',
  '########################################',
];

// Which characters you can walk on.
const WALKABLE = ':.@$';

// Signs: where they are ("row,col") and what they say.
const SIGNS = {
  '4,1': 'WELCOME TO THE LAWN. Zombies are coming! Walk into a red number to fight. Press T (or the Team button) to pick your plants and their moves.',
  '8,3': 'The hedge along this path looks thin in one spot...',
};

// ---- Battles -----------------------------------------------------------
// Each battle has a name, waves (each wave is a list of zombie ids) and
// an optional `unlock` (a plant you get the first time you win).
// `optional` battles (the rogue and the secret one) don't block anything.
const BATTLES = {
  '1': { name: 'Front Gate', waves: [['basic'], ['basic', 'basic']] },
  '2': { name: 'Garden Path', waves: [['basic', 'basic'], ['cone', 'basic']], unlock: 'potatomine' },
  '3': { name: 'Flower Beds', waves: [['cone', 'basic', 'basic'], ['cone', 'cone']] },
  '4': { name: 'Pond Side', waves: [['pole', 'basic'], ['cone', 'pole', 'basic']], unlock: 'chomper' },
  '5': { name: 'Tool Shed', waves: [['bucket', 'basic'], ['cone', 'cone', 'pole']] },
  '6': { name: 'Hedge Row', waves: [['bucket', 'cone', 'basic'], ['pole', 'pole', 'basic']], unlock: 'squash' },
  '7': { name: 'Vegetable Patch', waves: [['bucket', 'bucket'], ['cone', 'pole', 'cone', 'basic']] },
  // Wave 2 had two buckets until world 1 was capped at level 6 (2026-11-24):
  // plants now get here at level 5, without their level 6 move.
  '8': { name: 'Back Fence', waves: [['bucket', 'cone', 'pole', 'basic'], ['bucket', 'cone', 'pole']], unlock: 'lightningreed' },
  // Only the main wave since 2026-12-18 (owner). It used to start with a
  // warm-up wave of cone, basic and pole.
  'B': { name: 'Football Zombie', boss: true, waves: [['football', 'cone', 'bucket']] },
  'R': { name: 'Rogue Bonk Choy', optional: true, rogue: true, waves: [['pole', 'roguebonk', 'pole']], unlock: 'bonkchoy' },
  'S': { name: 'The Stinky Thicket', optional: true, secret: true,
         // 3 waves: with only the first two, a test bot won 100% of the time.
         waves: [['bucket', 'cone', 'cone'], ['bucket', 'bucket', 'pole', 'pole'], ['bucket', 'bucket', 'cone', 'pole']], unlock: 'garlic' },
};

// ======================================================================
// World 2: the Night Yard (designed by Claude on the owner's request,
// 2026-12-19, from the owner's world 2 sheet: notes/world-2-sheet.md).
// Extra tiles on this map:
//     +  a grave (just scenery)         *  frost around the rogue's patch
//     =  the crypt's iron fence         x  the crypt gate (opens once
//     L  the road back to the Lawn         the grave puzzle is solved)
//     a b c d  the four old graves of the puzzle (drawn like +; bump into
//        one to read it). Visit them oldest first to open the crypt.
// Its battles are 'n' + the tile ('n1', 'nB', ...), so they never clash
// with the Lawn's in the save.
//
// The map branches (owner, 2026-12-19: "make the graveyard less linear"):
// after battle 1 the path splits into a north route (2, 3, 5, 7) and a
// south route (4, 6, 8, 9). Clear them in any order; each gets harder as
// it goes. Both lead to the Disco Zombie, which only fights you once all
// nine are beaten (`needs`). The map was 13 rows until then.
// ======================================================================
const NIGHT_MAP = [
  '########################################',
  '#"""""""""""""+""""""""""""T""""**R**""#',
  '#""+"""""a""""""""""+""""""""""""*:*"""#',
  '#""""":::::2:::::3::::::5::::::7:::::""#',
  '#"+""":""""""""""""""""""""c"""""""":"+#',
  '#""""":"""""+"""""+"""""""""""T""""":""#',
  '#""?"":"""""""""""""""""+""""""""""":""#',
  '#L@:1::"""""""""""""""""""""""""""""B:G#',
  '#""""":"""""""T""""""+""""""+""""""":""#',
  '#""""":b""+""""""""""""""""""""""+"":""#',
  '#""T"":"""""""""""""d""""""""""""""":"T#',
  '#""""":::::4:::::6::::::8::::::9:::::""#',
  '#""+""""""""""+""""":?""""""+"""""+""""#',
  '#===================x==================#',
  '#"""+"""""+""""+""".S."""+""""+"""""+""#',
  '########################################',
];

const NIGHT_SIGNS = {
  '6,3': 'THE NIGHT YARD. The path splits ahead: take either way first, but the Disco Zombie only comes out once every fight in the yard is won. Some fights are at NIGHT (less sun each round), some have GRAVES (break them before the last wave, or each one turns into a zombie), and one has HAIL.',
  '12,21': 'An old story: a flame sleeps in the crypt, waiting for someone who pays respects to the four old graves in order, from the oldest to the newest.',
};

// The puzzle graves: what each one says, and the right order (oldest first).
const PUZZLE_GRAVES = {
  a: 'Here lies Mabel Thorn, 1923. "She kept the porch light on."',
  b: 'Here lies Old Bertram, 1887. "First to plant, first to rest."',
  c: 'Here lies Gus Pepper, 1954. "Still owes us a casserole."',
  d: 'Here lies Edna Ash, 1901. "Warm hands, warmer heart."',
};
const PUZZLE_ORDER = ['b', 'd', 'a', 'c'];

// Night Yard battles. Area effects: `night` (less sun), `graves` (2 graves
// that spawn more zombies if still up at the last wave) and `hail`.
// Unlocks: Puff shroom (1), Sun shroom (3), Fume shroom (5), Block buster
// (8), Peconalith (rogue) and Torchwood (the crypt).
Object.assign(BATTLES, {
  'n1': { name: 'Dusk Gate', waves: [['basic', 'newspaper'], ['newspaper', 'cone', 'basic']], unlock: 'puffshroom' },
  'n2': { name: 'Gravel Walk', graves: true, waves: [['basic', 'cone', 'newspaper'], ['newspaper', 'basic', 'skeleton']] },
  'n3': { name: 'Bone Garden', night: true, waves: [['skeleton', 'skeleton', 'basic'], ['skeleton', 'newspaper', 'bucket']], unlock: 'sunshroom' },
  'n4': { name: 'Flagpole', waves: [['flag', 'basic', 'cone'], ['flag', 'newspaper', 'newspaper', 'skeleton']] },
  'n5': { name: 'Moonlit Path', night: true, graves: true, waves: [['skeleton', 'cone', 'newspaper'], ['flag', 'bucket', 'newspaper'], ['skeleton', 'skeleton', 'flag']], unlock: 'fumeshroom' },
  'n6': { name: 'Huddle', waves: [['footballer', 'basic', 'skeleton'], ['footballer', 'flag', 'newspaper']] },
  'n7': { name: 'Tombstone Row', graves: true, waves: [['newspaper', 'newspaper', 'skeleton'], ['footballer', 'skeleton', 'flag']] },
  'n8': { name: 'Midnight', night: true, waves: [['cone', 'footballer', 'basic'], ['newspaper', 'footballer', 'skeleton']], unlock: 'blockbuster' },
  'n9': { name: 'Last Dance', graves: true, waves: [['flag', 'newspaper', 'skeleton'], ['footballer', 'skeleton', 'basic']] },
  // `needs`: battles that must be beaten before this one will fight.
  'nB': { name: 'Disco Zombie', boss: true, night: true, waves: [['disco']],
          needs: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9'] },
  'nR': { name: 'Rogue Peconalith', optional: true, rogue: true, hail: true, waves: [['newspaper', 'roguepeco', 'newspaper']], unlock: 'peconalith' },
  'nS': { name: 'The Crypt', optional: true, secret: true, night: true, graves: true,
          waves: [['skeleton', 'skeleton', 'newspaper'], ['skeleton', 'skeleton', 'footballer'], ['skeleton', 'skeleton', 'skeleton', 'flag']], unlock: 'torchwood' },
});

// ======================================================================
// World 3: the Pool (designed by Claude on the owner's request,
// 2026-12-21, from the owner's world 3 sheet: notes/world-3-sheet.md).
// Like the Night Yard: battle 1, then two paths in any order, the DRY
// path north (2, 4, 6, 8: Zombonis and icy floors) and the POOL path
// south (3, 5, 7, 9: water), and the boss (Shark Scuba) once all nine are
// won. Extra tiles on this map:
//     y  a hidden path to Dual Pistol Acorn's secret stage S: both look
//        like grass until you've won 3 Pool battles quickly (under par)
// Its battle keys are 'p' + the tile ('p1', 'pB', ...). The epic quests
// ('pQ', 'pU', 'pV', 'pW') aren't on the map: they have their own screen,
// opened with the "Epic quests" button (owner, 2026-12-21). Their keys
// stayed the same, so quests won on the map version still count.
// ======================================================================
const POOL_MAP = [
  '########################################',
  '#"""""""""""""""""""""""""""S""""""""""#',
  '#"""""?"""""""""""""""""""""y""""""""""#',
  '#""""":::::2:::::4::::::6::::::8:::::""#',
  '#""""":""""""""""""""""""""""""""""":""#',
  '#""""":"""""""""""""""""""""""T""""":""#',
  '#""?"":""""""""""""""""""""""""""""":""#',
  '#L@:1::"""""""""""""""""""""""""""""B:G#',
  '#""""":""~~~~~~~~~~~~~~~~~~~~~~~~~"":""#',
  '#""""":""~~~~~~~~~~~~~~~~~~~~~~~~~"":""#',
  '#""T"":""~~~~~~~~~~~~~~~~~~~~~~~~~"":"T#',
  '#""""":::::3:::::5::::::7::::::9:::::""#',
  '#"""""?""""""""""""""""""""""""""":""""#',
  '#"""""""""""""""""""""""""""""""~~R~~""#',
  '#"~~~~~~~~~""""""""""""""""""""~~~~~~~"#',
  '########################################',
];

const POOL_SIGNS = {
  '6,3': 'THE POOL. North is the DRY path, where Zombonis lay icy floors (and Zombie Bobsled Teams slide in on them). South is the POOL path, full of water. Take either way first; Shark Scuba only comes out once all nine fights are won.',
  '2,6': 'EPIC QUESTS. Four tough fights, each for one plant you already have: open them with the "Epic quests" button (E) at the top. Win one and that plant can grow to level 15.',
  '12,6': 'A dusty sign: "A sharpshooter likes a quick fight. Win three of these fights faster than most, and see who comes out to say howdy."',
};

// Pool battles. `cap15`: plants whose level cap goes from 10 to 15 when
// it's won (the owner's list). `forPlant`: an epic quest, only open with
// that plant in your garden. `par`: Dual Pistol Acorn's secret counts a
// win in fewer rounds than this (set from bot averages, "a little faster
// than average"). `swarm`: every zombie also gets Puff shroom's Swarm.
// Unlocks: Tangle kelp (1), Endurian (2), Fire pea (8, dry path), Ice pea
// (9, pool path), Cattail (rogue), Dual Pistol Acorn (secret).
Object.assign(BATTLES, {
  'p1': { name: 'Pool Gate', waves: [['basic', 'cone', 'pole'], ['bucket', 'pole', 'basic']], unlock: 'tanglekelp', cap15: ['peashooter'] },
  // The dry path (north). Each Zomboni comes alone in its wave: with even
  // one zombie beside it (and its Bobsled Teams), level-10 bot teams won
  // under half the time.
  'p2': { name: 'Sun Deck', waves: [['flag', 'cone', 'basic'], ['pole', 'bucket', 'basic']], unlock: 'endurian', cap15: ['sunflower'] },
  'p4': { name: 'Snack Bar', waves: [['footballer', 'pole', 'cone'], ['zomboni']] },
  'p6': { name: 'Ice Rink', waves: [['flag', 'footballer', 'cone'], ['zomboni'], ['pole', 'basic']] },
  'p8': { name: 'Lifeguard Tower', waves: [['footballer', 'flag', 'pole'], ['zomboni'], ['footballer', 'basic']], unlock: 'firepea', cap15: ['chomper'] },
  // The pool path (south).
  'p3': { name: 'Shallow End', water: true, waves: [['basic', 'icecube', 'cone'], ['dolphin', 'cone', 'basic']], cap15: ['walnut'] },
  'p5': { name: 'Diving Board', water: true, waves: [['scuba', 'basic', 'cone'], ['scuba', 'dolphin', 'icecube']] },
  'p7': { name: 'Deep End', water: true, waves: [['octo', 'scuba', 'pole'], ['dolphin', 'octo', 'icecube']], cap15: ['potatomine'] },
  'p9': { name: 'Pool Drain', water: true, waves: [['octo', 'scuba', 'dolphin'], ['icecube', 'icecube', 'scuba'], ['octo', 'dolphin', 'scuba']], unlock: 'icepea' },
  'pB': { name: 'Shark Scuba', boss: true, water: true, waves: [['scuba', 'dolphin'], ['sharkscuba', 'scuba']],
          needs: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9'] },
  'pR': { name: 'Rogue Cattail', optional: true, rogue: true, water: true, waves: [['dolphin', 'roguecat', 'dolphin']], unlock: 'cattail' },
  'pS': { name: 'High Noon', optional: true, secret: true, waves: [['footballer', 'pole', 'flag'], ['footballer', 'footballer', 'pole', 'flag']], unlock: 'acorn' },
  // Epic quests (the owner's): each one raises its plant's cap to 15.
  'pQ': { name: 'Twin Footballs', optional: true, epic: true, forPlant: 'bonkchoy', waves: [['football', 'football']], cap15: ['bonkchoy'] },
  'pU': { name: 'SWARM SWARM', optional: true, epic: true, forPlant: 'puffshroom', hail: true, swarm: true, waves: [['newspaper', 'roguepeco', 'newspaper']], cap15: ['puffshroom'] },
  'pV': { name: 'Twin Shark Scubas', optional: true, epic: true, forPlant: 'cattail', water: true, waves: [['sharkscuba', 'sharkscuba']], cap15: ['cattail'] },
  'pW': { name: 'Twin Disco', optional: true, epic: true, forPlant: 'peconalith', night: true, waves: [['disco', 'disco']], cap15: ['peconalith'] },
});

// Quick draw (Dual Pistol Acorn's secret): win in fewer rounds than `par`.
// Each par is about 90% of the rounds level-10 bot teams took on average
// to win (owner: "a little faster than average"), measured 2026-12-21.
const POOL_PARS = { p1: 13, p2: 13, p3: 14, p4: 13, p5: 14, p6: 18, p7: 14, p8: 21, p9: 24, pB: 16, pR: 13 };
Object.keys(POOL_PARS).forEach(k => { BATTLES[k].par = POOL_PARS[k]; });

// Every Pool battle gives POOL_XP_MULT (1.5x) the XP (owner, 2026-12-21).
Object.keys(BATTLES).filter(k => k[0] === 'p').forEach(k => { BATTLES[k].xpMult = POOL_XP_MULT; });

// The plant (if any) whose level cap a battle raises to 15, looked up the
// other way round: { peashooter: 'p1', ... }.
const CAP15_STAGE = {};
Object.keys(BATTLES).forEach(k => (BATTLES[k].cap15 || []).forEach(id => { CAP15_STAGE[id] = k; }));

// The epic quests, in the order their screen lists them.
const EPIC_QUESTS = Object.keys(BATTLES).filter(k => BATTLES[k].epic);

// The world a battle key belongs to ('n3' -> 'night', 'p1' -> 'pool').
const worldOfKey = key => WORLD_ORDER.find(w => WORLDS[w].prefix && key.startsWith(WORLDS[w].prefix)) || 'lawn';

// Dual Pistol Acorn's secret stage shows up after this many quick wins.
const secretPoolOpen = () => Object.keys(progress.fastWins || {}).filter(k => BATTLES[k] && BATTLES[k].par).length >= ACORN_FAST_WINS;

// ---- The worlds ----------------------------------------------------------------
// Each world has its map, signs, the prefix its battle keys use, and the
// battle that opens it (beating the previous world's boss). The level cap
// of each world is in WORLD_CAPS (config.js).
// `next` / `back`: the worlds the gate G and the road back L lead to.
const WORLDS = {
  lawn:  { name: 'THE LAWN', map: LAWN_MAP, signs: SIGNS, prefix: '', opensAfter: null, next: 'night' },
  night: { name: 'THE NIGHT YARD', map: NIGHT_MAP, signs: NIGHT_SIGNS, prefix: 'n', opensAfter: 'B', night: true, back: 'lawn', next: 'pool' },
  pool:  { name: 'THE POOL', map: POOL_MAP, signs: POOL_SIGNS, prefix: 'p', opensAfter: 'nB', back: 'night' },
};
const WORLD_ORDER = ['lawn', 'night', 'pool'];
const worldOpen = w => !WORLDS[w].opensAfter || !!progress.beaten[WORLDS[w].opensAfter];

// What the Pool's far gate says.
const GATE_TEXT = 'The Pool is calm... for now. The next area is coming in a future update!';
