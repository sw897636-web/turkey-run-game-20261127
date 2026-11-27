// Gobble's Great Escape — the conductor: states, loop, collisions, score.
// One file, one job: wire input, turkey, farmer, world and rendering together.
// Revision pass: the turkey and the farmer now stand on the title screen too,
// so the hero is visible before the first run instead of a text-only page.
import {
  ESCAPE_DISTANCE, GROUND_Y, PHYSICS, PLAYER, VIEW_H, VIEW_W,
  makeRng, scrollSpeedFor, stageFor,
} from './config.js';
import { SoundBank } from './audio.js';
import { CanvasButton, Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import {
  drawBackground, drawEnd, drawFallingKnife, drawHUD, drawHazard,
  drawPaused, drawPickup, drawTitle,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261127);
const rng = makeRng(seed);

const input = new Input(canvas);
const sounds = new SoundBank();
const turkey = new Turkey();
const farmer = new Farmer();
const world = new World(rng);

const game = {
  state: 'title', // title | playing | paused | caught | escaped
  score: 0,
  distance: 0,
  corn: 0,
  hearts: PLAYER.startHearts,
  gap: PLAYER.startGap,
  scrollX: 0,
  time: 0,
  shout: '',
  shoutTimer: 0,
  best: 0,
  endResult: null,
  stageBonusGiven: new Set(),
  featherShield: 0,
};

const startButton = new CanvasButton(VIEW_W / 2 - 110, 420, 220, 56, 'START RUNNING');
const againButton = new CanvasButton(VIEW_W / 2 - 110, 400, 220, 56, 'RUN AGAIN');

// Debug handle for automated play-testing (read-only from the console).
window.__gobble = { game, turkey, farmer, world };

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function shout(text, seconds) {
  game.shout = text;
  game.shoutTimer = seconds || 1.6;
}

function startRun() {
  sounds.unlock();
  sounds.click();
  turkey.reset();
  farmer.reset();
  world.reset(0);
  game.state = 'playing';
  game.score = 0;
  game.distance = 0;
  game.corn = 0;
  game.hearts = PLAYER.startHearts;
  game.gap = PLAYER.startGap;
  game.scrollX = 0;
  game.shout = '';
  game.endResult = null;
  game.stageBonusGiven = new Set();
  game.featherShield = 0;
  sounds.startMusic();
  sounds.gobble();
  shout('RUN, GOBBLE, RUN!', 1.8);
  setStatus('Running! Jump the fences, dodge the knives, outrun the farmer.');
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  turkey.dead = true;
  sounds.stopMusic();
  const score = Math.floor(game.score);
  const isBest = score > game.best;
  if (isBest) game.best = score;
  game.endResult = {
    escaped,
    score,
    distance: Math.floor(game.distance),
    corn: game.corn,
    best: isBest,
    line: escaped
      ? 'You burst through the forest gate — free, fat and fabulous.'
      : 'The farmer grabs you by the drumstick. Dinner is served... almost.',
  };
  if (escaped) sounds.escaped();
  else sounds.caught();
  setStatus(game.endResult.line);
}

function stumble(reason) {
  if (turkey.invulnerableTimer > 0) return;
  if (game.featherShield > 0) {
    game.featherShield = 0;
    turkey.invulnerableTimer = 1.2;
    shout('FEATHER SHIELD SAVED YOU!', 1.4);
    sounds.pickup();
    return;
  }
  game.hearts -= 1;
  game.gap -= PLAYER.stumbleGapLoss;
  turkey.invulnerableTimer = 1.2;
  sounds.stumble();
  shout(reason, 1.4);
  setStatus(`Ouch! ${reason} Hearts left: ${game.hearts}.`);
  if (game.hearts <= 0 || game.gap <= 0) endRun(false);
}

function updatePlaying(dt) {
  const stage = stageFor(game.distance);
  const scroll = scrollSpeedFor(game.distance);

  // Player input.
  let moveDir = 0;
  if (input.held('ArrowLeft', 'KeyA')) moveDir -= 1;
  if (input.held('ArrowRight', 'KeyD')) moveDir += 1;
  if (input.wasPressed('ArrowUp', 'KeyW', 'Space')) {
    if (turkey.jump()) sounds.jump();
  }
  if (input.wasPressed('ArrowDown', 'KeyS')) {
    // Down near a haystack hides; anywhere else it slides.
    const nearHay = world.hazards.find(
      (h) => h.kind === 'haystack' && Math.abs(h.x + h.w / 2 - turkey.x) < 90,
    );
    if (nearHay && turkey.hide(2.2)) {
      farmer.startSearch();
      game.gap = Math.min(150, game.gap + PLAYER.hideGapGain);
      sounds.hideSuccess();
      shout('HIDDEN IN THE HAY!', 1.6);
      setStatus('Hidden! The farmer is searching the haystacks.');
    } else if (turkey.startSlide()) {
      sounds.slide();
    }
  }
  if (input.wasPressed('ShiftLeft', 'ShiftRight')) {
    if (turkey.startDash()) sounds.dash();
  }
  if (input.pointer.clicked && !turkey.hidden) {
    if (turkey.jump()) sounds.jump();
  }
  if (input.wasPressed('KeyP')) {
    game.state = 'paused';
    sounds.stopMusic();
    return;
  }
  if (input.wasPressed('KeyM')) {
    sounds.toggleMute();
  }

  turkey.update(dt, moveDir);
  world.update(dt, scroll, stage);
  game.distance = world.distance;
  game.scrollX += scroll * dt;

  // Score ticks up with every metre; stage bonuses reward surviving deeper.
  game.score += scroll * dt * 0.14;
  if (stage.id !== 'farmyard' && !game.stageBonusGiven.has(stage.id)) {
    game.stageBonusGiven.add(stage.id);
    game.score += PLAYER.stageBonus;
    shout(`INTO ${stage.name} — +${PLAYER.stageBonus}!`, 1.8);
    sounds.golden();
  }

  // The farmer: chase pressure, searching, and the kitchen corner.
  const inKitchen = stage.id === 'kitchen';
  const farmerNote = farmer.update(dt, game.gap, inKitchen);
  if (farmerNote) {
    shout(farmerNote, 1.6);
    if (farmerNote.startsWith('HE IS')) sounds.spotted();
  }
  if (farmer.state === 'corner') game.gap -= dt * 6;
  else if (farmer.state === 'search') game.gap += dt * 4;
  else game.gap -= dt * 1.5; // he never stops walking
  if (turkey.dashing) game.gap += dt * 10;
  game.gap = Math.max(0, Math.min(150, game.gap));
  if (game.gap <= 0) { endRun(false); return; }

  // Hazards: collide, stumble, or clear them for a little gap back.
  const tb = turkey.bounds();
  const turkeyBottom = tb.y + tb.h;
  for (const hazard of world.hazards) {
    if (hazard.hit) continue;
    if (hazard.kind === 'haystack') continue;
    if (hazard.collides(tb, turkey.sliding, turkey.airborne, turkeyBottom)) {
      hazard.hit = true;
      stumble(`Hit the ${hazard.def.label}!`);
      if (game.state !== 'playing') return;
    } else if (!hazard.passed && hazard.x + hazard.w < tb.x) {
      hazard.passed = true;
      game.gap = Math.min(150, game.gap + 3);
    }
  }

  // Falling knives: dodge the shadow, not the blade.
  for (const knife of world.knives) {
    const kb = knife.bounds();
    if (!kb) continue;
    if (knife.state === 'warn' && knife.timer < 0.35 && !knife.whizzed) {
      knife.whizzed = true;
      sounds.knifeWhizz();
    }
    if (kb && tb.x < kb.x + kb.w && tb.x + tb.w > kb.x && tb.y < kb.y + kb.h && tb.y + tb.h > kb.y) {
      stumble('A carving knife nearly filleted you!');
      knife.state = 'stuck';
      knife.stuckTimer = 0.2;
      if (game.state !== 'playing') return;
    }
  }

  // Pickups: corn feeds the score and buys daylight from the farmer.
  for (const pickup of world.pickups) {
    if (pickup.taken) continue;
    const pb = pickup.bounds();
    if (tb.x < pb.x + pb.w && tb.x + tb.w > pb.x && tb.y < pb.y + pb.h && tb.y + tb.h > pb.y) {
      pickup.taken = true;
      if (pickup.kind === 'corn') {
        game.corn += 1;
        game.score += PLAYER.cornScore;
        game.gap = Math.min(150, game.gap + PLAYER.cornGapGain);
        sounds.pickup();
      } else if (pickup.kind === 'golden') {
        game.corn += 4;
        game.score += PLAYER.goldenCornScore;
        sounds.golden();
        shout('GOLDEN CORN! +100', 1.2);
      } else if (pickup.kind === 'feather') {
        game.featherShield = 1;
        sounds.pickup();
        shout('FEATHER SHIELD!', 1.2);
      }
    }
  }

  // The forest gate: the end of the run, and the start of freedom.
  if (game.distance >= ESCAPE_DISTANCE) {
    game.score += 500;
    endRun(true);
    return;
  }

  if (game.shoutTimer > 0) {
    game.shoutTimer -= dt;
    if (game.shoutTimer <= 0) game.shout = '';
  }
}

function render() {
  const stage = stageFor(game.distance);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackground(ctx, stage, game.scrollX, game.time);

  // The forest gate shimmers at the end of the kitchen.
  if (game.distance > ESCAPE_DISTANCE - 120 && game.state === 'playing') {
    const gx = VIEW_W - ((ESCAPE_DISTANCE - game.distance) * 14) - 40;
    ctx.save();
    ctx.fillStyle = '#588157';
    ctx.fillRect(gx, GROUND_Y - 150, 14, 150);
    ctx.fillRect(gx + 110, GROUND_Y - 150, 14, 150);
    ctx.fillStyle = '#a7c957';
    ctx.beginPath();
    ctx.arc(gx + 62, GROUND_Y - 150, 58, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM', gx + 62, GROUND_Y - 168);
    ctx.restore();
  }

  for (const hazard of world.hazards) drawHazard(ctx, hazard, game.time);
  for (const pickup of world.pickups) drawPickup(ctx, pickup);
  for (const knife of world.knives) drawFallingKnife(ctx, knife);

  // The farmer trails behind, close enough to see his pitchfork. On the
  // title screen he lurks at the left edge and the turkey stands ready, so
  // the hero is on screen before the first run.
  const farmerX = farmer.screenX(turkey.x, game.gap);
  if (farmerX > -120) farmer.draw(ctx, farmerX, GROUND_Y);

  turkey.draw(ctx, game.time);

  if (game.state === 'playing' || game.state === 'paused') {
    drawHUD(ctx, {
      score: Math.floor(game.score),
      distance: Math.floor(game.distance),
      stageName: stage.name,
      corn: game.corn,
      hearts: game.hearts,
      gap: game.gap,
      shout: game.shout,
    });
  }

  if (game.state === 'title') {
    drawTitle(ctx, game.best);
    startButton.draw(ctx, startButton.contains(input.pointer.x, input.pointer.y));
  } else if (game.state === 'paused') {
    drawPaused(ctx);
  } else if ((game.state === 'caught' || game.state === 'escaped') && game.endResult) {
    drawEnd(ctx, game.endResult);
    againButton.draw(ctx, againButton.contains(input.pointer.x, input.pointer.y));
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  game.time += dt;

  if (game.state === 'title') {
    if (input.wasPressed('Space', 'Enter') || (input.pointer.clicked && startButton.contains(input.pointer.x, input.pointer.y))) {
      startRun();
    }
    if (input.pointer.clicked) sounds.unlock();
  } else if (game.state === 'playing') {
    updatePlaying(dt);
  } else if (game.state === 'paused') {
    if (input.wasPressed('KeyP') || input.pointer.clicked) {
      game.state = 'playing';
      sounds.unlock();
      sounds.startMusic();
    }
  } else if (game.state === 'caught' || game.state === 'escaped') {
    if (input.wasPressed('KeyR', 'Space', 'Enter') || (input.pointer.clicked && againButton.contains(input.pointer.x, input.pointer.y))) {
      startRun();
    }
  }

  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot shots: ?shot=start|play|caught|escaped&seed=N renders a fixed
// moment of the game with no interaction, so the maker can capture it.
function applyShot() {
  const shot = params.get('shot');
  if (!shot) return;
  if (shot === 'start') {
    game.state = 'title';
  } else if (shot === 'play') {
    startRun();
    // Fast-forward a real run: ~5 seconds of play in the kitchen, mid-chase.
    // Keep the distance well short of the 1200m forest gate so the shot
    // stays in play (the live loop would otherwise end the run escaped).
    const stage = stageFor(820);
    world.reset(820);
    game.distance = 820;
    world.distance = 820;
    game.corn = 9;
    game.hearts = 2;
    game.gap = 46;
    game.scrollX = 820 * 14;
    for (let i = 0; i < 300; i++) {
      const s = scrollSpeedFor(game.distance);
      world.update(1 / 60, s, stage);
      game.distance = world.distance;
      game.scrollX += s / 60;
      turkey.update(1 / 60, 0);
      if (i % 120 === 0) turkey.jump();
    }
    game.score = 1240;
    game.state = 'playing';
    shout('HE IS RIGHT BEHIND YOU!', 99);
    turkey.y = GROUND_Y - 40;
    turkey.vy = -200;
    turkey.onGround = false;
  } else if (shot === 'caught') {
    startRun();
    game.score = 860;
    game.corn = 6;
    game.distance = 512;
    game.hearts = 0;
    endRun(false);
  } else if (shot === 'escaped') {
    startRun();
    game.score = 2480;
    game.corn = 21;
    game.distance = 1200;
    endRun(true);
  }
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

window.addEventListener('resize', resize);
resize();
applyShot();
requestAnimationFrame(frame);
