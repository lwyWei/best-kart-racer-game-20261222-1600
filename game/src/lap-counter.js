// lap-counter.js — unwraps centreline progress into laps, ranks the field by
// total progress, and calls the finish when a kart crosses the line on lap 3.

export const TOTAL_LAPS = 3;

export function updateLapCounter(race, kart, progress) {
  let delta = progress.frac - kart.frac;
  if (delta > 0.5) delta -= 1;
  if (delta < -0.5) delta += 1;
  // Ignore wild jumps (respawn/teleport) so the lap counter stays honest.
  if (!kart.finished && Math.abs(delta) < 0.08) kart.totalProgress += delta;
  kart.frac = progress.frac;
  kart.lateral = progress.lateral;
  kart.hint = progress.index;
  const lapBefore = kart.lap;
  kart.lap = Math.max(1, Math.min(TOTAL_LAPS, Math.floor(kart.totalProgress) + 1));
  if (!kart.finished && kart.totalProgress >= TOTAL_LAPS) {
    kart.finished = true;
    kart.finishTime = race.time;
    race.finishOrder.push(kart);
    return 'finished';
  }
  if (kart.lap > lapBefore) return 'new-lap';
  return null;
}

export function rankKarts(race) {
  const sorted = [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
  sorted.forEach((kart, i) => { kart.place = i + 1; });
  return sorted;
}

export function placeLabel(place) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][place - 1] || place + 'th';
}

export function formatRaceTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + s.toFixed(1).padStart(4, '0');
}
