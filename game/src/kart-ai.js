// kart-ai.js — rival karts follow a racing line, brake for corners, dodge
// banana peels, take the dirt shortcut sometimes and use their items.

export function aiControls(kart, track, race, dt) {
  const lookAhead = 0.016 + Math.abs(kart.speed) / track.length * 0.55;
  const laneWander = Math.sin(race.time * 0.35 + kart.index * 1.7) * 16;
  let target = track.at(kart.frac + lookAhead, kart.aiLane + laneWander);
  // Occasionally dive for the shortcut entrance when it is just ahead.
  const scFrac = race.shortcutFrac;
  const gap = ((scFrac - kart.frac) % 1 + 1) % 1;
  if (kart.index % 3 === 1 && gap < 0.05 && gap > 0.004) {
    target = { x: track.shortcut.a.x, y: track.shortcut.a.y };
  }
  if (kart.onDirt) target = { x: track.shortcut.b.x, y: track.shortcut.b.y };
  // Steer around banana peels lying on the racing line.
  for (const peel of race.peels) {
    const d = Math.hypot(peel.x - kart.x, peel.y - kart.y);
    if (d < 120) target = { x: target.x + (kart.x - peel.x) * 0.7, y: target.y + (kart.y - peel.y) * 0.7 };
  }
  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  let diff = want - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const corner = Math.abs(diff);
  const rubberBand = kart.totalProgress < race.player.totalProgress - 0.25 ? 1.045
    : kart.totalProgress > race.player.totalProgress + 0.25 ? 0.965 : 1;
  const pace = kart.aiSkill * rubberBand;
  const throttle = corner > 0.95 && kart.speed > 240 * pace ? -0.6 : 1;
  const drift = corner > 0.5 && kart.speed > 250 && kart.index % 2 === 0;
  kart.aiItemTimer = (kart.aiItemTimer ?? 2 + kart.index) - dt;
  return { throttle, steer: Math.max(-1, Math.min(1, diff * 2.4)), drift, pace };
}
