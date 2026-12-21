/* =====================================================================
   data.js: every plant, zombie, move and status effect.

   This is the owner's design sheet turned into code. To change what a
   move does, find it in MOVES below. To change a plant's stats or
   which level a move is learned at, find it in PLANTS.

   Words used a lot:
     power    how strong a move is. Damage = power x attack / 5.
     type     blunt, sharp, fire, explosion, electric, poison, spore,
              luminous or ice. Some abilities care about it (Wal-nut's
              Tough, Squash's Heavy, Torchwood's Flame on). `type2` is a
              second type a move also counts as (Sun flick is spore AND
              luminous). Spore and luminous don't do anything special yet.
     contact  the attacker touches the target. Mines and Static field
              only go off on contact.
     pierce   goes straight through armor.
     chain N  also hits N more enemies (picked at random) at full power.
     cd       cooldown: how many of the plant's own turns it must wait
              before using that move again.
     debuff   a bad status: Weak, Brittle, Slowed, Poison, Burn, Spiked,
              Stunned, Provoked.
   ===================================================================== */

// ---- Status effects ----------------------------------------------------
// `bad: true` marks a debuff. Peashooter's Bold ignores those, and
// Garlic's moves count them. Each status lasts a number of the affected
// unit's OWN turns (it ticks down at the end of each of its turns).
const STATUS = {
  power:    { name: 'Power',     desc: '50% more damage' },
  rage:     { name: 'Fired up',  desc: 'double damage' },
  taunt:    { name: 'Taunt',     desc: 'zombies must attack it' },
  armed:    { name: 'Mine',      desc: 'the next enemy that touches it takes an explosion' },
  static:   { name: 'Static',    desc: 'enemies that touch any plant get zapped' },
  weak:     { name: 'Weak',      desc: '30% less damage', bad: true },
  brittle:  { name: 'Brittle',   desc: 'takes 50% more damage', bad: true },
  spikes:   { name: 'Spiked',    desc: 'takes a sharp hit at the end of each turn', bad: true },
  slow:     { name: 'Slowed',    desc: 'half speed', bad: true },
  poison:   { name: 'Poison',    desc: 'loses 5% max HP each turn', bad: true },
  burn:     { name: 'Burn',      desc: 'loses 6% max HP each turn', bad: true },
  stun:     { name: 'Stunned',   desc: 'skips its next turn', bad: true },
  provoked: { name: 'Provoked',  desc: 'must attack whoever provoked it', bad: true },
  fast:     { name: 'Fast',      desc: '50% more speed' },
  knuckles: { name: 'Knuckled up', desc: 'contact moves do 50% more damage' },
  kindled:  { name: 'Kindled',   desc: 'attacks that don\'t make contact are fire and do 50% more damage' },
  // World 3 (Dual Pistol Acorn).
  disabled: { name: 'Disabled',  desc: 'its ability does nothing', bad: true },
  bounty:   { name: 'Bounty',    desc: 'taking it down pays 100 sun', bad: true },
  laststand:{ name: 'Come and get me', desc: 'has an extra life until this runs out' },
  // World 3 (Ice pea's and Fire pea's inspirations, and Endurian's Spike armor).
  // Used up by the plant's next hit on an enemy (battle.js, hit()).
  frosty:   { name: 'Frosty',    desc: 'its next hit chills (Slowed for 2 turns)' },
  fiery:    { name: 'Fiery',     desc: 'its next hit burns (2 turns)' },
  spiky:    { name: 'Spike armor', desc: 'Sharp sends back half of each contact hit instead of 1/8' },
};
// Statuses marked `unreleased` (coded but not in the game yet) are left out,
// so moves like Disco baller and Plague never hand them out.
const DEBUFFS = Object.keys(STATUS).filter(k => STATUS[k].bad && !STATUS[k].unreleased);
// Every debuff, unreleased ones too: a Random file with experimental
// features uses this list instead (debuffList in battle.js).
const ALL_DEBUFFS = Object.keys(STATUS).filter(k => STATUS[k].bad);

