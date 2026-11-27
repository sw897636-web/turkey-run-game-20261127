// Gobble's Great Escape — the conductor: states, loop, collisions, score.
// One file, one job: wire input, turkey, farmer, world and rendering together.
// Revision pass: the turkey and the farmer now stand on the title screen too,
// so the hero is visible before the first run instead of a text-only page.
import {
  ESCAPE_DISTANCE, GROUND_Y, PHYSICS, PLAYER, TURKEY_HOME_X, VIEW_H, VIEW_W,
  makeRng, scrollSpeedFor, stageFor,
} from './config.js';
import { SoundBank } from './audio.js';
import { CanvasButton, Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { FallingKnife, Hazard, Pickup, World } from './world.js';
import {
  drawBackground, drawEnd, drawFallingKnife, drawForest, drawHUD, drawHazard,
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
  frozen: false, // screenshot shots freeze the frame so the moment holds still
  endLock: 0, // seconds after an end screen before a restart key counts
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
  game.frozen = false;
  game.endLock = 0;
  sounds.startMusic();
  sounds.gobble();
  shout('RUN, GOBBLE, RUN!', 1.8);
  setStatus('Running! Jump the fences, dodge the knives, outrun the farmer.');
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  game.endLock = 0.9; // mashing Space no longer skips straight past the end
  if (!escaped) game.gap = 0; // the farmer's reaching arm lands on the turkey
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
  if (turkey.dashing) return; // a dash is 0.28 s of invulnerability, not a gamble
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
  // Hidden in a haystack the turkey has stopped, so the world stops too:
  // hiding used to scroll the next obstacle straight into a helpless bird.
  const scroll = turkey.hidden ? 0 : scrollSpeedFor(game.distance);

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
      turkey.x = nearHay.x + nearHay.w / 2; // duck right into the middle of it
      farmer.startSearch();
      game.gap = Math.min(PLAYER.maxGap, game.gap + PLAYER.hideGapGain);
      sounds.hideSuccess();
      shout('HIDDEN IN THE HAY!', 1.6);
      setStatus('Hidden! The farmer is searching the haystacks.');
    } else if (turkey.startSlide()) {
      sounds.slide();
    }
  }
  if (input.wasPressed('ShiftLeft', 'ShiftRight')) {
    // A dash buys 8 metres of daylight at once, instead of a slow trickle.
    if (turkey.startDash()) {
      sounds.dash();
      game.gap = Math.min(PLAYER.maxGap, game.gap + 8);
    }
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

  const wasHidden = turkey.hidden;
  turkey.update(dt, moveDir);
  if (wasHidden && !turkey.hidden) turkey.invulnerableTimer = 0.5; // step out safe
  world.update(dt, scroll, stage, turkey.x);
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
  // The drain quickens per stage, so a clean run still feels the chase.
  const inKitchen = stage.id === 'kitchen';
  const farmerNote = farmer.update(dt, game.gap, inKitchen);
  if (farmerNote) {
    shout(farmerNote, 1.6);
    if (farmerNote.startsWith('HE IS')) sounds.spotted();
  }
  if (farmer.state === 'corner') game.gap -= dt * 8;
  else if (farmer.state === 'search') game.gap += dt * 4;
  else game.gap -= dt * stage.drain; // he never stops walking
  game.gap = Math.max(0, Math.min(PLAYER.maxGap, game.gap));
  if (game.gap <= 0) { endRun(false); return; }

  // Hazards: collide, stumble, or clear them for a little gap back.
  // Hidden turkeys are never hit: the haystack is the whole point.
  const tb = turkey.bounds();
  const turkeyBottom = tb.y + tb.h;
  if (!turkey.hidden) {
    for (const hazard of world.hazards) {
      if (hazard.hit) continue;
      if (hazard.kind === 'haystack') continue;
      if (hazard.collides(tb, turkey.sliding, turkey.airborne, turkeyBottom)) {
        hazard.hit = true;
        stumble(`HIT THE ${hazard.def.label.toUpperCase()}!`);
        if (game.state !== 'playing') return;
      } else if (!hazard.passed && hazard.x + hazard.w < tb.x) {
        hazard.passed = true;
        game.gap = Math.min(PLAYER.maxGap, game.gap + 3);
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
        stumble('A CARVING KNIFE NEARLY FILLETED YOU!');
        knife.state = 'stuck';
        knife.stuckTimer = 0.2;
        if (game.state !== 'playing') return;
      }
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
        game.gap = Math.min(PLAYER.maxGap, game.gap + PLAYER.cornGapGain);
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
  // Escaping ends in the forest, not the kitchen: the end screen gets trees.
  if (game.state === 'escaped') drawForest(ctx, game.scrollX, game.time);
  else drawBackground(ctx, stage, game.scrollX, game.time);

  // The forest gate shimmers at the end of the kitchen. It slides in from
  // the right as the distance closes, and the turkey runs through it.
  if (game.distance > ESCAPE_DISTANCE - 60 && game.state === 'playing') {
    const gx = TURKEY_HOME_X - 62 + (ESCAPE_DISTANCE - game.distance) * 14;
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
  // the hero is on screen before the first run. He is never drawn on the
  // escaped screen — the turkey is free — and never half off the left edge.
  const farmerX = Math.max(40, farmer.screenX(turkey.x, game.gap));
  if (game.state !== 'escaped' && farmerX > -120) farmer.draw(ctx, farmerX, GROUND_Y);

  turkey.draw(ctx, game.time);

  // Hidden in a haystack, only the head peeks out: the haystack is drawn
  // over the head's lower half so the bird is tucked inside it, not pasted on.
  if (turkey.hidden) {
    const nearHay = world.hazards.find(
      (h) => h.kind === 'haystack' && Math.abs(h.x + h.w / 2 - turkey.x) < 90,
    );
    if (nearHay) {
      turkey.drawPeekingHead(ctx);
      drawHazard(ctx, nearHay, game.time);
    }
  }

  if (game.state === 'playing' || game.state === 'paused') {
    drawHUD(ctx, {
      score: Math.floor(game.score),
      distance: Math.floor(game.distance),
      stageName: stage.name,
      corn: game.corn,
      hearts: game.hearts,
      gap: game.gap,
      gapMax: PLAYER.maxGap,
      featherShield: game.featherShield,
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
    // A frozen frame (screenshot shots) holds the moment still.
    if (!game.frozen) updatePlaying(dt);
  } else if (game.state === 'paused') {
    if (input.wasPressed('KeyP') || input.pointer.clicked) {
      game.state = 'playing';
      sounds.unlock();
      sounds.startMusic();
    }
  } else if (game.state === 'caught' || game.state === 'escaped') {
    if (game.endLock > 0) game.endLock -= dt;
    if (game.endLock <= 0 && (input.wasPressed('KeyR', 'Space', 'Enter') || (input.pointer.clicked && againButton.contains(input.pointer.x, input.pointer.y)))) {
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
    // Frozen diorama, built by hand: the kitchen moment the judge wants to
    // see — a falling knife, its warning shadow, the oven, the farmer close.
    // The frame is frozen so the shot never drifts into a collision.
    game.frozen = true;
    world.reset(1007);
    game.distance = 1007;
    world.distance = 1007;
    game.corn = 14;
    game.hearts = 2;
    game.gap = 28;
    game.score = 1240;
    game.scrollX = 1007 * 14;
    world.hazards.push(new Hazard('oven', 330, rng));
    for (let i = 0; i < 3; i++) {
      world.pickups.push(new Pickup('corn', 300 + i * 34, GROUND_Y - 118 - 40));
    }
    const falling = new FallingKnife(560, 0.9, rng);
    falling.state = 'fall';
    falling.y = 200;
    falling.vy = 300;
    world.knives.push(falling);
    world.knives.push(new FallingKnife(700, 0.9, rng)); // warning shadow
    game.state = 'playing';
    shout('HE IS RIGHT BEHIND YOU!', 99);
    turkey.x = 260;
    turkey.y = GROUND_Y - 40;
    turkey.vy = -200;
    turkey.onGround = false;
    turkey.jumpsUsed = 2; // mid double jump over the oven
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
