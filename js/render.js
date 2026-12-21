/* =====================================================================
   render.js: draws the battle screen from `B`.

   It only READS the battle state; it never changes the rules. render()
   is called after anything happens and simply rebuilds the HTML of the
   cards, the move buttons and the log.
   ===================================================================== */

// moveMeta(mv): the short line under a move's name, like
// "power 5x3 · blunt · contact · 50 sun · cd 2".
function moveMeta(mv) {
  const parts = [];
  if (mv.power) parts.push(`power ${mv.power}${mv.hits ? 'x' + mv.hits : ''}`);
  if (mv.type) parts.push(mv.type2 ? `${mv.type}/${mv.type2}` : mv.type);
  if (mv.power) parts.push(mv.contact ? 'contact' : 'no contact');
  if (mv.pierce) parts.push('pierces armor');
  if (mv.chain) parts.push(`chain ${mv.chain}`);
  if (mv.adjacent) parts.push('+ the enemy next to it');
  if (mv.target === 'allFoes') parts.push('every enemy');
  if (mv.target === 'randomFoes') parts.push('random enemies');
  parts.push(mv.sun ? `${mv.sun} sun` : 'free');
  if (mv.cd) parts.push(`cd ${mv.cd}`);
  if (mv.once) parts.push('once per battle');
  if (mv.uses) parts.push(`${mv.uses} uses per battle`);
  if (mv.free) parts.push("doesn't use the turn");
  return parts.join(' · ');
}

// The little tags on a card: statuses plus a few special states.
function chipsHtml(u) {
  const chips = Object.keys(u.st).map(k => {
    const s = STATUS[k];
    const turns = k === 'stun' ? '' : ' ' + u.st[k];
    return `<span class="chip ${s.bad ? 'bad' : 'good'}" title="${esc(s.desc)}">${esc(s.name)}${turns}</span>`;
  });
  if (u.armed) chips.push('<span class="chip good" title="The first enemy to hit it takes an explosion">Armed</span>');
  if (u.airborne) chips.push('<span class="chip good">In the air</span>');
  if (u.charged) chips.push('<span class="chip good">Charged</span>');
  if (u.aftershock) chips.push('<span class="chip good">Aftershock</span>');
  if (u.skipNext) chips.push('<span class="chip bad">Tired</span>');
  if (u.chargeReady) chips.push('<span class="chip bad">Charge</span>');
  if (u.firstRounds > 0) chips.push('<span class="chip good">Goes first</span>');
  // Taste test: how many times Chomper has bitten this enemy.
  if (u.tasted) chips.push(`<span class="chip bad" title="Chomper's hits on it are ${u.tasted * 25}% stronger">Tasted ${u.tasted}</span>`);
  // World 2.
  // Water (world 3): standing in it.
  if (inWaterOf(u)) chips.push(`<span class="chip" title="In the ${B.water} water">In water</span>`);
  if (B && [...B.foes, ...B.allies].some(x => !x.down && x.circling === u)) chips.push('<span class="chip bad" title="Shark circle: get out of the water before the shark\'s next turn, or take a big bite">Circled</span>');
  if (u.diving) chips.push('<span class="chip good" title="Only Slam moves, homing moves and the water can hurt it">Underwater</span>');
  if (has(u, 'swarm')) chips.push(`<span class="chip good">${puffCount(u)} puffs</span>`);
  if (has(u, 'growth')) chips.push(`<span class="chip good" title="${SUN_STAGES[u.stage].sun} sun a turn">Stage ${u.stage + 1}</span>`);
  if (u.lives) chips.push('<span class="chip good" title="Comes straight back the next time it falls">Extra life</span>');
  if (u.puffRiders) chips.push(`<span class="chip good" title="Lent puffs hit along with its attacks">Puff x${u.puffRiders}</span>`);
  if (u.enraged) chips.push('<span class="chip bad" title="Power and speed 15 for the rest of the battle">Enraged</span>');
  // High noon: the enemy a plant has locked onto.
  if (B && !u.plant && B.allies.some(a => !a.down && a.lockOn === u && has(a, 'highNoon'))) chips.push('<span class="chip bad" title="High noon: the locked-on plant must shoot it">Locked on</span>');
  return chips.join('');
}

