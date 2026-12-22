/* =====================================================================
   battle.js: the battle state `B` and every battle rule.

   How a battle runs:
     1. startBattle() builds your plants and the first wave of zombies.
     2. Each ROUND, every unit acts once, fastest first (nextRound).
        A unit's go is its TURN: startTurn -> (you pick a move, or the
        zombie AI picks one) -> doMove -> endTurn.
     3. At the end of each of its turns a unit takes poison and burn
        damage, its statuses tick down by 1, and so do its cooldowns.
     4. When a wave is beaten the next one comes in; when the last one
        is beaten you win. If every plant wilts, you lose.

   This file only changes `B` and the save. render.js draws it.
   ===================================================================== */

let B = null;
let uidCount = 0;     // gives every unit a unique number (used by clicks)
let battleSpeed = 1;  // tests set this higher to skip the waiting

// ---- Making units ---------------------------------------------------------
function baseUnit(o) {
  return Object.assign({
    uid: ++uidCount, maxHp: o.hp, armorMax: o.armor, st: {}, cd: {}, used: {}, down: false,
    armed: false, blaze: false, airborne: false, leapAt: null, aftershock: false, charged: false,
    skipNext: false, firstRounds: 0, chargeReady: false, mineBy: null, provokedBy: null,
    lingered: false, armorBroken: false, flash: false, tasted: 0, spikedBy: null,
    // World 2: extra lives, puffs lent by Shroom shield, Sun shroom's growth
    // stage, Newspaper's rage and the uses left of moves like Holo spore.
    lives: 0, puffRiders: 0, stage: 0, stageTurns: 0, enraged: false, usesLeft: {},
    // Swarm's HP per puff, Growth's starting stats, and Flame shift's forms.
    puffHp: 0, growBase: null, blazeForm: null, unblazed: null,
    // High noon's locked-on enemy, and free moves used this turn (Reload).
    lockOn: null, freeUsed: {},
    // Water (world 3): is it standing in the water? (null = not set yet)
    inWater: null,
  }, o);
}

function makePlant(id) {
  const d = plantDef(id);   // its random kit in Random mode (random.js)
  const own = progress.owned[id];
  // Swarm (Puff shroom): the health bar holds all its puffs, each with the
  // plant's HP (20 for Puff shroom), so 3 puffs = 60 HP. `puffHp` is one puff.
  const swarm = has({ def: d }, 'swarm');
  const hp = swarm ? d.hp * PUFF_START : d.hp;
  // growBase: the stats Growth grows from (its stage 1 stats).
  return baseUnit({ id, side: 'ally', plant: true, def: d, name: d.name, lvl: own ? own.lvl : 1,
    hp, atk: d.atk, spd: d.spd, armor: 0, moves: equipped(id),
    puffHp: swarm ? d.hp : 0, growBase: { hp: d.hp, atk: d.atk },
    // Reanimate (a zombie ability, Random mode): one extra life each battle.
    lives: has({ def: d }, 'reanimate') ? 1 : 0,
    // Level 15 (world 3): its second ability (see passiveOf).
    p15: own && own.lvl >= 15 && d.passive15 ? d.passive15 : null });
}

function makeZombie(id) {
  id = zombieFor(id);   // Random zombies: the type it was swapped for (random.js)
  const d = ZOMBIES[id];
  const mult = d.rogue ? (d.hpMult || ROGUE_HP) : 1;
  return baseUnit({ id, side: 'foe', plant: false, def: d, name: d.name,
    hp: d.hp * mult, atk: d.atk, spd: d.spd, armor: d.armor || 0, moves: d.moves.slice(),
    boss: !!d.boss, rogue: !!d.rogue, grave: !!d.grave, lives: d.lives || 0 });
}

// ---- Small lookups ------------------------------------------------------
// A unit's ability. It changes in a blazing form (Flame shift).
// Disabled (Crippling shot): no ability at all while it lasts.
// Extra abilities on top of its own are merged into one: a plant's second
// ability at level 15 (`passive15`, world 3), and the Swarm everyone gets
// in the SWARM SWARM quest (`questSwarm`). The mix is kept on the unit
// (`mix`), so it's only worked out again when the base ability changes.
function passiveOf(u) {
  if (u.st && u.st.disabled) return {};
  const base = (u.blaze ? u.blazeForm.passive : u.def.passive) || {};
  if (!u.p15 && !u.questSwarm) return base;
  if (u.mixFor !== base) {
    u.mixFor = base;
    u.mix = [u.p15, u.questSwarm && PLANTS.puffshroom.passive].filter(Boolean)
      .reduce((p, x) => Object.assign({}, p, x, { name: `${p.name} + ${x.name}`, desc: `${p.desc} ${x.name}: ${x.desc}` }), base);
  }
  return u.mix;
}

// SWARM SWARM (an epic quest): a unit gets Swarm on top of its own ability
// (owner: the zombies; then "give everyone swarm": your plants too). Its
// stats split into puffs like Swarm in Random mode: each puff has 1/5 of
// the HP and attack / 3, it starts with 3 and stops at SWARM_FOE_MAX.
// Anyone who already has Swarm (Puff shroom) keeps its own.
function questSwarm(u) {
  if (u.grave || has(u, 'swarm')) return;
  u.questSwarm = true;
  u.mixFor = null;
  u.puffHp = Math.max(1, Math.round(u.maxHp / 5));
  u.hp = u.maxHp = u.puffHp * PUFF_START;
  u.atk = Math.max(1, Math.round(u.atk / 3));
}
const has = (u, flag) => !!passiveOf(u)[flag];
const isBig = t => t.boss || t.rogue;   // bosses and rogue plants
// Graves and the Zomboni are nothing but armor: every hit goes into it.
const allArmor = t => !!(t.grave || t.def.allArmor);
// alliesOf: the unit's own side (living only, unless withDown is true).
// Graves stand on the zombies' side but aren't anyone's ally.
const alliesOf = (u, withDown) => (u.side === 'ally' ? B.allies : B.foes).filter(a => (withDown || !a.down) && !a.grave);
// livingFoes: the other side, minus anyone who can't be targeted right
// now (a Squash in the air). Plants can target graves; zombies never do.
const livingFoes = u => (u.side === 'ally' ? B.foes : B.allies).filter(t => !t.down && !t.airborne);
const speedOf = u => u.spd * (u.st.slow ? SLOW_MULT : 1) * (u.st.fast ? FAST_MULT : 1) * (inWaterOf(u, 'cold') ? WATER_COLD_SPEED : 1);
// Water: is this unit in the water, and (if given) is the water that temperature?
const inWaterOf = (u, temp) => !!(B && B.water && u.inWater && (!temp || B.water === temp));
// The debuffs this file knows (Disco baller, Plague, Fester and Choke use
// it): experimental ones too in a Random file that includes them.
const debuffList = () => (isExperimental(progress) ? ALL_DEBUFFS : DEBUFFS);
const debuffCount = t => debuffList().filter(k => t.st[k]).length;
const buffCount = t => Object.keys(t.st).filter(k => !STATUS[k].bad).length + (t.enraged ? 1 : 0);
const armorName = t => t.def.armorName || ({ cone: 'cone', bucket: 'bucket', football: 'helmet' }[t.id] || 'shield');
// Swarm: how many puffs are left (a damaged puff still counts).
const puffCount = u => Math.max(0, Math.ceil(u.hp / (u.puffHp || PUFF_HP)));
// The move a unit really uses (Revival blessing is Smite in Solar Blaze form).
function moveFor(u, id) {
  const mv = MOVES[id];
  return u.blaze && mv.blazeMove ? MOVES[mv.blazeMove] : mv;
}
const needsTarget = mv => ['foe', 'ally', 'otherAlly', 'deadAlly', 'twoAllies'].includes(mv.target);

function say(text) {
  B.log.push(text);
  if (B.log.length > 80) B.log.shift();
}

function addSun(n) {
  B.sun = Math.min(SUN_MAX, B.sun + n);
  sfx.sun();
}

// later(fn, ms) runs fn after a pause, but only if we're still in the
// SAME battle (the player might have given up in the meantime).
function later(fn, ms) {
  const token = B.token;
  setTimeout(() => { if (B && B.token === token && !B.over) fn(); }, ms / battleSpeed);
}

