// Gobble's Great Escape — the farmer: chase, search, corner.
// One file, one job: the pursuer's AI states and its own drawing.
export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = 'chase'; // chase | search | corner
    this.stateTimer = 0;
    this.walkPhase = 0;
    this.x = 60; // drawn from the gap; see gapToScreenX in main
    this.searchWander = 0;
    this.alertCooldown = 0; // seconds until the spotted shout may sound again
  }

  // The farmer's mood, driven by the gap and by what the turkey just did.
  // Returns a one-line status the HUD can shout out.
  update(dt, gap, inKitchen) {
    this.walkPhase += dt * 11;
    if (this.alertCooldown > 0) this.alertCooldown -= dt;
    if (this.stateTimer > 0) this.stateTimer -= dt;
    if (this.state === 'search' && this.stateTimer <= 0) {
      this.state = 'chase';
      return 'HE LOST YOU... FOR NOW';
    }
    if (this.state === 'corner' && this.stateTimer <= 0) {
      this.state = 'chase';
      return null;
    }
    if (inKitchen && gap < 55 && this.state === 'chase') {
      this.state = 'corner';
      this.stateTimer = 4;
      return 'CORNERED IN THE KITCHEN!';
    }
    // One shout per close call, not one per frame: without the cooldown the
    // spotted sound fired ~120 times a second while the gap stayed under 35.
    if (gap < 35 && this.state === 'chase' && this.alertCooldown <= 0) {
      this.alertCooldown = 3;
      return 'HE IS RIGHT BEHIND YOU!';
    }
    return null;
  }

  // The turkey ducked into a haystack: the farmer stops, looks around, loses ground.
  startSearch() {
    this.state = 'search';
    this.stateTimer = 2.4;
    this.searchWander = 0;
  }

  // Where the farmer stands on screen, from the gap in metres.
  screenX(turkeyX, gap) {
    return turkeyX - 70 - gap * 1.1;
  }

  draw(ctx, x, groundY) {
    ctx.save();
    ctx.translate(x, groundY);
    const bob = Math.sin(this.walkPhase) * 2;
    const searching = this.state === 'search';

    // Legs: denim, mid-stride.
    ctx.strokeStyle = '#2f4d7a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const swing = searching ? 3 : Math.sin(this.walkPhase) * 9;
    ctx.beginPath();
    ctx.moveTo(-6, -34); ctx.lineTo(-6 + swing, 0);
    ctx.moveTo(6, -34); ctx.lineTo(6 - swing, 0);
    ctx.stroke();

    // Overalls and shirt.
    ctx.fillStyle = '#e07b39';
    ctx.fillRect(-14, -72, 28, 24);
    ctx.fillStyle = '#2f4d7a';
    ctx.fillRect(-14, -52, 28, 20);
    ctx.fillStyle = '#f4d35e';
    ctx.fillRect(-14, -52, 28, 4);

    // Arms: one reaching forward, one holding the pitchfork.
    ctx.strokeStyle = '#e8b04b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, -66); ctx.lineTo(30, -52 + bob);
    ctx.stroke();

    // Pitchfork.
    ctx.strokeStyle = '#8d99ae';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, -96); ctx.lineTo(38, -30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, -100); ctx.lineTo(28, -96);
    ctx.moveTo(28, -102); ctx.lineTo(30, -97);
    ctx.moveTo(32, -100); ctx.lineTo(33, -95);
    ctx.stroke();

    // Head: red face, moustache, straw hat.
    ctx.fillStyle = '#e8a87c';
    ctx.beginPath();
    ctx.arc(0, -84, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3413';
    ctx.fillRect(-9, -80, 18, 4);
    ctx.fillStyle = '#f4d35e';
    ctx.beginPath();
    ctx.ellipse(0, -94, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b04b';
    ctx.beginPath();
    ctx.ellipse(0, -98, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(searching ? -4 : 4, -87, 3, 0, Math.PI * 2);
    ctx.arc(searching ? 4 : 8, -87, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d3557';
    ctx.beginPath();
    ctx.arc(searching ? -4 : 4, -87, 1.5, 0, Math.PI * 2);
    ctx.arc(searching ? 4 : 8, -87, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // A "!" pops over his head while he searches.
    if (searching) {
      ctx.fillStyle = '#d62828';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', 0, -116 + Math.sin(this.walkPhase * 2) * 3);
    }
    ctx.restore();
  }
}
