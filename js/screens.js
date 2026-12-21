/* =====================================================================
   screens.js: every screen except the battle itself.

     title     the title screen
     files     the save files, and starting a new game (Normal or Random)
     map       the Lawn you walk around (plus its message box, which
               also asks "ready to fight?")
     team      pick your team and each plant's moves
     battle    drawn by render.js
   Plus two overlays that cover the screen: the battle result and
   How to play.
   ===================================================================== */

let currentScreen = 'title';   // not called `screen`: that name is taken by the browser

function show(name) {
  currentScreen = name;
  ['title', 'files', 'map', 'team', 'quests', 'battle'].forEach(s => { $('scr-' + s).hidden = s !== name; });
}

// ---- Title ------------------------------------------------------------------
function goTitle() {
  show('title');
  $('titleArt').textContent = TITLE_ART.join('\n');
  $('btnContinue').hidden = !hasSave();
  $('btnContinue').textContent = `Continue (file ${saveFile})`;
}

// ---- Save files ------------------------------------------------------------------
// newFor: the file a new game is being set up for (the New game panel is
// open), and eraseArmed: the file whose "New game" was clicked once while
// it still had a save, so the next click really erases it.
let newFor = 0;
let eraseArmed = 0;

function goFiles() {
  show('files');
  newFor = 0;
  eraseArmed = 0;
  renderFiles();
}

function renderFiles() {
  const rows = [];
  for (let n = 1; n <= SAVE_FILES; n++) {
    const sum = fileSummary(n);
    const newLabel = eraseArmed === n ? `Erase file ${n} and start over? Click again` : 'New game';
    rows.push(`<div class="frow ${n === saveFile ? 'sel' : ''}">
      <span class="fnum">File ${n}</span>
      <span class="fsum">${sum ? esc(sum) : '<span class="dim">Empty</span>'}</span>
      ${sum ? `<button data-play="${n}">Play</button>` : ''}
      <button data-new="${n}">${newLabel}</button>
    </div>`);
  }
  $('f-list').innerHTML = rows.join('');
  $('f-new').hidden = !newFor;
  if (newFor) {
    $('f-newTitle').textContent = `New game in file ${newFor}`;
    const random = document.querySelector('input[name="mode"]:checked').value === 'random';
    $('f-random').hidden = !random;
  }
}

// "New game" on a file: a file with a save needs a second click first.
function askNewGame(n) {
  if (hasSave(n) && eraseArmed !== n) {
    eraseArmed = n;
    newFor = 0;
    renderFiles();
    return;
  }
  eraseArmed = 0;
  newFor = n;
  $('f-newMsg').textContent = '';
  renderFiles();
}

// "Start": make the new game with the chosen mode and walk onto the Lawn.
function startNewGame() {
  if (!newFor) return;
  let random = null;
  if (document.querySelector('input[name="mode"]:checked').value === 'random') {
    random = rollRandom({
      unlocks: document.querySelector('input[name="unlocks"]:checked').value,
      moves: $('f-moves').checked,
      abilities: $('f-abilities').checked,
      zombies: $('f-zombies').checked,
      gimmicks: $('f-gimmicks').checked,
      experimental: $('f-experimental').checked,
    });
    if (!random) { $('f-newMsg').textContent = 'Turn on at least one random option (or pick Normal).'; return; }
  }
  startFile(newFor, random);
  goMap();
}

function playFile(n) {
  loadProgress(n);
  goMap();
}

// ---- The map ------------------------------------------------------------------
// mapMsg is the message box under the map: { text, battle } where
// `battle` is the key of a battle waiting for "Fight!".
let mapMsg = null;

// The Pool's epic quests are Q, U, V and W.
const BATTLE_CLASS = { B: 't-boss', R: 't-rogue', S: 't-secret', Q: 't-epic', U: 't-epic', V: 't-epic', W: 't-epic' };

// The world you're in (WORLDS in world.js). An unknown one (a save from a
// newer version) falls back to the Lawn.
const curWorld = () => WORLDS[progress.world] || WORLDS.lawn;

