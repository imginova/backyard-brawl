/* =====================================================================
   save.js: your progress (plants, team, beaten battles, where you are)
   and the rules for leveling up and unlocking plants.

   Progress is saved in the browser under the key "backyardbrawl:save2".
   loadProgress() keeps EVERY key it finds in an old save, even ones it
   doesn't know, so a newer or older version of the game never throws
   anything away.
   ===================================================================== */

// Which saved key holds your progress. It was 'save' until 2026-11-24,
// when world 1's levels were redone and the owner asked to reset
// everyone's progress once. Moving to a new key starts everyone fresh,
// but the old save is NOT deleted: it's still in the browser under
// "backyardbrawl:save" in case it's ever wanted back.
const SAVE_KEY = 'save2';

function newProgress() {
  const owned = {};
  STARTERS.forEach(id => { owned[id] = { lvl: 1, xp: 0, equip: startingMoves(id, 1) }; });
  return {
    owned,                       // { plant id: { lvl, xp, equip: [move ids], alt: { move: version } } }
    team: STARTERS.slice(),      // the plants you bring into battle (up to 5)
    beaten: {},                  // { battle key: true }
    world: 'lawn',               // which map you're on (see WORLDS in world.js)
    pos: findStart(),            // { x, y } on that map
    posBy: {},                   // { world: { x, y } }: where you left the other maps
    graveSteps: 0,               // the Night Yard's grave puzzle: graves visited in the right order
    introSeen: false,
  };
}

// Where the "@" is on a map (the Lawn unless another map is given).
function findStart(map = LAWN_MAP) {
  for (let y = 0; y < map.length; y++) {
    const x = map[y].indexOf('@');
    if (x >= 0) return { x, y };
  }
  return { x: 1, y: 1 };
}

let progress = newProgress();

function hasSave() {
  return store.get(SAVE_KEY, null) != null;
}

function loadProgress() {
  const saved = store.get(SAVE_KEY, null);
  progress = newProgress();
  if (saved && typeof saved === 'object') {
    // Copy every saved key over the fresh defaults (unknown keys too).
    Object.assign(progress, saved);
    progress.owned = Object.assign({}, saved.owned || {});
    progress.beaten = Object.assign({}, saved.beaten || {});
  }
  // A team with no usable plants in it (shouldn't happen) gets the plants you own.
  if (!teamIds().length) progress.team = Object.keys(progress.owned).filter(id => PLANTS[id]).slice(0, MAX_TEAM);
}

// The team's plants that this version of the game knows. A plant from a
// newer version stays in the saved team, it just doesn't fight here.
function teamIds() {
  return (progress.team || []).filter(id => progress.owned[id] && PLANTS[id]);
}

function saveProgress() {
  store.set(SAVE_KEY, progress);
}

// ---- Moves --------------------------------------------------------------
// The moves a plant knows at a level (in the order it learns them).
function knownMoves(id, lvl) {
  return PLANTS[id].learn.filter(([at]) => lvl >= at).map(([, m]) => m);
}

// How many moves a plant can bring (Puff shroom only gets 3). A function
// declaration (not a const), because newProgress() runs before this line.
function maxMovesOf(id) {
  return PLANTS[id].maxMoves || MAX_MOVES;
}

// A new plant starts with its first known moves equipped.
function startingMoves(id, lvl) {
  return knownMoves(id, lvl).slice(0, maxMovesOf(id));
}

// Moves with two versions (Big puff): the version this plant uses. The
// choice is saved per plant in `alt`, keyed by the move it learned.
function moveVersion(id, m) {
  const own = progress.owned[id];
  const v = own && own.alt && own.alt[m];
  return v && MOVES[v] ? v : m;
}

// The learned move a version belongs to ('big_puff_sun' -> 'big_puff').
function baseMove(id, m) {
  const entry = PLANTS[id].learn.find(([, l]) => l === m || MOVES[l].alt === m);
  return entry ? entry[1] : m;
}

