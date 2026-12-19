// Caldera Steps terrain: island cones with crater lakes, terraced slopes, lava rivers.
// heightAt is the single source of truth for physics, rendering and landing checks.
import { ISLANDS, LAVA_RIVERS, RUNWAYS } from './data.js';

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  const ex = ax + dx * t - px, ey = ay + dy * t - py;
  return Math.hypot(ex, ey);
}

export function lavaDistance(x, y) {
  let best = 1e9;
  for (const river of LAVA_RIVERS)
    for (let i = 0; i < river.length - 1; i++)
      best = Math.min(best, distToSegment(x, y, river[i][0], river[i][1], river[i + 1][0], river[i + 1][1]));
  return best;
}

export function heightAt(x, y) {
  let h = 0;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, y - isl.y);
    if (d > isl.r) continue;
    const t = 1 - (d / isl.r) * (d / isl.r);
    let local = isl.h * Math.pow(t, 1.15);
    if (d < isl.crater) { // crater bowl sinking to the lake surface
      const c = d / isl.crater;
      local = isl.lake + (isl.h * 0.92 - isl.lake) * Math.pow(c, 2.4);
    }
    // rice-terrace stepping on the inhabited slopes
    if (local > 40 && local < isl.h * 0.8) {
      const step = 34;
      local = local * 0.62 + (Math.floor(local / step) * step + step * 0.5) * 0.38;
    }
    h = Math.max(h, local);
  }
  // gentle sea swell so the water is not a flat mirror
  if (h <= 0) h = Math.sin(x * 0.004 + y * 0.003) * 2.5;
  return h;
}

export function surfaceAt(x, y) {
  const h = heightAt(x, y);
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, y - isl.y);
    if (d < isl.crater * 0.72 && h <= isl.lake + 6) return { kind: 'lake', h: isl.lake };
  }
  if (h <= 3) return { kind: 'sea', h: 0 };
  if (lavaDistance(x, y) < 34) return { kind: 'lava', h };
  if (h < 26) return { kind: 'beach', h };
  if (h > 560) return { kind: 'ashpeak', h };
  if (h > 430) return { kind: 'basalt', h };
  return { kind: 'terrace', h };
}

const PALETTE = {
  sea: [16, 74, 92], lake: [38, 196, 190], beach: [226, 205, 160],
  terrace: [52, 112, 78], terraceAlt: [74, 138, 84], basalt: [86, 76, 96],
  ashpeak: [168, 156, 150], lava: [232, 88, 24],
};

export function surfaceColor(x, y, shade) {
  const s = surfaceAt(x, y);
  let c = PALETTE[s.kind];
  if (s.kind === 'terrace' && Math.floor(s.h / 34) % 2 === 0) c = PALETTE.terraceAlt;
  if (s.kind === 'sea') { // dawn glitter lanes
    const g = Math.max(0, Math.sin(x * 0.02 + y * 0.013)) * 14;
    c = [c[0] + g, c[1] + g, c[2] + g * 0.6];
  }
  const f = 0.55 + shade * 0.65;
  return `rgb(${Math.min(255, c[0] * f) | 0},${Math.min(255, c[1] * f) | 0},${Math.min(255, c[2] * f) | 0})`;
}

// Camera projector: chase view behind/above the aircraft, roll tilts the horizon.
export function makeProjector(cam, W, H) {
  const fx = Math.sin(cam.hdg), fy = Math.cos(cam.hdg);
  const rx = fy, ry = -fx;
  const focal = H * 1.12;
  const cx = W / 2, cy = H * 0.44 + cam.pitch * H * 0.35;
  const cosR = Math.cos(cam.roll * 0.55), sinR = Math.sin(cam.roll * 0.55);
  return function project(x, y, alt) {
    const dx = x - cam.x, dy = y - cam.y;
    const z = dx * fx + dy * fy;
    if (z < 12) return null;
    const side = dx * rx + dy * ry;
    let sx = cx + (side / z) * focal;
    let sy = cy - ((alt - cam.alt) / z) * focal;
    const ox = sx - cx, oy = sy - cy;
    sx = cx + ox * cosR - oy * sinR;
    sy = cy + ox * sinR + oy * cosR;
    return { x: sx, y: sy, z, scale: focal / z };
  };
}