function tileAt(x, y) {
  return (curWorld().map[y] || '')[x] || '#';
}

// The battle a tile starts, if any ('1' on the Night Yard is 'n1').
const battleKey = ch => (/[0-9BRSQUVW]/.test(ch) ? curWorld().prefix + ch : null);
// The Pool's secret (Dual Pistol Acorn's stage S and its path y) stays
// hidden until 3 quick wins (secretPoolOpen in world.js).
const hiddenTile = ch => progress.world === 'pool' && (ch === 'y' || ch === 'S') && !secretPoolOpen();
function isBattleTile(ch) {
  return !hiddenTile(ch) && !!BATTLES[battleKey(ch)];
}

function canWalk(x, y) {
  const ch = tileAt(x, y);
  if (ch === 'x') return !!progress.cryptOpen;   // the crypt gate, once opened
  if (ch === 'y') return !hiddenTile(ch);         // the Pool's hidden path
  return WALKABLE.includes(ch) || (isBattleTile(ch) && progress.beaten[battleKey(ch)]);
}

// How one tile is drawn: [character, CSS class].
function tileLook(ch) {
  if (hiddenTile(ch)) return ['"', 't-grass'];
  if (ch === 'y') return [':', 't-path'];
  if (isBattleTile(ch)) {
    // A beaten battle stays on the map, dimmed: step on it to fight again.
    if (progress.beaten[battleKey(ch)]) return [ch, 't-beaten'];
    return [ch, BATTLE_CLASS[ch] || 't-battle'];
  }
  if (PUZZLE_GRAVES[ch]) return ['+', 't-grave'];
  return {
    '#': ['#', 't-fence'], '"': ['"', 't-grass'], 'T': ['T', 't-tree'], '~': ['~', 't-pond'],
    'H': ['H', 't-house'], '%': ['%', 't-hedge'], '$': ['%', 't-hedge t-sus'], ':': [':', 't-path'],
    '.': ['.', 't-short'], '@': [':', 't-path'], '?': ['?', 't-sign'], 'G': ['G', 't-gate'],
    '+': ['+', 't-grave'], '*': ['*', 't-frost'], '=': ['=', 't-fence'], 'L': ['<', 't-gate'],
    'x': progress.cryptOpen ? [':', 't-path'] : ['x', 't-gate'],
  }[ch] || [ch, ''];
}

// Go to another world. Where you were is remembered, so coming back puts
// you where you left; the first visit starts at that map's "@".
function travel(world) {
  progress.posBy = Object.assign({}, progress.posBy, { [progress.world]: progress.pos });
  progress.world = world;
  progress.pos = progress.posBy[world] || findStart(WORLDS[world].map);
  fixPos();
  saveProgress();
}

// If the saved spot isn't somewhere you can stand any more (the Night
// Yard's map changed on 2026-12-19), go back to that map's start.
function fixPos() {
  const p = progress.pos;
  if (!p || !canWalk(p.x, p.y)) progress.pos = findStart(curWorld().map);
}

function renderMap() {
  const w = curWorld();
  document.querySelector('#scr-map .area').textContent = w.name;
  $('btnQuests').hidden = !questsOpen();
  $('m-map').classList.toggle('night', !!w.night);
  const { x: px, y: py } = progress.pos;
  $('m-map').innerHTML = w.map.map((row, y) => [...row].map((ch, x) => {
    if (x === px && y === py) return '<span class="t-player">@</span>';
    const [c, cls] = tileLook(ch);
    return `<span class="${cls}">${esc(c)}</span>`;
  }).join('')).join('\n');
  const box = $('m-msg');
  if (!mapMsg) {
    box.innerHTML = '<span class="dim">Arrow keys / WASD or the pad to walk. Bump into a red number to fight.</span>';
    return;
  }
  const buttons = mapMsg.battle
    ? `<div class="row"><button data-act="fight">Fight! (Enter)</button> <button data-act="notyet">Not yet (Esc)</button></div>`
    : '<div class="row"><button data-act="ok">OK</button></div>';
  box.innerHTML = `<div>${mapMsg.text}</div>${buttons}`;
}

