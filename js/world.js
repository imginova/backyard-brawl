/* =====================================================================
   world.js: the maps (the Lawn and the Night Yard), their battles and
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

// ---- The worlds ----------------------------------------------------------------
// Each world has its map, signs, the prefix its battle keys use, and the
// battle that opens it (beating the previous world's boss). The level cap
// of each world is in WORLD_CAPS (config.js).
const WORLDS = {
  lawn:  { name: 'THE LAWN', map: LAWN_MAP, signs: SIGNS, prefix: '', opensAfter: null },
  night: { name: 'THE NIGHT YARD', map: NIGHT_MAP, signs: NIGHT_SIGNS, prefix: 'n', opensAfter: 'B', night: true },
};
const WORLD_ORDER = ['lawn', 'night'];
const worldOpen = w => !WORLDS[w].opensAfter || !!progress.beaten[WORLDS[w].opensAfter];

// What the Night Yard's far gate says.
const GATE_TEXT = 'The Night Yard is quiet... for now. The next area is coming in a future update!';
