// Gobble's Great Escape — the world scrolling past: hazards and treats.
// One file, one job: spawn, move and describe every obstacle and pickup.
// Revision pass 2 (Quick review): knives no longer spawn off-screen with the
// hazards — they drop on a timer near the turkey, so the shadow and the fall
// are actually seen; a landed knife can no longer hurt; nothing spawns past
// the forest gate; an oven is always followed by a survivable gap.
import { ESCAPE_DISTANCE, GROUND_Y, TURKEY_HOME_X, VIEW_W } from './config.js';

// Hazard shapes: kind, how wide/tall, jump over it or slide under it.
export const HAZARD_DEFS = {
  fence: { w: 46, h: 62, jump: true, label: 'fence' },
  haybale: { w: 62, h: 58, jump: true, label: 'hay bale' },
  crate: { w: 58, h: 58, jump: true, label: 'crate' },
  puddle: { w: 96, h: 14, jump: true, label: 'muddy puddle' },
  clothesline: { w: 70, h: 88, slide: true, label: 'washing line' },
  kniferack: { w: 64, h: 92, slide: true, label: 'knife rack' },
  oven: { w: 92, h: 118, jump: true, label: 'hot oven' },
  haystack: { w: 84, h: 96, hide: true, label: 'haystack (hide!)' },
};

export class Hazard {
  constructor(kind, x, rng) {
    this.kind = kind;
    this.def = HAZARD_DEFS[kind];
    this.x = x;
    this.w = this.def.w;
    this.h = this.def.h;
    this.hit = false;
    this.passed = false;
    this.wobble = rng ? rng() * Math.PI * 2 : 0;
  }

  bounds() {
    return { x: this.x, y: GROUND_Y - this.h, w: this.w, h: this.h };
  }

  // The turkey's box must clear the top (jump) or duck under the bar (slide).
  collides(turkeyBounds, sliding, airborne, turkeyBottom) {
    const b = this.bounds();
    const overlapX = turkeyBounds.x < b.x + b.w && turkeyBounds.x + turkeyBounds.w > b.x;
    if (!overlapX) return false;
    if (this.def.hide) return false; // haystacks never hurt; they hide you
    if (this.def.slide) return turkeyBounds.y < b.y + 48;
    if (this.def.jump) return turkeyBottom > b.y + 10 && !(airborne && turkeyBounds.y + turkeyBounds.h < b.y + 26);
    return false;
  }
}

export class Pickup {
  constructor(kind, x, y) {
    this.kind = kind; // corn | golden | feather
    this.x = x;
    this.y = y;
    this.taken = false;
    this.bob = Math.random() * Math.PI * 2;
  }

  bounds() {
    return { x: this.x - 16, y: this.y - 16, w: 32, h: 32 };
  }
}

export class FallingKnife {
  constructor(x, delay, rng) {
    this.x = x;
    this.y = -90;
    this.delay = delay;
    this.state = 'warn'; // warn (shadow) -> fall -> stuck
    this.timer = delay;
    this.stuckTimer = 0;
    this.spin = (rng ? rng() : 0.5) * 2 - 1;
    this.vy = 0;
  }

  update(dt) {
    if (this.state === 'warn') {
      this.timer -= dt;
      if (this.timer <= 0) { this.state = 'fall'; this.vy = 60; }
    } else if (this.state === 'fall') {
      this.vy += 4200 * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y - 66) {
        this.y = GROUND_Y - 66;
        this.state = 'stuck';
        this.stuckTimer = 1.4;
      }
    } else if (this.state === 'stuck') {
      this.stuckTimer -= dt;
    }
  }

  get done() { return this.state === 'stuck' && this.stuckTimer <= 0; }

  // Only a falling blade can hurt: a knife still warning you, or one stuck
  // in the ground, is scenery, not a hit.
  bounds() {
    if (this.state !== 'fall') return null;
    return { x: this.x - 10, y: this.y, w: 20, h: 66 };
  }
}

export class World {
  constructor(rng) {
    this.rng = rng;
    this.hazards = [];
    this.pickups = [];
    this.knives = [];
    this.nextSpawnX = VIEW_W + 200;
    this.distance = 0;
    this.knifeTimer = 1.5; // seconds until the next kitchen knife drops
    this.lastKind = null; // what the last spawned hazard was, for spacing
  }

