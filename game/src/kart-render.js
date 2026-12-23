// kart-render.js — each kart drawn top-down in its own colour with a helmeted
// driver, spinning wheels, drift smoke, boost flames and a bubble shield.

export function drawKart(ctx, kart, time, particles) {
  // Drift smoke and boost flames spawn behind the kart (null = staged shot).
  if (particles && kart.drifting !== 0 && Math.abs(kart.speed) > 120) {
    particles.push({
      x: kart.x - Math.cos(kart.angle) * 26, y: kart.y - Math.sin(kart.angle) * 26,
      vx: -kart.vx * 0.12, vy: -kart.vy * 0.12, life: 0.55, size: 13,
      color: kart.driftCharge > 0.9 ? 'rgba(255,150,40,.75)' : kart.driftCharge > 0.45 ? 'rgba(90,200,255,.75)' : 'rgba(240,240,240,.7)',
    });
  }
  if (particles && kart.boost > 0) {
    particles.push({
      x: kart.x - Math.cos(kart.angle) * 34, y: kart.y - Math.sin(kart.angle) * 34,
      vx: -kart.vx * 0.35, vy: -kart.vy * 0.35, life: 0.3, size: 17,
      color: Math.random() < 0.5 ? 'rgba(255,120,20,.9)' : 'rgba(255,210,63,.9)',
    });
  }
  if (particles && kart.offTrack && Math.abs(kart.speed) > 60) {
    particles.push({
      x: kart.x, y: kart.y + 14, vx: -kart.vx * 0.1, vy: -kart.vy * 0.1,
      life: 0.5, size: 11, color: 'rgba(120,190,90,.7)',
    });
  }

  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.scale(0.84, 0.84);
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(5, 10, 36, 22, kart.angle, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(kart.angle);
  // Wheels.
  ctx.fillStyle = '#191c22';
  for (const [wx, wy] of [[20, -24], [20, 24], [-22, -26], [-22, 26]]) {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.fillRect(-11, -7, 22, 14);
    ctx.fillStyle = '#cfd6e4';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
    ctx.fillStyle = '#191c22';
  }
  // Body shell with nose cone and side pods.
  const body = ctx.createLinearGradient(-32, 0, 36, 0);
  body.addColorStop(0, shade(kart.color.body, -38));
  body.addColorStop(0.55, kart.color.body);
  body.addColorStop(1, shade(kart.color.body, 42));
  ctx.fillStyle = body;
  ctx.strokeStyle = 'rgba(0,0,0,.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.quadraticCurveTo(34, -17, 12, -19);
  ctx.lineTo(-14, -24);
  ctx.quadraticCurveTo(-34, -22, -34, 0);
  ctx.quadraticCurveTo(-34, 22, -14, 24);
  ctx.lineTo(12, 19);
  ctx.quadraticCurveTo(34, 17, 38, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Racing stripe and rear wing.
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.fillRect(-30, -5, 62, 10);
  ctx.fillStyle = shade(kart.color.body, -55);
  ctx.fillRect(-40, -26, 10, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(kart.index + 1), -35, 5);
  // Seat and helmeted driver.
  ctx.fillStyle = '#26324d';
  ctx.beginPath(); ctx.ellipse(-8, 0, 17, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = kart.color.driver;
  ctx.beginPath(); ctx.arc(-6, 0, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#26324d';
  ctx.beginPath(); ctx.ellipse(1, 0, 7, 9, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
  ctx.fillStyle = kart.color.body;
  ctx.fillRect(-18, -3.5, 20, 7);
  // Twin exhaust pipes.
  ctx.fillStyle = '#9aa5b8';
  ctx.fillRect(-42, -13, 12, 7);
  ctx.fillRect(-42, 6, 12, 7);
  ctx.fillStyle = '#3a4358';
  ctx.fillRect(-44, -12, 4, 5);
  ctx.fillRect(-44, 7, 4, 5);
  // Driver arms reaching to the wheel.
  ctx.strokeStyle = kart.color.body;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -11); ctx.lineTo(10, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, 11); ctx.lineTo(10, 6); ctx.stroke();
  // Steering wheel.
  ctx.strokeStyle = '#191c22';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(12, 0, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Bubble shield ring.
  if (kart.shield > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    ctx.strokeStyle = 'rgba(90,210,255,.95)';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#35c4ff'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(0, 0, 50 + Math.sin(time * 7) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(120,220,255,.16)';
    ctx.fill();
    ctx.restore();
  }
  // Spin stars.
  if (kart.spin > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y - 44);
    ctx.fillStyle = '#ffd23f';
    ctx.font = '900 26px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = time * 9 + i * Math.PI * 2 / 3;
      ctx.fillText('★', Math.cos(a) * 26, Math.sin(a) * 9);
    }
    ctx.restore();
  }
  // Name plate for rivals, arrow marker for the player.
  ctx.save();
  ctx.textAlign = 'center';
  if (kart.isPlayer) {
    const bob = Math.sin(time * 5) * 4;
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#26324d'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(kart.x - 15, kart.y - 66 + bob);
    ctx.lineTo(kart.x + 15, kart.y - 66 + bob);
    ctx.lineTo(kart.x, kart.y - 44 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = '900 21px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(20,28,48,.85)'; ctx.lineWidth = 5;
    ctx.strokeText('YOU', kart.x, kart.y - 76 + bob);
    ctx.fillText('YOU', kart.x, kart.y - 76 + bob);
  } else {
    ctx.font = '800 17px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(20,28,48,.8)'; ctx.lineWidth = 4;
    ctx.strokeText(kart.name, kart.x, kart.y - 46);
    ctx.fillText(kart.name, kart.x, kart.y - 46);
  }
  ctx.restore();
}

export function drawParticles(ctx, particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.size += dt * 26;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life * 2.2);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}