// ---- Starting a battle ----------------------------------------------------
function startBattle(key) {
  const def = battleDef(key);   // the battle, with this file's Random gimmicks (random.js)
  B = {
    key, def, wave: 0, round: 0, sun: SUN_START, token: Math.random(),
    allies: teamIds().map(makePlant), foes: [], queue: [], actor: null,
    phase: 'busy', pick: null, log: [], over: false, xp: 0, tally: new Map(), info: '',
    wall: 0,   // Puff shroom's Guard: a wall that takes hits for the whole team
    // Water (world 3): null when the battle has none, else 'normal', 'hot' or 'cold'.
    water: def.water ? 'normal' : null,
    // Icy floor (world 3): rounds it has left (0 = none). The Zomboni makes it.
    ice: 0,
  };
  say(`${def.name}! Wave 1 of ${def.waves.length}.`);
  // Area effects (world 2): say which ones this battle has.
  if (def.night) say(`It's night: only ${SUN_INCOME - NIGHT_SUN_CUT} sun a round.`);
  if (def.hail) say('Hail is falling: everyone but ice takes a little damage every round.');
  if (def.graves) say('Graves stand among the zombies. Break them before the last wave, or they turn into zombies!');
  if (def.water) say('Water! Zombies wade in it; plants step in when they make contact. Electric splashes through it, fire heats it, cold chills it.');
  // SWARM SWARM: your plants get Swarm as well (owner: "give everyone swarm").
  if (def.swarm) { B.allies.forEach(questSwarm); say('SWARM SWARM! Every plant and zombie here splits into puffs.'); }
  // Wal-nut at level 15 (Big shell): the battle starts with a wall, like Guard's.
  const shells = B.allies.filter(a => has(a, 'bigShell'));
  if (shells.length) { B.wall += BIG_SHELL_WALL * shells.length; say(`${shells[0].name}'s big shell puts up a ${B.wall} HP wall.`); }
  spawnWave(0);
  show('battle');
  render();
  later(nextRound, DELAY_NEXT * 2);
}

function spawnWave(i) {
  // Graves stay from wave to wave; the first wave brings 2 of them.
  let graves = i === 0 && B.def.graves ? [makeZombie('grave'), makeZombie('grave')] : B.foes.filter(z => z.grave && !z.down);
  const wave = B.def.waves[i].map(makeZombie);
  // Graves still standing when the last wave comes: each one turns into a
  // random Zombie, Conehead or Buckethead, right where it stood (owner,
  // 2026-12-20: "the grave didn't turn into a zombie"; before that the
  // graves stayed and 2 extra zombies joined).
  const last = i === B.def.waves.length - 1;
  if (B.def.graves && last && B.def.waves.length > 1 && graves.length) {
    say(`${graves.length === 1 ? 'A zombie climbs' : `${graves.length} zombies climb`} out of the graves!`);
    graves = graves.map(() => makeZombie(pick(['basic', 'cone', 'bucket'])));
  }
  B.foes = [...graves, ...wave];
  // Water: zombies start in it (graves don't count); the Ice Cube Zombie
  // turns the water cold when it shows up.
  if (B.water) {
    // (Rogue Cattail's lily pad keeps it out.)
    B.foes.forEach(z => { if (!z.grave && z.inWater == null) z.inWater = !has(z, 'lilyPad'); });
    if (wave.some(z => z.def.chills)) setWater('cold');
  }
  // Zomboni: lays an icy floor when it shows up.
  if (wave.some(z => z.def.icy)) makeIce();
  // SWARM SWARM (an epic quest): every zombie gets Swarm too (questSwarm).
  if (B.def.swarm) wave.forEach(questSwarm);
  // Football Zombie's Charge: it goes first in its first round. A plant
  // with Charge (Random mode) gets it again at the start of every wave.
  [...B.foes, ...B.allies].forEach(z => { if (!z.down && has(z, 'charge')) { z.chargeReady = true; z.firstRounds = 1; } });
  // Dolphin Rider's Dolphin hop: first in its first round, over the shields.
  [...B.foes, ...B.allies].forEach(z => { if (!z.down && has(z, 'dolphinHop')) { z.hopReady = true; z.firstRounds = 1; } });
  // Bonk Choy at level 15 (First impression): ready again every wave.
  B.allies.forEach(a => { a.impressReady = !a.down && has(a, 'firstImpression'); });
  // Potato Mine's Armed: armed again at the start of every wave.
  B.allies.forEach(a => { if (!a.down && has(a, 'mine')) a.armed = true; });
  // Vault on a plant (Random mode): its first hit each wave goes through armor.
  B.allies.forEach(a => { a.vaultReady = a.plant && has(a, 'vault'); });
}

function nextWave() {
  B.wave++;
  B.allies.forEach(a => { if (!a.down) heal(a, a.maxHp * WAVE_HEAL, true); });
  say(`Wave ${B.wave + 1} of ${B.def.waves.length}! Your plants heal a little.`);
  spawnWave(B.wave);
  B.queue = [];
  render();
  later(nextRound, DELAY_NEXT * 2);
}

// ---- Rounds and turns -----------------------------------------------------
function nextRound() {
  B.round++;
  if (B.round > 1) {
    // Hail falls at the end of every round (so: before the next one starts).
    if (B.def.hail) { hailStorm(); if (resolveEnd()) return; }
    // Say it in the log, so the round's sun isn't mistaken for Sunflower's Sunny.
    const sun = SUN_INCOME - (B.def.night ? NIGHT_SUN_CUT : 0);
    addSun(sun);
    say(`Round ${B.round}: +${sun} sun.`);
  }
  // Disco Zombie's Back up: at the start of every round it calls dancers
  // until it has DANCER_MAX of them again. A plant with Back up (Random
  // mode) calls dancers that fight for YOU, up to ALLY_DANCER_MAX.
  [...B.foes, ...B.allies].filter(z => !z.down && has(z, 'backup')).forEach(z => {
    const side = z.side === 'ally' ? B.allies : B.foes;
    const max = z.side === 'ally' ? ALLY_DANCER_MAX : DANCER_MAX;
    // Count the backup it called (`summoned`): with Random zombies the
    // dancers may have been swapped for another zombie type.
    const n = max - side.filter(d => d.summoned && !d.down).length;
    if (n <= 0) return;
    for (let i = 0; i < n; i++) {
      const d = makeZombie('dancer');
      d.side = z.side;   // a plant's dancers are on the plants' side
      d.summoned = true;
      if (B.water) d.inWater = true;   // called zombies wade in like the rest
      side.push(d);
    }
    say(`${z.name} calls ${n} backup dancer${n > 1 ? 's' : ''}!`);
  });
  // Icy floor: a Zombie Bobsled Team may crash in (it can wilt a plant).
  if (B.ice && iceRound()) return;
  // Graves never take a turn.
  const living = [...B.allies, ...B.foes].filter(u => !u.down && !u.grave);
  // Units with `firstRounds` (Snap, Charge) go before everyone else.
  const firsts = living.filter(u => u.firstRounds > 0);
  firsts.forEach(u => u.firstRounds--);
  // Shuffling first means units with the SAME speed go in a random order.
  const bySpeed = list => shuffle(list).sort((a, b) => speedOf(b) - speedOf(a));
  B.queue = [...bySpeed(firsts), ...bySpeed(living.filter(u => !firsts.includes(u)))];
  advance();
}

function advance() {
  if (B.over) return;
  while (B.queue.length && B.queue[0].down) B.queue.shift();
  if (!B.queue.length) return nextRound();
  startTurn(B.queue.shift());
}

function startTurn(u) {
  B.actor = u;
  B.phase = 'busy';
  B.pick = null;
  B.first = null;   // the first of two picks (Double shell donate)
  u.freeUsed = {};
  // Scuba Zombie's Dive: it comes back up for its own turn.
  if (u.diving) { u.diving = false; say(`${u.name} surfaces!`); }
  // Shark circle: the plant it circled last turn gets bitten if it's
  // still in the water; one that climbed out gets away.
  if (u.circling) {
    const t = u.circling;
    u.circling = null;
    if (!t.down && inWaterOf(t)) {
      say(`${u.name} strikes ${t.name} from below!`);
      hit(u, t, SHARK_CIRCLE_POWER, { type: 'sharp', contact: true });
      flushTally();
      if (resolveEnd()) return;
      if (u.down) return endTurn(u);
    } else if (!t.down) say(`${t.name} got out of the water in time!`);
  }
  // High noon (Dual Pistol Acorn): lock onto a random enemy each turn.
  if (has(u, 'highNoon')) lockOn(u);
  if (has(u, 'sunny')) { addSun(SUNNY_SUN); say(`${u.name} makes ${SUNNY_SUN} sun.`); }
  // Sun shroom's Growth: sun on each of its turns, more as it grows.
  if (has(u, 'growth')) { const n = SUN_STAGES[u.stage].sun; addSun(n); say(`${u.name} makes ${n} sun.`); }
  // Squash's Leap: landing is its whole turn.
  if (u.airborne) { land(u); return afterAction(u); }
  if (u.skipNext) { u.skipNext = false; say(`${u.name} is catching its breath.`); return endTurn(u); }
  if (u.st.stun) { delete u.st.stun; say(`${u.name} is stunned and skips its turn!`); return endTurn(u); }
  if (u.aftershock) {
    u.aftershock = false;
    say('Aftershock!');
    livingFoes(u).forEach(t => hit(u, t, 5, { type: 'blunt' }));
    flushTally();
    if (resolveEnd()) return;
  }
  // The player picks for plants; zombies, and dancers fighting for the
  // plants (Back up in Random mode), act on their own.
  if (u.plant) {
    B.phase = 'pick';   // now we wait for the player (input.js)
    render();
  } else {
    render();
    later(() => aiAct(u), DELAY_FOE);
  }
}

