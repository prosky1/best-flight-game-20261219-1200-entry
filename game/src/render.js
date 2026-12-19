// Scene renderer: indigo-dawn sky, projected terraced terrain, obsidian gates,
// thermal columns over lava, landmarks, ash walls, and the courier in chase view.
import { THERMALS, LANDMARKS } from './data.js';
import { makeProjector, drawTerrain, drawRunways, heightAt } from './terrain.js';
import { drawAshFronts, seeded } from './weather.js';
import { drawPlaneChase } from './aircraft.js';

export function drawSky(ctx, W, H, f, night) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  if (night) {
    g.addColorStop(0, '#070b1e'); g.addColorStop(0.55, '#141b3d');
    g.addColorStop(0.85, '#2c2a52'); g.addColorStop(1, '#4a3a5e');
  } else {
    g.addColorStop(0, '#1b2340'); g.addColorStop(0.45, '#3a3f6e');
    g.addColorStop(0.78, '#b96a7e'); g.addColorStop(1, '#f2a65e');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // stars fading toward dawn
  for (let i = 0; i < 130; i++) {
    const x = seeded(i * 3.1) * W, y = seeded(i * 7.7) * H * 0.42;
    const tw = 0.35 + seeded(i * 13.3) * 0.65;
    ctx.fillStyle = `rgba(255,246,220,${(night ? 0.9 : 0.45) * tw})`;
    ctx.fillRect(x, y, seeded(i) > 0.9 ? 2.4 : 1.4, 1.4);
  }
  // sun low on the eastern horizon, placed by heading
  const sunAz = 1.35; // east-ish
  let rel = sunAz - f.hdg;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (Math.abs(rel) < 1.15) {
    const sx = W / 2 + Math.tan(rel) * H * 1.12;
    const sy = H * (night ? 0.3 : 0.47) + f.pitch * H * 0.3;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, night ? 90 : 260);
    glow.addColorStop(0, night ? 'rgba(230,238,255,0.95)' : 'rgba(255,226,160,0.98)');
    glow.addColorStop(0.18, night ? 'rgba(190,205,255,0.35)' : 'rgba(255,170,90,0.55)');
    glow.addColorStop(1, 'rgba(255,140,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 280, sy - 280, 560, 560);
    ctx.fillStyle = night ? '#eef2ff' : '#fff0c8';
    ctx.beginPath(); ctx.arc(sx, sy, night ? 17 : 27, 0, 7); ctx.fill();
  }
  // dawn cloud bands
  ctx.fillStyle = night ? 'rgba(40,44,80,0.5)' : 'rgba(255,190,160,0.34)';
  for (let i = 0; i < 7; i++) {
    const y = H * (0.16 + i * 0.045) + Math.sin(i * 4.2) * 8;
    const x = ((seeded(i * 9.4) * 1.6 - f.hdg * 0.14) % 1.4) * W;
    ctx.beginPath();
    ctx.ellipse(x, y, 190 + seeded(i * 3) * 220, 9 + seeded(i * 5) * 8, 0, 0, 7);
    ctx.fill();
  }
}

