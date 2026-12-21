/* =====================================================================
   save.js: your progress (plants, team, beaten battles, where you are)
   and the rules for leveling up and unlocking plants.

   There are SAVE_FILES save files (15). File 1 is saved in the browser
   under "backyardbrawl:save2", the key the single save always used, so
   the save players already had simply became file 1 (owner, 2026-12-20:
   "the player's current file becomes save 1 instead of deleted"). Files
   2 to 15 are "save2-2" to "save2-15". The file being played is remembered
   under "backyardbrawl:file".
   loadProgress() keeps EVERY key it finds in an old save, even ones it
   doesn't know, so a newer or older version of the game never throws
   anything away.
   ===================================================================== */

// Which saved key holds file 1. It was 'save' until 2026-11-24,
// when world 1's levels were redone and the owner asked to reset
// everyone's progress once. Moving to a new key starts everyone fresh,
// but the old save is NOT deleted: it's still in the browser under
// "backyardbrawl:save" in case it's ever wanted back.
const SAVE_KEY = 'save2';
const fileKey = n => (n === 1 ? SAVE_KEY : `${SAVE_KEY}-${n}`);
let saveFile = 1;   // the save file being played (1 to SAVE_FILES)

// A fresh game. `random` is Random mode's choices (random.js), or null
// for a normal game.
function newProgress(random = null) {
  const prog = {
    owned: {},                   // { plant id: { lvl, xp, equip: [move ids], alt: { move: version } } }
    team: [],                    // the plants you bring into battle (up to 5)
    beaten: {},                  // { battle key: true }
    world: 'lawn',               // which map you're on (see WORLDS in world.js)
    pos: findStart(),            // { x, y } on that map
    posBy: {},                   // { world: { x, y } }: where you left the other maps
    graveSteps: 0,               // the Night Yard's grave puzzle: graves visited in the right order
    introSeen: false,
    random,                      // Random mode's choices, made once when the file starts
  };
  startersOf(random).forEach(id => { prog.owned[id] = { lvl: 1, xp: 0, equip: startingMoves(id, 1, prog) }; });
  prog.team = startersOf(random).slice();
  return prog;
}

// Where the "@" is on a map (the Lawn unless another map is given).
function findStart(map = LAWN_MAP) {
  for (let y = 0; y < map.length; y++) {
    const x = map[y].indexOf('@');
    if (x >= 0) return { x, y };
  }
  return { x: 1, y: 1 };
}

// `progress` starts as null so plantDef() (random.js) can tell no file is
// loaded yet while this first fresh progress is being made.
let progress = null;
progress = newProgress();

function hasSave(n = saveFile) {
  return store.get(fileKey(n), null) != null;
}

// Load a save file (and remember it as the one being played).
function loadProgress(n = saveFile) {
  saveFile = n;
  store.set('file', n);
  const saved = store.get(fileKey(n), null);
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
  store.set(fileKey(saveFile), progress);
}

// Start a new game in save file n (replacing what was in it).
function startFile(n, random) {
  saveFile = n;
  store.set('file', n);
  progress = newProgress(random);
  saveProgress();
}

// One line about a save file, for the save file screen.
function fileSummary(n) {
  const s = store.get(fileKey(n), null);
  if (!s || typeof s !== 'object' || !s.owned) return null;
  const lv = Object.values(s.owned).map(o => o.lvl || 1);
  const where = (WORLDS[s.world] || WORLDS.lawn).name;
  const found = Object.keys(s.owned).filter(id => PLANTS[id]).length;
  return `${where} · Lv ${Math.min(...lv)}-${Math.max(...lv)} · Plants ${found}/${plantList(s).length} · ${randomText(s.random)}`;
}

// ---- Moves --------------------------------------------------------------
// In Random mode a plant's moves and ability come from plantDef()
// (random.js), so these always ask it instead of PLANTS.
// The moves a plant knows at a level (in the order it learns them).
function knownMoves(id, lvl, prog = progress) {
  return plantDef(id, prog).learn.filter(([at]) => lvl >= at).map(([, m]) => m);
}