// After a move: did the battle (or the wave) just end? If not, end the turn.
function afterAction(u) {
  if (resolveEnd()) return;
  endTurn(u);
}

function resolveEnd() {
  if (B.over) return true;
  // You lose when every PLANT has wilted (your dancers don't count).
  if (B.allies.every(a => a.down || !a.plant)) { loseBattle(); return true; }
  // A wave is over when every zombie is down; graves don't count.
  if (B.foes.every(z => z.down || z.grave)) {
    if (B.wave < B.def.waves.length - 1) nextWave();
    else winBattle();
    return true;
  }
  return false;
}

function endTurn(u) {
  if (!u.down) {
    // Poison and burn hurt at the end of the unit's own turn.
    if (u.st.poison) {
      const n = Math.max(1, Math.round(u.maxHp * POISON_PART));
      loseHp(u, n, 'from poison');
      lingerHeal(u, n);
    }
    if (u.st.burn && !u.down) loseHp(u, Math.max(1, Math.round(u.maxHp * BURN_PART)), 'from burning');
    // Chomper's Spike weed: a sharp hit from the Chomper that planted it
    // (even if that Chomper has wilted since). It doesn't count for Taste test.
    if (u.st.spikes && !u.down && u.spikedBy) {
      say(`The spikes stab ${u.name}!`);
      hit(u.spikedBy, u, SPIKE_POWER, { type: 'sharp', noTaste: true, reaction: true });
      flushTally(u);
    }
    // Water: hot water drains those in it; the Ice Cube Zombie's cube melts
    // in hot water and refreezes in cold (1/8 of the full cube a turn).
    if (inWaterOf(u, 'hot') && !u.down) loseHp(u, Math.max(1, Math.round(u.maxHp * WATER_HOT_DRAIN)), 'in the hot water');
    if (u.def.iceCube && !u.down && u.armor > 0 && B.water) {
      const n = Math.round(u.armorMax * ICE_CUBE_MELT);
      if (B.water === 'hot') { u.armor = Math.max(0, u.armor - n); say(`${u.name}'s ice cube melts (-${n}).`); armorCheck(u); }
      else if (B.water === 'cold' && u.armor < u.armorMax) { u.armor = Math.min(u.armorMax, u.armor + n); say(`${u.name}'s ice cube refreezes (+${n}).`); }
    }
    // Scuba Zombie's Dive (water battles only): after every other turn it
    // dives, and stays under until its next turn starts.
    if (has(u, 'dive') && B.water && !u.down) {
      u.diveTurns = (u.diveTurns || 0) + 1;
      if (u.diveTurns % 2 === 1) { u.diving = true; say(`${u.name} dives under the water!`); }
    }
    // Swarm (Puff shroom) gains a puff after each of its turns. Anyone given
    // Swarm by the SWARM SWARM quest stops at SWARM_FOE_MAX puffs.
    if (has(u, 'swarm') && !u.down && !(u.questSwarm && puffCount(u) >= SWARM_FOE_MAX)) {
      u.hp += u.puffHp; u.maxHp += u.puffHp;
      say(`A new puff joins ${u.name} (${puffCount(u)} puffs).`);
    }
    // Sun shroom grows after 2 of its turns at a stage.
    if (has(u, 'growth') && !u.down && u.stage < SUN_STAGES.length - 1 && ++u.stageTurns >= SUN_GROW_TURNS) growTo(u, u.stage + 1);
    // Statuses tick down (Stunned is used up by startTurn instead).
    Object.keys(u.st).forEach(k => {
      if (k === 'stun') return;
      if (--u.st[k] <= 0) {
        delete u.st[k];
        if (k === 'poison') u.lingered = false;
        if (k === 'armed') u.mineBy = null;
        if (k === 'provoked') u.provokedBy = null;
        if (k === 'spikes') u.spikedBy = null;
        // Come and get me's extra life only lasts while its status does.
        if (k === 'laststand' && u.lives > 0) u.lives--;
      }
    });
    Object.keys(u.cd).forEach(m => { if (--u.cd[m] <= 0) delete u.cd[m]; });
  }
  B.actor = null;
  render();
  if (resolveEnd()) return;
  later(advance, DELAY_NEXT);
}