function unitCard(u, targets) {
  const color = u.blaze ? u.blazeForm.color : u.def.color;
  const pct = Math.max(0, u.hp) / u.maxHp * 100;
  const classes = ['unit', u.side];
  if (u === B.actor) classes.push('acting');
  if (u.down) classes.push('down');
  if (targets.includes(u)) classes.push('can-target');
  if (u.flash) classes.push('hurt');
  u.flash = false;
  const lvl = u.plant ? ` <span class="lvl">Lv${u.lvl}</span>` : u.boss ? ' <span class="lvl boss">BOSS</span>' : u.rogue ? ' <span class="lvl boss">ROGUE</span>' : '';
  // Puff shroom's health bar shows one segment per puff.
  const segs = has(u, 'swarm') && !u.down ? ` style="--segs:${Math.max(1, puffCount(u))}"` : '';
  const armor = u.armor > 0
    ? `<div class="bar armor"><i style="width:${Math.min(100, u.armor / Math.max(u.armorMax, 1) * 100)}%"></i><b>${u.plant ? 'shield' : armorName(u)} ${u.armor}</b></div>` : '';
  return `<div class="${classes.join(' ')}" data-uid="${u.uid}">
    <pre class="spr">${spriteHtml(spriteKey(u))}</pre>
    <div class="ubody">
      <div class="uname ${color}">${esc(u.name)}${lvl}</div>
      ${allArmor(u) ? '' : `<div class="bar hp ${pct < 30 ? 'low' : ''} ${segs ? 'segs' : ''}"${segs}><i style="width:${pct}%"></i><b>${Math.max(0, u.hp)}/${u.maxHp}</b></div>`}
      ${armor}
      <div class="chips">${u.down ? '<span class="chip bad">wilted</span>' : chipsHtml(u)}</div>
    </div>
  </div>`;
}

// The plants' column. A living Torchwood stands IN FRONT of the plant it
// boosts (the one right after it in the lineup), on the same row and on
// the zombies' side, like in the real game, with a flame between them to
// show the shots going through it (owner, 2026-12-20).
function alliesHtml(targets) {
  const html = [];
  for (let i = 0; i < B.allies.length; i++) {
    const a = B.allies[i], next = B.allies[i + 1];
    if (next && torchBehind(next)) {
      html.push(`<div class="torchrow" title="${esc(next.name)}'s attacks that don't make contact go through ${esc(a.name)}: fire, 1.5x damage">
        ${unitCard(next, targets)}<span class="torchfire">&gt;&gt;</span>${unitCard(a, targets)}</div>`);
      i++;   // the boosted plant is already drawn
    } else html.push(unitCard(a, targets));
  }
  return html.join('');
}

function render() {
  if (!B) return;
  const u = B.actor;
  const targets = B.phase === 'target' ? validTargets(u, moveFor(u, B.pick)) : [];
  $('b-title').textContent = `${B.def.name}`;
  const area = areaText(B.def);
  $('b-wave').textContent = `Wave ${B.wave + 1}/${B.def.waves.length} · Round ${Math.max(1, B.round)}${area ? ` · ${area}` : ''}${B.water ? ` (${B.water})` : ''}${B.ice ? ` · Icy floor (${B.ice} round${B.ice > 1 ? 's' : ''})` : ''}`;
  $('b-sun').textContent = `SUN ${B.sun}`;
  // Puff shroom's Guard wall stands in front of the team.
  const wall = B.wall > 0 ? `<div class="wall">Puff wall: ${B.wall} HP (takes hits for any plant)</div>` : '';
  $('b-allies').innerHTML = wall + alliesHtml(targets);
  $('b-foes').innerHTML = B.foes.map(z => unitCard(z, targets)).join('');
  $('b-actions').innerHTML = actionsHtml(u);
  const log = $('b-log');
  log.innerHTML = B.log.slice(-40).map(l => `<div>${esc(l)}</div>`).join('');
  log.scrollTop = log.scrollHeight;
}

function actionsHtml(u) {
  const info = B.info ? `<div class="info">${esc(B.info)}</div>` : '';
  if (B.phase === 'over') return '<div class="turn">Battle over.</div>';
  if (!u || B.phase === 'busy') return `<div class="turn dim">${u ? esc(u.name) + '...' : '...'}</div>`;
  const ab = passiveOf(u);
  const head = `<div class="turn"><b class="${u.blaze ? u.blazeForm.color : u.def.color}">${esc(u.name)}'s turn</b>
    <span class="dim">Ability: ${esc(ab.name)}: ${esc(ab.desc)}</span></div>`;
  if (B.phase === 'target') {
    const mv = moveFor(u, B.pick);
    const which = mv.target === 'twoAllies' ? (B.first ? ` (second plant; first: ${esc(B.first.name)})` : ' (first plant)') : '';
    return `${head}<div class="hint">Pick a target for <b>${esc(mv.name)}</b>${which}: click a glowing card.
      <button data-act="cancel">Cancel (Esc)</button></div>${info}`;
  }
  const buttons = u.moves.map((id, i) => {
    const mv = moveFor(u, id);
    const why = canUse(u, id);
    return `<button class="move ${why ? 'off' : ''}" data-move="${id}">
      <span class="mname">[${i + 1}] ${esc(mv.name)}${why ? ` <em>(${esc(why)})</em>` : ''}</span>
      <span class="mmeta">${esc(moveMeta(mv))}</span>
      <span class="mdesc">${esc(mv.desc)}</span>
    </button>`;
  }).join('');
  return `${head}<div class="moves">${buttons}
    <button class="move soak" data-act="soak"><span class="mname">[5] Soak up sun</span>
      <span class="mmeta">skip this turn · +${WAIT_SUN} sun</span></button></div>${info}`;
}
