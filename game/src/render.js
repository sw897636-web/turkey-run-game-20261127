// Gobble's Great Escape — everything drawn: scenery, hazards, HUD, menus.
// One file, one job: turn game state into pictures on the canvas.
import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';
import { HAZARD_DEFS } from './world.js';

export function drawBackground(ctx, stage, scrollX, time) {
  // Autumn sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // Low sun and drifting clouds.
  ctx.fillStyle = '#ffe8a3';
  ctx.beginPath();
  ctx.arc(820, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 340 + time * 8) % (VIEW_W + 220)) - 110;
    const cy = 60 + i * 36;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills, two parallax layers.
  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, GROUND_Y - 60 - Math.sin((x + scrollX * 0.3) * 0.008) * 26);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Stage scenery: farmhouse, barn, or kitchen window wall.
  if (stage.id === 'farmyard') drawFarmhouse(ctx, scrollX);
  else if (stage.id === 'barn') drawBarn(ctx, scrollX);
  else drawKitchenWall(ctx, scrollX);

  // Ground with a dirt track and tufts of grass.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const gx = ((i * 97 - scrollX) % (VIEW_W + 60) + VIEW_W + 60) % (VIEW_W + 60) - 30;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 22 + (i % 5) * 12);
    ctx.lineTo(gx + 4, GROUND_Y + 14 + (i % 5) * 12);
    ctx.stroke();
  }
}

function drawFarmhouse(ctx, scrollX) {
  const x = 700 - ((scrollX * 0.15) % 1400);
  ctx.save();
  ctx.translate(x, GROUND_Y);
  ctx.fillStyle = '#f4f1de';
  ctx.fillRect(-90, -120, 180, 120);
  ctx.fillStyle = '#bc4749';
  ctx.beginPath();
  ctx.moveTo(-104, -118); ctx.lineTo(0, -168); ctx.lineTo(104, -118);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d405b';
  ctx.fillRect(-14, -58, 28, 58);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-70, -100, 34, 30);
  ctx.fillRect(36, -100, 34, 30);
  ctx.fillStyle = '#e07a5f';
  ctx.fillRect(60, -46, 44, 46);
  ctx.restore();
}

