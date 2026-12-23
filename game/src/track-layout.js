// track-layout.js — the two closed tracks: centreline spline, starting grid slots,
// checkered finish line position, item box rows, boost pads and a dirt shortcut.

export const TRACK_WIDTH = 168;

const TRACK_DEFS = [
  {
    id: 'sunset-circuit',
    name: 'Sunset Circuit',
    sky: '#ffb347',
    grass: '#58a84c',
    grassDark: '#4c9842',
    infield: '#63b657',
    points: [
      [0, -620], [520, -660], [900, -430], [960, -60], [720, 180], [760, 520],
      [420, 700], [40, 560], [-260, 720], [-640, 640], [-880, 330], [-760, -40],
      [-920, -380], [-560, -620],
    ],
    shortcut: [5, 9],
  },
  {
    id: 'harbor-loop',
    name: 'Harbor Loop',
    sky: '#7fd4ff',
    grass: '#4fae8f',
    grassDark: '#439a7d',
    infield: '#5cbfa0',
    points: [
      [0, -700], [620, -560], [980, -180], [820, 260], [980, 620], [520, 800],
      [80, 620], [-300, 820], [-780, 700], [-980, 260], [-700, -120], [-900, -520],
      [-460, -760],
    ],
    shortcut: [4, 8],
  },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack(index) {
  const def = TRACK_DEFS[index % TRACK_DEFS.length];
  const pts = def.points;
  const samples = [];
  const per = 36;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    for (let j = 0; j < per; j++) {
      const [x, y] = catmullRom(p0, p1, p2, p3, j / per);
      samples.push({ x, y, angle: 0, dist: 0 });
    }
  }
  let length = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
    a.dist = length;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  const at = (frac, lateral = 0) => {
    const target = ((frac % 1) + 1) % 1 * length;
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (samples[mid].dist < target) lo = mid + 1; else hi = mid; }
    const s = samples[lo];
    const nx = -Math.sin(s.angle), ny = Math.cos(s.angle);
    return { x: s.x + nx * lateral, y: s.y + ny * lateral, angle: s.angle, index: lo };
  };
  // Starting grid: eight karts in two columns behind the finish line (frac 0).
  const gridSlots = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      gridSlots.push(at(-(row * 0.021 + 0.017), col === 0 ? -42 : 42));
    }
  }
  // Item box rows across the track, plus boost pads and the dirt shortcut chord.
  const itemBoxRows = [0.14, 0.34, 0.55, 0.76, 0.92].map((frac) =>
    [-52, 0, 52].map((lat) => ({ ...at(frac, lat), frac, taken: 0 })));
  const boostPads = [0.24, 0.46, 0.66, 0.86].map((frac) => ({ ...at(frac, frac > 0.5 ? -30 : 30), frac }));
  const scA = at(def.shortcut[0] / pts.length + 0.02, 0);
  const scB = at(def.shortcut[1] / pts.length + 0.02, 0);
  return {
    def, samples, length, at, gridSlots, itemBoxRows, boostPads,
    finishLine: at(0, 0),
    shortcut: { a: scA, b: scB },
    trees: scatterTrees(samples),
    grandstands: [at(0.015, -190), at(0.97, 200), at(0.5, -210)],
  };
}

function scatterTrees(samples) {
  const trees = [];
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 260; i++) {
    const x = (rnd() - 0.5) * 2600, y = (rnd() - 0.5) * 2000;
    let near = Infinity;
    for (let j = 0; j < samples.length; j += 6) {
      const d = Math.hypot(samples[j].x - x, samples[j].y - y);
      if (d < near) near = d;
    }
    if (near > TRACK_WIDTH / 2 + 46) trees.push({ x, y, r: 22 + rnd() * 26, tone: rnd() });
  }
  return trees;
}

// Nearest centreline sample near a hint index; returns progress fraction and lateral offset.
export function trackProgress(track, x, y, hint) {
  const n = track.samples.length;
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = ((hint + k) % n + n) % n;
    const s = track.samples[i];
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  const s = track.samples[best];
  const lateral = (x - s.x) * -Math.sin(s.angle) + (y - s.y) * Math.cos(s.angle);
  return { index: best, frac: s.dist / track.length, lateral, dist: Math.sqrt(bestD) };
}

export function shortcutDistance(track, x, y) {
  const { a, b } = track.shortcut;
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t));
}