// Terrain mesh in camera space: rows of growing depth, quads shaded by slope aspect.
export function drawTerrain(ctx, cam, W, H, project) {
  const fx = Math.sin(cam.hdg), fy = Math.cos(cam.hdg);
  const rx = fy, ry = -fx;
  const rows = [];
  let z = 60;
  for (let i = 0; i < 40; i++) { rows.push(z); z *= 1.14; }
  const cols = 56;
  const grid = rows.map((depth) => {
    const half = depth * 1.25;
    const pts = [];
    for (let j = 0; j <= cols; j++) {
      const side = -half + (2 * half * j) / cols;
      const wx = cam.x + fx * depth + rx * side;
      const wy = cam.y + fy * depth + ry * side;
      const h = Math.max(0, heightAt(wx, wy));
      pts.push({ wx, wy, h, p: project(wx, wy, h) });
    }
    return pts;
  });
  for (let i = grid.length - 2; i >= 0; i--) {
    const far = grid[i + 1], near = grid[i];
    for (let j = 0; j < cols; j++) {
      const a = near[j], b = near[j + 1], c = far[j + 1], d = far[j];
      if (!a.p || !b.p || !c.p || !d.p) continue;
      const mx = (a.wx + c.wx) / 2, my = (a.wy + c.wy) / 2;
      const slope = Math.max(-1, Math.min(1, (c.h - a.h) / 90));
      const jitter = (Math.sin(mx * 12.9898 + my * 78.233) * 43758.5453) % 1;
      const dawn = 0.72 + slope * 0.28 + Math.max(0, (a.h - 300)) / 1600 + jitter * 0.07;
      ctx.fillStyle = surfaceColor(mx, my, dawn);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(c.p.x, c.p.y); ctx.lineTo(d.p.x, d.p.y);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawRunways(ctx, project, activeRunway) {
  RUNWAYS.forEach((rw, i) => {
    const dx = Math.sin(rw.hdg), dy = Math.cos(rw.hdg);
    const px = dy, py = -dx, half = rw.len / 2, w = 34;
    const base = Math.max(0, heightAt(rw.x, rw.y)) + 2;
    const corners = [
      [rw.x - dx * half - px * w, rw.y - dy * half - py * w],
      [rw.x - dx * half + px * w, rw.y - dy * half + py * w],
      [rw.x + dx * half + px * w, rw.y + dy * half + py * w],
      [rw.x + dx * half - px * w, rw.y + dy * half - py * w],
    ].map(([x, y]) => project(x, y, base));
    if (corners.some((p) => !p)) return;
    ctx.fillStyle = i === activeRunway ? '#3a3f52' : '#2c3040';
    ctx.beginPath();
    corners.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath(); ctx.fill();
    // threshold bars + centreline dashes + edge lights
    ctx.strokeStyle = '#f3e9d2'; ctx.lineWidth = Math.max(1, corners[0].scale * 2.2);
    ctx.setLineDash([Math.max(2, corners[0].scale * 9), Math.max(2, corners[0].scale * 7)]);
    const c0 = project(rw.x - dx * half, rw.y - dy * half, base + 1);
    const c1 = project(rw.x + dx * half, rw.y + dy * half, base + 1);
    if (c0 && c1) { ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.stroke(); }
    ctx.setLineDash([]);
    for (let t = -half; t <= half; t += 70) {
      for (const s of [-1, 1]) {
        const p = project(rw.x + dx * t + px * w * s, rw.y + dy * t + py * w * s, base + 3);
        if (!p) continue;
        ctx.fillStyle = i === activeRunway ? '#ffd23f' : '#ffb26b';
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.2, p.scale * 2.4), 0, 7); ctx.fill();
      }
    }
  });
}
