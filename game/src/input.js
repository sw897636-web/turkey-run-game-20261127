// Gobble's Great Escape — keyboard, mouse and touch input.
// One file, one job: turn raw events into named game actions.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered: consumed once per keydown
    this.pointer = { x: 0, y: 0, clicked: false };
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onPointerDown = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.pointer.y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
      this.pointer.clicked = true;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  held(...codes) { return codes.some((c) => this.keys.has(c)); }
  wasPressed(...codes) { return codes.some((c) => this.pressed.has(c)); }

  // Call at the end of each frame: edge triggers live for exactly one frame.
  endFrame() {
    this.pressed.clear();
    this.pointer.clicked = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
  }
}

// A clickable rectangle button drawn on the canvas.
export class CanvasButton {
  constructor(x, y, w, h, label) {
    this.x = x; this.y = y; this.w = w; this.h = h; this.label = label;
  }

  contains(px, py) {
    return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h;
  }

  draw(ctx, hover) {
    ctx.save();
    ctx.fillStyle = hover ? '#ffb703' : '#e76f51';
    ctx.strokeStyle = '#5a2d0c';
    ctx.lineWidth = 3;
    const r = 12;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.w, this.h, r);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.label, this.x + this.w / 2, this.y + this.h / 2 + 1);
    ctx.restore();
  }
}
