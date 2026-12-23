// main-game.js — Sunset Kart Grand Prix: title screen, countdown on the
// starting grid, three laps against seven rival karts, item boxes, drifting,
// a dirt shortcut, lap counter, live standings and a checkered finish.

import { buildTrack, trackProgress, shortcutDistance, TRACK_WIDTH } from './track-layout.js';
import { makeKart, driveKart, bumpKarts } from './kart-physics.js';
import { aiControls } from './kart-ai.js';
import { collectItemBoxes, useItem, checkBananaPeels, checkBoostPads, ITEMS } from './item-boxes.js';
import { updateLapCounter, rankKarts, TOTAL_LAPS } from './lap-counter.js';
import { drawTrack } from './track-render.js';
import { drawKart, drawParticles } from './kart-render.js';
import { drawHud, drawCountdown, drawTitleScreen, drawFinishResults } from './race-hud.js';
import { makeInput } from './input-controls.js';
import * as sfx from './sound-synth.js';
import { stageShot } from './shots-stage.js';

const canvas = document.getElementById('kart-track-canvas');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const params = new URLSearchParams(location.search);
const GRID_ORDER = [3, 0, 1, 2, 4, 5, 6, 7]; // player starts 4th on the grid

let trackIndex = 0;
let muted = false;
const race = {
  state: 'title', time: 0, countdown: 0, banner: '', bannerTime: 0,
  track: null, karts: [], player: null, peels: [], particles: [],
  standings: [], finishOrder: [], stormFlash: 0, shortcutFrac: 0.36,
  camera: { x: 0, y: 0, zoom: 0.8 }, wrongWay: 0, finishDelay: 0, bestLap: 0, lapStart: 0, paused: false, difficulty: 'Pro',
};

function resetRace(toTitle) {
  race.track = buildTrack(trackIndex);
  race.karts = GRID_ORDER.map((slotIdx, i) => {
    const kart = makeKart(race.track.gridSlots[slotIdx], i, i === 0);
    const prog = trackProgress(race.track, kart.x, kart.y, kart.hint);
    kart.frac = prog.frac;
    kart.totalProgress = prog.frac - 1;
    return kart;
  });
  race.player = race.karts[0];
  race.peels = [];
  race.particles = [];
  race.finishOrder = [];
  race.time = 0;
  race.banner = '';
  race.bannerTime = 0;
  race.stormFlash = 0;
  race.wrongWay = 0;
  race.finishDelay = 0;
  race.bestLap = 0;
  race.lapStart = 0;
  race.paused = false;
  const sc = trackProgress(race.track, race.track.shortcut.a.x, race.track.shortcut.a.y, race.track.shortcut.a.index);
  race.shortcutFrac = sc.frac;
  race.standings = rankKarts(race);
  race.camera.x = race.player.x;
  race.camera.y = race.player.y;
  race.camera.zoom = 0.8;
  race.state = toTitle ? 'title' : 'countdown';
  race.countdown = 3.4;
}

function showBanner(text, seconds = 2.4) {
  race.banner = text;
  race.bannerTime = seconds;
}

function surfaceAt(kart, progress) {
  if (Math.abs(progress.lateral) <= TRACK_WIDTH / 2) return 'asphalt';
  if (shortcutDistance(race.track, kart.x, kart.y) < 62) return 'dirt';
  return 'grass';
}

const input = makeInput(canvas, {
  onUseItem() {
    sfx.initSound();
    if (race.state === 'racing') {
      useItem(race, race.player, (kart, item) => {
        if (item === 'boost') sfx.soundBoost();
        if (item === 'shield') sfx.soundShield();
        if (item === 'storm') { sfx.soundStorm(); showBanner('STORM SLOW — RIVALS SLOWED!'); }
        if (item === 'banana') showBanner('BANANA PEEL DROPPED!');
        if (item === 'oil') showBanner('OIL SLICK DROPPED!');
      });
    }
  },
  onConfirm() { sfx.initSound(); if (race.state === 'title') startCountdown(); },
  onRestart() { if (race.state !== 'title') { resetRace(false); } },
  onPickTrack(i) {
    if (race.state === 'title' && i !== trackIndex) { trackIndex = i; resetRace(true); }
  },
  onMute() { muted = !muted; showBanner(muted ? 'SOUND OFF' : 'SOUND ON', 1.2); },
  onDifficulty() { if (race.state === 'title') race.difficulty = race.difficulty === 'Pro' ? 'Rookie' : 'Pro'; },
  onPause() { if (race.state === 'racing') { race.paused = !race.paused; showBanner(race.paused ? 'PAUSED — P TO RESUME' : 'GO!', 1.6); } },
  onPointer(x) {
    sfx.initSound();
    if (race.state === 'title') {
      if (x < 0.32 && trackIndex !== 0) { trackIndex = 0; resetRace(true); return; }
      if (x > 0.68 && trackIndex !== 1) { trackIndex = 1; resetRace(true); return; }
      startCountdown();
    } else if (race.state === 'finished') {
      resetRace(false);
    } else if (race.state === 'racing') {
      useItem(race, race.player, () => sfx.soundBoost());
    }
  },
});

function startCountdown() {
  resetRace(false);
}