function goMap() {
  B = null;
  show('map');
  fixPos();
  if (!progress.introSeen) {
    progress.introSeen = true;
    saveProgress();
    // The starting plants (random in Random mode with "all plants").
    const names = startersOf(progress.random).map(id => `<b>${esc(PLANTS[id].name)}</b>`);
    const random = progress.random ? ' This is a <b>Random</b> game: check the Team screen (T) to see what your plants can do.' : '';
    mapMsg = { text: `Zombies are shambling across the Lawn! You start with ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}. Walk east along the path and bump into the red <b>1</b> to fight. More plants join as you win.${random}` };
  }
  renderMap();
}

function moveMap(dx, dy) {
  if (mapMsg) { mapMsg = null; }
  const x = progress.pos.x + dx;
  const y = progress.pos.y + dy;
  const ch = tileAt(x, y);
  if (canWalk(x, y)) {
    progress.pos = { x, y };
    saveProgress();
    sfx.step();
    // Stepping onto a beaten battle offers a refight (walk on to skip it).
    if (isBattleTile(ch)) openPrebattle(battleKey(ch));
  } else if (isBattleTile(ch)) {
    openPrebattle(battleKey(ch));
  } else if (ch === '?') {
    mapMsg = { text: esc(curWorld().signs[`${y},${x}`] || 'The sign is too faded to read.') };
  } else if (ch === 'G' && progress.world === 'lawn') {
    // The Lawn's gate leads to the Night Yard once the boss is beaten.
    if (progress.beaten.B) {
      travel('night');
      mapMsg = { text: `You step through the gate into <b>the Night Yard</b>. Plants can now reach <b>level ${levelCap()}</b>. New zombies shuffle between the graves...` };
    } else mapMsg = { text: 'The gate is locked. Something big is guarding the Lawn...' };
  } else if (ch === 'G' && progress.world === 'night') {
    // The Night Yard's gate leads to the Pool once Disco Zombie is beaten.
    if (progress.beaten.nB) {
      travel('pool');
      mapMsg = { text: `You step through the gate into <b>the Pool</b>. Plants whose stage you beat here can reach <b>level ${levelCap()}</b> (the others stay at ${PLAIN_CAP} for now). Something splashes in the deep end...` };
    } else mapMsg = { text: 'The gate is locked. Music thumps somewhere behind it...' };
  } else if (ch === 'G') {
    mapMsg = { text: progress.beaten.pB ? esc(GATE_TEXT) : 'The gate is locked. A fin circles in the water nearby...' };
  } else if (ch === 'L') {
    // The road back to the previous world.
    const back = curWorld().back || 'lawn';
    travel(back);
    mapMsg = { text: `You head back to <b>${WORLDS[back].name === 'THE LAWN' ? 'the Lawn' : 'the Night Yard'}</b>.` };
  } else if (PUZZLE_GRAVES[ch]) {
    visitGrave(ch);
  } else if (ch === 'x') {
    mapMsg = { text: 'An iron gate, rusted shut. Old graves stand all around the yard...' };
  }
  renderMap();
}

// The Night Yard's grave puzzle: bump the four old graves oldest first.
// The right next grave moves you along; a wrong one starts you over.
function visitGrave(ch) {
  let text = esc(PUZZLE_GRAVES[ch]);
  if (!progress.cryptOpen) {
    if (PUZZLE_ORDER[progress.graveSteps || 0] === ch) {
      progress.graveSteps = (progress.graveSteps || 0) + 1;
      text += '<br>You pay your respects. A cold wind stirs.';
      if (progress.graveSteps >= PUZZLE_ORDER.length) {
        progress.cryptOpen = true;
        text += '<br><b>Somewhere below the yard, an iron gate creaks open...</b>';
        sfx.unlock();
      }
    } else if (progress.graveSteps) {
      progress.graveSteps = PUZZLE_ORDER[0] === ch ? 1 : 0;
      text += '<br>The wind dies down. Maybe you should start again.';
    }
    saveProgress();
  }
  mapMsg = { text };
}