// The moves a plant has turned on, as learned. A saved move that no
// longer exists is skipped here (not deleted from the save). Peconalith
// (`fixedMoves`) always has every move it knows.
function equippedBase(id) {
  const own = progress.owned[id];
  if (PLANTS[id].fixedMoves) return knownMoves(id, own ? own.lvl : 1);
  const list = (own && own.equip || []).filter(m => MOVES[m]);
  return list.length ? list : startingMoves(id, own ? own.lvl : 1);
}

// The moves a plant brings into battle, in the versions it picked.
function equipped(id) {
  return equippedBase(id).map(m => moveVersion(id, m));
}

// Team screen: turn a move on or off. Returns a message if it can't.
function toggleMove(id, move) {
  if (PLANTS[id].fixedMoves) return `${PLANTS[id].name} always brings every move it knows.`;
  const own = progress.owned[id];
  const max = maxMovesOf(id);
  const list = equippedBase(id).slice();
  const i = list.indexOf(move);
  if (i >= 0) {
    if (list.length === 1) return 'A plant needs at least one move.';
    list.splice(i, 1);
  } else {
    if (list.length >= max) return `Only ${max} moves at once: turn one off first.`;
    list.push(move);
  }
  own.equip = list;
  saveProgress();
  return '';
}

// Right-click on a move with two versions: switch to the other one.
// Returns the version now in use.
function switchVersion(id, m) {
  const base = baseMove(id, m);
  const own = progress.owned[id];
  own.alt = Object.assign({}, own.alt);
  own.alt[base] = MOVES[moveVersion(id, base)].alt;
  saveProgress();
  return own.alt[base];
}

// Team screen: put a plant in or out of the team.
function toggleTeam(id) {
  const i = progress.team.indexOf(id);
  if (i >= 0) {
    if (teamIds().length === 1) return 'You need at least one plant.';
    progress.team.splice(i, 1);
  } else {
    if (teamIds().length >= MAX_TEAM) return `Only ${MAX_TEAM} plants fit in a team.`;
    progress.team.push(id);
  }
  saveProgress();
  return '';
}

// Team screen: move a plant up (dir -1) or down (dir +1) in the lineup,
// the order your plants stand in on the battlefield.
function moveInTeam(id, dir) {
  const t = progress.team;
  const i = t.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= t.length) return;
  [t[i], t[j]] = [t[j], t[i]];   // swap the two places
  saveProgress();
}

// ---- XP and unlocks ------------------------------------------------------
// giveXp adds XP to one plant and returns lines like "Peashooter reached
// level 3!" and "...learned Quick shot!". A newly learned move is put
// straight into a free move slot, if there is one.
// The level cap right now: the cap of the furthest world you've reached
// (WORLD_CAPS in config.js, worldOpen in world.js).
function levelCap() {
  return Math.max(...WORLD_ORDER.filter(worldOpen).map(w => WORLD_CAPS[w]));
}

function giveXp(id, amount) {
  const own = progress.owned[id];
  const lines = [];
  const cap = levelCap();
  if (!own || own.lvl >= cap) return lines;
  own.xp += Math.round(amount);
  while (own.lvl < cap && own.xp >= xpToNext(own.lvl)) {
    own.xp -= xpToNext(own.lvl);
    own.lvl++;
    lines.push(`${PLANTS[id].name} reached level ${own.lvl}!`);
    PLANTS[id].learn.filter(([at]) => at === own.lvl).forEach(([, m]) => {
      lines.push(`${PLANTS[id].name} learned ${MOVES[m].name}!`);
      const list = equippedBase(id);
      if (!PLANTS[id].fixedMoves && list.length < maxMovesOf(id) && !list.includes(m)) own.equip = list.concat(m);
    });
  }
  if (own.lvl >= cap) own.xp = 0;
  return lines;
}

// unlockPlant gives you a new plant, one level below your best plant
// (JOIN_BELOW_BEST), and puts it in the team if there's room.
function unlockPlant(id) {
  if (progress.owned[id]) return false;
  const best = Math.max(1, ...Object.values(progress.owned).map(o => o.lvl));
  const lvl = Math.max(1, best - JOIN_BELOW_BEST);
  progress.owned[id] = { lvl, xp: 0, equip: startingMoves(id, lvl) };
  if (teamIds().length < MAX_TEAM) progress.team.push(id);
  saveProgress();
  return true;
}
