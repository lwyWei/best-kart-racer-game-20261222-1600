// shots-stage.js — deterministic staged scenes for screenshots (?shot=grid,
// ?shot=race, ?shot=item, ?shot=finish): real renders of the game's own code
// showing the grid, item boxes, lap counter and checkered finish.

function placeKart(race, kart, frac, lateral, totalProgress, speed) {
  const spot = race.track.at(frac, lateral);
  kart.x = spot.x; kart.y = spot.y; kart.angle = spot.angle;
  kart.hint = spot.index; kart.frac = ((frac % 1) + 1) % 1; kart.lateral = lateral;
  kart.totalProgress = totalProgress;
  kart.lap = Math.max(1, Math.min(3, Math.floor(totalProgress) + 1));
  kart.speed = speed;
  kart.vx = Math.cos(spot.angle) * speed;
  kart.vy = Math.sin(spot.angle) * speed;
}

export function stageShot(race, name, rankKarts) {
  race.staged = true;
  race.time = 34.6;
  if (name === 'grid') {
    race.state = 'countdown';
    race.countdown = 2.35;
    race.time = 0;
    race.banner = '';
    const centre = race.track.at(-0.032, 0);
    race.camera.x = centre.x;
    race.camera.y = centre.y;
    race.camera.zoom = 0.94;
    race.standings = rankKarts(race);
    return;
  }
  if (name === 'race') {
    race.state = 'racing';
    const spots = [
      [0.302, -18, 1.302, 342], [0.317, 34, 1.317, 330], [0.311, -52, 1.311, 322],
      [0.293, 44, 1.293, 318], [0.287, -40, 1.287, 310], [0.323, -8, 1.323, 336],
      [0.281, 8, 1.281, 302], [0.274, -30, 1.274, 296],
    ];
    race.karts.forEach((kart, i) => placeKart(race, kart, ...spots[i]));
    race.player.item = 'boost';
    race.player.boost = 1.1;
    for (let i = 0; i < 7; i++) {
      race.particles.push({
        x: race.player.x - Math.cos(race.player.angle) * (36 + i * 17),
        y: race.player.y - Math.sin(race.player.angle) * (36 + i * 17),
        vx: 0, vy: 0, life: 0.9 - i * 0.09, size: 16 - i * 1.4,
        color: i % 2 ? 'rgba(255,120,20,.9)' : 'rgba(255,210,63,.9)',
      });
    }
    race.player.drifting = 1;
    race.player.driftCharge = 0.85;
    race.player.angle += 0.38;
    race.bestLap = 21.4;
    race.banner = 'LAP 2 OF 3 — DRIFT BOOST CHARGED!';
    race.bannerTime = 3;
  }
  if (name === 'item') {
    race.state = 'racing';
    race.time = 52.8;
    const spots = [
      [0.543, 0, 2.543, 336], [0.556, -36, 2.556, 328], [0.536, 46, 2.536, 315],
      [0.529, -44, 2.529, 306], [0.522, 18, 2.522, 298], [0.562, 30, 2.562, 334],
      [0.515, -16, 2.515, 290], [0.508, 40, 2.508, 284],
    ];
    race.karts.forEach((kart, i) => placeKart(race, kart, ...spots[i]));
    race.player.item = 'storm';
    race.player.shield = 7;
    race.karts[2].spin = 0.9;
    const peelSpot = race.track.at(0.533, 40);
    race.peels.push({ x: peelSpot.x, y: peelSpot.y, owner: 0, age: 2 });
    const oilSpot = race.track.at(0.582, 6);
    race.peels.push({ x: oilSpot.x, y: oilSpot.y, owner: 5, age: 2, kind: 'oil' });
    race.banner = 'PICKED UP STORM SLOW — OIL SLICK AHEAD!';
    race.bannerTime = 3;
  }
  if (name === 'finish') {
    race.state = 'finished';
    race.time = 64.2;
    const spots = [
      [0.018, -14, 3.018, 300], [0.004, 36, 2.994, 322], [0.996, -44, 2.986, 314],
      [0.988, 20, 2.978, 306], [0.981, -18, 2.971, 298], [0.010, 52, 3.004, 318],
      [0.974, 44, 2.964, 290], [0.967, -36, 2.957, 282],
    ];
    race.karts.forEach((kart, i) => placeKart(race, kart, ...spots[i]));
    race.player.finished = true;
    race.player.finishTime = 64.2;
    race.karts[5].finished = true;
    race.karts[5].finishTime = 65.9;
    race.karts[1].finished = true;
    race.karts[1].finishTime = 67.5;
    race.finishOrder = [race.player, race.karts[5], race.karts[1]];
    race.banner = '';
  }
  race.standings = rankKarts(race);
  race.camera.x = race.player.x;
  race.camera.y = race.player.y;
  race.camera.zoom = name === 'finish' ? 0.82 : 0.95;
}
