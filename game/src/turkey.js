// Gobble's Great Escape — the turkey: run, jump, slide, dash, hide.
// One file, one job: the player's physics, state and its own drawing.
import { GROUND_Y, PHYSICS, VIEW_W } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 250;
    this.y = GROUND_Y;
    this.vy = 0;
    this.width = 64;
    this.height = 58;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.slideTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.hidden = false;
    this.hideTimer = 0;
    this.invulnerableTimer = 0;
    this.runPhase = 0;
    this.facing = 1;
    this.dead = false;
  }

  get sliding() { return this.slideTimer > 0; }
  get dashing() { return this.dashTimer > 0; }
  get airborne() { return !this.onGround; }

  // Collision box shrinks while sliding so the turkey can duck under lines.
  bounds() {
    if (this.sliding) return { x: this.x - 26, y: this.y - 26, w: 58, h: 26 };
    return { x: this.x - 24, y: this.y - 56, w: 52, h: 56 };
  }

  jump() {
    if (this.hidden) return false;
    if (this.onGround) {
      this.vy = -PHYSICS.jumpVelocity;
      this.onGround = false;
      this.jumpsUsed = 1;
      return true;
    }
    if (this.jumpsUsed < 2) {
      this.vy = -PHYSICS.doubleJumpVelocity;
      this.jumpsUsed = 2;
      return true;
    }
    return false;
  }

  startSlide() {
    if (!this.onGround || this.hidden) return false;
    this.slideTimer = PHYSICS.slideTime;
    return true;
  }

  startDash() {
    if (this.dashCooldown > 0 || this.hidden) return false;
    this.dashTimer = PHYSICS.dashTime;
    this.dashCooldown = 1.1;
    return true;
  }

  hide(duration) {
    if (!this.onGround) return false;
    this.hidden = true;
    this.hideTimer = duration;
    return true;
  }

  update(dt, moveDir) {
    if (this.dead) return;
    this.runPhase += dt * (this.dashing ? 26 : 15);
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashTimer > 0) this.dashTimer -= dt;
    if (this.slideTimer > 0) this.slideTimer -= dt;
    if (this.hidden) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) this.hidden = false;
    }

    // Sideways scurry: the turkey can shuffle left and right to dodge knives.
    if (!this.hidden) {
      const speed = PHYSICS.moveSpeed * (this.dashing ? 1.6 : 1);
      this.x += moveDir * speed * dt;
      this.x = Math.max(80, Math.min(VIEW_W - 320, this.x));
    }

    // Gravity and landing.
    this.vy += PHYSICS.gravity * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      this.jumpsUsed = 0;
    } else {
      this.onGround = false;
    }
  }

  // All of the turkey's art, drawn in code: tail fan, body, head, wattle.
  // Hidden in a haystack the turkey is not drawn at all: main.js draws the
  // haystack over this spot and only the head peeking out, via drawPeekingHead.
  draw(ctx, time) {
    if (this.hidden) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.invulnerableTimer > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    const squash = this.sliding ? 0.55 : 1;
    const stretch = this.airborne ? 1.08 : 1;
    ctx.scale(1, squash * stretch);

    // Tail fan: five fanned feathers behind the body.
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.fillStyle = i % 2 === 0 ? '#8b5a2b' : '#a06a35';
      ctx.beginPath();
      ctx.ellipse(-26, -46, 9, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b04b';
      ctx.beginPath();
      ctx.ellipse(-26, -70, 5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body: a plump brown oval with a cream belly.
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.ellipse(0, -28, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c88f';
    ctx.beginPath();
    ctx.ellipse(6, -20, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping with the run cycle.
    const flap = Math.sin(this.runPhase) * 6;
    ctx.fillStyle = '#5d3413';
    ctx.beginPath();
    ctx.ellipse(-6, -28 + flap * 0.4, 16, 11, -0.5 + flap * 0.02, 0, Math.PI * 2);
    ctx.fill();

    // Legs: two scissoring sticks while running.
    ctx.strokeStyle = '#e07b39';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const legSwing = this.onGround ? Math.sin(this.runPhase) * 10 : 6;
    ctx.beginPath();
    ctx.moveTo(-8, -6); ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -6); ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Head, beak, wattle and a very worried eye.
    this.drawHead(ctx);
    ctx.restore();
  }

  // Just the head, at the turkey's usual head spot: used for the peek-out
  // while hidden, and by draw() above.
  drawHead(ctx) {
    ctx.fillStyle = '#c96f4a';
    ctx.beginPath();
    ctx.arc(26, -58, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b04b';
    ctx.beginPath();
    ctx.moveTo(36, -62); ctx.lineTo(50, -57); ctx.lineTo(36, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.ellipse(32, -46, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(29, -62, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d3557';
    ctx.beginPath();
    ctx.arc(30, -62, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // While hidden, only the head shows, poking out of the top of the haystack
  // (main.js draws the haystack over the head's lower half right after).
  drawPeekingHead(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    this.drawHead(ctx);
    ctx.restore();
  }
}