// ---- Damage, healing and statuses -------------------------------------------
// hit(): the damage pipeline. `o` can have: type, contact, pierce, mult
// (an extra multiplier) and reaction (true for mine blasts and static
// zaps, so they can't set off more reactions). Returns the damage done.
function hit(src, t, power, o = {}) {
  if (!t || t.down) return 0;
  // Scuba Zombie's Dive: while it's under, only Slam moves (`o.slam`),
  // homing moves (`o.homing`) and the water itself (the electric splash)
  // can reach it.
  if (t.diving && !o.slam && !o.homing && !o.splash) { say(`${t.name} is underwater: the hit can't reach it!`); return 0; }
  const type = o.type || 'blunt';
  // `o.fixed`: an exact amount (water's electric splash), not from power.
  let d = o.fixed != null ? o.fixed : power * src.atk / DAMAGE_DIV;
  // Water: cold water makes those in it tougher.
  if (inWaterOf(t, 'cold')) d /= WATER_COLD_DEF;
  // Water douses fire: weaker if the attacker or the target stands in it.
  if (type === 'fire' && (inWaterOf(src) || inWaterOf(t))) d *= WATER_FIRE_MULT;
  // The attacker's boosts (a fixed amount, like the splash, has none).
  if (o.fixed == null) {
    if (inWaterOf(src, 'hot')) d *= WATER_HOT_ATK;   // hot water: those in it hit harder
    if (src.st.power || src.enraged) d *= POWER_MULT;   // enraged: Newspaper's Rage
    if (src.st.rage) d *= RAGE_MULT;
    if (o.contact && src.st.knuckles) d *= KNUCKLE_MULT; // Block buster's Knuckle up
    if (src.st.weak) d *= WEAK_MULT;
    if (has(src, 'strongWill')) d *= 2 - src.hp / src.maxHp;   // x1 at full health, up to x2
    if (o.mult) d *= o.mult;
  }
  if (has(t, 'tough') && !['sharp', 'fire', 'explosion'].includes(type)) d *= TOUGH_MULT;
  if (t.st.brittle) d *= BRITTLE_MULT;
  if (t.def.iceWeak && type === 'ice') d *= ICE_WEAK_MULT;   // Zomboctopus: weak to ice
  // Chomper's Taste test: +25% for every earlier Chomper hit on this enemy.
  const tastes = has(src, 'tasteTest') && !o.noTaste && o.fixed == null;
  if (tastes) d *= 1 + TASTE_STEP * t.tasted;
  d = Math.max(1, Math.round(d));

  // Remember mines before the damage: if the target wilts, they still go off.
  // Anyone armed (Re-arm works for every plant in Random mode) blows up;
  // only the Armed ability arms a plant by itself each wave.
  const ownMine = t.armed;
  const lentMine = o.contact && t.st.armed ? t.mineBy : null;

  // Puff shroom's Guard wall takes hits for any plant first (not piercing ones).
  let left = d, walled = 0;
  if (t.side === 'ally' && B.wall > 0 && !o.pierce) {
    walled = Math.min(B.wall, left);
    B.wall -= walled;
    left -= walled;
    if (B.wall <= 0) say('The puff wall breaks!');
  }
  // Armor soaks damage first, unless the attack pierces.
  //   Heavy (Squash): only half of a blunt hit goes into the armor.
  //   Armor buster (Block buster): its damage counts 1.5x against armor
  //   (Demolish: 2x), and a quarter of what it breaks becomes its shield.
  //   Graves (and the Zomboni) are nothing but armor (owner, 2026-12-20):
  //   every hit, even a piercing or Heavy one, goes into it, and nothing
  //   goes past it.
  let toHp = left, soaked = 0;
  const solid = allArmor(t);
  // Cattail's Poke: only 25% of the hit goes into the shield, 75% to HP.
  if (has(src, 'poke') && !solid && !o.pierce && t.armor > 0 && left > 0) {
    soaked = Math.min(t.armor, Math.round(left * (1 - POKE_HP)));
    t.armor -= soaked;
    toHp = left - soaked;
  } else if (t.armor > 0 && left > 0 && (!o.pierce || solid)) {
    const part = has(src, 'heavy') && type === 'blunt' && !solid ? left / 2 : left;
    // Ice Cube Zombie's cube: fire melts it 1.5x faster, cold does 1/1.5.
    const ice = t.def.iceCube ? (type === 'fire' ? ICE_CUBE_FIRE : type === 'ice' ? 1 / ICE_CUBE_FIRE : 1) : 1;
    const bust = (has(src, 'armorBuster') ? (o.bust || ARMOR_BUST_MULT) : 1) * ice;
    soaked = Math.min(t.armor, Math.round(part * bust));
    t.armor -= soaked;
    toHp = Math.max(0, Math.round(left - soaked / bust));
    const keep = has(src, 'armorBuster') ? Math.round(soaked * ARMOR_BUST_KEEP) : 0;
    if (keep > 0 && !src.down) { src.armor += keep; src.armorMax = Math.max(src.armorMax, src.armor); src.armorBroken = false; }
  }
  if (solid) toHp = 0;
  t.hp -= toHp;
  if (has(t, 'swarm')) syncPuffs(t);
  t.flash = true;
  const row = B.tally.get(t) || { hp: 0, armor: 0 };
  row.hp += toHp; row.armor += soaked; row.wall = (row.wall || 0) + walled;
  B.tally.set(t, row);
  (type === 'explosion' ? sfx.boom : type === 'electric' ? sfx.zap : sfx.hit)();
  t.lastHitBy = src;   // who hit it last (Out with a bang)
  armorCheck(t);
  if (t.hp <= 0) wilt(t);
  if (tastes) tasted(src, t);
  const dealt = toHp + soaked + walled;
  // Vamp (Sunflower at level 15): heals a share of what it deals, even as
  // Solar Blaze.
  if (has(src, 'vamp') && src.side !== t.side && !src.down) {
    const n = heal(src, dealt * VAMP_PART, true);
    if (n) say(`${src.name} drains ${n} HP.`);
  }

  // Blaze: every attack burns.
  if (has(src, 'blaze') && !t.down) addStatus(t, 'burn', 2);
  // World 3: Frost (Ice pea) and Scorch (Fire pea) sometimes chill or burn,
  // and Frosty / Fiery (the inspirations) make the next hit do it for sure.
  if (!o.reaction && src.st && src.side !== t.side && !t.down) {
    if (has(src, 'frost') && chance(FROST_CHANCE)) addStatus(t, 'slow', PROC_TURNS);
    if (has(src, 'scorch') && chance(SCORCH_CHANCE)) addStatus(t, 'burn', PROC_TURNS);
    if (src.st.frosty) { delete src.st.frosty; addStatus(t, 'slow', PROC_TURNS); }
    if (src.st.fiery) { delete src.st.fiery; addStatus(t, 'burn', PROC_TURNS); }
    // Tangle kelp's Grip: contact hits sometimes Slow.
    if (has(src, 'grip') && o.contact && chance(GRIP_SLOW)) addStatus(t, 'slow', 2);
    // Cattail at level 15 (:3:): any attack can stun (bosses and rogues are Slowed).
    if (has(src, 'meow') && chance(MEOW_STUN)) addStatus(t, isBig(t) ? 'slow' : 'stun', isBig(t) ? 2 : 1);
  }
  if (!o.reaction && src.side !== t.side) {
    if (ownMine) {
      t.armed = false;
      say(`${t.name}'s mine goes off!`);
      hit(t, src, ARMED_POWER, { type: 'explosion', reaction: true });
    }
    if (lentMine) {
      delete t.st.armed; t.mineBy = null;
      say(`The mine on ${t.name} goes off!`);
      hit(lentMine, src, MINE_POWER, { type: 'explosion', reaction: true });
    }
    if (o.contact && !src.down) {
      const reed = alliesOf(t).find(a => a.st.static);
      if (reed) hit(reed, src, STATIC_POWER, { type: 'electric', reaction: true });
    }
    // Endurian's Sharp: a contact hit on it sends part of the damage back
    // (1/8, or half while Spike armor is up). An exact amount, no boosts.
    if (o.contact && !src.down && has(t, 'sharp') && dealt > 0) {
      const n = Math.round(dealt * (t.st.spiky ? SPIKY_PART : SHARP_PART));
      if (n > 0) { say(`${src.name} is pricked by ${t.name}'s spikes!`); hit(t, src, 0, { fixed: n, type: 'sharp', reaction: true }); }
    }
  }
  // Water: an electric attack splashes 1/4 of the damage it did onto
  // everyone in the water on the target's side (the target too, if it's in
  // the water). The splash itself doesn't splash again.
  if (B.water && type === 'electric' && !o.reaction) {
    const n = Math.round(dealt * WATER_SHOCK);
    // `splash`: the water itself, so it reaches a diving Scuba Zombie too.
    if (n > 0) (t.side === 'ally' ? B.allies : B.foes).filter(x => !x.down && x.inWater)
      .forEach(x => hit(src, x, 0, { fixed: n, type: 'electric', reaction: true, splash: true }));
  }
  return dealt;
}

// Water: change its temperature (fire heats it, cold chills it).
function setWater(temp) {
  if (!B.water || B.water === temp) return;
  B.water = temp;
  say(temp === 'hot' ? 'The water heats up!' : temp === 'cold' ? 'The water turns icy cold!' : 'The water settles.');
}

// ---- Icy floor (world 3) ------------------------------------------------------
// makeIce(): the Zomboni lays an icy floor for ICE_ROUNDS rounds. Only
// when there's none: it doesn't add rounds to ice that's already down
// (owner, 2026-12-21; renewing it let Bobsled Teams come forever, and
// dry-path bot teams won only about 25%).
function makeIce() {
  if (B.ice) return;
  say(`An icy floor spreads across the lawn (${ICE_ROUNDS} rounds)!`);
  B.ice = ICE_ROUNDS;
}

// The Zombie Bobsled Team isn't a unit: it has no HP or speed and can't be
// hit. It crashes into a random plant and splits into Bobsled Riders.
const SLED = { name: 'Zombie Bobsled Team', atk: SLED_ATK, st: {}, def: {}, side: 'foe', down: true };

// iceRound(): runs at the start of each round with an icy floor, before
// the round's turn order is worked out (so the chill counts). A
// Bobsled Team comes with SLED_CHANCE, but only one at a time: not while
// the last team's riders are still standing. Then the ice loses a round.
// Returns true if the battle ended (the crash wilted your last plant).
function iceRound() {
  // The ice chills every plant: Slowed for this round (owner, 2026-12-21).
  // Bold (Peashooter) can't be debuffed, so it skips the chill. It's set
  // here directly, not with addStatus, so the log gets one line, not one
  // per plant every round.
  const chilled = B.allies.filter(a => a.plant && !a.down);
  const bold = chilled.filter(a => has(a, 'bold'));
  chilled.filter(a => !bold.includes(a)).forEach(a => { a.st.slow = Math.max(a.st.slow || 0, 1); });
  say(`The ice chills your plants: they're Slowed this round${bold.length ? ` (${bold.map(a => a.name).join(', ')} ${bold.length > 1 ? 'are' : 'is'} Bold and shrug${bold.length > 1 ? '' : 's'} it off)` : ''}.`);
  if (!B.foes.some(z => z.sledRider && !z.down) && chance(SLED_CHANCE)) {
    say('A Zombie Bobsled Team slides in on the ice!');
    const plants = B.allies.filter(a => a.plant && !a.down && !a.airborne);
    const t = pick(plants);
    if (t) {
      say(`It crashes into ${t.name}!`);
      // `reaction`: the sled isn't a fighter, so mines and static don't aim at it.
      hit(SLED, t, SLED_POWER, { type: 'blunt', contact: true, reaction: true });
      flushTally();
    }
    for (let i = 0; i < SLED_RIDERS; i++) {
      const r = makeZombie('rider');
      r.sledRider = true;   // counted even if Random zombies swapped the rider
      if (B.water) r.inWater = true;
      B.foes.push(r);
    }
    say(`The bobsled splits into ${SLED_RIDERS} Bobsled Riders!`);
    if (resolveEnd()) return true;
  }
  if (--B.ice <= 0) { B.ice = 0; say('The icy floor melts away.'); }
  return false;
}

