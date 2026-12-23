// track-render.js — draws the whole circuit: mown grass, red-white kerbs,
// asphalt with a racing line, dirt shortcut, starting grid, checkered finish
// line, boost pads, glowing item boxes, trees and grandstands.

import { TRACK_WIDTH } from './track-layout.js';

function traceCentreline(ctx, track) {
  ctx.beginPath();
  track.samples.forEach((s, i) => { if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); });
  ctx.closePath();
}

export function drawTrack(ctx, track, race, view) {
  // Mown grass stripes across the visible field.
  ctx.fillStyle = track.def.grass;
  ctx.fillRect(view.x, view.y, view.w, view.h);
  ctx.fillStyle = track.def.grassDark;
  const stripe = 150;
  for (let x = Math.floor(view.x / stripe) * stripe; x < view.x + view.w; x += stripe * 2) {
    ctx.fillRect(x, view.y, stripe, view.h);
  }
  // Infield pond and flower beds for colour.
  drawPond(ctx, -60, -60, 300, 190);
  drawFlowerBed(ctx, 330, 250, 120);
  drawFlowerBed(ctx, -430, -250, 105);

  // Dirt shortcut chord (the brave line cuts the corner on loose dirt).
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#b98a52';
  ctx.lineWidth = 118;
  ctx.beginPath();
  ctx.moveTo(track.shortcut.a.x, track.shortcut.a.y);
  ctx.lineTo(track.shortcut.b.x, track.shortcut.b.y);
  ctx.stroke();
  ctx.strokeStyle = '#a67a44';
  ctx.lineWidth = 92;
  ctx.setLineDash([26, 34]);
  ctx.stroke();
  ctx.setLineDash([]);
  labelOnGround(ctx, 'SHORTCUT', (track.shortcut.a.x + track.shortcut.b.x) / 2,
    (track.shortcut.a.y + track.shortcut.b.y) / 2, '#7a5527', 30);

  // Kerbs: white ribbon with red dashes, then asphalt on top.
  ctx.lineJoin = 'round';
  traceCentreline(ctx, track);
  ctx.strokeStyle = '#f4f4f4';
  ctx.lineWidth = TRACK_WIDTH + 30;
  ctx.stroke();
  traceCentreline(ctx, track);
  ctx.strokeStyle = '#d63a2f';
  ctx.lineWidth = TRACK_WIDTH + 30;
  ctx.setLineDash([64, 64]);
  ctx.stroke();
  ctx.setLineDash([]);
  traceCentreline(ctx, track);
  const asphalt = ctx.createLinearGradient(view.x, view.y, view.x, view.y + view.h);
  asphalt.addColorStop(0, '#4a4f5c');
  asphalt.addColorStop(1, '#3c404c');
  ctx.strokeStyle = asphalt;
  ctx.lineWidth = TRACK_WIDTH;
  ctx.stroke();
  // Edge lines and dashed centre line.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    track.samples.forEach((s, i) => {
      const x = s.x - Math.sin(s.angle) * side * (TRACK_WIDTH / 2 - 7);
      const y = s.y + Math.cos(s.angle) * side * (TRACK_WIDTH / 2 - 7);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  traceCentreline(ctx, track);
  ctx.strokeStyle = 'rgba(255,230,150,.55)';
  ctx.lineWidth = 6;
  ctx.setLineDash([42, 52]);
  ctx.stroke();
  ctx.setLineDash([]);

  drawStartingGrid(ctx, track);
  drawFinishLine(ctx, track);
  drawStartGantry(ctx, track);
  drawTireStacks(ctx, track);
  drawBuntingFlags(ctx, track);
  drawCloudShadows(ctx, race.time, view);
  for (const pad of track.boostPads) drawBoostPad(ctx, pad, race.time);
  for (const row of track.itemBoxRows) for (const box of row) drawItemBox(ctx, box, race.time);
  for (const peel of race.peels) { if (peel.kind === 'oil') drawOilSlick(ctx, peel); else drawBananaPeel(ctx, peel); }
  for (const stand of track.grandstands) drawGrandstand(ctx, stand);
  for (const tree of track.trees) {
    if (tree.x > view.x - 80 && tree.x < view.x + view.w + 80 && tree.y > view.y - 80 && tree.y < view.y + view.h + 80) {
      drawTree(ctx, tree);
    }
  }
}