// ---- Moves -------------------------------------------------------------
// Fields (all optional except name and desc):
//   target   'foe' (one enemy), 'allFoes', 'randomFoes' (`hits` shots at
//            random enemies), 'self', 'ally' (any living plant),
//            'otherAlly' (not itself), 'team' (every plant), 'deadAlly'
//            (a wilted plant) or 'none'.
//   power, hits, type, contact, pierce, chain   (see the top of the file)
//   sun, cd  cost and cooldown. once: true = once per battle.
//   uses     how many times per battle (Holo spore: 3).
//   adjacent also hits the enemy standing next to the target (Giant fume).
//   alt      another version of the same move: right-click the move (in
//            battle or on the Team screen) to switch (Big puff).
//   bust     Block buster's Armor buster multiplier for this move.
//   slam     a "slamming" move: it can hit a diving Scuba Zombie (world 3).
//   homing   always hits, even an enemy that can't be hit right now (a
//            diving Scuba Zombie; Cattail's spikes, world 3).
//   heal     true for healing moves (Solar Blaze can't use them).
//   can(u)   returns a reason the move can't be used right now, or ''.
//   ok(u,t)  is t a good target? (false = greyed out)
//   after(u, t)  extra effect after the damage.
//   use(u, t)    for moves that do something other than plain damage.
// `u` is the unit using the move and `t` the target. The helpers they
// call (hit, heal, addStatus, say, ...) live in battle.js.
const MOVES = {
  // ===== Peashooter =====
  pea_shot:    { name: 'Pea shot', desc: 'A quick pea.', target: 'foe', power: 5, type: 'blunt' },
  focus:       { name: 'Focus', desc: 'Power for 2 turns.', target: 'self', sun: 25, cd: 3,
                 use: u => addStatus(u, 'power', 2) },
  spread_shot: { name: 'Spread shot', desc: 'Hits every enemy.', target: 'allFoes', power: 4, type: 'blunt', sun: 25, cd: 2 },
  quick_shot:  { name: 'Quick shot', desc: 'A stronger pea with no cooldown.', target: 'foe', power: 7, type: 'blunt', sun: 50 },
  pep_talk:    { name: 'Pep talk', desc: 'An ally gets Power for 1 turn and goes right now.', target: 'otherAlly', sun: 50, cd: 2,
                 use: (u, t) => { addStatus(t, 'power', 1); B.queue.unshift(t); say(`${t.name} is pumped up and goes next!`); } },
  // Triple shot got a 2-turn cooldown (not on the sheet) so it isn't
  // simply a better Quick shot: same cost, but 15 damage instead of 7.
  triple_shot: { name: 'Triple shot', desc: '3 shots on one enemy.', target: 'foe', power: 5, hits: 3, type: 'blunt', sun: 50, cd: 2 },
  gatling:     { name: 'Gatling burst', desc: 'Eight shots at random enemies.', target: 'randomFoes', power: 5, hits: 8, type: 'blunt', sun: 100, cd: 4 },

  // ===== Sunflower =====
  petal_toss:  { name: 'Petal toss', desc: 'A flick of petals.', target: 'foe', power: 5, type: 'blunt' },
  make_sun:    { name: 'Make sun', desc: 'Gain 30 sun.', target: 'none', cd: 2,
                 use: () => { addSun(30); say('+30 sun!'); } },
  soothing_ray:{ name: 'Soothing ray', desc: 'Heal one plant 25% of its max HP.', target: 'ally', sun: 25, cd: 2, heal: true,
                 use: (u, t) => heal(t, t.maxHp * 0.25) },
  seed_shot:   { name: 'Seed shot', desc: 'Fifteen weak seeds at random enemies.', target: 'randomFoes', power: 1, hits: 15, type: 'sharp', sun: 25 },
  broad_heal:  { name: 'Broad heal', desc: 'Heal the whole team 15%.', target: 'team', sun: 50, cd: 3, heal: true,
                 use: u => alliesOf(u).forEach(a => heal(a, a.maxHp * 0.15)) },
  // In Solar Blaze form this move turns into Smite (see `blazeMove`).
  revival:     { name: 'Revival blessing', desc: 'Revive every wilted plant at full HP and heal everyone to full. Plants already full get Power for 2 turns. In Solar Blaze form this is Smite instead.',
                 target: 'team', sun: 200, once: true, heal: true, blazeMove: 'smite',
                 use: u => alliesOf(u, true).forEach(a => {
                   if (a.down) revive(a, 1);
                   else if (a.hp < a.maxHp) heal(a, a.maxHp);
                   else addStatus(a, 'power', 2);
                 }) },
  // Smite used to remove one enemy whatever its health (bosses and rogues
  // were immune). Since 2026-12-19 it's a 34-power hit instead (owner), so
  // it works on everyone. Solar Blaze's attack is 18: 34 x 18 / 5 = 122.
  // It's luminous too (owner, world 2 sheet: "give smite this too").
  smite:       { name: 'Smite', desc: 'A huge blast of sunlight at one enemy.', target: 'foe', power: 34, type: 'fire', type2: 'luminous', sun: 200, once: true },
  flame_shift: { name: 'Flame shift', desc: 'Turn into Solar Blaze (40 HP, 18 attack, 15 speed; any other plant: half HP, double attack, 1.5x speed): can\'t heal, but every attack burns for 2 turns. Use it again to shift back.',
                 target: 'none', sun: 50, use: u => flameShift(u) },

  // ===== Wal-nut =====
  roll:        { name: 'Roll', desc: 'Rolls into an enemy.', target: 'foe', power: 5, type: 'blunt', contact: true },
  shell_up:    { name: 'Shell up', desc: 'Gain 30 shield.', target: 'self', sun: 25, cd: 2,
                 use: u => addArmor(u, 30) },
  follow_me:   { name: 'Follow me', desc: 'Taunts every enemy for 2 turns.', target: 'self', sun: 25, cd: 3,
                 use: u => addStatus(u, 'taunt', 2) },
  slam:        { name: 'Slam', desc: 'A heavy body slam.', target: 'foe', power: 8, type: 'blunt', contact: true, slam: true, sun: 25, cd: 2 },
  shell_donate:{ name: 'Shell donate', desc: 'Give another plant 20 armor.', target: 'otherAlly', sun: 25, cd: 2,
                 use: (u, t) => addArmor(t, 20) },
  nut_bowl:    { name: 'Wal-nut bowl', desc: 'Bowls into an enemy and bounces into 2 more.', target: 'foe', power: 10, type: 'blunt', contact: true, chain: 2, sun: 75, cd: 3 },

  // ===== Potato Mine =====
  dig:         { name: 'Dig', desc: 'Pops up and bonks an enemy.', target: 'foe', power: 6, type: 'blunt', contact: true },
  rearm:       { name: 'Re-arm', desc: 'Arm again.', target: 'none', sun: 25,
                 can: u => (u.armed ? 'already armed' : ''),
                 use: u => { u.armed = true; say(`${u.name} is armed again!`); } },
  explode:     { name: 'Explode', desc: 'Disarms with an explosion that hits every enemy and takes 30% of their health.', target: 'allFoes', sun: 50,
                 can: u => (u.armed ? '' : 'not armed'),
                 use: u => {
                   u.armed = false;
                   livingFoes(u).forEach(t => {
                     hit(u, t, 15, { type: 'explosion' });
                     if (!t.down) loseHp(t, Math.round(healthOf(t) * EXPLODE_TAKE), 'from the blast');
                   });
                 } },
  spudow:      { name: 'Spudow', desc: 'An explosion that goes through armor.', target: 'foe', power: 10, type: 'explosion', pierce: true, sun: 75, cd: 2 },
  lend_mine:   { name: 'Lend a mine', desc: 'Another plant is mined for 2 turns: the next enemy that touches it takes a 12-power explosion.', target: 'otherAlly', sun: 50, cd: 3,
                 use: (u, t) => { addStatus(t, 'armed', 2); t.mineBy = u; } },
  minefield:   { name: 'Minefield', desc: 'Every other plant is mined for 1 turn.', target: 'team', sun: 75, cd: 4,
                 use: u => alliesOf(u).filter(a => a !== u).forEach(a => { addStatus(a, 'armed', 1); a.mineBy = u; }) },
  detonate:    { name: 'Detonate', desc: 'Every mine on your team blows up for 10 explosion damage to every enemy.', target: 'allFoes', sun: 100, cd: 4,
                 can: u => (countMines(u) ? '' : 'no mines out'),
                 use: u => detonate(u) },

  // ===== Chomper =====
  // Reworked on 2026-11-24 from the owner's new design (the old armor
  // ripper kit: Crunch, Tear off, Thrash, Snap, Hungry, Gulp armor, Jaws).
  // Its id isn't 'bite' because the zombies already have a Bite.
  chomp_bite:  { name: 'Bite', desc: 'A quick bite.', target: 'foe', power: 6, type: 'sharp', contact: true },
  slobber:     { name: 'Slobber', desc: 'The enemy is Brittle for 2 turns: it takes 50% more damage.', target: 'foe', sun: 25, cd: 2,
                 use: (u, t) => addStatus(t, 'brittle', 2) },
  // Goes straight through armor, and works on bosses and rogues too
  // (owner's choice). It still counts as a hit for Taste test.
  acid_spit:   { name: 'Acid spit', desc: 'Melts away half of the enemy\'s remaining HP, straight through armor.', target: 'foe', sun: 50, cd: 2,
                 use: (u, t) => { loseHp(t, Math.max(1, Math.floor(healthOf(t) / 2)), 'to acid'); tasted(u, t); } },
  double_bite: { name: 'Double bite', desc: 'Two bites. The second one already gets Taste test from the first.', target: 'foe', power: 6, hits: 2, type: 'sharp', contact: true, sun: 50, cd: 3 },
  // The spikes hit at the end of each of the ENEMY's next 3 turns
  // (endTurn in battle.js). They don't count for Taste test.
  spike_weed:  { name: 'Spike weed', desc: 'The enemy is Spiked for 3 turns: a 4-power sharp hit at the end of each of its turns. Doesn\'t count for Taste test.', target: 'foe', sun: 50, cd: 2,
                 use: (u, t) => { if (addStatus(t, 'spikes', 3)) t.spikedBy = u; } },
  sharpen:     { name: 'Sharpen', desc: 'Fired up (double damage) for 1 turn.', target: 'self', sun: 75, cd: 3,
                 use: u => addStatus(u, 'rage', 1) },

  // ===== Squash =====
  plop:        { name: 'Plop', desc: 'Plops onto an enemy.', target: 'foe', power: 6, type: 'blunt', contact: true },
  glare:       { name: 'Hmm?', desc: 'Glares at one enemy: it must attack Squash for 2 turns. Squash gains 20 shield.', target: 'foe', sun: 25, cd: 2,
                 use: (u, t) => { if (addStatus(t, 'provoked', 2)) t.provokedBy = u; addArmor(u, 20); } },
  leap:        { name: 'Leap', desc: 'Jumps up (can\'t be targeted) and lands next turn on the enemy for 18 power.', target: 'foe', sun: 50, cd: 3,
                 use: (u, t) => { u.airborne = true; u.leapAt = t; say(`${u.name} leaps into the air!`); } },
  ground_pound:{ name: 'Ground pound', desc: 'Pounds every enemy.', target: 'allFoes', power: 6, type: 'blunt', contact: true, slam: true, sun: 50, cd: 2 },
  flatten:     { name: 'Flatten', desc: 'The enemy is Weak for 2 turns.', target: 'foe', power: 12, type: 'blunt', contact: true, slam: true, sun: 50, cd: 3,
                 after: (u, t) => addStatus(t, 'weak', 2) },
  aftershock:  { name: 'Aftershock', desc: '5 power to every enemy now, and again at the start of Squash\'s next turn.', target: 'allFoes', power: 5, type: 'blunt', sun: 75, cd: 3,
                 after: u => { u.aftershock = true; } },
  mega_squash: { name: 'Mega squash', desc: 'A massive squash. Squash skips its next turn.', target: 'foe', power: 30, type: 'blunt', contact: true, sun: 100, cd: 4,
                 after: u => { u.skipNext = true; } },

  // ===== Lightning Reed =====
  zap:         { name: 'Zap', desc: 'A small zap.', target: 'foe', power: 4, type: 'electric' },
  charge_up:   { name: 'Charge up', desc: 'Lightning Reed\'s next attack chains 2 more times.', target: 'self', sun: 25, cd: 2,
                 use: u => { u.charged = true; say(`${u.name} crackles with charge!`); } },
  arc:         { name: 'Arc', desc: 'Lightning that jumps to 2 more enemies.', target: 'foe', power: 6, type: 'electric', chain: 2, sun: 25, cd: 2 },
  thunderbolt: { name: 'Thunderbolt', desc: 'A big bolt.', target: 'foe', power: 10, type: 'electric', sun: 50, cd: 2 },
  // Defibrillator was once per battle, like Revival blessing. It's much
  // weaker (one plant at 30% HP), so on 2026-11-24 the owner gave it a
  // 3-turn cooldown instead: it can be used again later in the battle.
  defib:       { name: 'Defibrillator', desc: 'Brings a wilted plant back at 30% HP.', target: 'deadAlly', sun: 100, cd: 3,
                 use: (u, t) => revive(t, 0.3) },
  static_field:{ name: 'Static field', desc: 'For 3 turns, enemies that touch any plant take 4 electric.', target: 'self', sun: 50, cd: 4,
                 use: u => addStatus(u, 'static', 3) },
  thunderstorm:{ name: 'Thunderstorm', desc: 'Hits every enemy 3 times.', target: 'allFoes', power: 5, hits: 3, type: 'electric', sun: 100, cd: 3 },

  // ===== Bonk Choy =====
  rapid_jab:   { name: 'Rapid jab', desc: 'Four quick jabs.', target: 'foe', power: 2, hits: 4, type: 'blunt', contact: true },
  training:    { name: 'Training', desc: 'Power for 2 turns.', target: 'self', sun: 35, cd: 2,
                 use: u => addStatus(u, 'power', 2) },
  wind_up:     { name: 'Wind-up punch', desc: 'A huge punch.', target: 'foe', power: 20, type: 'blunt', contact: true, sun: 50, cd: 3 },
  come_at_me:  { name: 'Come at me', desc: 'Double damage for 1 turn, but Bonk Choy taunts.', target: 'self', sun: 25, cd: 3,
                 use: u => { addStatus(u, 'rage', 1); addStatus(u, 'taunt', 1); } },
  drag_down:   { name: 'Drag down', desc: 'Drops an enemy\'s health to the same percent as Bonk Choy\'s (bosses and rogues: halfway there).', target: 'foe', sun: 50, cd: 4,
                 use: (u, t) => dragDown(u, t) },
  pierce_punch:{ name: 'Piercing punch', desc: 'Goes through armor.', target: 'foe', power: 10, type: 'blunt', contact: true, pierce: true, sun: 50, cd: 2 },
  beat_up:     { name: 'Full beat up', desc: 'Punches every enemy.', target: 'allFoes', power: 15, type: 'blunt', contact: true, sun: 100, cd: 3 },

  // ===== Garlic =====
  breath:      { name: 'Garlic breath', desc: 'Poison for 2 turns.', target: 'foe', power: 3, type: 'poison',
                 after: (u, t) => addStatus(t, 'poison', 2) },
  stink_cloud: { name: 'Stink cloud', desc: 'Every enemy is Weak for 2 turns.', target: 'allFoes', sun: 25, cd: 3,
                 use: u => livingFoes(u).forEach(t => addStatus(t, 'weak', 2)) },
  clove_wall:  { name: 'Clove wall', desc: 'Gain 30 shield and taunt for 1 turn.', target: 'self', sun: 25, cd: 3,
                 use: u => { addArmor(u, 30); addStatus(u, 'taunt', 1); } },
  sicken:      { name: 'Sicken', desc: 'A Poisoned enemy is also Slowed for 2 turns.', target: 'foe', sun: 25, cd: 2,
                 ok: (u, t) => !!t.st.poison,
                 use: (u, t) => addStatus(t, 'slow', 2) },
  choke:       { name: 'Choke', desc: 'An enemy with 2 or more debuffs skips its next turn (bosses and rogues are Slowed instead).', target: 'foe', sun: 50, cd: 4,
                 ok: (u, t) => debuffCount(t) >= 2,
                 use: (u, t) => addStatus(t, isBig(t) ? 'slow' : 'stun', isBig(t) ? 2 : 1) },
  fester:      { name: 'Fester', desc: 'Every debuff on one enemy lasts 2 more turns.', target: 'foe', sun: 50, cd: 3,
                 ok: (u, t) => debuffCount(t) > 0,
                 use: (u, t) => { debuffList().forEach(k => { if (t.st[k] && k !== 'stun') t.st[k] += 2; }); say(`${t.name}'s debuffs fester!`); } },
  plague:      { name: 'Plague', desc: 'Copies every debuff on one enemy onto all enemies.', target: 'foe', sun: 100, cd: 4,
                 ok: (u, t) => debuffCount(t) > 0,
                 use: (u, t) => plague(u, t) },

  // ======================================================================
  // World 2 plants (the owner's sheet, 2026-12-19; see notes/world-2-sheet.md).
  // Costs marked "filled in" weren't on the sheet.
  // ======================================================================

  // ===== Puff shroom =====
  // Every puff uses a damaging move, all on the same target (doMove).
  puff:          { name: 'Puff', desc: 'Every puff puffs at the enemy.', target: 'foe', power: 3, type: 'spore' },
  shroom_shield: { name: 'Shroom shield', desc: 'Lend one puff (20% of max HP without Swarm) to another plant: it gets a 10 shield, and the puff hits along with each of its attacks at half power until that shield breaks.', target: 'otherAlly', sun: 50, cd: 3,
                   can: u => canSparePuff(u),
                   use: (u, t) => lendPuff(u, t) },
  // The two versions of Big puff: right-click switches between them.
  big_puff:      { name: 'Big puff', desc: 'A big puff from every puff. Free version (right-click for the 30-sun one).', target: 'foe', power: 6, type: 'spore', cd: 3, alt: 'big_puff_sun' },
  big_puff_sun:  { name: 'Big puff', desc: 'A big puff from every puff. Sun version, no cooldown (right-click for the free one).', target: 'foe', power: 6, type: 'spore', sun: 30, alt: 'big_puff' },
  guard:         { name: 'Guard', desc: 'Every puff but one (without Swarm: all HP above 20% of max) becomes a wall in front of the whole team. The wall takes hits for any plant until it breaks.', target: 'none',
                   can: u => canSparePuff(u),
                   use: u => puffGuard(u) },
  // Filled in: 50 sun and cd 2 (free with no cooldown, it would always beat Puff).
  swarm:         { name: 'Swarm attack', desc: 'Every puff hits every enemy.', target: 'allFoes', power: 5, type: 'spore', sun: 50, cd: 2 },

  // ===== Sun shroom =====
  // Its stage (0, 1, 2 = growth 1, 2, max) sets the numbers; see SUN_STAGES.
  sunny_spores:  { name: 'Sunny spores', desc: 'Make 15 sun (30 at stage 2, 70 at max growth; 30 without Growth).', target: 'none', cd: 2,
                   use: u => { const n = sunStage(u).spores; addSun(n); say(`+${n} sun!`); } },
  sun_flick:     { name: 'Sun flick', desc: 'A flick of glowing spores.', target: 'foe', power: 5, type: 'spore', type2: 'luminous' },
  growing_heal:  { name: 'Growing heal', desc: 'Heal one plant 10% of its max HP (25% at stage 2, 50% at max growth; 25% without Growth).', target: 'ally', sun: 25, heal: true,
                   use: (u, t) => heal(t, t.maxHp * sunStage(u).heal) },
  holo_spore:    { name: 'Holo spore', desc: 'A random plant without one gets an extra life: the next time it wilts, it comes straight back at full HP. 3 uses per battle.', target: 'none', sun: 75, uses: 3,
                   can: u => (alliesOf(u).some(a => !a.lives) ? '' : 'everyone has one'),
                   use: u => holoSpore(u) },
  self_heal:     { name: 'Self heal', desc: 'Back to full HP, plus 20 shield.', target: 'self', sun: 100, heal: true,
                   use: u => { heal(u, u.maxHp); addArmor(u, 20); } },
  // Power for 1 turn as on the sheet; Fast lasts 2 so it reaches the next
  // round (turn order is set at the start of each round).
  shroom_boost:  { name: 'Shroom boost', desc: 'Every mushroom on the team gets Power for 1 turn and Fast (50% more speed) into the next round.', target: 'team', sun: 50, cd: 2,
                   use: u => alliesOf(u).filter(a => a.def.shroom).forEach(a => { addStatus(a, 'power', 1); addStatus(a, 'fast', 2); }) },
  size_sacrifice:{ name: 'Size sacrifice', desc: '10 power at stage 2, 20 at max growth, then it shrinks back to stage 1. Without Growth: 15 power, and it gives up a third of its HP.', target: 'foe', sun: 75, type: 'spore',
                   can: u => (!has(u, 'growth') || u.stage > 0 ? '' : 'too small'),
                   use: (u, t) => sizeSacrifice(u, t) },

  // ===== Fume shroom =====
  // Its ability makes every attack pierce (doMove).
  fume_shot:     { name: 'Fume shot', desc: 'A puff of fumes.', target: 'foe', power: 5, type: 'spore' },
  goop_shot:     { name: 'Goop shot', desc: 'Hits every enemy; they\'re Slowed and Poisoned for 2 turns.', target: 'allFoes', power: 3, type: 'spore', sun: 50, cd: 2,
                   after: u => livingFoes(u).filter(t => !t.grave).forEach(t => { addStatus(t, 'slow', 2); addStatus(t, 'poison', 2); }) },
  punish:        { name: 'Punish shroom', desc: 'Hits an enemy that has a boost (a good status like Power).', target: 'foe', power: 10, type: 'spore', sun: 50, cd: 2,
                   ok: (u, t) => buffCount(t) > 0 },
  partial_heal:  { name: 'Self partial heal', desc: 'Heal 50% of max HP, plus 20 shield.', target: 'self', sun: 75, heal: true,
                   use: u => { heal(u, u.maxHp * 0.5); addArmor(u, 20); } },
  giant_fume:    { name: 'Giant fume', desc: 'Hits the enemy and the one next to it.', target: 'foe', power: 10, type: 'spore', adjacent: 1, sun: 75, cd: 3 },

  // ===== Block buster =====
  // Bash and Vine tangle are the owner's; the rest were designed by Claude
  // on the owner's request (2026-12-19), with "a move that boosts contact
  // moves" (Knuckle up).
  bash:          { name: 'Bash', desc: 'A hard bash.', target: 'foe', power: 5, type: 'sharp', contact: true, slam: true },
  vine_tangle:   { name: 'Vine tangle', desc: 'The enemy is Slowed for 2 turns.', target: 'foe', power: 4, type: 'blunt', sun: 25,
                   after: (u, t) => addStatus(t, 'slow', 2) },
  knuckle_up:    { name: 'Knuckle up', desc: 'For 2 turns, every plant\'s contact moves do 50% more damage.', target: 'team', sun: 50, cd: 3,
                   use: u => alliesOf(u).forEach(a => addStatus(a, 'knuckles', 2)) },
  shatter:       { name: 'Shatter', desc: 'If this breaks the enemy\'s armor, the enemy is Brittle for 2 turns.', target: 'foe', power: 8, type: 'sharp', contact: true, sun: 50, cd: 2,
                   use: (u, t) => shatter(u, t) },
  pry_off:       { name: 'Pry off', desc: 'Pulls up to 40 armor off an enemy (no hit). Block buster gains half of it as shield.', target: 'foe', sun: 50, cd: 3,
                   ok: (u, t) => t.armor > 0,
                   use: (u, t) => pryOff(u, t) },
  battering_ram: { name: 'Battering ram', desc: 'Rams an enemy and one more.', target: 'foe', power: 12, type: 'blunt', contact: true, chain: 1, sun: 75, cd: 3 },
  demolish:      { name: 'Demolish', desc: 'Does double damage to armor instead of 1.5x.', target: 'foe', power: 20, type: 'sharp', contact: true, bust: 2, sun: 100, cd: 4 },

  // ===== Peconalith =====
  // Its id isn't 'slam' because Wal-nut already has a Slam.
  stone_slam:    { name: 'Slam', desc: 'A heavy stone slam.', target: 'foe', power: 6, type: 'blunt', contact: true, slam: true },
  monolithic:    { name: 'Monolithic inspiration', desc: 'Everyone on its side gets Power for 2 turns.', target: 'team', sun: 100, cd: 4,
                   use: u => alliesOf(u).forEach(a => addStatus(a, 'power', 2)) },
  double_slam:   { name: 'Double slam', desc: 'Two slams.', target: 'foe', power: 7, hits: 2, type: 'blunt', contact: true, slam: true, sun: 50, cd: 2 },
  big_shell:     { name: 'Big shell protection', desc: 'Give a plant 60 shield.', target: 'ally', sun: 75, cd: 5,
                   use: (u, t) => addArmor(t, 60) },

  // ===== Torchwood =====
  // Designed by Claude on the owner's request (2026-12-19); its ability
  // (Flame on) is the owner's.
  torch_swipe:   { name: 'Torch swipe', desc: 'A swipe of burning wood.', target: 'foe', power: 5, type: 'fire', contact: true },
  stoke:         { name: 'Stoke', desc: 'Another plant gets Power for 2 turns.', target: 'otherAlly', sun: 25, cd: 2,
                   use: (u, t) => addStatus(t, 'power', 2) },
  fire_wall:     { name: 'Fire wall', desc: 'Every enemy is Burned for 2 turns.', target: 'allFoes', sun: 50, cd: 3,
                   use: u => livingFoes(u).filter(t => !t.grave).forEach(t => addStatus(t, 'burn', 2)) },
  flare:         { name: 'Flare', desc: 'A fireball; the enemy is Burned for 2 turns.', target: 'foe', power: 8, type: 'fire', sun: 50, cd: 2,
                   after: (u, t) => addStatus(t, 'burn', 2) },
  kindle:        { name: 'Kindle', desc: 'For 1 turn, Flame on works for the whole team: every plant\'s attacks that don\'t make contact are fire and do 50% more.', target: 'team', sun: 50, cd: 3,
                   use: u => alliesOf(u).forEach(a => addStatus(a, 'kindled', 1)) },
  smoke_screen:  { name: 'Smoke screen', desc: 'Every enemy is Weak for 2 turns.', target: 'allFoes', sun: 50, cd: 3,
                   use: u => livingFoes(u).filter(t => !t.grave).forEach(t => addStatus(t, 'weak', 2)) },
  inferno:       { name: 'Inferno', desc: 'Fire on every enemy.', target: 'allFoes', power: 12, type: 'fire', sun: 100, cd: 4 },

  // ======================================================================
  // World 3 (the owner's designs, 2026-12-21). Coded but NOT in the game
  // yet: no released plant learns these, so they never show up.
  // ======================================================================

  // ===== Dual Pistol Acorn =====
  // High noon makes its single-target shots go to the locked enemy.
  dual_shot:     { name: 'Dual shot', desc: 'Two shots.', target: 'foe', power: 4, hits: 2, type: 'blunt' },
  // `free`: using it doesn't end the turn (it can't be used twice in one turn).
  reload:        { name: 'Reload', desc: 'Doesn\'t use up the turn: High noon locks onto a new random enemy. Once per turn.', target: 'none', sun: 25, free: true,
                   use: u => lockOn(u) },
  big_shot:      { name: 'Big shot', desc: 'One big shot.', target: 'foe', power: 16, type: 'blunt', sun: 50, cd: 2 },
  crippling_shot:{ name: 'Crippling shot', desc: 'The enemy\'s ability is Disabled for 2 turns.', target: 'foe', power: 6, type: 'blunt', sun: 50, cd: 1,
                   after: (u, t) => addStatus(t, 'disabled', 2) },
  bounty:        { name: 'Bounty', desc: 'Puts a 2-turn bounty on an enemy: take it down before the bounty runs out and you get 100 sun.', target: 'foe', cd: 4,
                   use: (u, t) => addStatus(t, 'bounty', 2) },
  // Cost filled in by the owner: 50 sun, cd 2.
  bullet_rain:   { name: 'Bullet rain', desc: 'Shoots every enemy.', target: 'allFoes', power: 5, type: 'blunt', sun: 50, cd: 2 },
  come_and_get_me: { name: 'Come and get me', desc: 'An extra life for 1 turn, and it taunts.', target: 'self', sun: 100, cd: 2,
                   use: u => comeAndGetMe(u) },

  // ===== Ice pea (owner's sheet) =====
  // "Chilled" is the Slowed status (half speed). Cold moves are type 'ice':
  // they chill the water and Torchwood doesn't turn them to fire.
  ice_pea_shot:  { name: 'Ice pea shot', desc: 'A cold pea.', target: 'foe', power: 5, type: 'ice' },
  ice_ball:      { name: 'Ice ball', desc: 'A ball of ice; the enemy is chilled (Slowed) for 2 turns.', target: 'foe', power: 8, type: 'ice', sun: 35, cd: 2,
                   after: (u, t) => addStatus(t, 'slow', 2) },
  ice_wall:      { name: 'Ice wall', desc: 'Every enemy is chilled (Slowed) for 2 turns.', target: 'allFoes', sun: 25, cd: 2,
                   use: u => livingFoes(u).filter(t => !t.grave).forEach(t => addStatus(t, 'slow', 2)) },
  chilling_inspiration: { name: 'Chilling inspiration', desc: 'A plant gets Power for 2 turns, and its next hit chills (Slowed for 2 turns).', target: 'ally', sun: 50, cd: 2,
                   use: (u, t) => { addStatus(t, 'power', 2); addStatus(t, 'frosty', INSPIRE_TURNS); } },
  cold_barrage:  { name: 'Cold barrage', desc: 'Cold on every enemy. 15% chance each one is Brittle for 2 turns.', target: 'allFoes', power: 5, type: 'ice', sun: 75, cd: 3,
                   after: u => livingFoes(u).filter(t => !t.grave).forEach(t => { if (chance(BARRAGE_BRITTLE)) addStatus(t, 'brittle', 2); }) },
  snowball_fury: { name: 'Snowball fury', desc: 'Snowballs at every enemy; each one is chilled (Slowed) for 3 turns.', target: 'allFoes', power: 12, type: 'ice', sun: 100, cd: 3,
                   after: u => livingFoes(u).filter(t => !t.grave).forEach(t => addStatus(t, 'slow', 3)) },

  // ===== Fire pea (owner's sheet) =====
  // Its 2nd and 3rd moves are Torchwood's Fire wall and Flare.
  fire_pea_shot: { name: 'Fire pea shot', desc: 'A burning pea.', target: 'foe', power: 5, type: 'fire' },
  flaming_inspiration: { name: 'Flaming inspiration', desc: 'A plant gets Power for 2 turns, and its next hit burns (2 turns).', target: 'ally', sun: 50, cd: 2,
                   use: (u, t) => { addStatus(t, 'power', 2); addStatus(t, 'fiery', INSPIRE_TURNS); } },
  fire_barrage:  { name: 'Fire barrage', desc: 'Fire on every enemy.', target: 'allFoes', power: 7, type: 'fire', sun: 75, cd: 3 },
  flame_thrower: { name: 'Flame thrower', desc: 'Flames at every enemy; each one is Burned for 3 turns.', target: 'allFoes', power: 12, type: 'fire', sun: 100, cd: 3,
                   after: u => livingFoes(u).filter(t => !t.grave).forEach(t => addStatus(t, 'burn', 3)) },

  // ===== Tangle kelp (stats are the owner's; every move designed by Claude) =====
  kelp_lash:     { name: 'Kelp lash', desc: 'A wet slap of kelp.', target: 'foe', power: 5, type: 'blunt', contact: true },
  ensnare:       { name: 'Ensnare', desc: 'Wraps an enemy up: it\'s Slowed for 2 turns.', target: 'foe', power: 4, type: 'blunt', contact: true, sun: 25, cd: 2,
                   after: (u, t) => addStatus(t, 'slow', 2) },
  snare:         { name: 'Snare', desc: 'Ties an enemy down: it skips its next turn (bosses and rogues are Slowed for 2 turns instead).', target: 'foe', sun: 50, cd: 3,
                   use: (u, t) => addStatus(t, isBig(t) ? 'slow' : 'stun', isBig(t) ? 2 : 1) },
  seaweed_whip:  { name: 'Seaweed whip', desc: 'Whips an enemy and one more.', target: 'foe', power: 6, type: 'blunt', contact: true, chain: 1, sun: 50, cd: 2 },
  riptide:       { name: 'Riptide', desc: 'A wave over every enemy. The ones standing in water are also Slowed for 2 turns.', target: 'allFoes', power: 6, type: 'blunt', sun: 75, cd: 3,
                   after: u => livingFoes(u).filter(t => inWaterOf(t)).forEach(t => addStatus(t, 'slow', 2)) },
  constrict:     { name: 'Constrict', desc: 'Squeezes an enemy 3 times; it\'s Weak for 2 turns.', target: 'foe', power: 4, hits: 3, type: 'blunt', contact: true, sun: 75, cd: 3,
                   after: (u, t) => addStatus(t, 'weak', 2) },
  kelp_drag:     { name: 'Drag under', desc: 'Grabs an enemy. If a regular zombie is left at 30% HP or less, it\'s dragged under and taken down.', target: 'foe', power: 12, type: 'blunt', contact: true, sun: 100, cd: 4,
                   after: (u, t) => dragUnder(u, t) },

  // ===== Endurian (stats and Sharp are the owner's; moves by Claude) =====
  thorn_jab:     { name: 'Thorn jab', desc: 'A jab with a spike.', target: 'foe', power: 5, type: 'sharp', contact: true },
  bristle:       { name: 'Bristle', desc: 'Puffs up its spikes: zombies must attack it for 2 turns.', target: 'self', sun: 25, cd: 3,
                   use: u => addStatus(u, 'taunt', 2) },
  spiny_shell:   { name: 'Spiny shell', desc: 'Gains 30 shield.', target: 'self', sun: 50, cd: 3,
                   use: u => addArmor(u, 30) },
  pungent:       { name: 'Pungent', desc: 'Its smell makes every enemy Weak for 2 turns.', target: 'allFoes', sun: 50, cd: 3,
                   use: u => livingFoes(u).filter(t => !t.grave).forEach(t => addStatus(t, 'weak', 2)) },
  thorn_burst:   { name: 'Thorn burst', desc: 'Shoots spikes at every enemy.', target: 'allFoes', power: 6, type: 'sharp', sun: 75, cd: 3 },
  spike_armor:   { name: 'Spike armor', desc: 'For 2 turns it taunts, and Sharp sends back half of each contact hit instead of 1/8.', target: 'self', sun: 75, cd: 4,
                   use: u => { addStatus(u, 'spiky', 2); addStatus(u, 'taunt', 2); } },
  durian_drop:   { name: 'Durian drop', desc: 'A huge spiky drop; the enemy is Spiked for 3 turns.', target: 'foe', power: 16, type: 'sharp', sun: 100, cd: 4,
                   after: (u, t) => { if (addStatus(t, 'spikes', 3)) t.spikedBy = u; } },

  // ===== Cattail (owner's: Bite, Homing spike, Zap tail and Cat tail
  // missile's name; Claude: Spike volley, Nine lives, Spike storm and the
  // missile's numbers). Homing moves always hit.
  cat_bite:      { name: 'Bite', desc: 'A quick bite.', target: 'foe', power: 5, type: 'sharp', contact: true },
  homing_spike:  { name: 'Homing spike', desc: 'A spike that always hits. 15% chance of a free Zap tail and 5% of a free Cat tail missile too.', target: 'foe', power: 7, type: 'sharp', homing: true, sun: 25, cd: 2,
                   after: (u, t) => homingBonus(u, t) },
  zap_tail:      { name: 'Zap tail', desc: 'An electric spike (electric and sharp). 10% chance to stun.', target: 'foe', power: 7, type: 'electric', type2: 'sharp', sun: 50,
                   after: (u, t) => zapStun(t) },
  spike_volley:  { name: 'Spike volley', desc: '3 homing spikes at random enemies.', target: 'randomFoes', power: 4, hits: 3, type: 'sharp', homing: true, sun: 50, cd: 2 },
  cattail_missile: { name: 'Cat tail missile', desc: 'A homing missile that explodes.', target: 'foe', power: 14, type: 'explosion', homing: true, sun: 75, cd: 3 },
  nine_lives:    { name: 'Nine lives', desc: 'Once per battle: an extra life (the next time it wilts, it gets right back up at full HP).', target: 'self', sun: 100, once: true,
                   use: u => { u.lives++; say(`${u.name} has a life to spare!`); } },
  spike_storm:   { name: 'Spike storm', desc: '2 homing spikes at every enemy.', target: 'allFoes', power: 6, hits: 2, type: 'sharp', homing: true, sun: 100, cd: 4 },

  // ===== Level 13 moves (owner's sheet; world 3 raises the cap to 15) =====
  // Learned at 13 (`learn13` on the plant), so nobody can get them yet.
  delay:         { name: 'Delay', desc: 'Every zombie still waiting to act this round goes after all the plants.', target: 'none', sun: 50, cd: 2,
                   use: u => delayZombies(u) },
  double_shell:  { name: 'Double shell donate', desc: 'Pick 2 other plants: each gets 30 shield.', target: 'twoAllies', sun: 75, cd: 4,
                   use: (u, t) => [B.first, t].filter(Boolean).forEach(x => addArmor(x, 30)) },
  big_bang:      { name: 'Big bang', desc: 'A huge blast at every enemy, straight through armor.', target: 'allFoes', power: 18, type: 'explosion', pierce: true, sun: 125, cd: 4 },
  // Big bash counts as a Slam move (its name has "bash"). Blunt contact,
  // like Peconalith's other slams.
  big_bash:      { name: 'Big bash', desc: 'Bashes every enemy.', target: 'allFoes', power: 10, type: 'blunt', contact: true, slam: true, sun: 75, cd: 2 },
  // Needle barrage works like Seed shot (owner): needles at random enemies.
  needle_barrage:{ name: 'Needle barrage', desc: 'Thirty needles at random enemies.', target: 'randomFoes', power: 1, hits: 30, type: 'sharp', sun: 75 },

  // ===== Zombie moves =====
  // Zombies never pay sun. The `sun` on some of these is only for a plant
  // that gets one in Random mode (owner, 2026-12-20: zombie moves are in
  // the random move pool); Claude priced them like similar plant moves.
  // Bite is sharp (teeth). It was blunt at first so Wal-nut's Tough would
  // work on it; the owner made it sharp again on 2026-11-24, so Tough no
  // longer softens zombie bites.
  bite:        { name: 'Bite', desc: 'Chomp.', target: 'foe', power: 5, type: 'sharp', contact: true },
  bound:       { name: 'Bound', desc: 'Vaults onto an enemy.', target: 'foe', power: 8, type: 'blunt', contact: true, sun: 25, cd: 2 },
  tackle:      { name: 'Tackle', desc: 'A full-speed tackle.', target: 'foe', power: 8, type: 'blunt', contact: true, sun: 25 },
  ball_toss:   { name: 'Ball toss', desc: 'Throws a ball that bounces to a second enemy.', target: 'foe', power: 5, type: 'blunt', chain: 1, sun: 25 },
  // The rogue's punch is 15 power on the sheet (the plant's is 20).
  r_wind_up:   { name: 'Wind-up punch', desc: 'A huge punch.', target: 'foe', power: 15, type: 'blunt', contact: true, sun: 50, cd: 3 },
  // World 2 zombies (the owner's sheet).
  np_bite:     { name: 'Bite', desc: 'Chomp.', target: 'foe', power: 6, type: 'sharp', contact: true },
  // Bone toss and Disco baller can debuff (owner, 2026-12-20).
  bone_toss:   { name: 'Bone toss', desc: 'Throws a bone. 25% chance the target is Brittle for 2 turns.', target: 'foe', power: 7, type: 'blunt',
                 after: (u, t) => { if (!t.down && chance(BONE_BRITTLE_CHANCE)) addStatus(t, 'brittle', ZOMBIE_DEBUFF_TURNS); } },
  cheer:       { name: 'Cheer', desc: 'An ally gets Power for 2 turns.', target: 'otherAlly', sun: 25, cd: 2,
                 use: (u, t) => addStatus(t, 'power', 2) },
  disco_baller:{ name: 'Disco baller', desc: 'Dazzles every enemy. Each one it hits has a 15% chance of getting each bad status (Weak, Brittle, Spiked, Slowed, Poison, Burn, Stunned, Provoked, Disabled, Bounty) for 2 turns.', target: 'allFoes', power: 6, type: 'luminous', sun: 50, cd: 2,
                 after: u => livingFoes(u).filter(t => !t.grave).forEach(t => discoDazzle(u, t)) },
  dazzle_dash: { name: 'Dazzle dash', desc: 'Dashes through an enemy and 2 more.', target: 'foe', power: 7, type: 'blunt', contact: true, chain: 2, sun: 50 },
  // Zomboni (world 3, not in the game yet). Icy bash's sun is only for Random mode.
  ram:         { name: 'Ram', desc: 'Rams an enemy.', target: 'foe', power: 6, type: 'blunt', contact: true },
  icy_bash:    { name: 'Icy bash', desc: `A bash that lays down an icy floor for ${ICE_ROUNDS} rounds if there isn't one (a Zombie Bobsled Team may come while it lasts).`, target: 'foe', power: 8, type: 'blunt', contact: true, slam: true, sun: 50, cd: 2,
                 after: () => makeIce() },
  // World 3 water zombies (owner's sheet; Bubble shot's numbers are Claude's).
  bubble_shot: { name: 'Bubble shot', desc: 'Shoots a stream of bubbles. 20% chance the target is Slowed for 2 turns.', target: 'foe', power: 6, type: 'blunt', sun: 25, cd: 2,
                 after: (u, t) => { if (!t.down && chance(BUBBLE_SLOW)) addStatus(t, 'slow', 2); } },
  dolphin_bite:{ name: 'Double bite', desc: 'Two quick bites.', target: 'foe', power: 5, hits: 2, type: 'sharp', contact: true, sun: 25 },
  dolphin_boomerang: { name: 'Dolphin boomerang', desc: 'Throws a dolphin that bounces to a second enemy.', target: 'foe', power: 6, type: 'blunt', chain: 1, sun: 25 },
  tangle:      { name: 'Tangle', desc: 'Tentacles grab an enemy. 25% chance it\'s Slowed for 2 turns.', target: 'foe', power: 5, type: 'blunt', contact: true,
                 after: (u, t) => { if (!t.down && chance(TANGLE_SLOW)) addStatus(t, 'slow', 2); } },
  // Shark scuba (owner's sheet). Shark circle's cooldown and sun are
  // Claude's (the sheet has none); Shark dash is Dazzle dash reskinned.
  shark_circle:{ name: 'Shark circle', desc: `Circles an enemy standing in the water: if it's still in the water when this shark's next turn starts, it takes a ${SHARK_CIRCLE_POWER}-power bite.`, target: 'foe', sun: 50, cd: 2,
                 ok: (u, t) => inWaterOf(t),
                 use: (u, t) => { u.circling = t; say(`${u.name} circles ${t.name}... get out of the water!`); } },
  shark_dash:  { name: 'Shark dash', desc: 'Dashes through an enemy and 2 more.', target: 'foe', power: 7, type: 'blunt', contact: true, chain: 2, sun: 50 },
};