// The area effects of a battle, for the "ready to fight?" box.
function areaText(def) {
  const parts = [];
  if (def.night) parts.push(`Night: ${SUN_INCOME - NIGHT_SUN_CUT} sun a round`);
  if (def.graves) parts.push('Graves');
  if (def.hail) parts.push('Hail');
  if (def.water) parts.push('Water');
  if (def.swarm) parts.push('Everyone has Swarm');
  return parts.join(' · ');
}

// The zombies in a wave, as they'll really show up (swapped with Random zombies).
const zombieList = wave => wave.map(id => ZOMBIES[zombieFor(id)].name).join(', ');

function openPrebattle(key) {
  const def = battleDef(key);   // with Random gimmicks, this file's gimmicks
  // A battle with `needs` (the Night Yard's boss) waits for those first.
  const left = (def.needs || []).filter(k => !progress.beaten[k]);
  if (left.length) {
    const done = def.needs.length - left.length;
    mapMsg = { text: `<b>${esc(def.name)}</b> won't come out yet: win every fight here first (${done}/${def.needs.length} done).` };
    sfx.click();
    return;
  }
  // An epic quest (owner, 2026-12-21) needs the Night Yard beaten and its
  // plant in your garden.
  if (def.forPlant && (!progress.beaten.nB || !progress.owned[def.forPlant])) {
    mapMsg = { text: `<b>${esc(def.name)}</b> <span class="t-epic">EPIC QUEST</span><br>A quest for <b>${esc(PLANTS[def.forPlant].name)}</b>. Come back once it's in your garden.` };
    sfx.click();
    return;
  }
  const waves = def.waves.map((w, i) => `${i + 1}) ${esc(zombieList(w))}`).join('<br>');
  const gift = rewardFor(key);   // shuffled in Random mode
  const reward = gift && !progress.owned[gift] ? `<br>Reward: <b>${esc(PLANTS[gift].name)}</b> joins your garden.` : '';
  // The plants this battle lets grow to level 15 (the Pool's stages).
  const caps = (def.cap15 || []).filter(id => progress.owned[id] && !progress.beaten[key]);
  const capLine = caps.length ? `<br>Win it and <b>${caps.map(id => esc(PLANTS[id].name)).join(', ')}</b> can grow to level 15.` : '';
  const tag = def.boss ? ' <span class="t-boss">BOSS</span>' : def.rogue ? ' <span class="t-rogue">ROGUE (optional, tougher than the boss)</span>'
    : def.secret ? ' <span class="t-secret">SECRET</span>' : def.epic ? ` <span class="t-epic">EPIC QUEST for ${esc(PLANTS[def.forPlant].name)}</span>` : '';
  const area = areaText(def);
  // Refights (owner, 2026-12-19): any beaten battle can be fought again for
  // REFIGHT_XP (half) of its XP.
  const again = progress.beaten[key] ? `<br><span class="dim">Already won. Fight again for ${Math.round(REFIGHT_XP * 100)}% XP?</span>` : '';
  // Dual Pistol Acorn's quick-draw: winning in fewer rounds than `par`.
  const par = def.par && !secretPoolOpen() ? `<br><span class="dim">Quick draw: win in under ${def.par} rounds${progress.fastWins && progress.fastWins[key] ? ' (done!)' : ''}.</span>` : '';
  mapMsg = { battle: key, text: `<b>${esc(def.name)}</b>${tag}${again}${area ? `<br><span class="dim">${area}</span>` : ''}<br>${waves}${reward}${capLine}${par}` };
  sfx.click();
}

function fight() {
  if (!mapMsg || !mapMsg.battle) return;
  const key = mapMsg.battle;
  mapMsg = null;
  startBattle(key);
}

