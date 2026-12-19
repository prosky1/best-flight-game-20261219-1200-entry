// Ash fronts: moving walls of volcanic ash. Push through (damage, turbulence, blind)
// or divert around the ends. Four fronts exist; each sortie wakes a subset.
import { ASH_FRONTS_SEED } from './data.js';

export function makeAshFronts(count) {
  return ASH_FRONTS_SEED.slice(0, count).map((s) => ({ ...s, phase: Math.random() * 9 }));
}

export function stepAshFronts(fronts, dt) {
  for (const f of fronts) {
    // fronts drift perpendicular to their wall, slowly, and breathe
    f.x += Math.cos(f.angle) * f.speed * dt;
    f.y += -Math.sin(f.angle) * f.speed * dt;
    f.phase += dt * 0.12;
  }
}

// Signed distance to the wall segment; negative side is the clear side.
export function ashDistance(f, x, y) {
  const dx = Math.sin(f.angle), dy = Math.cos(f.angle);
  const px = x - f.x, py = y - f.y;
  const along = px * dx + py * dy;
  const clamped = Math.max(-f.len / 2, Math.min(f.len / 2, along));
  const ex = px - dx * clamped, ey = py - dy * clamped;
  return Math.hypot(ex, ey);
}

export function ashIntensityAt(fronts, x, y, alt) {
  let worst = 0;
  for (const f of fronts) {
    if (alt > 1650) continue; // above the wall you are clear
    const d = ashDistance(f, x, y);
    worst = Math.max(worst, Math.max(0, 1 - d / 420));
  }
  return worst;
}

export function drawAshFronts(ctx, fronts, project, t) {
  const sorted = fronts
    .map((f) => ({ f, p: project(f.x, f.y, 700) }))
    .filter((e) => e.p)
    .sort((a, b) => b.p.z - a.p.z);
  for (const { f } of sorted) {
    const dx = Math.sin(f.angle), dy = Math.cos(f.angle);
    const segs = 22;
    for (let i = 0; i < segs; i++) {
      const a0 = -f.len / 2 + (f.len * i) / segs;
      const a1 = -f.len / 2 + (f.len * (i + 1)) / segs;
      const top = 1250 + Math.sin(f.phase + i * 1.7) * 190 + Math.sin(i * 4.3) * 90;
      const b0 = project(f.x + dx * a0, f.y + dy * a0, 0);
      const b1 = project(f.x + dx * a1, f.y + dy * a1, 0);
      const t1 = project(f.x + dx * a1, f.y + dy * a1, top);
      const t0 = project(f.x + dx * a0, f.y + dy * a0, top);
      if (!b0 || !b1 || !t0 || !t1) continue;
      const grad = ctx.createLinearGradient(0, t0.y, 0, b0.y);
      grad.addColorStop(0, 'rgba(74,64,78,0.16)');
      grad.addColorStop(0.55, 'rgba(46,38,54,0.66)');
      grad.addColorStop(1, 'rgba(30,25,38,0.88)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(t1.x, t1.y); ctx.lineTo(t0.x, t0.y);
      ctx.closePath(); ctx.fill();
      // ember flecks riding the wall
      for (let k = 0; k < 3; k++) {
        const seed = Math.sin(i * 37.7 + k * 91.3 + Math.floor(t * 2)) * 0.5 + 0.5;
        const px = b0.x + (b1.x - b0.x) * seed;
        const py = t0.y + (b0.y - t0.y) * ((seed * 7 + k * 0.31) % 1);
        ctx.fillStyle = 'rgba(255,138,61,0.75)';
        ctx.fillRect(px, py, 2.2, 2.2);
      }
    }
    // warning label on the wall when it is in view
    const label = project(f.x, f.y, 1420);
    if (label && label.z < 5200) {
      ctx.font = `700 ${Math.max(11, Math.min(17, label.scale * 26))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,16,28,0.55)';
      const w = ctx.measureText('⚠ ASH FRONT').width + 18;
      ctx.fillRect(label.x - w / 2, label.y - 13, w, 24);
      ctx.fillStyle = '#ffb26b';
      ctx.fillText('⚠ ASH FRONT', label.x, label.y + 4);
    }
  }
}

// Deterministic pseudo-random for particles so shot mode renders identically.
export function seeded(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