// Taste test: count one more Chomper hit on this enemy. The count lasts
// the whole battle (`tasted` lives on the unit, not in its statuses).
function tasted(src, t) {
  if (has(src, 'tasteTest')) t.tasted++;
}

// Hits are added up per target and written to the log once per move,
// so Gatling burst says "Zombie takes 48" instead of 8 separate lines.
function flushTally(only) {
  for (const [t, row] of B.tally) {
    if (only && t !== only) continue;
    say(`${t.name} takes ${row.hp}${row.armor ? ` (+${row.armor} to its ${armorName(t)})` : ''}${row.wall ? ` (+${row.wall} to the puff wall)` : ''}.`);
    B.tally.delete(t);
  }
}

// A unit's health for moves that take a share of it (Acid spit, Explode):
// a grave's (or Zomboni's) health is its armor.
const healthOf = u => (allArmor(u) ? u.armor : u.hp);

function loseHp(u, n, why) {
  if (u.down || n <= 0) return;
  // A grave has no HP to lose: it comes off its armor instead.
  if (allArmor(u)) {
    u.armor = Math.max(0, u.armor - n);
    u.flash = true;
    say(`${u.name} loses ${n} ${armorName(u)} ${why}.`);
    armorCheck(u);
    return;
  }
  u.hp -= n;
  u.flash = true;
  if (has(u, 'swarm')) syncPuffs(u);
  say(`${u.name} loses ${n} HP ${why}.`);
  if (u.hp <= 0) wilt(u);
}

function armorCheck(t) {
  if (t.armor <= 0 && t.armorMax > 0 && !t.armorBroken) {
    t.armor = 0;
    t.armorBroken = true;
    flushTally(t);
    // A grave (or Zomboni) is only armor, so it falls when the armor is gone.
    if (allArmor(t)) { say(t.grave ? `${t.name} crumbles!` : `${t.name} breaks down!`); wilt(t); return; }
    say(t.plant ? `${t.name}'s shield is gone.` : `${t.name}'s ${armorName(t)} breaks!`);
    // Newspaper Zombie's Rage: Power and more speed for the rest of the battle.
    if (has(t, 'rage') && !t.enraged) {
      t.enraged = true;
      t.spd = passiveOf(t).rageSpd;
      say(`${t.name} is furious!`);
    }
    // Puffs lent by Shroom shield pop along with the shield.
    if (t.puffRiders) { t.puffRiders = 0; say(`The puff riding with ${t.name} pops.`); }
  }
}

// Swarm: max HP is one puff's HP per puff left, so a popped puff takes
// its share of max HP with it (healing only fixes the damaged puff).
function syncPuffs(u) {
  u.maxHp = Math.max(1, puffCount(u)) * u.puffHp;
}

// The moves made for one ability work for any plant (owner, 2026-12-20,
// for Random mode). Without Swarm, "one puff" is 20% of max HP.
const puffShare = u => (has(u, 'swarm') ? u.puffHp : Math.round(u.maxHp * 0.2));
// Shroom shield and Guard need more than one puff's worth of HP.
const canSparePuff = u => (u.hp > puffShare(u) ? '' : (has(u, 'swarm') ? 'needs 2 puffs' : 'too little HP'));

// Shroom shield: one puff (or 20% of max HP) rides with an ally.
function lendPuff(u, t) {
  u.hp -= puffShare(u);
  if (has(u, 'swarm')) syncPuffs(u);
  addArmor(t, PUFF_SHIELD);
  t.puffRiders++;
  say(`A puff rides with ${t.name}.`);
}

// Guard: every puff but one (or all HP above 20% of max) becomes one
// shared wall for the team.
function puffGuard(u) {
  const keep = puffShare(u);
  const wall = u.hp - keep;
  u.hp = keep;
  if (has(u, 'swarm')) u.maxHp = keep;
  B.wall += wall;
  say(`${u.name} forms a ${wall} HP wall in front of the team!`);
}

// Growth grows (or shrinks) a plant to a stage, by Sun shroom's steps:
// 30 -> 50 -> 100 HP is x1, x1.67, x3.33 of its stage 1 HP (`growBase`),
// and 4 -> 7 attack is x1.75 at max. Growing adds the new max HP on top
// of its HP; shrinking only trims HP down to the smaller max.
function growTo(u, stage) {
  const s = SUN_STAGES[stage], first = SUN_STAGES[0];
  const maxHp = Math.round(u.growBase.hp * s.hp / first.hp);
  const gain = maxHp - u.maxHp;
  u.stage = stage; u.stageTurns = 0;
  u.maxHp = maxHp; u.atk = Math.round(u.growBase.atk * s.atk / first.atk);
  u.hp = gain > 0 ? u.hp + gain : Math.min(u.hp, u.maxHp);
  say(gain > 0 ? `${u.name} grows! (stage ${stage + 1})` : `${u.name} shrinks back to stage 1.`);
}

// Sunny spores and Growing heal follow the growth stage; a plant without
// Growth uses the middle stage.
const sunStage = u => SUN_STAGES[has(u, 'growth') ? u.stage : 1];

// Size sacrifice: with Growth, 10 power (20 at max) and shrink back.
// Without it: 15 power, and the plant gives up a third of its HP.
function sizeSacrifice(u, t) {
  if (has(u, 'growth')) {
    hit(u, t, u.stage === 2 ? 20 : 10, { type: 'spore' });
    growTo(u, 0);
    return;
  }
  hit(u, t, 15, { type: 'spore' });
  const cost = Math.floor(u.hp / 3);
  if (cost > 0 && !u.down) { u.hp -= cost; say(`${u.name} gives up ${cost} HP.`); }
}

// Disco baller: every bad status gets its own DISCO_STATUS_CHANCE roll on
// the target. Spiked hits come from the one who threw it, and Provoked
// makes the target aim at it (see validTargets).
function discoDazzle(u, t) {
  debuffList().forEach(k => {
    if (t.down || !chance(DISCO_STATUS_CHANCE)) return;
    if (!addStatus(t, k, k === 'stun' ? 1 : ZOMBIE_DEBUFF_TURNS)) return;
    if (k === 'spikes') t.spikedBy = u;
    if (k === 'provoked') t.provokedBy = u;
  });
}

// High noon (Dual Pistol Acorn): lock onto a random enemy (not a grave,
// unless only graves are left). Reload calls this too. Never the same enemy
// twice in a row, unless it's the only one left (owner, 2026-12-21).
function lockOn(u) {
  const foes = livingFoes(u);
  const zombies = foes.filter(t => !t.grave);
  const list = zombies.length ? zombies : foes;
  const fresh = list.filter(t => t !== u.lockOn);
  u.lockOn = pick(fresh.length ? fresh : list) || null;
  if (u.lockOn) say(`${u.name} locks onto ${u.lockOn.name}.`);
}

// Come and get me: an extra life until the end of its next turn
// (`laststand` takes it away again when it runs out), and it taunts.
function comeAndGetMe(u) {
  u.lives++;
  addStatus(u, 'laststand', 1);
  addStatus(u, 'taunt', 1);
}

// ---- World 3 "pool" plants (Tangle kelp, Cattail) and Delay -------------------
// Drag under (Tangle kelp): a regular zombie left at 30% HP or less is
// pulled under and taken down. Bosses, rogues, graves and the Zomboni
// (all armor) only take the hit.
function dragUnder(u, t) {
  if (t.down || isBig(t) || allArmor(t) || t.hp > t.maxHp * DRAG_UNDER_PART) return;
  say(`${u.name} drags ${t.name} under!`);
  t.lastHitBy = u;
  wilt(t);
}

// Zap tail's 10% stun (bosses and rogues are Slowed instead).
function zapStun(t) {
  if (!t.down && chance(ZAP_STUN)) addStatus(t, isBig(t) ? 'slow' : 'stun', isBig(t) ? 2 : 1);
}

// Homing spike's free extras: 15% a Zap tail, 5% a Cat tail missile, at
// the same enemy and for no sun. They home too.
function homingBonus(u, t) {
  if (!t.down && !u.down && chance(HOMING_ZAP)) {
    say(`${u.name} follows up with a free Zap tail!`);
    hit(u, t, MOVES.zap_tail.power, { type: 'electric', homing: true });
    zapStun(t);
  }
  if (!t.down && !u.down && chance(HOMING_MISSILE)) {
    say(`${u.name} launches a free Cat tail missile!`);
    hit(u, t, MOVES.cattail_missile.power, { type: 'explosion', homing: true });
  }
}