function drawBarn(ctx, scrollX) {
  const x = 640 - ((scrollX * 0.15) % 1300);
  ctx.save();
  ctx.translate(x, GROUND_Y);
  ctx.fillStyle = '#9c3d2e';
  ctx.fillRect(-110, -140, 220, 140);
  ctx.beginPath();
  ctx.moveTo(-110, -140); ctx.quadraticCurveTo(0, -210, 110, -140);
  ctx.closePath();
  ctx.fillStyle = '#7d2e22';
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.moveTo(0, -150); ctx.lineTo(16, -128); ctx.lineTo(0, -106); ctx.lineTo(-16, -128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f4f1de';
  ctx.lineWidth = 4;
  ctx.strokeRect(-40, -90, 80, 90);
  ctx.beginPath();
  ctx.moveTo(0, -90); ctx.lineTo(0, 0); ctx.moveTo(-40, -45); ctx.lineTo(40, -45);
  ctx.stroke();
  ctx.restore();
}

function drawKitchenWall(ctx, scrollX) {
  // Big checked window and hanging pots: we are indoors now.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  const wx = 620 - ((scrollX * 0.1) % 1100);
  ctx.fillStyle = '#f4f1de';
  ctx.fillRect(wx, 70, 200, 150);
  ctx.strokeStyle = '#5a2d0c';
  ctx.lineWidth = 6;
  ctx.strokeRect(wx, 70, 200, 150);
  ctx.beginPath();
  ctx.moveTo(wx + 100, 70); ctx.lineTo(wx + 100, 220);
  ctx.moveTo(wx, 145); ctx.lineTo(wx + 200, 145);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(wx + 8, 78, 84, 59);
  ctx.fillRect(wx + 108, 153, 84, 59);
  ctx.fillStyle = '#8d99ae';
  for (let i = 0; i < 3; i++) {
    const px = 120 + i * 90;
    ctx.beginPath();
    ctx.arc(px, 120, 22, 0, Math.PI, false);
    ctx.fill();
    ctx.fillRect(px - 2, 92, 4, 28);
  }
}

export function drawForest(ctx, scrollX, time) {
  // The escape ends among the pines: deep green dusk, fireflies, soft ground.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1b4332');
  sky.addColorStop(1, '#74c69d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // Low sun through the trees.
  ctx.fillStyle = '#ffe8a3';
  ctx.beginPath();
  ctx.arc(820, 84, 34, 0, Math.PI * 2);
  ctx.fill();

  // Two rows of pines, parallaxed.
  for (let layer = 0; layer < 2; layer++) {
    const depth = layer === 0 ? 0.12 : 0.25;
    const base = layer === 0 ? '#2d6a4f' : '#40916c';
    const h = layer === 0 ? 150 : 110;
    ctx.fillStyle = base;
    for (let i = 0; i < 9; i++) {
      const tx = ((i * 173 - scrollX * depth) % (VIEW_W + 220) + VIEW_W + 220) % (VIEW_W + 220) - 110;
      ctx.beginPath();
      ctx.moveTo(tx - 34, GROUND_Y);
      ctx.lineTo(tx, GROUND_Y - h);
      ctx.lineTo(tx + 34, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(tx - 5, GROUND_Y - 16, 10, 16);
    }
  }

  // Fireflies drifting over the grass.
  ctx.fillStyle = 'rgba(255, 230, 109, 0.85)';
  for (let i = 0; i < 8; i++) {
    const fx = ((i * 211 + time * 12) % (VIEW_W + 40)) - 20;
    const fy = 300 + ((i * 53) % 110) + Math.sin(time * 2 + i) * 8;
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft grassy ground.
  ctx.fillStyle = '#2d6a4f';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#40916c';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
}

export function drawHazard(ctx, hazard, time) {
  const b = hazard.bounds();
  ctx.save();
  if (hazard.kind === 'fence') {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(b.x, b.y + 8, 6, b.h - 8);
    ctx.fillRect(b.x + b.w - 6, b.y + 8, 6, b.h - 8);
    ctx.fillRect(b.x - 4, b.y + 12, b.w + 8, 8);
    ctx.fillRect(b.x - 4, b.y + 36, b.w + 8, 8);
  } else if (hazard.kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b07a3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 20, 0, Math.PI * 2);
    ctx.stroke();
  } else if (hazard.kind === 'crate') {
    ctx.fillStyle = '#a06a35';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#5d3413';
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + b.w, b.y + b.h);
    ctx.moveTo(b.x + b.w, b.y); ctx.lineTo(b.x, b.y + b.h);
    ctx.stroke();
  } else if (hazard.kind === 'puddle') {
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.ellipse(b.x + b.w / 2, GROUND_Y + 2, b.w / 2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x + b.w / 2 - 12, GROUND_Y, b.w / 4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hazard.kind === 'clothesline') {
    ctx.strokeStyle = '#3d405b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, GROUND_Y);
    ctx.moveTo(b.x + b.w, b.y); ctx.lineTo(b.x + b.w, GROUND_Y);
    ctx.moveTo(b.x, b.y + 22); ctx.lineTo(b.x + b.w, b.y + 22);
    ctx.stroke();
    ctx.fillStyle = '#f4f1de';
    ctx.fillRect(b.x + 8, b.y + 22, 20, 26);
    ctx.fillStyle = '#e07a5f';
    ctx.fillRect(b.x + 38, b.y + 22, 20, 26);
  } else if (hazard.kind === 'kniferack') {
    ctx.fillStyle = '#5d3413';
    ctx.fillRect(b.x, b.y, 8, b.h);
    ctx.fillRect(b.x + b.w - 8, b.y, 8, b.h);
    ctx.fillStyle = '#8d99ae';
    for (let i = 0; i < 3; i++) {
      const kx = b.x + 14 + i * 18;
      ctx.beginPath();
      ctx.moveTo(kx, b.y + 6); ctx.lineTo(kx + 10, b.y + 6); ctx.lineTo(kx + 5, b.y + 34); ctx.lineTo(kx, b.y + 34);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hazard.kind === 'oven') {
    ctx.fillStyle = '#3d405b';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12);
    const glow = 0.6 + Math.sin(time * 6 + hazard.wobble) * 0.3;
    ctx.fillStyle = `rgba(255, ${Math.floor(120 + glow * 80)}, 40, ${glow})`;
    ctx.fillRect(b.x + 20, b.y + 34, b.w - 40, 44);
    ctx.fillStyle = '#1d3557';
    ctx.fillRect(b.x + 20, b.y + 88, b.w - 40, 10);
    ctx.fillStyle = '#f4f1de';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', b.x + b.w / 2, b.y + 22);
  } else if (hazard.kind === 'haystack') {
    ctx.fillStyle = '#e8b04b';
    ctx.beginPath();
    ctx.moveTo(b.x, GROUND_Y);
    ctx.quadraticCurveTo(b.x + b.w / 2, b.y - 20, b.x + b.w, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b07a3e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(b.x + 10 + i * 14, b.y + 30 + (i % 2) * 12);
      ctx.lineTo(b.x + 16 + i * 14, b.y + 48 + (i % 2) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#5a2d0c';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE: press DOWN', b.x + b.w / 2, b.y - 8);
  }
  ctx.restore();
}

export function drawPickup(ctx, pickup) {
  ctx.save();
  const bobY = Math.sin(pickup.bob) * 4;
  ctx.translate(pickup.x, pickup.y + bobY);
  if (pickup.kind === 'corn') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 15, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b07a3e';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-6 + i * 6, -10); ctx.lineTo(-6 + i * 6, 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#588157';
    ctx.beginPath();
    ctx.ellipse(-8, 8, 6, 10, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (pickup.kind === 'golden') {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 18, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // Kernel lines and a green husk, like normal corn — not a coin or an egg.
    ctx.strokeStyle = '#b07a3e';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-7 + i * 7, -12); ctx.lineTo(-7 + i * 7, 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#588157';
    ctx.beginPath();
    ctx.ellipse(-9, 10, 7, 12, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(0, -6, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (pickup.kind === 'feather') {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8d99ae';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(-6, 16);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFallingKnife(ctx, knife) {
  ctx.save();
  if (knife.state === 'warn') {
    // A dark shadow and a bright warning mark where it will land. The mark
    // is yellow on a dark outline: red-on-red vanished against the kitchen.
    const alpha = 0.35 + 0.15 * Math.sin(performance.now() / 90);
    ctx.fillStyle = `rgba(20, 10, 10, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(knife.x, GROUND_Y + 3, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText('!', knife.x, GROUND_Y - 78);
    ctx.fillStyle = '#ffe066';
    ctx.fillText('!', knife.x, GROUND_Y - 78);
    ctx.restore();
    return;
  }
  ctx.translate(knife.x, knife.y + 33);
  ctx.rotate(knife.state === 'fall' ? knife.spin * 0.9 : 0.12);
  ctx.fillStyle = '#e9ecef';
  ctx.beginPath();
  ctx.moveTo(0, -33); ctx.lineTo(9, -8); ctx.lineTo(5, 12); ctx.lineTo(-5, 12); ctx.lineTo(-9, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6c757d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5a2d0c';
  ctx.fillRect(-6, 12, 12, 20);
  ctx.restore();
}

export function drawHUD(ctx, hud) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(30, 18, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${hud.score}`, 16, 28);
  ctx.fillText(`${hud.distance}m`, 220, 28);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(hud.stageName, 350, 28);
  ctx.fillStyle = '#fff8e7';
  ctx.fillText(`CORN ${hud.corn}`, 560, 28);

  // Hearts.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < hud.hearts ? '#e63946' : 'rgba(255,255,255,0.25)';
    const hx = 700 + i * 30;
    ctx.beginPath();
    ctx.arc(hx, 24, 8, 0, Math.PI * 2);
    ctx.arc(hx + 11, 24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 6, 28); ctx.lineTo(hx + 17, 28); ctx.lineTo(hx + 5.5, 42);
    ctx.closePath();
    ctx.fill();
  }

  // Feather shield: a small white feather next to the hearts, when held.
  if (hud.featherShield > 0) {
    ctx.save();
    ctx.translate(789, 28);
    ctx.rotate(0.5);
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8d99ae';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(-3, 10);
    ctx.stroke();
    ctx.restore();
  }

  // Farmer proximity: the red bar that says how close dinner is.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(800, 18, 140, 18);
  const danger = Math.max(0, Math.min(1, 1 - hud.gap / (hud.gapMax || 150)));
  ctx.fillStyle = danger > 0.75 ? '#e63946' : danger > 0.45 ? '#f4a261' : '#90be6d';
  ctx.fillRect(800, 18, 140 * danger, 18);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FARMER CLOSE', 870, 46);

  // Shout line: spotted / hiding / cornered.
  if (hud.shout) {
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 5;
    ctx.textAlign = 'center';
    ctx.strokeText(hud.shout, VIEW_W / 2, 96);
    ctx.fillText(hud.shout, VIEW_W / 2, 96);
  }
  ctx.restore();
}

export function drawTitle(ctx, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(40, 16, 4, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText("GOBBLE'S", VIEW_W / 2, 130);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('GREAT ESCAPE', VIEW_W / 2, 196);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Thanksgiving is coming. You are the main course. Run.', VIEW_W / 2, 240);
  ctx.font = '20px Georgia, serif';
  ctx.fillText('← → move   SPACE / ↑ jump (twice!)   ↓ slide or hide in hay   SHIFT dash', VIEW_W / 2, 300);
  ctx.fillText('Grab corn, dodge the oven and the carving knives, outrun the farmer', VIEW_W / 2, 330);
  ctx.fillText('Reach the forest gate 1200m away and you are FREE.', VIEW_W / 2, 360);
  if (best > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(`Best escape so far: ${best} points`, VIEW_W / 2, 400);
  }
  ctx.restore();
}

export function drawEnd(ctx, result) {
  ctx.save();
  ctx.fillStyle = result.escaped ? 'rgba(20, 60, 30, 0.55)' : 'rgba(60, 10, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = result.escaped ? '#b7e4c7' : '#ffb4a2';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(result.escaped ? 'YOU ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 140);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '24px Georgia, serif';
  ctx.fillText(result.line, VIEW_W / 2, 196);
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(`Score ${result.score}   •   Distance ${result.distance}m   •   Corn ${result.corn}`, VIEW_W / 2, 250);
  if (result.best) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(`NEW BEST SCORE!`, VIEW_W / 2, 292);
  }
  ctx.fillStyle = '#fff8e7';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('The farmer is already sharpening his knife for round two.', VIEW_W / 2, 340);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Press P or click to keep running', VIEW_W / 2, VIEW_H / 2 + 32);
  ctx.restore();
}
