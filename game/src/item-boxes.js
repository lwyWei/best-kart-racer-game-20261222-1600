// item-boxes.js — glowing item boxes you pick up by driving through them, and
// the four usable items: Turbo Boost, Bubble Shield, Banana Peel, Storm Slow.

export const ITEMS = {
  boost: { label: 'TURBO BOOST', icon: '»', color: '#ff8a1e' },
  shield: { label: 'BUBBLE SHIELD', icon: '◎', color: '#35c4ff' },
  banana: { label: 'BANANA PEEL', icon: '◠', color: '#ffd23f' },
  storm: { label: 'STORM SLOW', icon: 'ϟ', color: '#b78bff' },
};

// Comeback weighting: karts further back draw stronger items more often.
export function rollItem(place) {
  const r = Math.random();
  if (place <= 2) return r < 0.45 ? 'banana' : r < 0.8 ? 'shield' : 'boost';
  if (place <= 5) return r < 0.4 ? 'boost' : r < 0.65 ? 'shield' : r < 0.88 ? 'banana' : 'storm';
  return r < 0.45 ? 'boost' : r < 0.7 ? 'storm' : r < 0.88 ? 'shield' : 'banana';
}

export function collectItemBoxes(race, kart, onPickup) {
  for (const row of race.track.itemBoxRows) {
    for (const box of row) {
      if (box.taken > 0) continue;
      if (Math.hypot(box.x - kart.x, box.y - kart.y) < 46 && !kart.item) {
        box.taken = 11;
        kart.item = rollItem(kart.place);
        onPickup(kart);
      }
    }
  }
}

export function useItem(race, kart, onUse) {
  if (!kart.item || kart.spin > 0) return false;
  const item = kart.item;
  kart.item = null;
  if (item === 'boost') kart.boost = Math.max(kart.boost, 1.5);
  if (item === 'shield') kart.shield = 9;
  if (item === 'banana') {
    race.peels.push({
      x: kart.x - Math.cos(kart.angle) * 52,
      y: kart.y - Math.sin(kart.angle) * 52,
      owner: kart.index, age: 0,
    });
  }
  if (item === 'storm') {
    for (const other of race.karts) {
      if (other !== kart && other.shield <= 0 && !other.finished) other.slow = 3.2;
    }
    race.stormFlash = 0.7;
  }
  onUse(kart, item);
  return true;
}

// A peel spins the first unshielded kart that touches it — exactly once.
export function checkBananaPeels(race, onSpin) {
  for (let i = race.peels.length - 1; i >= 0; i--) {
    const peel = race.peels[i];
    peel.age += 1 / 60;
    if (peel.age > 45) { race.peels.splice(i, 1); continue; }
    for (const kart of race.karts) {
      if (peel.age < 0.8 && kart.index === peel.owner) continue;
      if (Math.hypot(peel.x - kart.x, peel.y - kart.y) < 34) {
        race.peels.splice(i, 1);
        if (kart.shield > 0) { kart.shield = 0; onSpin(kart, true); }
        else { kart.spin = 1.15; onSpin(kart, false); }
        break;
      }
    }
  }
}

export function checkBoostPads(race, kart, onPad) {
  for (const pad of race.track.boostPads) {
    if (Math.hypot(pad.x - kart.x, pad.y - kart.y) < 52 && kart.boost < 0.4) {
      kart.boost = 0.95;
      onPad(kart);
    }
  }
}