let lastCountdownBeep = 4;
function update(dt) {
  if (race.paused) { race.bannerTime = Math.max(0, race.bannerTime - dt); return; }
  race.bannerTime = Math.max(0, race.bannerTime - dt);
  race.stormFlash = Math.max(0, race.stormFlash - dt);
  for (const row of race.track.itemBoxRows) {
    for (const box of row) if (box.taken > 0) box.taken -= dt;
  }
  if (race.state === 'title') {
    race.time += dt;
    race.camera.zoom += (0.78 - race.camera.zoom) * dt * 2;
    return;
  }
  if (race.state === 'countdown') {
    race.countdown -= dt;
    const beep = Math.ceil(race.countdown);
    if (beep !== lastCountdownBeep && beep >= 1 && beep <= 3) { sfx.soundCountdown(false); lastCountdownBeep = beep; }
    race.camera.zoom += (0.86 - race.camera.zoom) * dt * 2;
    if (race.countdown <= 0) {
      race.state = 'racing';
      race.time = 0;
      sfx.soundCountdown(true);
      const held = input.poll();
      if (held.throttle > 0) { race.player.boost = 0.9; showBanner('GO! PERFECT START BOOST!'); }
      else showBanner('GO!');
    }
    return;
  }
  if (race.state === 'finished') {
    race.time += dt * 0.25;
    for (const kart of race.karts) {
      const prog = trackProgress(race.track, kart.x, kart.y, kart.hint);
      driveKart(kart, kart.isPlayer ? { throttle: 0, steer: 0, drift: false }
        : aiControls(kart, race.track, race, dt), dt, surfaceAt(kart, prog));
      kart.hint = prog.index; kart.frac = prog.frac;
    }
    bumpKarts(race.karts);
    return;
  }
  // Racing.
  race.time += dt;
  const controls = input.poll();
  for (const kart of race.karts) {
    const prog = trackProgress(race.track, kart.x, kart.y, kart.hint);
    const surface = surfaceAt(kart, prog);
    if (kart.isPlayer) {
      driveKart(kart, controls, dt, surface);
    } else {
      const ai = aiControls(kart, race.track, race, dt);
      if (race.difficulty === 'Rookie') ai.pace *= 0.92;
      driveKart(kart, ai, dt, surface);
      if (kart.item && kart.aiItemTimer <= 0) {
        useItem(race, kart, () => {});
        kart.aiItemTimer = 3 + Math.random() * 4;
      }
    }
    const after = trackProgress(race.track, kart.x, kart.y, kart.hint);
    const event = updateLapCounter(race, kart, after);
    if (kart.isPlayer && event === 'new-lap') {
      const lapTime = race.time - race.lapStart;
      if (lapTime > 5 && (!race.bestLap || lapTime < race.bestLap)) race.bestLap = lapTime;
      race.lapStart = race.time;
      sfx.soundLap();
      showBanner(kart.lap >= TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${kart.lap} OF ${TOTAL_LAPS}`);
    }
    if (kart.isPlayer && event === 'finished') {
      sfx.soundFinish();
      race.finishDelay = 1.4;
      showBanner('FINISH!', 3);
    }
    collectItemBoxes(race, kart, (who) => {
      if (who.isPlayer) {
        sfx.soundPickup();
        showBanner(`PICKED UP ${ITEMS[who.item].label}!`);
      }
    });
    checkBoostPads(race, kart, (who) => { if (who.isPlayer) sfx.soundBoost(); });
  }
  checkBananaPeels(race, (kart, blocked) => {
    if (kart.isPlayer) {
      if (blocked) { sfx.soundShield(); showBanner('SHIELD BLOCKED THE PEEL!'); }
      else { sfx.soundSpin(); showBanner('SPUN OUT ON A BANANA PEEL!'); }
    }
  });
  bumpKarts(race.karts);
  race.standings = rankKarts(race);
  // Wrong-way warning for the player.
  const p = race.player;
  const heading = Math.cos(p.angle - race.track.samples[p.hint].angle);
  race.wrongWay = heading < -0.4 && p.speed > 60 ? race.wrongWay + dt : 0;
  if (race.wrongWay > 0.7 && race.bannerTime <= 0) showBanner('WRONG WAY!', 0.8);
  if (race.finishDelay > 0) {
    race.finishDelay -= dt;
    if (race.finishDelay <= 0) race.state = 'finished';
  }
  race.camera.zoom += (0.95 - race.camera.zoom) * dt * 1.6;
  sfx.engineSound(p.speed, !muted && race.state === 'racing');
}

function draw() {
  const cam = race.camera;
  const gridCentre = race.track.at(-0.032, 0);
  const focus = race.state === 'title' || race.state === 'countdown'
    ? gridCentre
    : { x: race.player.x + race.player.vx * 0.32, y: race.player.y + race.player.vy * 0.32 };
  cam.x += (focus.x - cam.x) * 0.08;
  cam.y += (focus.y - cam.y) * 0.08;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  const view = { x: cam.x - W / cam.zoom / 2 - 60, y: cam.y - H / cam.zoom / 2 - 60, w: W / cam.zoom + 120, h: H / cam.zoom + 120 };
  drawTrack(ctx, race.track, race, view);
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, race.time, race.staged ? null : race.particles);
  drawParticles(ctx, race.particles, 1 / 60);
  ctx.restore();
  if (race.state === 'title') {
    drawTitleScreen(ctx, race, W, H);
  } else if (race.state === 'finished') {
    drawFinishResults(ctx, race, W, H);
  } else {
    drawHud(ctx, race, W, H);
    if (race.state === 'countdown') drawCountdown(ctx, race, W, H);
  }
}

resetRace(true);
const shot = params.get('shot');
if (shot) {
  resetRace(false);
  stageShot(race, shot, rankKarts);
  // Settle the camera on the staged scene before the screenshot.
  for (let i = 0; i < 90; i++) draw();
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    update(dt / 2);
    update(dt / 2);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