// Delay (Peashooter at level 13): the zombies still waiting this round go
// after every plant that's still waiting.
function delayZombies(u) {
  const zombies = B.queue.filter(x => x.side !== u.side);
  B.queue = B.queue.filter(x => x.side === u.side).concat(zombies);
  say(zombies.length ? `${zombies.length} zombie${zombies.length > 1 ? 's are' : ' is'} delayed to the end of the round.` : 'No zombie is left to delay this round.');
}

// Holo spore: a random plant without an extra life gets one.
function holoSpore(u) {
  const t = pick(alliesOf(u).filter(a => !a.lives));
  t.lives = 1;
  say(`${t.name} gets an extra life!`);
}

// Shatter: if the hit breaks the armor, the enemy is Brittle.
function shatter(u, t) {
  const had = t.armor > 0;
  hit(u, t, 8, { type: 'sharp', contact: true });
  if (had && t.armor <= 0 && !t.down) addStatus(t, 'brittle', 2);
}

// Pry off: armor straight off an enemy; Block buster keeps half as shield.
function pryOff(u, t) {
  const n = Math.min(40, t.armor);
  t.armor -= n;
  say(`${u.name} pries ${n} off ${t.name}'s ${armorName(t)}.`);
  armorCheck(t);
  addArmor(u, Math.round(n / 2));
}

// Hail: a small sharp ice hit on everyone who isn't ice or hail-proof.
const HAIL = { atk: HAIL_ATK, st: {}, def: {}, side: 'hail' };
function hailStorm() {
  say('Hail pelts the battlefield!');
  [...B.allies, ...B.foes].filter(u => !u.down && !u.grave && !u.def.ice && !has(u, 'hailproof'))
    .forEach(u => hit(HAIL, u, HAIL_POWER, { type: 'sharp', reaction: true, mult: u.def.hailWeak ? HAIL_WEAK_MULT : 1 }));
  flushTally();
}

function addArmor(u, n) {
  u.armor += n;
  u.armorMax = Math.max(u.armorMax, u.armor);
  u.armorBroken = false;
  say(`${u.name} gains ${n} ${u.plant ? 'shield' : 'armor'}.`);
}

function wilt(u) {
  if (u.down) return;
  flushTally(u);
  // Bounty (Dual Pistol Acorn): taking it down pays out, even if it gets
  // back up.
  // Only on a zombie: a bounty on a plant (Disco baller with experimental
  // features) pays nothing, since the zombies don't collect sun.
  if (u.st.bounty && u.side === 'foe') { addSun(BOUNTY_SUN); say(`Bounty collected on ${u.name}: +${BOUNTY_SUN} sun!`); }
  // Peconalith's Idol (another living unit on the same side) brings it
  // straight back, as many times as it takes. Otherwise an extra life
  // (Skeleton's Reanimate, Holo spore, Come and get me) does, once.
  const idol = !u.grave && alliesOf(u).find(a => a !== u && has(a, 'idol'));
  if (idol || u.lives > 0) {
    if (!idol) u.lives--;
    // Idol saved it, so Come and get me's 1-turn life goes unused: drop it.
    else if (u.st.laststand && u.lives > 0) u.lives--;
    // A Zomboni's health is its armor, so it comes back with all of it.
    const solid = allArmor(u);
    u.hp = u.maxHp; u.armor = solid ? u.armorMax : 0; u.armorBroken = !solid; u.st = {}; u.puffRiders = 0; u.diving = false;
    say(idol ? `${idol.name}'s Idol brings ${u.name} back!` : `${u.name} gets right back up!`);
    sfx.heal();
    return;
  }
  // Potato Mine at level 15 (Out with a bang): whoever took it out gets
  // blasted. (Checked before its statuses are cleared, so Disabled stops it.)
  const bang = has(u, 'outWithABang') && u.lastHitBy;
  u.hp = 0; u.down = true; u.st = {}; u.diving = false;
  u.armed = false; u.airborne = false; u.aftershock = false; u.charged = false; u.skipNext = false;
  say(u.plant ? `${u.name} wilted!` : `${u.name} is defeated!`);
  sfx.wilt();
  if (u.side === 'foe') B.xp += u.def.xp;
  // Only a real fighter on the other side (not hail or the bobsled).
  if (bang && bang.side !== u.side && !bang.down && bang.hp != null) {
    say(`${u.name} goes out with a bang!`);
    hit(u, bang, BANG_POWER, { type: 'explosion', reaction: true });
  }
}

function heal(u, amount, quiet) {
  if (u.down || has(u, 'noHeal')) return 0;   // Peconalith can't be healed
  const n = Math.min(u.maxHp - u.hp, Math.round(amount));
  u.hp += n;
  if (n > 0 && !quiet) { say(`${u.name} heals ${n} HP.`); sfx.heal(); }
  return n;
}

function revive(u, part) {
  u.down = false;
  u.st = {};
  u.hp = Math.max(1, Math.round(u.maxHp * part));
  say(`${u.name} is back in the fight!`);
  sfx.heal();
}

// addStatus(): give a unit a status for some turns. Returns false if it
// didn't stick (wilted, or Bold against a debuff).
// A unit buffing ITSELF gets 1 extra turn, because its statuses tick
// down at the end of this very turn: Focus "for 2 turns" then really
// covers its next 2 turns.
function addStatus(t, key, turns) {
  if (t.down) return false;
  const bad = STATUS[key].bad;
  if (bad && has(t, 'bold')) { say(`${t.name} is Bold and shrugs it off!`); return false; }
  if (t === B.actor) turns += 1;
  t.st[key] = Math.max(t.st[key] || 0, turns);
  if (key === 'poison') t.lingered = false;
  // Garlic's Lingering stench: Poison lasts 1 extra turn on an enemy
  // that also has another debuff (once per Poison).
  if (bad && lingeringAgainst(t) && t.st.poison && !t.lingered && debuffCount(t) >= 2) {
    t.st.poison += 1;
    t.lingered = true;
  }
  say(`${t.name} gets ${STATUS[key].name}.`);
  return true;
}

// Is there a living Garlic (with Lingering stench) on the other side?
function lingeringFoe(t) {
  return (t.side === 'foe' ? B.allies : B.foes).find(g => !g.down && has(g, 'lingering'));
}
const lingeringAgainst = t => !!lingeringFoe(t);

// Garlic heals for half of all poison damage.
function lingerHeal(t, n) {
  const g = lingeringFoe(t);
  if (g) heal(g, n / 2, true);
}

// ---- Special move helpers (used by MOVES in data.js) ------------------------
function land(u) {
  u.airborne = false;
  let t = u.leapAt;
  if (!t || t.down) t = pick(livingFoes(u));
  u.leapAt = null;
  say(`${u.name} comes crashing down!`);
  if (t) hit(u, t, 18, { type: 'blunt', contact: true });
  flushTally();
  render();
}

function dragDown(u, t) {
  const mine = u.hp / u.maxHp;
  const theirs = t.hp / t.maxHp;
  if (mine >= theirs) { say(`${t.name} is already lower than ${u.name}. No effect!`); return; }
  const goal = isBig(t) ? (mine + theirs) / 2 : mine;
  const newHp = Math.max(1, Math.round(t.maxHp * goal));
  say(`${u.name} drags ${t.name} down ${t.hp - newHp} HP!`);
  t.hp = newHp;
  t.flash = true;
}

function countMines(u) {
  return alliesOf(u).filter(a => a.st.armed).length + (u.armed ? 1 : 0);
}

function detonate(u) {
  const mines = alliesOf(u).filter(a => a.st.armed);
  let count = mines.length;
  mines.forEach(a => { delete a.st.armed; a.mineBy = null; });
  if (u.armed) { u.armed = false; count++; }
  say(`${count} mine${count > 1 ? 's' : ''} go off!`);
  for (let i = 0; i < count; i++) livingFoes(u).forEach(t => hit(u, t, DETONATE_POWER, { type: 'explosion' }));
}

function plague(u, t) {
  debuffList().forEach(k => {
    if (!t.st[k]) return;
    livingFoes(u).filter(x => x !== t).forEach(x => {
      if (k === 'stun' && isBig(x)) return;
      if (addStatus(x, k, t.st[k]) && k === 'provoked') x.provokedBy = t.provokedBy;
    });
  });
}