// ---- Epic quests screen ------------------------------------------------------------
// The epic quests have their own screen instead of map tiles (owner,
// 2026-12-21). The button shows once the Night Yard is beaten (the first
// of a quest's two conditions); each quest also needs its plant.
const questsOpen = () => !!progress.beaten.nB;

function goQuests() {
  if (!questsOpen()) return;
  mapMsg = null;
  show('quests');
  renderQuests();
}

function renderQuests() {
  $('q-list').innerHTML = EPIC_QUESTS.map(key => {
    const def = battleDef(key);
    const plant = PLANTS[def.forPlant].name;
    const ready = !!progress.owned[def.forPlant];
    const won = progress.beaten[key];
    const area = areaText(def);
    const waves = def.waves.map((w, i) => `${i + 1}) ${esc(zombieList(w))}`).join('<br>');
    const status = won ? `<span class="good">Won! ${esc(plant)} can grow to level 15.</span>`
      : ready ? `Win it and <b>${esc(plant)}</b> can grow to level 15.`
      : `<span class="dim">Find ${esc(plant)} first.</span>`;
    const button = ready ? `<button data-quest="${key}">${won ? 'Fight again (half XP)' : 'Fight!'}</button>` : '';
    return `<div class="quest ${won ? 'done' : ''} ${ready ? '' : 'locked'}">
      <div><b class="t-epic">${esc(def.name)}</b> <span class="dim">for ${esc(plant)}</span></div>
      ${area ? `<div class="dim">${area}</div>` : ''}
      <div class="small">${waves}</div>
      <div>${status}</div>${button}
    </div>`;
  }).join('');
}

// ---- Team screen ------------------------------------------------------------------
let teamSel = 'peashooter';
let teamMsg = '';

function goTeam() {
  show('team');
  if (!progress.owned[teamSel]) teamSel = Object.keys(progress.owned)[0];
  teamMsg = '';
  renderTeam();
}

function renderTeam() {
  // plantList(): every plant this file can find (experimental ones too, in
  // a Random file that includes them; random.js).
  const plants = plantList();
  const ownedCount = plants.filter(id => progress.owned[id]).length;
  $('t-count').textContent = `Team ${teamIds().length}/${MAX_TEAM} · Plants found ${ownedCount}/${plants.length}`;
  // The lineup comes first, in battle order, with ^ and v to reorder it.
  // Then the plants on the bench, then the ones not found yet.
  const team = teamIds();
  const row = (id, i) => {
    const own = progress.owned[id];
    const inTeam = i >= 0;
    const order = inTeam
      ? `<span class="tpos">${i + 1}</span>
         <button class="tarrow" data-up="${id}" ${i === 0 ? 'disabled' : ''} title="Move up">^</button>
         <button class="tarrow" data-down="${id}" ${i === team.length - 1 ? 'disabled' : ''} title="Move down">v</button>`
      : '';
    // Flame on: the plant right after a Flame on plant (Torchwood) in the
    // lineup is the one it boosts.
    const torch = inTeam && i > 0 && plantDef(team[i - 1]).passive.flameOn ? team[i - 1] : null;
    const boost = torch ? ` <span class="tboost" title="Its attacks that don't make contact go through ${esc(PLANTS[torch].name)}: fire, 1.5x damage">&gt;&gt; fire from ${esc(PLANTS[torch].name)}</span>` : '';
    return `<div class="trow ${id === teamSel ? 'sel' : ''}">${order}
      <button class="tname ${PLANTS[id].color}" data-plant="${id}">${esc(PLANTS[id].name)} <span class="lvl">Lv${own.lvl}</span>${boost}</button>
      <button class="ttoggle ${inTeam ? 'on' : ''}" data-team="${id}">${inTeam ? 'In team' : 'Bench'}</button>
    </div>`;
  };
  const bench = plants.filter(id => progress.owned[id] && !team.includes(id));
  const missing = plants.filter(id => !progress.owned[id]);
  $('t-list').innerHTML = '<div class="thead">Lineup (battle order)</div>'
    + team.map((id, i) => row(id, i)).join('')
    + (bench.length ? '<div class="thead">Bench</div>' + bench.map(id => row(id, -1)).join('') : '')
    + missing.map(() => '<div class="trow dim">??? <span class="dim">(not found yet)</span></div>').join('');
  $('t-msg').textContent = teamMsg;
  $('t-detail').innerHTML = plantDetail(teamSel);
}