// ---- Plants ------------------------------------------------------------
// hp / atk / spd are the owner's numbers. `learn` lists [level, move id]:
// a plant knows every move whose level it has reached. `color` is the
// CSS class its drawing and name use (see style.css).
const PLANTS = {
  peashooter: {
    name: 'Peashooter', color: 'c-pea', hp: 70, atk: 12, spd: 10,
    passive: { name: 'Bold', desc: 'Can\'t be debuffed.', bold: true },
    learn: [[1, 'pea_shot'], [1, 'focus'], [1, 'spread_shot'], [3, 'quick_shot'], [6, 'pep_talk'], [8, 'triple_shot'], [10, 'gatling']],
    // World 3 (owner's sheet): its cap goes to 15 at stage 3-1. `learn13` is
    // its level 13 move (added to `learn` below PLANTS) and `passive15` its
    // second ability from level 15.
    learn13: [[13, 'delay']],
    passive15: { name: 'Pea barrage chance', desc: '10% chance each turn that its attack also fires 4 peas at the target.', peaBarrage: true },
  },
  sunflower: {
    name: 'Sunflower', color: 'c-sun', hp: 75, atk: 6, spd: 8,
    passive: { name: 'Sunny', desc: '+25 sun on each of its turns.', sunny: true },
    // Flame shift turns it into this form (Solar Blaze).
    blaze: { name: 'Solar Blaze', color: 'c-blaze', hp: 40, atk: 18, spd: 15,
             passive: { name: 'Blaze', desc: 'Can\'t heal, but every attack burns for 2 turns.', blaze: true } },
    learn: [[1, 'petal_toss'], [1, 'make_sun'], [1, 'soothing_ray'], [3, 'seed_shot'], [6, 'broad_heal'], [8, 'revival'], [10, 'flame_shift']],
    // World 3 (3-2, the first stage on the dry path).
    learn13: [[13, 'flare']],
    passive15: { name: 'Vamp', desc: 'Heals 25% of the damage it deals, even as Solar Blaze.', vamp: true },
  },
  walnut: {
    name: 'Wal-nut', color: 'c-nut', hp: 160, atk: 7, spd: 4,
    passive: { name: 'Tough', desc: 'Takes 3/4 damage from everything that isn\'t sharp, fire or explosion.', tough: true },
    // No level 8 move: that's on purpose (owner).
    learn: [[1, 'roll'], [1, 'shell_up'], [1, 'follow_me'], [3, 'slam'], [6, 'shell_donate'], [10, 'nut_bowl']],
    // World 3 (3-3).
    learn13: [[13, 'double_shell']],
    passive15: { name: 'Big shell', desc: 'Every battle starts with a 50 HP wall that takes hits for any plant (like Guard).', bigShell: true },
  },
  potatomine: {
    name: 'Potato Mine', color: 'c-spud', hp: 40, atk: 13, spd: 16,
    passive: { name: 'Armed', desc: 'Armed at the start of each wave. The first enemy to hit it takes a 15-power explosion.', mine: true },
    learn: [[1, 'dig'], [1, 'rearm'], [1, 'explode'], [3, 'spudow'], [6, 'lend_mine'], [8, 'minefield'], [10, 'detonate']],
    // World 3 (3-7).
    learn13: [[13, 'big_bang']],
    passive15: { name: 'Out with a bang', desc: 'When it wilts, whoever took it out takes an 8-power explosion.', outWithABang: true },
  },
  chomper: {
    name: 'Chomper', color: 'c-chomp', hp: 70, atk: 16, spd: 7,
    // No level 8 move in the new design (like Wal-nut).
    passive: { name: 'Taste test', desc: 'Each of Chomper\'s hits on an enemy makes its next ones on that enemy 25% stronger, for the whole battle.', tasteTest: true },
    learn: [[1, 'chomp_bite'], [1, 'slobber'], [1, 'acid_spit'], [3, 'double_bite'], [6, 'spike_weed'], [10, 'sharpen']],
    // World 3 (3-8): Block buster's Shatter and Armor buster.
    learn13: [[13, 'shatter']],
    passive15: { name: 'Armor buster', desc: 'Its damage counts 1.5x against armor, and it keeps a quarter of the armor it breaks as shield.', armorBuster: true },
  },
  squash: {
    name: 'Squash', color: 'c-squash', hp: 100, atk: 20, spd: 5,
    passive: { name: 'Heavy', desc: 'Blunt attacks ignore half of an enemy\'s armor.', heavy: true },
    learn: [[1, 'plop'], [1, 'glare'], [1, 'leap'], [3, 'ground_pound'], [6, 'flatten'], [8, 'aftershock'], [10, 'mega_squash']],
  },
  lightningreed: {
    name: 'Lightning Reed', color: 'c-reed', hp: 60, atk: 15, spd: 13,
    passive: { name: 'Conductor', desc: 'Every electric attack on one enemy also chains to 1 more enemy at half power.', conductor: true },
    learn: [[1, 'zap'], [1, 'charge_up'], [1, 'arc'], [3, 'thunderbolt'], [6, 'defib'], [8, 'static_field'], [10, 'thunderstorm']],
  },
  bonkchoy: {
    name: 'Bonk Choy', color: 'c-bonk', hp: 60, atk: 16, spd: 9,
    passive: { name: 'Strong will', desc: 'Gets stronger the lower its health (up to double damage).', strongWill: true },
    learn: [[1, 'rapid_jab'], [1, 'training'], [1, 'wind_up'], [3, 'come_at_me'], [6, 'drag_down'], [8, 'pierce_punch'], [10, 'beat_up']],
    // World 3 (the "twin footballs" epic quest): Dual Pistol Acorn's Come and get me.
    learn13: [[13, 'come_and_get_me']],
    passive15: { name: 'First impression', desc: 'Its first attack of each wave does 1.5x damage.', firstImpression: true },
  },
  garlic: {
    name: 'Garlic', color: 'c-garlic', hp: 130, atk: 6, spd: 5,
    passive: { name: 'Lingering stench', desc: 'Poison lasts 1 extra turn on enemies that have another debuff. Garlic heals for half of all poison damage.', lingering: true },
    learn: [[1, 'breath'], [1, 'stink_cloud'], [1, 'clove_wall'], [3, 'sicken'], [6, 'choke'], [8, 'fester'], [10, 'plague']],
  },

  // ===== World 2 (the Night Yard) =====
  // `shroom: true` marks mushrooms (for Shroom boost). `maxMoves` is how
  // many moves the plant can bring (normally MAX_MOVES).
  // Attack 3, as on the sheet. It was 6 for a day (2026-12-20); a bot test
  // showed Puff shroom was already the second-best plant at 3, so the owner
  // put it back.
  puffshroom: {
    name: 'Puff shroom', color: 'c-puff', hp: PUFF_HP, atk: 3, spd: 7, shroom: true, maxMoves: 3,
    passive: { name: 'Swarm', desc: 'Starts with 3 puffs (20 HP each, one shared health bar) and gains one more after each of its turns. Every puff uses its damaging moves, all on the same target.', swarm: true },
    // Only 3 moves, and no third move or level 8 move (owner).
    learn: [[1, 'puff'], [1, 'shroom_shield'], [3, 'big_puff'], [6, 'guard'], [10, 'swarm']],
    // World 3 (the "SWARM SWARM" epic quest): Sun shroom's Holo spore. No
    // second ability (owner).
    learn13: [[13, 'holo_spore']],
  },
  sunshroom: {
    name: 'Sun shroom', color: 'c-sunshroom', hp: SUN_STAGES[0].hp, atk: SUN_STAGES[0].atk, spd: 6, shroom: true,
    passive: { name: 'Growth', desc: 'Makes 10 sun on each of its turns. After 2 turns it grows (50 HP, 25 sun), and after 2 more it\'s fully grown (100 HP, 7 attack, 55 sun).', growth: true },
    learn: [[1, 'sunny_spores'], [1, 'sun_flick'], [1, 'growing_heal'], [3, 'holo_spore'], [6, 'self_heal'], [8, 'shroom_boost'], [10, 'size_sacrifice']],
  },
  fumeshroom: {
    name: 'Fume shroom', color: 'c-fume', hp: 100, atk: 13, spd: 4, shroom: true,
    passive: { name: 'Pierce', desc: 'All its attacks go straight through armor and shields.', pierceAll: true },
    learn: [[1, 'fume_shot'], [1, 'goop_shot'], [1, 'shroom_boost'], [3, 'punish'], [6, 'partial_heal'], [8, 'holo_spore'], [10, 'giant_fume']],
  },
  blockbuster: {
    name: 'Block buster', color: 'c-block', hp: 75, atk: 15, spd: 4,
    passive: { name: 'Armor buster', desc: 'Does 50% more damage to armor, and 25% of the damage it does to armor becomes shield for itself.', armorBuster: true },
    learn: [[1, 'bash'], [1, 'vine_tangle'], [1, 'knuckle_up'], [3, 'shatter'], [6, 'pry_off'], [8, 'battering_ram'], [10, 'demolish']],
  },
  peconalith: {
    name: 'Peconalith', color: 'c-peco', hp: 125, atk: 12, spd: 1, fixedMoves: true,
    passive: { name: 'Idol', desc: 'While Peconalith is alive, anyone on its side who wilts comes straight back at full HP (with no shield). Peconalith can\'t be healed, zombies aiming at it can\'t be pulled away, and hail doesn\'t hurt it.', idol: true, noHeal: true, steadfast: true, hailproof: true },
    // No third move and no level 6 or 8 move. It always brings every move
    // it knows (`fixedMoves`) until levels past 10 exist (owner).
    learn: [[1, 'stone_slam'], [1, 'monolithic'], [3, 'double_slam'], [10, 'big_shell']],
    // World 3 (the "twin disco" epic quest). No second ability (owner).
    learn13: [[13, 'big_bash']],
  },
  torchwood: {
    name: 'Torchwood', color: 'c-torch', hp: 100, atk: 10, spd: 4,
    passive: { name: 'Flame on', desc: 'The plant right after Torchwood in the lineup shoots through it: its attacks that don\'t make contact (and aren\'t ice) turn to fire and do 50% more damage.', flameOn: true },
    learn: [[1, 'torch_swipe'], [1, 'stoke'], [1, 'fire_wall'], [3, 'flare'], [6, 'kindle'], [8, 'smoke_screen'], [10, 'inferno']],
  },

  // ===== World 3: the Pool (released 2026-12-21) =====
  // Dual Pistol Acorn (owner, 2026-12-21). Secret: beat 3 world 3 battles
  // in fewer turns than their `par` and its stage appears (see winBattle).
  acorn: {
    name: 'Dual Pistol Acorn', color: 'c-acorn', hp: 70, atk: 20, spd: 12,
    passive: { name: 'High noon', desc: 'Locks onto a random enemy at the start of each of its turns (never the same one twice in a row, unless it\'s the only one left): its single-target shots must go to that enemy.', highNoon: true },
    learn: [[1, 'dual_shot'], [1, 'reload'], [1, 'big_shot'], [3, 'crippling_shot'], [6, 'bounty'], [8, 'bullet_rain'], [10, 'come_and_get_me']],
  },
  // Ice pea and Fire pea (owner, 2026-12-21): the rewards of world 3's two
  // paths (Ice pea on the pool path, Fire pea on the other). Neither has a
  // level 8 move (owner). Ice pea is `ice`, so hail doesn't hurt it. Its HP
  // went from 90 to 110 (owner, 2026-12-21) after it ranked last of the 21
  // plants in bot tests.
  icepea: {
    name: 'Ice pea', color: 'c-icepea', hp: 110, atk: 6, spd: 10, ice: true,
    passive: { name: 'Frost', desc: 'Each hit has a 10% chance to chill the enemy (Slowed for 2 turns).', frost: true },
    learn: [[1, 'ice_pea_shot'], [1, 'ice_ball'], [1, 'ice_wall'], [3, 'chilling_inspiration'], [6, 'cold_barrage'], [10, 'snowball_fury']],
  },
  firepea: {
    name: 'Fire pea', color: 'c-firepea', hp: 80, atk: 10, spd: 12,
    passive: { name: 'Scorch', desc: 'Each hit has a 10% chance to burn the enemy (2 turns), and its attacks melt an icy floor.', scorch: true },
    learn: [[1, 'fire_pea_shot'], [1, 'fire_wall'], [1, 'flare'], [3, 'flaming_inspiration'], [6, 'fire_barrage'], [10, 'flame_thrower']],
  },
  // Tangle kelp (owner's stats; world 3's first unlock). Its ability and
  // moves were left blank on the sheet, so Claude designed them.
  tanglekelp: {
    name: 'Tangle kelp', color: 'c-kelp', hp: 80, atk: 12, spd: 9,
    passive: { name: 'Grip', desc: 'Each of its contact hits has a 25% chance to Slow the enemy for 2 turns.', grip: true },
    learn: [[1, 'kelp_lash'], [1, 'ensnare'], [1, 'snare'], [3, 'seaweed_whip'], [6, 'riptide'], [8, 'constrict'], [10, 'kelp_drag']],
  },
  // Endurian (owner's stats and Sharp; world 3's second unlock; moves by Claude).
  endurian: {
    name: 'Endurian', color: 'c-durian', hp: 130, atk: 8, spd: 4,
    passive: { name: 'Sharp', desc: 'Anyone who hits it with a contact move takes 1/8 of that damage back.', sharp: true },
    learn: [[1, 'thorn_jab'], [1, 'bristle'], [1, 'spiny_shell'], [3, 'pungent'], [6, 'thorn_burst'], [8, 'spike_armor'], [10, 'durian_drop']],
  },
  // Cattail (owner's stats, Poke, and first moves; beat the rogue to get it;
  // its cap goes to 15 in the "twin shark scubas" epic quest).
  cattail: {
    name: 'Cattail', color: 'c-cattail', hp: 85, atk: 12, spd: 12,
    passive: { name: 'Poke', desc: 'Against a shielded enemy, its hits do 75% to HP and only 25% to the shield. It sits on a lily pad, so it\'s never in the water.', poke: true, lilyPad: true },
    learn: [[1, 'cat_bite'], [1, 'homing_spike'], [1, 'zap_tail'], [3, 'spike_volley'], [6, 'cattail_missile'], [8, 'nine_lives'], [10, 'spike_storm']],
    learn13: [[13, 'needle_barrage']],
    passive15: { name: ':3:', desc: 'Every attack has a 3% chance to stun.', meow: true },
  },
};
// Level 13 moves (world 3): each plant's is kept in `learn13` (the owner's
// sheet lists them apart) and added to the end of its `learn` list here.
// Only plants whose level cap went to 15 can reach them (capFor in save.js).
Object.values(PLANTS).forEach(p => { if (p.learn13) p.learn = p.learn.concat(p.learn13); });
// Every plant in the game. Plants marked `unreleased: true` (coded but not
// in the game yet; world 3 used it until its release) are left out, so they're not
// counted on the Team screen or used by Random mode.
const PLANT_ORDER = Object.keys(PLANTS).filter(id => !PLANTS[id].unreleased);
const STARTERS = ['peashooter', 'sunflower', 'walnut'];

