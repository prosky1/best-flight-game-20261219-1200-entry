// HUD and shared UI helpers: cream-on-indigo instrument panels, ALT/SPD tapes,
// heading ribbon, twin fuel gauges, damage diagram, mission panel, minimap.
import { THERMALS } from './data.js';
import { headingDeg, totalFuel } from './flight-model.js';
import { drawDamageDiagram, damageColor } from './aircraft.js';
import { objectiveDistance, objectiveHint } from './missions.js';

export const CREAM = '#f3e9d2';
export const EMBER = '#ff7a2f';
export const TEAL = '#2fd4c4';
export const GOLD = '#ffd23f';

export function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(15,19,38,${alpha})`;
  ctx.strokeStyle = 'rgba(243,233,210,0.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
}

export function label(ctx, text, x, y, size = 12, color = CREAM, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function title(ctx, text, x, y, size = 34, color = CREAM, align = 'left') {
  ctx.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function bar(ctx, x, y, w, h, frac, color, back = 'rgba(243,233,210,0.16)') {
  ctx.fillStyle = back;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) { ctx.beginPath(); ctx.roundRect(x, y, fw, h, h / 2); ctx.fill(); }
}

export function button(ctx, G, x, y, w, h, text, action, opts = {}) {
  const hot = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.primary ? (hot ? '#ff8f47' : EMBER) : hot ? 'rgba(64,72,110,0.95)' : 'rgba(28,34,60,0.92)';
  ctx.strokeStyle = opts.primary ? '#ffc79a' : 'rgba(243,233,210,0.45)';
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + 5, opts.size || 15,
    opts.primary ? '#22142a' : CREAM, 'center', 700);
  G.buttons.push({ x, y, w, h, action });
}

function tape(ctx, x, y, h, value, step, fmt, titleText, color) {
  panel(ctx, x, y, 74, h, 0.66);
  label(ctx, titleText, x + 37, y + 19, 11, TEAL, 'center', 700);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 3, y + 26, 68, h - 52); ctx.clip();
  const pxPerUnit = 34 / step;
  const base = Math.floor(value / step) * step;
  for (let v = base - step * 5; v <= base + step * 5; v += step) {
    const yy = y + h / 2 - (v - value) * pxPerUnit;
    if (yy < y + 24 || yy > y + h - 24) continue;
    ctx.strokeStyle = 'rgba(243,233,210,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x + 8, yy); ctx.lineTo(x + 20, yy); ctx.stroke();
    label(ctx, fmt(v), x + 24, yy + 4, 12, 'rgba(243,233,210,0.85)');
  }
  ctx.restore();
  // current value box
  ctx.fillStyle = '#10162c';
  ctx.strokeStyle = color; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 16, 62, 32, 6); ctx.fill(); ctx.stroke();
  label(ctx, fmt(Math.round(value)), x + 37, y + h / 2 + 6, 17, CREAM, 'center', 800);
}

function headingRibbon(ctx, G, f) {
  const W = G.W, w = 380, x = W / 2 - w / 2, y = 14;
  panel(ctx, x, y, w, 46, 0.66);
  const hdg = headingDeg(f);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 6, y + 4, w - 12, 38); ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 15) {
    const v = ((Math.round(hdg / 15) * 15 + d) % 360 + 360) % 360;
    const xx = W / 2 + (d - (hdg % 15)) * 3.1;
    ctx.strokeStyle = 'rgba(243,233,210,0.55)';
    ctx.beginPath(); ctx.moveTo(xx, y + 30); ctx.lineTo(xx, y + 38); ctx.stroke();
    if (names[v] || v % 30 === 0) label(ctx, names[v] || String(v / 10).padStart(2, '0'), xx, y + 24, 13,
      names[v] ? GOLD : CREAM, 'center', 700);
  }
  ctx.restore();
  ctx.fillStyle = EMBER;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, y + 40); ctx.lineTo(W / 2 + 8, y + 40); ctx.lineTo(W / 2, y + 50);
  ctx.closePath(); ctx.fill();
  label(ctx, `${String(Math.round(hdg)).padStart(3, '0')}°`, W / 2, y + 72, 14, CREAM, 'center', 800);
}

function minimap(ctx, G, f) {
  const x = G.W - 196, y = 14, w = 182, h = 150;
  panel(ctx, x, y, w, h, 0.72);
  label(ctx, 'CALDERA STEPS', x + 12, y + 20, 11, TEAL, 'left', 700);
  const mx = (wx) => x + 12 + ((wx + 4200) / 8400) * (w - 24);
  const my = (wy) => y + h - 14 - ((wy + 3600) / 7200) * (h - 44);
  ctx.fillStyle = 'rgba(38,196,190,0.16)';
  ctx.fillRect(x + 8, y + 28, w - 16, h - 40);
  // island blobs
  const islands = [[-2600, -2200, 1550], [-600, -900, 1350], [1400, -1600, 1150],
    [2600, 200, 1450], [400, 1400, 1550], [-2200, 1600, 1250], [2400, 2600, 1100]];
  for (const [ix, iy, r] of islands) {
    ctx.fillStyle = 'rgba(116,168,110,0.85)';
    ctx.beginPath();
    ctx.ellipse(mx(ix), my(iy), r / 8400 * (w - 24), r / 7200 * (h - 44), 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(38,196,190,0.9)';
    ctx.beginPath(); ctx.arc(mx(ix), my(iy), 3.2, 0, 7); ctx.fill();
  }
  if (f.bonuses.navTier >= 2) {
    ctx.strokeStyle = 'rgba(255,122,47,0.9)'; ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    for (const fr of G.fronts) {
      const dx = Math.sin(fr.angle) * fr.len / 2, dy = Math.cos(fr.angle) * fr.len / 2;
      ctx.beginPath();
      ctx.moveTo(mx(fr.x - dx), my(fr.y - dy));
      ctx.lineTo(mx(fr.x + dx), my(fr.y + dy));
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  if (f.bonuses.navTier >= 3) {
    ctx.fillStyle = GOLD;
    for (const th of THERMALS) { ctx.beginPath(); ctx.arc(mx(th.x), my(th.y), 2.6, 0, 7); ctx.fill(); }
  }
  // route + active objective
  ctx.strokeStyle = 'rgba(255,210,63,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  G.sortie.objectives.forEach((o, i) => {
    if (i === 0) ctx.moveTo(mx(f.x), my(f.y));
    ctx.lineTo(mx(o.x), my(o.y));
  });
  ctx.stroke();
  const obj = G.sortie.objectives[G.objIndex];
  if (obj) {
    ctx.fillStyle = EMBER;
    ctx.beginPath(); ctx.arc(mx(obj.x), my(obj.y), 5, 0, 7); ctx.fill();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // aircraft arrow
  ctx.save();
  ctx.translate(mx(f.x), my(f.y));
  ctx.rotate(f.hdg);
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawHUD(ctx, G, t) {
  const f = G.flight, W = G.W, H = G.H;
  const sortie = G.sortie, obj = sortie.objectives[G.objIndex];

  headingRibbon(ctx, G, f);
  minimap(ctx, G, f);
  tape(ctx, 16, H / 2 - 150, 300, f.alt * 3.28, 200, (v) => String(v), 'ALT ft', TEAL);
  tape(ctx, W - 90, H / 2 - 150, 300, f.speed, 20, (v) => String(v), 'SPD kt', EMBER);

  // vertical speed + stall warning
  const vs = Math.round(f.vs * 60);
  label(ctx, `VS ${vs >= 0 ? '+' : ''}${vs} ft/min`, 20, H / 2 + 176, 13,
    vs < -700 ? '#ff8a3d' : CREAM, 'left', 700);
  if (f.stalled && (t * 2.4) % 1 < 0.65) {
    panel(ctx, W / 2 - 110, H * 0.3, 220, 44, 0.85);
    label(ctx, '⚠ STALL — nose down, add power', W / 2, H * 0.3 + 28, 15, '#ff5a4d', 'center', 800);
  }

  // mission panel, top left
  panel(ctx, 16, 14, 372, 118);
  label(ctx, `SORTIE ${G.sortieIndex + 1}/9 · ${sortie.name.toUpperCase()}`, 32, 40, 14, GOLD, 'left', 800);
  if (obj) {
    label(ctx, obj.label, 32, 66, 17, CREAM, 'left', 700);
    label(ctx, objectiveHint(obj, G), 32, 90, 12.5, 'rgba(243,233,210,0.78)');
    const d = objectiveDistance(f, obj);
    label(ctx, `${(d / 1000).toFixed(1)} km · gate alt ${Math.round((obj.alt || 0) * 3.28)} ft`,
      32, 114, 13, TEAL, 'left', 700);
    // objective pips
    sortie.objectives.forEach((o, i) => {
      ctx.fillStyle = G.results[i].done ? '#2fe673' : i === G.objIndex ? EMBER : 'rgba(243,233,210,0.3)';
      ctx.beginPath(); ctx.arc(330 + i * 20, 34, 6.5, 0, 7); ctx.fill();
    });
  }

  // gate direction arrow around the reticle
  if (obj && f.bonuses.navTier >= 0) {
    const bearing = Math.atan2(obj.x - f.x, obj.y - f.y);
    let rel = bearing - f.hdg;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    ctx.save();
    ctx.translate(W / 2, H * 0.44);
    ctx.strokeStyle = 'rgba(243,233,210,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-52, 0); ctx.lineTo(-40, 0); ctx.moveTo(40, 0); ctx.lineTo(52, 0);
    ctx.moveTo(0, -52); ctx.lineTo(0, -40);
    ctx.stroke();
    ctx.rotate(rel);
    ctx.fillStyle = EMBER;
    ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(9, -46); ctx.lineTo(-9, -46);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // callout banners: thermal / ash / engine
  let bannerY = 148;
  const banner = (text, color) => {
    ctx.font = '800 15px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 34;
    panel(ctx, W / 2 - w / 2, bannerY, w, 34, 0.82);
    label(ctx, text, W / 2, bannerY + 22, 15, color, 'center', 800);
    bannerY += 42;
  };
  if (f.thermal) banner(`▲ THERMAL LIFT +${Math.round(f.thermal.lift * 3.28)} ft/s — throttle back, save fuel`, GOLD);
  if (f.turbulence > 0.3) banner('⚠ INSIDE THE ASH FRONT — airframe taking damage', '#ff8a3d');
  else if (G.fronts.length && !f.enteredAsh) banner('ASH FRONT AHEAD — push through or divert around the wall', '#ffb26b');
  if (f.engineOut) banner('ENGINE OUT — glide to a strip, ride thermals', '#ff5a4d');
  if (G.message && t < G.messageUntil) banner(G.message, TEAL);

  // bottom-left: throttle + twin tanks
  panel(ctx, 16, H - 148, 300, 132);
  label(ctx, 'THROTTLE', 32, H - 122, 11, TEAL, 'left', 700);
  bar(ctx, 32, H - 114, 196, 13, f.throttle, EMBER);
  label(ctx, `${Math.round(f.throttle * 100)}%`, 240, H - 103, 14, CREAM, 'left', 800);
  const capHalf = f.capacity / 2;
  label(ctx, 'FUEL L', 32, H - 80, 11, TEAL, 'left', 700);
  bar(ctx, 84, H - 90, 144, 12, f.fuelL / capHalf, f.fuelL < 12 ? '#ff5a4d' : GOLD);
  label(ctx, `${Math.round(f.fuelL)} L`, 240, H - 79, 13, CREAM, 'left', 700);
  label(ctx, 'FUEL R', 32, H - 54, 11, TEAL, 'left', 700);
  bar(ctx, 84, H - 64, 144, 12, f.fuelR / capHalf, f.fuelR < 12 ? '#ff5a4d' : GOLD);
  label(ctx, `${Math.round(f.fuelR)} L`, 240, H - 53, 13, CREAM, 'left', 700);
  label(ctx, `total ${Math.round(totalFuel(f))}/${Math.round(f.capacity)} L · hold T to transfer`,
    32, H - 28, 11.5, 'rgba(243,233,210,0.75)');

  // bottom-right: damage diagram + clock
  panel(ctx, W - 252, H - 148, 236, 132);
  label(ctx, 'AIRFRAME — 6 PARTS', W - 236, H - 122, 11, TEAL, 'left', 700);
  drawDamageDiagram(ctx, W - 196, H - 66, 0.78, f.damage, false);
  const worst = Object.entries(f.damage).sort((a, b) => b[1] - a[1])[0];
  label(ctx, worst[1] > 4 ? `worst: ${worst[0]} ${Math.round(worst[1])}%` : 'airframe clean',
    W - 150, H - 92, 13, damageColor(worst[1]), 'left', 700);
  const mm = String(Math.floor(f.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(f.time % 60)).padStart(2, '0');
  label(ctx, `flight ${mm}:${ss}`, W - 150, H - 66, 13, CREAM, 'left', 700);
  label(ctx, `${f.aircraft.name}`, W - 150, H - 42, 12, 'rgba(243,233,210,0.75)');

  // controls strip
  panel(ctx, W / 2 - 300, H - 44, 600, 28, 0.62);
  label(ctx, '←→ roll · ↑↓ pitch · E/Q throttle · SPACE drop · T transfer · P pause · M mute',
    W / 2, H - 25, 12.5, CREAM, 'center', 600);
}