  reset(distance) {
    this.hazards = [];
    this.pickups = [];
    this.knives = [];
    this.nextSpawnX = VIEW_W + 200;
    this.distance = distance || 0;
    this.knifeTimer = 1.5;
    this.lastKind = null;
  }

  _pick(list) {
    return list[Math.floor(this.rng() * list.length)];
  }

  // Spawn the next chunk of world just off the right edge.
  spawn(stage, scrollSpeed) {
    const [minGap, maxGap] = stage.spawnGap;
    let gap = minGap + this.rng() * (maxGap - minGap);
    // An oven needs a double jump to clear, so the next hazard after one
    // always leaves room to land first — no unavoidable oven-then-rack.
    if (this.lastKind === 'oven') gap += 200;
    const x = this.nextSpawnX + gap;
    // Nothing spawns past the forest gate: the last stretch is a clear run in.
    if (this.distance + (x - TURKEY_HOME_X) / 14 > ESCAPE_DISTANCE - 10) {
      this.nextSpawnX = x;
      this.lastKind = null;
      return;
    }
    const kind = this._pick(stage.hazards);
    // A kind the table does not know used to throw inside Hazard and kill
    // the frame loop, freezing the run. Skip it and keep the world moving.
    if (!HAZARD_DEFS[kind]) {
      this.nextSpawnX = x;
      this.lastKind = null;
      return;
    }
    this.hazards.push(new Hazard(kind, x, this.rng));
    this.lastKind = kind;

    // Corn trails reward brave lines: over jumpables, under slideables.
    // The trail floats above the obstacle's top, never inside it.
    const def = HAZARD_DEFS[kind];
    if (def.jump && this.rng() < 0.75) {
      const n = 3;
      for (let i = 0; i < n; i++) {
        this.pickups.push(new Pickup('corn', x - 30 + i * 34, GROUND_Y - def.h - 40));
      }
    } else if (def.slide && this.rng() < 0.6) {
      this.pickups.push(new Pickup('corn', x + def.w / 2, GROUND_Y - 24));
    } else if (this.rng() < 0.4) {
      this.pickups.push(new Pickup('corn', x + def.w + 60, GROUND_Y - 60));
    }
    if (this.rng() < 0.12) {
      this.pickups.push(new Pickup('golden', x + 150, GROUND_Y - 90));
    }
    if (this.rng() < 0.1) {
      this.pickups.push(new Pickup('feather', x + 200, GROUND_Y - 70));
    }

    this.nextSpawnX = x;
  }

  update(dt, scroll, stage, turkeyX) {
    this.distance += (scroll * dt) / 14; // ~14 px per metre
    this.nextSpawnX -= scroll * dt; // the spawn cursor scrolls with the world
    for (const h of this.hazards) h.x -= scroll * dt;
    for (const p of this.pickups) { p.x -= scroll * dt; p.bob += dt * 4; }
    // A knife hangs over the spot it will hit until it lands; only a stuck
    // knife scrolls on with the world.
    for (const k of this.knives) {
      if (k.state === 'stuck') k.x -= scroll * dt;
      k.update(dt);
    }
    this.hazards = this.hazards.filter((h) => h.x + h.w > -80);
    this.pickups = this.pickups.filter((p) => p.x > -60 && !p.taken);
    this.knives = this.knives.filter((k) => !k.done && k.x > -80);
    while (this.nextSpawnX < VIEW_W + 400) this.spawn(stage, scroll);

    // The kitchen throws carving knives on a timer, aimed near the turkey:
    // the shadow lands on screen, about a second before the blade does.
    if (stage.id === 'kitchen' && scroll > 0 && turkeyX !== undefined
      && this.distance < ESCAPE_DISTANCE - 10) {
      this.knifeTimer -= dt;
      if (this.knifeTimer <= 0) {
        const kx = Math.max(100, Math.min(620, turkeyX + (this.rng() * 2 - 1) * 120));
        this.knives.push(new FallingKnife(kx, 0.85 + this.rng() * 0.35, this.rng));
        this.knifeTimer = 1.5 + this.rng() * 1.3;
      }
    }
  }
}