// Flame shift: into a blazing form and back, keeping the same share of HP.
// Sunflower turns into its own Solar Blaze. Any other plant (Random mode)
// gets a blazing form of itself: half HP, double attack, 1.5x speed, with
// Solar Blaze's ability. Shifting back restores the stats it had before.
function flameShift(u) {
  const part = u.hp / u.maxHp;
  const name = u.name;
  if (!u.blaze) {
    u.unblazed = { name: u.name, maxHp: u.maxHp, atk: u.atk, spd: u.spd };
    u.blazeForm = u.def.blaze || {
      name: `Blazing ${u.name}`, color: PLANTS.sunflower.blaze.color, passive: PLANTS.sunflower.blaze.passive,
      hp: Math.max(1, Math.round(u.maxHp * 0.5)), atk: u.atk * 2, spd: Math.round(u.spd * 1.5),
    };
    const s = u.blazeForm;
    u.blaze = true;
    u.name = s.name; u.maxHp = s.hp; u.atk = s.atk; u.spd = s.spd;
  } else {
    const s = u.unblazed;
    u.blaze = false;
    u.name = s.name; u.maxHp = s.maxHp; u.atk = s.atk; u.spd = s.spd;
  }
  u.hp = Math.max(1, Math.round(u.maxHp * part));
  say(u.blaze ? `${name} bursts into ${u.name}!` : `${name} cools back into ${u.name}.`);
}

// How many uses a per-battle move (`uses`, like Holo spore) has left.
const usesLeft = (u, id) => (id in u.usesLeft ? u.usesLeft[id] : MOVES[id].uses);

// Torchwood's Flame on: is a living Torchwood standing right before this
// plant in the lineup?
function torchBehind(u) {
  if (!u.plant) return false;
  const front = B.allies[B.allies.indexOf(u) - 1];
  return !!front && !front.down && has(front, 'flameOn');
}

// Shroom shield's lent puffs: each hits the same enemy at half power (a
// random enemy if the move had no single target or the target fell).
function riderHits(u, mv, t) {
  for (let i = 0; i < u.puffRiders && !u.down; i++) {
    const target = mv.target === 'foe' && !t.down ? t : pick(livingFoes(u));
    if (!target) return;
    hit(u, target, mv.power * PUFF_RIDER, { type: 'spore' });
  }
}

// ---- Using a move -------------------------------------------------------
// canUse(): '' if the move can be used now, otherwise the reason.
function canUse(u, id) {
  const mv = moveFor(u, id);
  if (u.used[id]) return 'used';
  if (mv.uses && usesLeft(u, id) <= 0) return 'used up';
  if (mv.free && u.freeUsed[id]) return 'once per turn';
  if (u.cd[id]) return `wait ${u.cd[id]}`;
  if (u.plant && (mv.sun || 0) > B.sun) return `${mv.sun} sun`;
  if (mv.heal && u.blaze) return 'can\'t heal';
  if (mv.can) { const why = mv.can(u); if (why) return why; }
  if (needsTarget(mv) && !validTargets(u, mv).length) return 'no target';
  return '';
}

function validTargets(u, mv) {
  const ok = t => !mv.ok || mv.ok(u, t);
  if (mv.target === 'foe') {
    // A Provoked plant (Disco baller) can only aim at whoever provoked it,
    // while that one is still standing.
    const p = u.plant && u.st.provoked && u.provokedBy;
    if (p && !p.down && !p.airborne) return ok(p) ? [p] : [];
    // High noon: its single-target moves must go to the locked-on enemy.
    const l = u.plant && has(u, 'highNoon') && u.lockOn;
    if (l && !l.down && !l.airborne) return ok(l) ? [l] : [];
    return livingFoes(u).filter(ok);
  }
  if (mv.target === 'ally') return alliesOf(u).filter(ok);
  if (mv.target === 'otherAlly') return alliesOf(u).filter(t => t !== u && ok(t));
  // Two picks (Double shell donate): other plants, not the one already picked.
  if (mv.target === 'twoAllies') return alliesOf(u).filter(t => t !== u && t !== B.first && ok(t));
  if (mv.target === 'deadAlly') return alliesOf(u, true).filter(t => t.down);
  return [];
}

function doMove(u, id, t) {
  const mv = moveFor(u, id);
  B.phase = 'busy';
  if (u.plant) B.sun -= mv.sun || 0;
  if (mv.cd) u.cd[id] = mv.cd + 1;   // +1: it also ticks at the end of THIS turn
  if (mv.once) u.used[id] = true;
  const on = t && t !== u && needsTarget(mv) ? ` on ${t.name}` : '';
  say(`${u.name} uses ${mv.name}${on}!`);
  if (mv.uses) u.usesLeft[id] = usesLeft(u, id) - 1;
  // Fume shroom's Pierce: every attack goes through armor and shields.
  const o = { type: mv.type, contact: mv.contact, pierce: mv.pierce || has(u, 'pierceAll'), bust: mv.bust, slam: mv.slam, homing: mv.homing };
  if (u.chargeReady && mv.power) { o.mult = CHARGE_MULT; u.chargeReady = false; }
  // Bonk Choy at level 15 (First impression): its first attack each wave does 1.5x.
  if (u.impressReady && mv.power) { o.mult = (o.mult || 1) * IMPRESSION_MULT; u.impressReady = false; say(`${u.name} makes a first impression!`); }
  // Dolphin Rider's Dolphin hop: its first attack each wave hops over shields.
  if (u.hopReady && mv.power) { o.pierce = true; u.hopReady = false; say(`${u.name} hops over the shields!`); }
  // Vault on a plant: its first hit in the wave goes through armor.
  if (u.vaultReady && mv.power) { o.pierce = true; u.vaultReady = false; say(`${u.name} vaults over the armor!`); }
  // Torchwood's Flame on (or Kindle): non-contact, non-ice attacks turn to fire, 1.5x.
  if (mv.power && !mv.use && !o.contact && o.type !== 'ice' && (torchBehind(u) || u.st.kindled)) {
    o.type = 'fire';
    o.mult = (o.mult || 1) * TORCH_MULT;
  }
  // Water: an attack that makes contact steps the attacker into the water,
  // one that doesn't steps it out. A fire attack heats the water, a cold
  // (ice) one chills it.
  // Water-bodied zombies always stay in, and Cattail's lily pad keeps it out.
  if (B.water && mv.power) {
    const was = !!u.inWater;
    u.inWater = has(u, 'lilyPad') ? false : has(u, 'waterBodied') ? true : !!o.contact;
    if (was !== u.inWater) say(`${u.name} ${u.inWater ? 'wades into' : 'climbs out of'} the water.`);
    if (o.type === 'fire') setWater('hot');
    if (o.type === 'ice') setWater('cold');
  }
  // Scorch (Fire pea): its attacks melt an icy floor.
  if (B.ice && mv.power && has(u, 'scorch')) { B.ice = 0; say(`${u.name} melts the icy floor!`); }
  if (mv.use) mv.use(u, t);
  else {
    // Puff shroom: every puff uses a damaging move, all on the same target.
    const times = has(u, 'swarm') ? puffCount(u) : 1;
    for (let i = 0; i < times && !u.down && livingFoes(u).length; i++) {
      if (mv.target === 'foe' && t.down) break;
      attackWith(u, mv, t, o);
    }
    // Puffs lent by Shroom shield hit along at half power.
    if (u.puffRiders && mv.power) riderHits(u, mv, t);
    // Peashooter at level 15 (Pea barrage chance): a single-target attack
    // sometimes fires 4 more peas at the same enemy.
    if (has(u, 'peaBarrage') && mv.power && mv.target === 'foe' && !t.down && !u.down && chance(PEA_BARRAGE_CHANCE)) {
      say(`${u.name} fires a pea barrage!`);
      for (let i = 0; i < PEA_BARRAGE_SHOTS && !t.down; i++) hit(u, t, MOVES.pea_shot.power, { type: 'blunt' });
    }
  }
  if (mv.after && !u.down) mv.after(u, t);
  flushTally();
  // A `free` move (Reload) doesn't use up the turn: pick again.
  if (mv.free && !u.down) {
    u.freeUsed[id] = true;
    if (!resolveEnd()) { B.phase = 'pick'; render(); }
    return;
  }
  render();
  afterAction(u);
}

