// race-hud.js — lap counter, race position, speedometer, held-item slot,
// minimap with every kart, countdown lights, title screen and finish results.

import { ITEMS } from './item-boxes.js';
import { TOTAL_LAPS, placeLabel, formatRaceTime } from './lap-counter.js';

function panel(ctx, x, y, w, h, fill = 'rgba(18,26,46,.82)') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,210,63,.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function bigText(ctx, text, x, y, size, color = '#ffffff', align = 'left') {
  ctx.save();
  ctx.font = `900 ${size}px Trebuchet MS, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(15,22,40,.9)';
  ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawHud(ctx, race, w, h) {
  const p = race.player;
  // Lap counter and position, top-left.
  panel(ctx, 18, 16, 300, 118);
  bigText(ctx, `LAP ${p.lap}/${TOTAL_LAPS}`, 40, 56, 52, '#ffd23f');
  bigText(ctx, `${placeLabel(p.place)} of 8`, 40, 108, 34, '#ffffff');
  // Race timer and track name, top-centre.
  panel(ctx, w / 2 - 150, 16, 300, 96);
  bigText(ctx, formatRaceTime(race.time), w / 2, 42, 38, '#ffffff', 'center');
  bigText(ctx, race.track.def.name.toUpperCase(), w / 2, 72, 19, '#9fd8ff', 'center');
  if (race.bestLap) bigText(ctx, `BEST LAP ${formatRaceTime(race.bestLap)}`, w / 2, 96, 18, '#ffd23f', 'center');
  drawMinimap(ctx, race, w - 252, 16, 234, 176);
  drawItemSlot(ctx, race, 18, h - 150);
  drawSpeedometer(ctx, race, w - 196, h - 196);
  // Live standings strip, left side.
  panel(ctx, 18, 150, 196, 8 * 30 + 16);
  race.standings.forEach((kart, i) => {
    const y = 176 + i * 30;
    ctx.save();
    ctx.fillStyle = kart.color.body;
    ctx.beginPath(); ctx.roundRect(32, y - 11, 26, 22, 6); ctx.fill();
    ctx.font = '800 20px Trebuchet MS, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = kart.isPlayer ? '#ffd23f' : '#ffffff';
    ctx.fillText(`${i + 1}. ${kart.name}${kart.finished ? ' ✓' : ''}`, 68, y);
    ctx.restore();
  });
  if (race.banner && race.bannerTime > 0) {
    bigText(ctx, race.banner, w / 2, 150, Math.min(54, 1500 / race.banner.length), '#ffd23f', 'center');
  }
  if (race.stormFlash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(150,110,255,${race.stormFlash * 0.35})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function drawItemSlot(ctx, race, x, y) {
  const item = race.player.item;
  panel(ctx, x, y, 248, 132, item ? 'rgba(46,32,86,.9)' : 'rgba(18,26,46,.82)');
  bigText(ctx, 'ITEM', x + 24, y + 30, 22, '#9fd8ff');
  if (item) {
    const def = ITEMS[item];
    ctx.save();
    ctx.translate(x + 58, y + 86);
    ctx.rotate(Math.sin(race.time * 4) * 0.16);
    ctx.fillStyle = def.color;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(27, 0); ctx.lineTo(0, 34); ctx.lineTo(-27, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#26324d';
    ctx.font = '900 34px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(def.icon, 0, 2);
    ctx.restore();
    bigText(ctx, def.label, x + 100, y + 74, 25, '#ffffff');
    bigText(ctx, 'SPACE to use', x + 100, y + 106, 19, '#ffd23f');
  } else {
    bigText(ctx, 'Drive through', x + 24, y + 72, 23, '#cfe3ff');
    bigText(ctx, 'a ? box!', x + 24, y + 104, 23, '#ffd23f');
  }
}

function drawSpeedometer(ctx, race, x, y) {
  const kmh = Math.round(Math.abs(race.player.speed) * 0.42);
  panel(ctx, x, y, 178, 178);
  const cx = x + 89, cy = y + 96, r = 66;
  ctx.save();
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = race.player.boost > 0 ? '#ff8a1e' : '#35c4ff';
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, kmh / 200));
  ctx.stroke();
  ctx.restore();
  bigText(ctx, String(kmh), cx, cy - 4, 52, '#ffffff', 'center');
  bigText(ctx, 'km/h', cx, cy + 36, 20, '#9fd8ff', 'center');
  if (race.player.drifting !== 0) {
    bigText(ctx, 'DRIFT!', cx, y + 26, 24, race.player.driftCharge > 0.45 ? '#ff8a1e' : '#7fe7ff', 'center');
  } else if (race.player.boost > 0) {
    bigText(ctx, 'BOOST!', cx, y + 26, 24, '#ff8a1e', 'center');
  }
}

export function drawMinimap(ctx, race, x, y, w, h) {
  panel(ctx, x, y, w, h);
  const samples = race.track.samples;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const s of samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
  }
  const scale = Math.min((w - 28) / (maxX - minX), (h - 28) / (maxY - minY));
  const px = (wx) => x + w / 2 + (wx - (minX + maxX) / 2) * scale;
  const py = (wy) => y + h / 2 + (wy - (minY + maxY) / 2) * scale;
  ctx.save();
  ctx.beginPath();
  samples.forEach((s, i) => { if (i === 0) ctx.moveTo(px(s.x), py(s.y)); else ctx.lineTo(px(s.x), py(s.y)); });
  ctx.closePath();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 13;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#4a4f5c';
  ctx.lineWidth = 9;
  ctx.stroke();
  // Checkered finish tick on the minimap.
  const f = race.track.finishLine;
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(px(f.x) - 6, py(f.y) - 6, 12, 12);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
  ctx.strokeRect(px(f.x) - 6, py(f.y) - 6, 12, 12);
  for (const kart of race.karts) {
    ctx.fillStyle = kart.color.body;
    ctx.strokeStyle = kart.isPlayer ? '#ffd23f' : '#ffffff';
    ctx.lineWidth = kart.isPlayer ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(px(kart.x), py(kart.y), kart.isPlayer ? 8 : 6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

export function drawCountdown(ctx, race, w, h) {
  const n = Math.ceil(race.countdown);
  panel(ctx, w / 2 - 210, 108, 420, 150, 'rgba(18,26,46,.88)');
  bigText(ctx, 'KARTS ON THE GRID', w / 2, 142, 30, '#9fd8ff', 'center');
  // Start lights.
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.fillStyle = race.countdown > 0 && n >= 3 - i ? '#e63b2e' : '#3a4358';
    ctx.shadowColor = '#e63b2e';
    ctx.shadowBlur = race.countdown > 0 && n >= 3 - i ? 18 : 0;
    ctx.beginPath(); ctx.arc(w / 2 - 70 + i * 70, 196, 26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  bigText(ctx, race.countdown > 0 ? String(n) : 'GO!', w / 2 + 158, 196, 52, '#ffd23f', 'center');
}

export function drawTitleScreen(ctx, race, w, h) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(24,20,64,.55)');
  grad.addColorStop(0.55, 'rgba(24,20,64,.18)');
  grad.addColorStop(1, 'rgba(24,20,64,.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  bigText(ctx, 'SUNSET KART', w / 2, 108, 96, '#ffd23f', 'center');
  bigText(ctx, 'GRAND PRIX', w / 2, 190, 72, '#ffffff', 'center');
  bigText(ctx, '8 karts · 3 laps · items, drifts and a dirt shortcut', w / 2, 248, 30, '#cfe3ff', 'center');
  panel(ctx, w / 2 - 330, h - 238, 660, 196, 'rgba(18,26,46,.9)');
  bigText(ctx, `Track: ${race.track.def.name} (1/2) · Rivals: ${race.difficulty} (F)`, w / 2, h - 196, 28, '#ffffff', 'center');
  bigText(ctx, 'W A S D drive · Shift drift · Space use item', w / 2, h - 152, 26, '#9fd8ff', 'center');
  bigText(ctx, 'Pick up ? item boxes — boost, shield, banana, storm', w / 2, h - 114, 26, '#9fd8ff', 'center');
  const pulse = 30 + Math.sin(race.time * 5) * 3;
  bigText(ctx, '▶  CLICK OR PRESS ENTER TO RACE', w / 2, h - 66, pulse, '#7be495', 'center');
}

export function drawFinishResults(ctx, race, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,20,44,.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  const p = race.player;
  bigText(ctx, p.place === 1 ? '🏆 YOU WIN!' : `FINISH — ${placeLabel(p.place)} PLACE`, w / 2, 92, 72, '#ffd23f', 'center');
  bigText(ctx, `You crossed the checkered finish line in ${formatRaceTime(p.finishTime || race.time)}`, w / 2, 148, 29, '#ffffff', 'center');
  panel(ctx, w / 2 - 330, 184, 660, 8 * 52 + 30, 'rgba(18,26,46,.92)');
  race.standings.forEach((kart, i) => {
    const y = 226 + i * 52;
    if (kart.isPlayer) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,210,63,.22)';
      ctx.beginPath(); ctx.roundRect(w / 2 - 312, y - 23, 624, 46, 12); ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = kart.color.body;
    ctx.beginPath(); ctx.roundRect(w / 2 - 292, y - 17, 44, 34, 9); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(kart.index + 1), w / 2 - 270, y + 1);
    ctx.restore();
    bigText(ctx, `${placeLabel(i + 1)}  ${kart.name}`, w / 2 - 226, y, 32, kart.isPlayer ? '#ffd23f' : '#ffffff');
    const detail = kart.finished ? formatRaceTime(kart.finishTime) : `Lap ${kart.lap}/${TOTAL_LAPS}`;
    bigText(ctx, detail, w / 2 + 292, y, 28, '#9fd8ff', 'right');
  });
  bigText(ctx, 'Press R or click to race again', w / 2, h - 52, 32, '#7be495', 'center');
  // Confetti.
  for (let i = 0; i < 90; i++) {
    const x = (i * 173 + race.time * 60 * (1 + (i % 5) / 5)) % w;
    const y = (i * 97 + race.time * 130) % h;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(race.time * 3 + i);
    ctx.fillStyle = ['#ffd23f', '#ff5f8f', '#35c4ff', '#7be495'][i % 4];
    ctx.fillRect(-6, -3, 12, 6);
    ctx.restore();
  }
}