// How many moves a plant can bring (Puff shroom only gets 3). A function
// declaration (not a const), because newProgress() runs before this line.
function maxMovesOf(id, prog = progress) {
  return plantDef(id, prog).maxMoves || MAX_MOVES;
}

// A new plant starts with its first known moves equipped.
function startingMoves(id, lvl, prog = progress) {
  return knownMoves(id, lvl, prog).slice(0, maxMovesOf(id, prog));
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
  const entry = plantDef(id).learn.find(([, l]) => l === m || MOVES[l].alt === m);
  return entry ? entry[1] : m;
}

// The moves a plant has turned on, as learned. A saved move that no
// longer exists is skipped here (not deleted from the save). Peconalith
// (`fixedMoves`) always has every move it knows, while that's 4 or fewer.
function equippedBase(id) {
  const own = progress.owned[id];
  if (bringsAll(id)) return knownMoves(id, own ? own.lvl : 1);
  const list = (own && own.equip || []).filter(m => MOVES[m]);
  return list.length ? list : startingMoves(id, own ? own.lvl : 1);
}

// Peconalith (`fixedMoves`) brings every move it knows "until levels past
// 10 exist" (owner): once it knows more than MAX_MOVES (Big bash at level
// 13), it picks its moves like everyone else.
function bringsAll(id) {
  const own = progress.owned[id];
  return !!plantDef(id).fixedMoves && knownMoves(id, own ? own.lvl : 1).length <= MAX_MOVES;
}

// The moves a plant brings into battle, in the versions it picked.
function equipped(id) {
  return equippedBase(id).map(m => moveVersion(id, m));
}

// Team screen: turn a move on or off. Returns a message if it can't.
function toggleMove(id, move) {
  if (bringsAll(id)) return `${PLANTS[id].name} always brings every move it knows.`;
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

// One plant's cap: the world's cap, but only up to PLAIN_CAP (10) until
// that plant's own stage is beaten (CAP15_STAGE in world.js; owner,
// 2026-12-18: going past 10 is unlocked for EACH plant).
function capFor(id) {
  const stage = CAP15_STAGE[id];
  return Math.min(levelCap(), stage && progress.beaten[stage] ? 15 : PLAIN_CAP);
}

function giveXp(id, amount) {
  const own = progress.owned[id];
  const lines = [];
  const cap = capFor(id);
  if (!own || own.lvl >= cap) return lines;
  own.xp += Math.round(amount);
  while (own.lvl < cap && own.xp >= xpToNext(own.lvl)) {
    own.xp -= xpToNext(own.lvl);
    own.lvl++;
    lines.push(`${PLANTS[id].name} reached level ${own.lvl}!`);
    plantDef(id).learn.filter(([at]) => at === own.lvl).forEach(([, m]) => {
      lines.push(`${PLANTS[id].name} learned ${MOVES[m].name}!`);
      const list = equippedBase(id);
      if (!bringsAll(id) && list.length < maxMovesOf(id) && !list.includes(m)) own.equip = list.concat(m);
    });
  }
  if (own.lvl >= cap) own.xp = 0;
  return lines;
}

// unlockPlant gives you a new plant and puts it in the team if there's
// room. On the Lawn it joins at your best plant's level (JOIN_BELOW_BEST);
// one won in the Night Yard or the Pool (`key`, the battle that gave it)
// joins at LATE_JOIN_LEVEL (owner, 2026-12-21: level 5).
function unlockPlant(id, key) {
  if (progress.owned[id]) return false;
  const best = Math.max(1, ...Object.values(progress.owned).map(o => o.lvl));
  const start = key && worldOfKey(key) !== 'lawn' ? LATE_JOIN_LEVEL : Math.max(1, best - JOIN_BELOW_BEST);
  // ...but never above its own cap.
  const lvl = Math.min(capFor(id), start);
  progress.owned[id] = { lvl, xp: 0, equip: startingMoves(id, lvl) };
  if (teamIds().length < MAX_TEAM) progress.team.push(id);
  saveProgress();
  return true;
}