function attackWith(u, mv, t, o) {
  const n = mv.hits || 1;
  if (mv.target === 'allFoes') {
    livingFoes(u).forEach(x => { for (let i = 0; i < n && !u.down; i++) hit(u, x, mv.power, o); });
    return;
  }
  if (mv.target === 'randomFoes') {
    for (let i = 0; i < n && !u.down; i++) {
      const list = livingFoes(u);
      if (!list.length) break;
      hit(u, pick(list), mv.power, o);
    }
    return;
  }
  const row = livingFoes(u);
  const at = row.indexOf(t);
  for (let i = 0; i < n && !u.down && !t.down; i++) hit(u, t, mv.power, o);
  // Adjacent (Giant fume): the enemy standing next to the target, the one
  // after it if there is one, else the one before.
  if (mv.adjacent) {
    const next = row[at + 1] || row[at - 1];
    if (next && next !== t && !next.down && !u.down) hit(u, next, mv.power, o);
  }
  // Chains: extra enemies, picked at random.
  const electric = o.type === 'electric';
  const chains = (mv.chain || 0) + (electric && u.charged ? 2 : 0);
  if (electric) u.charged = false;
  const others = shuffle(livingFoes(u).filter(x => x !== t));
  others.slice(0, chains).forEach(x => { if (!u.down) hit(u, x, mv.power, o); });
  // Lightning Reed's Conductor: one more enemy at half power.
  const extra = others[chains];
  if (electric && extra && has(u, 'conductor') && !u.down) hit(u, extra, mv.power, Object.assign({}, o, { mult: (o.mult || 1) * CONDUCTOR_PART }));
}

// ---- The player's choices (called from input.js) ---------------------------
function playerMove(id) {
  if (!B || B.phase !== 'pick' && B.phase !== 'target') return;
  const u = B.actor;
  const why = canUse(u, id);
  if (why) { B.info = `Can't use that now (${why}).`; return render(); }
  const mv = moveFor(u, id);
  B.info = '';
  if (needsTarget(mv)) {
    B.phase = 'target';
    B.pick = id;
    render();
  } else doMove(u, id, u);
}

// Right-click on Big puff: switch to its other version (saved for later
// battles too). Each version keeps its own cooldown.
function switchMoveVersion(u, id) {
  if (!B || B.phase !== 'pick' || B.actor !== u) return;
  const i = u.moves.indexOf(id);
  if (i < 0) return;
  u.moves[i] = switchVersion(u.id, id);
  const mv = MOVES[u.moves[i]];
  B.info = `${mv.name}: now the ${mv.sun ? `${mv.sun}-sun` : 'free'} version.`;
  render();
}

function playerTarget(uid) {
  if (!B || B.phase !== 'target') return false;
  const u = B.actor;
  const mv = moveFor(u, B.pick);
  const t = validTargets(u, mv).find(x => x.uid === uid);
  if (!t) return false;
  // A move with two picks: remember the first and wait for the second
  // (unless nobody else is left to pick).
  if (mv.target === 'twoAllies' && !B.first) {
    B.first = t;
    if (validTargets(u, mv).length) { render(); return true; }
    doMove(u, B.pick, null);
    B.first = null;
    return true;
  }
  doMove(u, B.pick, t);
  B.first = null;
  return true;
}

function cancelPick() {
  if (B && B.phase === 'target') { B.phase = 'pick'; B.pick = null; B.first = null; render(); }
}

function soakSun() {
  if (!B || B.phase !== 'pick' && B.phase !== 'target') return;
  B.phase = 'busy';
  addSun(WAIT_SUN);
  say(`${B.actor.name} soaks up ${WAIT_SUN} sun.`);
  afterAction(B.actor);
}

// ---- The zombie AI -----------------------------------------------------------
// Who a zombie attacks: a Provoked zombie goes for its Squash, otherwise
// a taunting plant, otherwise anyone. Pole Vaulters ignore all of that.
// Dancers fighting for the plants (Random mode) use this too; nobody on
// its own ever targets a grave.
function aiTarget(u) {
  const plants = livingFoes(u).filter(t => !t.grave);
  if (!plants.length) return null;
  // Peconalith (steadfast): a zombie that picks it can't be pulled away.
  const first = pick(plants);
  if (has(first, 'steadfast')) return first;
  if (!has(u, 'vault')) {
    if (u.st.provoked && plants.includes(u.provokedBy)) return u.provokedBy;
    const taunters = plants.filter(p => p.st.taunt);
    if (taunters.length) return pick(taunters);
  }
  return pick(plants);
}

function aiAct(u) {
  // Ready moves: off cooldown, and with someone to use them on (Cheer
  // needs another zombie).
  const others = alliesOf(u).filter(a => a !== u);
  // A move with `ok` (Shark circle: someone in the water) needs a fitting target.
  const fits = m => livingFoes(u).filter(t => !t.grave && (!MOVES[m].ok || MOVES[m].ok(u, t)));
  const ready = u.moves.filter(m => !u.cd[m] && (MOVES[m].target !== 'otherAlly' || others.length) && (!MOVES[m].ok || fits(m).length));
  let id;
  if (u.id === 'roguebonk') {
    // Rogue Bonk Choy trains, then throws its Wind-up punch.
    if (!u.st.power && ready.includes('training')) id = 'training';
    else if (ready.includes('r_wind_up')) id = 'r_wind_up';
    else id = 'rapid_jab';
  } else {
    // Moves with a cooldown are the special ones: use them when ready.
    const specials = ready.filter(m => MOVES[m].cd);
    id = specials.length ? pick(specials) : pick(ready);
  }
  // Nothing it can use right now (every move waiting or without a target).
  if (!id) { say(`${u.name} waits.`); return afterAction(u); }
  const mv = MOVES[id];
  const t = mv.target === 'foe' ? (mv.ok ? pick(fits(id)) : aiTarget(u)) : mv.target === 'otherAlly' ? pick(others) : u;
  if (!t) { say(`${u.name} can't reach anyone!`); return afterAction(u); }
  doMove(u, id, t);
}

// ---- Ending a battle -----------------------------------------------------------
// Every plant you own gets all the XP, in the team or on the bench. The
// plants that fought in the battle (the team) get TEAM_BONUS_XP more.
function shareXp(amount, bonus) {
  const lines = [];
  if (amount <= 0) return lines;
  const team = teamIds();
  Object.keys(progress.owned).forEach(id => {
    if (!PLANTS[id]) return;
    lines.push(...giveXp(id, team.includes(id) ? amount + bonus : amount));
  });
  return lines;
}

function winBattle() {
  B.over = true;
  B.phase = 'over';
  const first = !progress.beaten[B.key];
  progress.beaten[B.key] = true;
  // A win in fewer rounds than the battle's `par` counts toward Dual
  // Pistol Acorn's secret (the Pool).
  const wasOpen = secretPoolOpen();
  const quick = B.def.par && B.round < B.def.par;
  const counted = !!(progress.fastWins && progress.fastWins[B.key]);
  if (quick) progress.fastWins = Object.assign({}, progress.fastWins, { [B.key]: true });
  const lines = [];
  // Say when a win beat the quick draw, with the count so far (owner,
  // 2026-12-21), until the secret path has opened.
  if (quick && !wasOpen) {
    const n = Object.keys(progress.fastWins).filter(k => BATTLES[k] && BATTLES[k].par).length;
    lines.push(`Quick draw! Won in ${B.round} rounds, under ${B.def.par}${counted ? ' (this fight already counted)' : ''}. ${Math.min(n, ACORN_FAST_WINS)} of ${ACORN_FAST_WINS}.`);
  }
  // The Pool's stages: the first win lets these plants grow to level 15.
  // (Said before the XP, which can now take them past 10.)
  if (first) (B.def.cap15 || []).filter(id => progress.owned[id]).forEach(id => lines.push(`${PLANTS[id].name} can now grow to level 15!`));
  // A refight (a battle won before) gives REFIGHT_XP (half) of the XP. The
  // Pool's battles give more (`xpMult`).
  const earned = B.xp * (B.def.xpMult || 1);
  const xp = Math.round(first ? earned : earned * REFIGHT_XP);
  const bonus = Math.round(xp * TEAM_BONUS_XP);
  lines.push(`+${xp} XP for every plant${first ? '' : ' (refight: half XP)'}.`, `+${bonus} bonus XP for the plants that fought.`, ...shareXp(xp, bonus));
  if (!wasOpen && secretPoolOpen()) lines.push('Somewhere by the pool, a cowboy hat tips your way... (a new path has opened)');
  // The plant this battle gives (shuffled in Random mode).
  const reward = rewardFor(B.key);
  if (first && reward && unlockPlant(reward, B.key)) {
    lines.push(`${PLANTS[reward].name} joined your garden at level ${progress.owned[reward].lvl}!`);
    sfx.unlock();
  } else sfx.win();
  saveProgress();
  render();
  showResult(true, lines);
}

function loseBattle() {
  B.over = true;
  B.phase = 'over';
  // Losing gives no XP: only beaten battles count.
  const lines = [];
  saveProgress();
  sfx.lose();
  render();
  showResult(false, lines);
}

function giveUp() {
  if (!B || B.over) return;
  B.over = true;
  goMap();
}