// ---- Zombies -----------------------------------------------------------
// armor soaks damage before HP (cones, buckets, helmets). `bare` is the
// zombie whose drawing to use once the armor is gone. `xp` is what
// beating it is worth. `boss` and `rogue` make them resist Choke and
// Drag down.
// The three basic zombies (Zombie, Conehead, Buckethead) went from 80 to
// 65 HP on 2026-11-24 (owner's request).
// Every zombie's XP was cut to about 55% the same day, so plants reach the
// world 1 level cap (6) right around the Football Zombie, not long before.
const ZOMBIES = {
  basic:    { name: 'Zombie', color: 'c-zom', hp: 65, atk: 12, spd: 8, moves: ['bite'], xp: 6,
              desc: 'Shambles up and bites.' },
  cone:     { name: 'Conehead', color: 'c-cone', hp: 65, armor: 80, atk: 12, spd: 8, moves: ['bite'], xp: 8, bare: 'basic',
              desc: 'A traffic cone soaks 80 damage first. Piercing attacks go straight through it.' },
  bucket:   { name: 'Buckethead', color: 'c-bucket', hp: 65, armor: 120, atk: 13, spd: 8, moves: ['bite'], xp: 10, bare: 'basic',
              desc: 'A bucket soaks 120 damage first. Wear it down or go straight through it.' },
  pole:     { name: 'Pole Vaulter', color: 'c-pole', hp: 65, atk: 12, spd: 12, moves: ['bite', 'bound'], xp: 8,
              passive: { name: 'Vault', desc: 'Ignores Taunt and Provoked: it attacks whoever it likes.', vault: true },
              desc: 'Fast, and taunts don\'t work on it. Low health, so hit it hard.' },
  football: { name: 'Football Zombie', color: 'c-foot', hp: 100, armor: 200, atk: 20, spd: 18, moves: ['tackle', 'ball_toss'], xp: 33, boss: true, bare: 'basic',
              passive: { name: 'Charge', desc: 'Its first attack always goes first and does 1.25x damage.', charge: true },
              desc: 'The Lawn\'s boss. A 200-armor helmet: wear it down or pierce it.' },
  // Rogue plants get ROGUE_HP (3x) this HP in battle (see config.js).
  roguebonk:{ name: 'Rogue Bonk Choy', color: 'c-rogue', hp: 150, atk: 30, spd: 15, moves: ['rapid_jab', 'training', 'r_wind_up'], xp: 44, rogue: true,
              passive: { name: 'Strong will', desc: 'Gets stronger the lower its health.', strongWill: true },
              desc: 'A wild Bonk Choy, stronger than the boss. Beat it to have it join you.' },

  // ===== World 2 (the owner's sheet, 2026-12-19) =====
  // `armorName` is what its armor is called in the log. `lives` = extra lives.
  // `hailWeak`: hail does HAIL_WEAK_MULT times as much to it (soggy paper).
  newspaper:{ name: 'Newspaper Zombie', color: 'c-paper', hp: 70, armor: 50, armorName: 'newspaper', atk: 10, spd: 8, moves: ['np_bite'], xp: 7, bare: 'newspaperMad', hailWeak: true,
              passive: { name: 'Rage', desc: 'When its newspaper is destroyed it gets Power and speed 15 for the rest of the battle.', rage: true, rageSpd: 15 },
              desc: 'Reads behind a 50-armor newspaper. Tear it and it gets angry and fast. Hail hurts it 5 times as much.' },
  // The standard Football Zombie of world 2 (the Lawn's boss is `football`).
  footballer:{ name: 'Football Zombie', color: 'c-foot', hp: 75, armor: 100, armorName: 'helmet', atk: 14, spd: 15, moves: ['tackle', 'ball_toss'], xp: 13, bare: 'footballBare',
              passive: { name: 'Charge', desc: 'Its first attack always goes first and does 1.25x damage.', charge: true },
              desc: 'Not a boss any more, just a regular. A 100-armor helmet.' },
  skeleton: { name: 'Skeleton Zombie', color: 'c-bone', hp: 40, atk: 10, spd: 10, moves: ['bone_toss'], xp: 6, lives: 1,
              passive: { name: 'Reanimate', desc: 'Has one extra life: the first time it\'s beaten, it gets right back up.', reanimate: true },
              desc: 'Throws bones, and has to be beaten twice.' },
  flag:     { name: 'Flag Zombie', color: 'c-flag', hp: 90, atk: 12, spd: 9, moves: ['bite', 'cheer'], xp: 9,
              desc: 'Waves its flag to give another zombie Power.' },
  disco:    { name: 'Disco Zombie', color: 'c-disco', hp: 150, atk: 14, spd: 10, moves: ['bite', 'disco_baller', 'dazzle_dash'], xp: 80, boss: true,
              passive: { name: 'Back up', desc: 'Calls 2 backup dancers at the start of every round.', backup: true },
              desc: 'The Night Yard\'s boss. Its dancers keep coming until it\'s beaten.' },
  dancer:   { name: 'Backup Dancer', color: 'c-dancer', hp: 65, atk: 12, spd: 8, moves: ['bite'], xp: 1,
              desc: 'A zombie in a shiny suit. Disco Zombie calls 2 of them every round.' },
  // Rogue plants get ROGUE_HP (3x) their HP, but this one sets its own:
  // 2x, so 620 (owner). Its Idol brings its zombie allies back too.
  roguepeco:{ name: 'Rogue Peconalith', color: 'c-rogue', hp: 310, atk: 22, spd: 2.2, moves: ['stone_slam', 'monolithic', 'double_slam'], xp: 70, rogue: true, hpMult: 2,
              passive: { name: 'Idol', desc: 'While it\'s alive, any zombie that falls comes straight back at full HP (with no armor). Hail doesn\'t hurt it.', idol: true, hailproof: true },
              desc: 'A wild Peconalith, stronger than the boss. Its Idol keeps its zombies coming back, so bring it down first. Beat it to have it join you.' },
  // Graves (an area effect): they stand on the zombies' side, never act,
  // and can be attacked. See GRAVE_HP in config.js and spawnWave in battle.js.
  // A grave's health is all armor (owner, 2026-12-20): `hp: 1` only keeps
  // it standing; hits never reach it, and the grave falls when its stone
  // (armor) is gone (see hit() and armorCheck() in battle.js).
  grave:    { name: 'Grave', color: 'c-grave', hp: 1, armor: GRAVE_HP, armorName: 'stone', atk: 0, spd: 0, moves: [], xp: 4, grave: true,
              desc: 'A grave: 100 stone (armor) and nothing else. Every hit wears the stone down, piercing ones too. Any still standing when the last wave comes turns into a zombie.' },

  // ===== World 3: the Pool (released 2026-12-21) =====
  // Ice Cube Zombie (owner, 2026-12-21), for battles with water. `chills`:
  // the water turns cold when it shows up. `iceCube`: fire does 1.5x to its
  // cube and cold 1/1.5, and the cube melts in hot water and refreezes in
  // cold (battle.js). Its XP is a placeholder until world 3 is tuned.
  icecube:  { name: 'Ice Cube Zombie', color: 'c-icecube', hp: 80, armor: 120, armorName: 'ice cube', atk: 12, spd: 8, moves: ['bite'], xp: 12, bare: 'basic',
              chills: true, iceCube: true,
              desc: 'Frozen in a 120-armor ice cube that chills the water. Fire melts the cube fast, and hot water melts it every turn; cold water refreezes it.' },
  // Zomboni (owner, 2026-12-21): all of its health is armor, like a grave
  // (`allArmor`), and it lays an icy floor when it shows up (`icy`).
  zomboni:  { name: 'Zomboni', color: 'c-zomboni', hp: 1, armor: 200, armorName: 'metal', atk: 18, spd: 6, moves: ['ram', 'icy_bash'], xp: 20,
              allArmor: true, icy: true,
              desc: `A machine with 200 armor and nothing else. It lays an icy floor, and while the ice lasts a Zombie Bobsled Team may crash in.` },
  // Bobsled Rider: a plain Zombie in a bobsled helmet (the owner's
  // "reskinned basics"). A Zombie Bobsled Team brings 3 of them (battle.js).
  rider:    { name: 'Bobsled Rider', color: 'c-rider', hp: 65, atk: 12, spd: 8, moves: ['bite'], xp: 2,
              desc: 'A zombie in a bobsled helmet. A Zombie Bobsled Team splits into 3 of them after it crashes.' },
  // Water zombies (owner's sheet, 2026-12-21). "Water bodied": always in
  // the water, even after an attack that doesn't make contact. Their XP is
  // a placeholder until world 3 is tuned.
  // Scuba Zombie's Dive: underwater after every other turn, where only
  // Slam moves, homing moves and the water itself can hurt it (battle.js).
  scuba:    { name: 'Scuba Zombie', color: 'c-scuba', hp: 120, atk: 12, spd: 8, moves: ['bite', 'bubble_shot'], xp: 14,
              passive: { name: 'Water bodied, Dive', desc: 'Always in the water. In water battles it dives after every other turn: while it\'s under, only Slam moves, homing moves and the water can hurt it.', waterBodied: true, dive: true },
              desc: 'Dives under the water every other turn. Hit it with a Slam move, or wait until it comes up.' },
  // Dolphin hop was left blank on the sheet; Claude's version: it goes first
  // in the first round of each wave, and that first attack goes through shields.
  dolphin:  { name: 'Dolphin Rider', color: 'c-dolphin', hp: 80, atk: 12, spd: 14, moves: ['dolphin_bite', 'dolphin_boomerang'], xp: 12,
              passive: { name: 'Water bodied, Dolphin hop', desc: 'Always in the water. It goes first in the first round of each wave, and that first attack hops over shields.', waterBodied: true, dolphinHop: true },
              desc: 'Fast. It hops in first each wave, straight over shields.' },
  // Shark scuba (owner's sheet): a big Scuba Zombie in a shark suit, with
  // the same Water bodied and Dive. It's the Pool's boss (owner, 2026-12-21)
  // and the "twin shark scubas" epic quest's zombie.
  sharkscuba:{ name: 'Shark Scuba', color: 'c-shark', hp: 250, atk: 18, spd: 14, moves: ['bite', 'bubble_shot', 'shark_circle', 'shark_dash'], xp: 60, boss: true,
              passive: { name: 'Water bodied, Dive', desc: 'Always in the water. In water battles it dives after every other turn: while it\'s under, only Slam moves, homing moves and the water can hurt it.', waterBodied: true, dive: true },
              desc: 'A shark-suited Scuba Zombie. If it circles one of your plants, get that plant out of the water (a move that doesn\'t make contact) before its next turn.' },
  octo:     { name: 'Zomboctopus', color: 'c-octo', hp: 100, atk: 14, spd: 7, moves: ['tangle'], xp: 12, iceWeak: true,
              passive: { name: 'Water bodied', desc: 'Always in the water. Weak to ice: cold attacks do 1.5x to it.', waterBodied: true },
              desc: 'Its tentacles can Slow your plants. Cold attacks hurt it more.' },
  // Rogue Cattail (owner's stats: 165 HP x3 like every rogue, so 495;
  // attack 17, speed 17). Its moves are Cattail's (Claude's pick). Beat it
  // to have Cattail join you. XP is a placeholder.
  roguecat: { name: 'Rogue Cattail', color: 'c-rogue', hp: 165, atk: 17, spd: 17, moves: ['cat_bite', 'homing_spike', 'zap_tail', 'cattail_missile'], xp: 90, rogue: true,
              passive: { name: 'Poke', desc: 'Against a shielded plant, its hits do 75% to HP and only 25% to the shield. It sits on a lily pad, so it\'s never in the water.', poke: true, lilyPad: true },
              desc: 'A wild Cattail, stronger than the boss. Shields barely slow its spikes down. Beat it to have it join you.' },
};
