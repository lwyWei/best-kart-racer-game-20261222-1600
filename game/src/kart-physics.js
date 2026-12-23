// kart-physics.js — arcade kart driving: acceleration, braking, steering,
// drift with a charged mini-boost on release, off-track slowdown and spins.

export const KART_COLORS = [
  { body: '#e63b2e', name: 'You', driver: '#ffd23f' },
  { body: '#2470e0', name: 'Bolt', driver: '#ffffff' },
  { body: '#22a85a', name: 'Fern', driver: '#ffe9a8' },
  { body: '#8b3fd9', name: 'Violet', driver: '#ffd6f2' },
  { body: '#ff8a1e', name: 'Ember', driver: '#3a2a1a' },
  { body: '#12b5b0', name: 'Lagoon', driver: '#ffffff' },
  { body: '#ef4f9a', name: 'Petal', driver: '#fff3b0' },
  { body: '#5a6b7d', name: 'Slate', driver: '#ffd23f' },
];

export function makeKart(slot, index, isPlayer) {
  return {
    index, isPlayer,
    name: KART_COLORS[index].name,
    color: KART_COLORS[index],
    x: slot.x, y: slot.y, angle: slot.angle,
    vx: 0, vy: 0, speed: 0,
    hint: slot.index, frac: 0, lateral: 0, totalProgress: -0.02 - index * 0.004,
    lap: 1, finished: false, finishTime: 0, place: index + 1,
    item: null, shield: 0, boost: 0, spin: 0, slow: 0,
    drifting: 0, driftCharge: 0, offTrack: false, onDirt: false,
    aiSkill: 0.855 + ((index * 37) % 10) / 85,
    aiLane: [-46, 30, -18, 48, 0, -34, 22, 12][index],
    wheelSpin: 0,
  };
}

// controls: { throttle -1..1, steer -1..1, drift bool }
export function driveKart(kart, controls, dt, surface) {
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11;
    kart.speed *= Math.max(0, 1 - dt * 3.2);
  } else {
    const topSpeed = surface === 'grass' ? 150 : surface === 'dirt' ? 265 : 355;
    const boosted = kart.boost > 0;
    if (kart.boost > 0) kart.boost -= dt;
    if (kart.shield > 0) kart.shield -= dt;
    if (kart.slow > 0) kart.slow -= dt;
    const cap = (boosted ? 470 : topSpeed * (controls.pace ?? 1)) * (kart.slow > 0 ? 0.55 : 1);
    if (controls.throttle > 0) kart.speed += (boosted ? 330 : 245) * dt;
    else if (controls.throttle < 0) kart.speed -= (kart.speed > 12 ? 360 : 130) * dt;
    kart.speed -= kart.speed * (surface === 'grass' ? 1.5 : 0.42) * dt;
    kart.speed = Math.max(-95, Math.min(cap, kart.speed));

    const grip = Math.min(1, Math.abs(kart.speed) / 130);
    const wantDrift = controls.drift && Math.abs(controls.steer) > 0.25 && kart.speed > 165;
    if (wantDrift) {
      if (kart.drifting === 0) kart.drifting = Math.sign(controls.steer);
      kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
    } else if (kart.drifting !== 0) {
      if (kart.driftCharge > 0.45) kart.boost = Math.max(kart.boost, 0.55 + kart.driftCharge * 0.55);
      kart.drifting = 0; kart.driftCharge = 0;
    }
    const turnRate = (kart.drifting !== 0 ? 2.55 : 1.95) * grip;
    kart.angle += controls.steer * turnRate * dt * (kart.speed < 0 ? -1 : 1);
  }
  const slide = kart.drifting !== 0 ? kart.drifting * 0.42 : 0;
  const moveAngle = kart.angle - slide;
  kart.vx = Math.cos(moveAngle) * kart.speed;
  kart.vy = Math.sin(moveAngle) * kart.speed;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.wheelSpin += kart.speed * dt * 0.09;
  kart.offTrack = surface === 'grass';
  kart.onDirt = surface === 'dirt';
}

export function bumpKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 44) {
        const push = (44 - d) / 2, nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const swap = (a.speed - b.speed) * 0.22;
        a.speed -= swap; b.speed += swap;
      }
    }
  }
}
