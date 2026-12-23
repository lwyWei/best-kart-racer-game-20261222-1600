// input-controls.js — keyboard driving (WASD / arrows), Shift to drift,
// Space/E/click to use the held item, mouse steering while held down.

export function makeInput(canvas, hooks) {
  const keys = new Set();
  const input = { throttle: 0, steer: 0, drift: false, mouseSteer: null };
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (k === ' ' || k === 'e') hooks.onUseItem();
    if (k === 'enter') hooks.onConfirm();
    if (k === 'r') hooks.onRestart();
    if (k === '1' || k === '2') hooks.onPickTrack(Number(k) - 1);
    if (k === 'm') hooks.onMute();
    if (k === 'p') hooks.onPause();
    if (k === 'f') hooks.onDifficulty();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    hooks.onPointer(x);
    input.mouseSteer = x;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (input.mouseSteer === null) return;
    const rect = canvas.getBoundingClientRect();
    input.mouseSteer = (e.clientX - rect.left) / rect.width;
  });
  window.addEventListener('pointerup', () => { input.mouseSteer = null; });

  input.poll = () => {
    const up = keys.has('w') || keys.has('arrowup');
    const down = keys.has('s') || keys.has('arrowdown');
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    input.throttle = up ? 1 : down ? -1 : 0;
    input.steer = (right ? 1 : 0) - (left ? 1 : 0);
    if (input.mouseSteer !== null && input.steer === 0) {
      input.steer = Math.max(-1, Math.min(1, (input.mouseSteer - 0.5) * 2.6));
      if (input.throttle === 0) input.throttle = 1;
    }
    input.drift = keys.has('shift');
    return input;
  };
  return input;
}