function plantDetail(id) {
  const p = plantDef(id);   // its random kit in Random mode
  const own = progress.owned[id];
  const eq = equippedBase(id);
  const xpLine = own.lvl >= capFor(id) ? `Level cap (${capFor(id)})` : `XP ${own.xp}/${xpToNext(own.lvl)} (cap ${capFor(id)})`;
  const blaze = p.blaze ? `<div class="dim">Solar Blaze form: HP ${p.blaze.hp} · Attack ${p.blaze.atk} · Speed ${p.blaze.spd} · ${esc(p.blaze.passive.name)}: ${esc(p.blaze.passive.desc)}</div>` : '';
  const moves = p.learn.map(([at, m]) => {
    const mv = MOVES[moveVersion(id, m)];   // Big puff: the version it uses
    if (own.lvl < at) {
      return `<div class="tmove locked"><span class="mname">Lv${at}: ${esc(mv.name)}</span>
        <span class="mmeta">${esc(moveMeta(mv))}</span><span class="mdesc">${esc(mv.desc)}</span></div>`;
    }
    const on = eq.includes(m);
    return `<button class="tmove ${on ? 'on' : ''}" data-move="${m}">
      <span class="mname">[${on ? 'x' : ' '}] ${esc(mv.name)} <span class="dim">Lv${at}</span></span>
      <span class="mmeta">${esc(moveMeta(mv))}</span><span class="mdesc">${esc(mv.desc)}</span></button>`;
  }).join('');
  return `<div class="dhead">
      <pre class="spr">${spriteHtml(id)}</pre>
      <div><div class="uname ${p.color}">${esc(p.name)} <span class="lvl">Lv${own.lvl}</span></div>
        <div>HP ${p.hp}${has({ def: p }, 'swarm') ? ' per puff' : ''} · Attack ${p.atk} · Speed ${p.spd}</div>
        <div class="dim">${xpLine}</div>
        <div><b>${esc(p.passive.name)}:</b> ${esc(p.passive.desc)}</div>${blaze}</div>
    </div>
    <div class="dim">${bringsAll(id) ? `${esc(p.name)} always brings every move it knows.`
      : `Moves equipped: ${eq.length}/${maxMovesOf(id)}. Click a move to turn it on or off.`}${p.learn.some(([, m]) => MOVES[m].alt) ? ' Right-click Big puff to switch versions.' : ''}</div>
    <div class="tmoves">${moves}</div>`;
}

// ---- Result overlay -----------------------------------------------------------------
function showResult(win, lines) {
  const box = $('overlayBox');
  const title = win ? '<h2 class="good">Victory!</h2>' : '<h2 class="bad">Your plants wilted...</h2>';
  const list = lines.map(l => `<div>${esc(l)}</div>`).join('');
  const buttons = win
    ? '<button data-act="tomap">Back to the Lawn</button>'
    : '<button data-act="retry">Try again</button> <button data-act="tomap">Back to the Lawn</button>';
  box.innerHTML = `${title}<div class="lines">${list}</div><div class="row">${buttons}</div>`;
  setTimeout(() => { $('overlay').hidden = false; }, 500 / battleSpeed);
}

function hideResult() {
  $('overlay').hidden = true;
}

function retryBattle() {
  const key = B && B.key;
  hideResult();
  if (key) startBattle(key);
}

// ---- How to play and sound ------------------------------------------------------------
function showHowto(on) {
  $('howto').hidden = !on;
}

function renderMute() {
  document.querySelectorAll('.btnMute').forEach(b => { b.textContent = muted ? 'Sound: off' : 'Sound: on'; });
}