function drawGate(ctx, project, obj, active, t, index) {
  const p = project(obj.x, obj.y, obj.alt);
  if (!p || p.z > 9000) return;
  const r = 128 * p.scale;
  if (r < 3) return;
  const pulse = active ? 1 + Math.sin(t * 3.4) * 0.045 : 1;
  // obsidian ring: dark stone band with ember inlay
  ctx.lineWidth = Math.min(20, Math.max(2, r * 0.13));
  ctx.strokeStyle = active ? '#241d33' : 'rgba(36,29,51,0.75)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * pulse, r * 0.94 * pulse, 0, 0, 7); ctx.stroke();
  ctx.lineWidth = Math.max(1.4, r * 0.055);
  ctx.strokeStyle = active ? '#ff7a2f' : 'rgba(255,150,80,0.55)';
  ctx.shadowColor = '#ff7a2f'; ctx.shadowBlur = active ? 18 : 4;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.93 * pulse, r * 0.875 * pulse, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  // rune ticks around the ring
  ctx.strokeStyle = active ? '#ffd23f' : 'rgba(255,210,63,0.5)';
  ctx.lineWidth = Math.max(1, r * 0.03);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + (active ? t * 0.25 : 0);
    const x0 = p.x + Math.cos(a) * r * 0.99, y0 = p.y + Math.sin(a) * r * 0.93;
    const x1 = p.x + Math.cos(a) * r * 1.09, y1 = p.y + Math.sin(a) * r * 1.02;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  if (r > 26) {
    ctx.font = `700 ${Math.min(30, r * 0.34)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#fff3d6' : 'rgba(255,243,214,0.6)';
    ctx.fillText(String(index + 1), p.x, p.y + r * 0.12);
  }
}

function drawThermal(ctx, project, th, t, active) {
  const base = project(th.x, th.y, Math.max(0, heightAt(th.x, th.y)));
  const top = project(th.x, th.y, th.top);
  if (!base || !top || base.z > 7000) return;
  const w = th.r * base.scale * 0.6;
  if (w < 4) return;
  const grad = ctx.createLinearGradient(0, top.y, 0, base.y);
  grad.addColorStop(0, 'rgba(255,210,120,0)');
  grad.addColorStop(0.6, active ? 'rgba(255,170,80,0.20)' : 'rgba(255,170,80,0.10)');
  grad.addColorStop(1, 'rgba(255,122,47,0.26)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(base.x - w, base.y);
  ctx.quadraticCurveTo(base.x - w * 0.55, (base.y + top.y) / 2, top.x - w * 0.34, top.y);
  ctx.lineTo(top.x + w * 0.34, top.y);
  ctx.quadraticCurveTo(base.x + w * 0.55, (base.y + top.y) / 2, base.x + w, base.y);
  ctx.closePath(); ctx.fill();
  // rising ember spirals
  for (let i = 0; i < 16; i++) {
    const u = (t * 0.16 + seeded(i * 7 + th.x) ) % 1;
    const ang = u * 9 + i * 2.4;
    const rr = w * (0.75 - u * 0.4);
    const x = base.x + (top.x - base.x) * u + Math.cos(ang) * rr * 0.55;
    const y = base.y + (top.y - base.y) * u;
    ctx.fillStyle = `rgba(255,${190 - u * 60 | 0},90,${0.85 - u * 0.55})`;
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, w * 0.035 * (1 - u * 0.5)), 0, 7); ctx.fill();
  }
  if (w > 30 && base.z < 2800) {
    ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,16,28,0.5)';
    const label = `▲ THERMAL +${Math.round(th.lift * 3.28)} ft/s`;
    const tw = ctx.measureText(label).width + 16;
    ctx.fillRect(top.x - tw / 2, top.y - 26, tw, 21);
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(label, top.x, top.y - 11);
  }
}

function drawLandmark(ctx, project, lm, t) {
  const ground = Math.max(0, heightAt(lm.x, lm.y));
  const p = project(lm.x, lm.y, ground);
  if (!p || p.z > 8000) return;
  const s = p.scale;
  if (s < 0.012) return;
  ctx.save();
  ctx.translate(p.x, p.y); ctx.scale(s, s);
  if (lm.kind === 'observatory') {
    ctx.fillStyle = '#e8ddc4'; ctx.fillRect(-46, -70, 92, 70);
    ctx.fillStyle = '#2c3a5e';
    ctx.beginPath(); ctx.arc(0, -70, 52, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#10162c'; ctx.fillRect(-8, -122, 16, 34);
    ctx.fillStyle = '#ffd23f';
    for (const wx of [-30, -8, 16]) ctx.fillRect(wx, -46, 11, 14);
    ctx.strokeStyle = '#ff7a2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -122); ctx.lineTo(34, -152); ctx.stroke();
  } else if (lm.kind === 'lighthouse') {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f3e9d2' : '#241d33';
      const w0 = 30 - i * 2.4;
      ctx.fillRect(-w0 / 2, -i * 30 - 30, w0, 30);
    }
    const sweep = (t * 0.5) % (Math.PI * 2);
    const grad = ctx.createLinearGradient(0, -196, Math.cos(sweep) * 420, -196 + Math.sin(sweep) * 60);
    grad.addColorStop(0, 'rgba(255,240,190,0.75)'); grad.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -196);
    ctx.lineTo(Math.cos(sweep) * 420, -216 + Math.sin(sweep) * 60);
    ctx.lineTo(Math.cos(sweep) * 420, -176 + Math.sin(sweep) * 60);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0c8';
    ctx.beginPath(); ctx.arc(0, -196, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#241d33'; ctx.fillRect(-16, -222, 32, 12);
  } else if (lm.kind === 'clinic' || lm.kind === 'depot') {
    ctx.fillStyle = lm.kind === 'clinic' ? '#f0e6d2' : '#8a6a4a';
    ctx.fillRect(-58, -44, 116, 44);
    ctx.fillStyle = lm.kind === 'clinic' ? '#b23a48' : '#4a3a2c';
    ctx.beginPath(); ctx.moveTo(-66, -44); ctx.lineTo(0, -78); ctx.lineTo(66, -44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    for (const wx of [-40, -14, 14, 38]) ctx.fillRect(wx, -30, 12, 15);
    if (lm.kind === 'clinic') {
      ctx.fillStyle = '#b23a48';
      ctx.fillRect(-5, -70, 10, 26); ctx.fillRect(-13, -62, 26, 10);
    } else {
      ctx.fillStyle = '#5e4630'; ctx.fillRect(30, -96, 14, 54);
      ctx.fillStyle = 'rgba(230,225,215,0.5)';
      ctx.beginPath(); ctx.arc(40, -112, 15, 0, 7); ctx.arc(54, -128, 20, 0, 7); ctx.fill();
    }
  } else { // relay tower
    ctx.strokeStyle = '#2c3040'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-24, 0); ctx.lineTo(0, -150); ctx.lineTo(24, 0);
    ctx.moveTo(-16, -52); ctx.lineTo(16, -52); ctx.moveTo(-9, -102); ctx.lineTo(9, -102);
    ctx.stroke();
    const blink = (t * 1.1) % 1 < 0.18;
    ctx.fillStyle = blink ? '#ff3b30' : '#7a2a26';
    ctx.shadowColor = '#ff3b30'; ctx.shadowBlur = blink ? 26 : 0;
    ctx.beginPath(); ctx.arc(0, -156, 8, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  if (s > 0.05) {
    ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,243,214,0.92)';
    ctx.shadowColor = 'rgba(10,10,24,0.8)'; ctx.shadowBlur = 5;
    ctx.fillText(lm.name, p.x, p.y + 18);
    ctx.shadowBlur = 0;
  }
}

export function drawScene(ctx, G, t) {
  const { W, H } = G;
  const f = G.flight;
  drawSky(ctx, W, H, f, G.sortie.night);
  const cam = {
    x: f.x - Math.sin(f.hdg) * 105,
    y: f.y - Math.cos(f.hdg) * 105,
    alt: f.alt + 30,
    hdg: f.hdg, roll: f.roll, pitch: f.pitch,
  };
  const project = makeProjector(cam, W, H);
  drawTerrain(ctx, cam, W, H, project);
  const active = G.sortie.objectives[G.objIndex];
  drawRunways(ctx, project, active && active.type === 'land' ? active.runway : -1);
  for (const th of THERMALS) drawThermal(ctx, project, th, t, f.thermal === th);
  for (const lm of LANDMARKS) drawLandmark(ctx, project, lm, t);
  // gates far to near so the active one reads on top
  const gates = G.sortie.objectives
    .map((obj, i) => ({ obj, i, p: project(obj.x, obj.y, obj.alt || 0) }))
    .filter((e) => e.p && (e.obj.type === 'ring' || e.obj.type === 'glide'))
    .sort((a, b) => b.p.z - a.p.z);
  for (const g of gates) drawGate(ctx, project, g.obj, g.i === G.objIndex, t, g.i);
  // drop / beacon target marker: vertical light pillar
  if (active && (active.type === 'drop' || active.type === 'beacon' || active.type === 'escape')) {
    const ground = Math.max(0, heightAt(active.x, active.y));
    const b = project(active.x, active.y, ground);
    const tp = project(active.x, active.y, ground + 620);
    if (b && tp) {
      const grad = ctx.createLinearGradient(0, tp.y, 0, b.y);
      grad.addColorStop(0, 'rgba(47,212,196,0)');
      grad.addColorStop(1, 'rgba(47,212,196,0.5)');
      ctx.fillStyle = grad;
      const w = Math.max(3, 46 * b.scale);
      ctx.fillRect(b.x - w / 2, tp.y, w, b.y - tp.y);
      ctx.strokeStyle = '#2fd4c4'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(b.x, b.y, w * 2.6, w * 0.8, 0, 0, 7); ctx.stroke();
    }
  }
  drawAshFronts(ctx, G.fronts, project, t);
  // falling cargo crate
  if (G.crate) {
    const p = project(G.crate.x, G.crate.y, G.crate.alt);
    if (p) {
      const s = Math.max(4, 26 * p.scale);
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      ctx.strokeStyle = '#f3e9d2'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x - s / 2, p.y - s * 1.7); ctx.lineTo(p.x, p.y - s / 2);
      ctx.lineTo(p.x + s / 2, p.y - s * 1.7);
      ctx.stroke();
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.7, s * 0.62, Math.PI, 0); ctx.fill();
    }
  }
  // speed streaks at the frame edges
  if (f.speed > 105) {
    ctx.strokeStyle = `rgba(255,246,225,${Math.min(0.4, (f.speed - 105) / 160)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 22; i++) {
      const a = seeded(i * 3.7) * Math.PI * 2;
      const r0 = 330 + seeded(i * 9.1) * 190;
      const x = W / 2 + Math.cos(a) * r0 * 1.35, y = H / 2 + Math.sin(a) * r0 * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 20); ctx.stroke();
    }
  }
  drawPlaneChase(ctx, W / 2, H * 0.66, 1.18, f, t);
  // ash whiteout + vignette
  if (f.turbulence > 0.03) {
    ctx.fillStyle = `rgba(58,50,62,${f.turbulence * 0.55})`;
    ctx.fillRect(0, 0, W, H);
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(8,8,20,0)'); vg.addColorStop(1, 'rgba(8,8,20,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