function drawPond(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.fillStyle = '#3f9fd8';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.42, ry * 0.3, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFlowerBed(ctx, x, y, r) {
  const colors = ['#ff5f8f', '#ffd23f', '#ffffff', '#b78bff'];
  for (let i = 0; i < 42; i++) {
    const a = i * 2.399, d = (i % 9) / 9 * r;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function labelOnGround(ctx, text, x, y, color, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.font = `900 ${size}px Trebuchet MS, sans-serif`;
  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.75;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function drawStartingGrid(ctx, track) {
  track.gridSlots.forEach((slot, i) => {
    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.rotate(slot.angle);
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 5;
    ctx.strokeRect(-34, -30, 68, 60);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.font = '900 26px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), -52, 9);
    ctx.restore();
  });
}

export function drawFinishLine(ctx, track) {
  const f = track.finishLine;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  const cell = TRACK_WIDTH / 8;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#111' : '#fff';
      ctx.fillRect(-cell * 0.75 + row * cell * 0.5, -TRACK_WIDTH / 2 + col * cell, cell * 0.5, cell);
    }
  }
  // Checkered banner poles either side of the finish.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#26324d';
    ctx.fillRect(-6, side * (TRACK_WIDTH / 2 + 26) - 6, 12, 12);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
      ctx.fillRect(6 + c * 13, side * (TRACK_WIDTH / 2 + 26) - 13 + r * 13, 13, 13);
    }
  }
  ctx.restore();
  labelOnGround(ctx, 'FINISH', f.x + Math.cos(f.angle) * 150, f.y + Math.sin(f.angle) * 150, '#ffffff', 34);
}

function drawBoostPad(ctx, pad, time) {
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.angle);
  const glow = 0.65 + Math.sin(time * 6) * 0.35;
  ctx.fillStyle = `rgba(255,138,30,${glow})`;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const x = -36 + i * 30;
    ctx.moveTo(x, -34); ctx.lineTo(x + 24, 0); ctx.lineTo(x, 34); ctx.lineTo(x + 12, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawItemBox(ctx, box, time) {
  if (box.taken > 0) return;
  const bob = Math.sin(time * 3.4 + box.x * 0.01) * 6;
  ctx.save();
  ctx.translate(box.x, box.y + bob);
  ctx.rotate(time * 1.6 + box.y * 0.01);
  const pulse = 30 + Math.sin(time * 5 + box.x) * 3;
  ctx.shadowColor = '#35c4ff';
  ctx.shadowBlur = 22;
  const grad = ctx.createLinearGradient(-pulse, -pulse, pulse, pulse);
  grad.addColorStop(0, '#7fe7ff');
  grad.addColorStop(0.55, '#2f9df0');
  grad.addColorStop(1, '#b78bff');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -pulse); ctx.lineTo(pulse * 0.78, 0); ctx.lineTo(0, pulse); ctx.lineTo(-pulse * 0.78, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.rotate(-(time * 1.6 + box.y * 0.01));
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 2);
  ctx.restore();
}

function drawBananaPeel(ctx, peel) {
  ctx.save();
  ctx.translate(peel.x, peel.y);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(3, 6, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.cos(a) * 14, Math.sin(a) * 14 - 8, Math.cos(a) * 24, Math.sin(a) * 20);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6d1f';
  ctx.beginPath(); ctx.arc(0, -2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGrandstand(ctx, stand) {
  ctx.save();
  ctx.translate(stand.x, stand.y);
  ctx.rotate(stand.angle);
  ctx.fillStyle = '#26324d';
  ctx.fillRect(-110, -42, 220, 84);
  const crowd = ['#ff5f5f', '#ffd23f', '#35c4ff', '#ffffff', '#7be495', '#ff9de2'];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 18; c++) {
      ctx.fillStyle = crowd[(r * 7 + c * 3) % crowd.length];
      ctx.beginPath();
      ctx.arc(-96 + c * 11.5, -28 + r * 18, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-110, -52, 220, 12);
  ctx.restore();
}

function drawTree(ctx, tree) {
  ctx.save();
  ctx.translate(tree.x, tree.y);
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.ellipse(10, 14, tree.r, tree.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(-5, -4, 10, 20);
  const greens = ['#2e7d32', '#388e3c', '#43a047'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[(i + Math.floor(tree.tone * 3)) % 3];
    ctx.beginPath();
    ctx.arc((i - 1) * tree.r * 0.42, -tree.r * 0.35 + (i % 2) * 8, tree.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath(); ctx.arc(-tree.r * 0.3, -tree.r * 0.62, tree.r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}


// Checkered start gantry arching over the finish line with the race name.
export function drawStartGantry(ctx, track) {
  const f = track.finishLine;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#26324d';
    ctx.fillRect(-10, side * (TRACK_WIDTH / 2 + 34) - 10, 20, 20);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(-10, side * (TRACK_WIDTH / 2 + 34) - 10, 20, 6);
  }
  ctx.fillStyle = 'rgba(24,32,58,.92)';
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-38, -TRACK_WIDTH / 2 - 44, 76, TRACK_WIDTH + 88, 14);
  ctx.fill(); ctx.stroke();
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? '#111' : '#fff';
      ctx.fillRect(-38 + j * 12, -TRACK_WIDTH / 2 - 44 + i * ((TRACK_WIDTH + 88) / 16), 12, (TRACK_WIDTH + 88) / 16);
      ctx.fillRect(26 - j * 12, -TRACK_WIDTH / 2 - 44 + i * ((TRACK_WIDTH + 88) / 16), 12, (TRACK_WIDTH + 88) / 16);
    }
  }
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 31px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUNSET KART GP', 0, 1);
  ctx.restore();
  ctx.restore();
}

// Red-and-white tire stacks guarding the corner apexes.
export function drawTireStacks(ctx, track) {
  for (let i = 0; i < 12; i++) {
    const spot = track.at(i / 12 + 0.03, (i % 2 === 0 ? 1 : -1) * (TRACK_WIDTH / 2 + 34));
    for (let t = 0; t < 3; t++) {
      ctx.save();
      ctx.translate(spot.x + (t - 1) * 17, spot.y + (t % 2) * 8);
      ctx.fillStyle = t === 1 ? '#f4f4f4' : '#d63a2f';
      ctx.strokeStyle = 'rgba(0,0,0,.4)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#26324d';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

// Slow cloud shadows drifting over the circuit.
export function drawCloudShadows(ctx, time, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,40,30,.13)';
  for (let i = 0; i < 5; i++) {
    const x = view.x + ((i * 613 + time * 26) % (view.w + 700)) - 350;
    const y = view.y + ((i * 389) % Math.max(1, view.h));
    ctx.beginPath();
    ctx.ellipse(x, y, 240, 86, 0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 150, y + 34, 170, 64, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}


// Dark oil slick hazard dropped by the Oil Slick item.
export function drawOilSlick(ctx, slick) {
  ctx.save();
  ctx.translate(slick.x, slick.y);
  ctx.fillStyle = 'rgba(18,20,30,.88)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 30, 0.5, 0, Math.PI * 2);
  ctx.ellipse(26, 12, 30, 20, 0.2, 0, Math.PI * 2);
  ctx.ellipse(-28, 10, 26, 17, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,190,255,.5)';
  ctx.beginPath(); ctx.ellipse(-12, -8, 20, 8, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Festive bunting strung across the track at the grandstands.
export function drawBuntingFlags(ctx, track) {
  const colors = ['#ff5f5f', '#ffd23f', '#35c4ff', '#7be495', '#ff9de2'];
  for (const frac of [0.02, 0.28, 0.52, 0.78]) {
    const a = track.at(frac, -TRACK_WIDTH / 2 - 30);
    const b = track.at(frac, TRACK_WIDTH / 2 + 30);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 26, b.x, b.y);
    ctx.stroke();
    for (let i = 0; i < 11; i++) {
      const t = (i + 0.5) / 11;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 24;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(x - 11, y);
      ctx.lineTo(x + 11, y);
      ctx.lineTo(x, y + 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
