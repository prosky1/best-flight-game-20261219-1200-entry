// Briefing / sortie-select screen: route map over the Caldera Steps, three objectives,
// twin-tank fuel planner with reserve verdict, and the counted content of the game.
import { SORTIES, ISLANDS, LAVA_RIVERS, THERMALS, AIRCRAFT, LOC } from './data.js';
import { panel, label, title, bar, button, CREAM, EMBER, TEAL, GOLD } from './hud.js';
import { careerRank } from './missions.js';

export function drawBackdrop(ctx, G, t) {
  const { W, H } = G;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#141a36'); g.addColorStop(0.55, '#232a52'); g.addColorStop(1, '#3a2c4e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // layered caldera silhouettes
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['rgba(38,44,84,0.75)', 'rgba(28,32,64,0.9)', 'rgba(17,20,42,0.97)'][layer];
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 32) {
      const peak = Math.abs(Math.sin(x * 0.004 + layer * 2.1)) * (150 - layer * 34)
        + Math.abs(Math.sin(x * 0.011 + layer)) * 46;
      ctx.lineTo(x, H - 60 - layer * 26 - peak);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
  // lava seam glow along the bottom ridge
  ctx.strokeStyle = 'rgba(255,122,47,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 24) {
    const y = H - 74 - Math.abs(Math.sin(x * 0.006 + 2)) * 60;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 90; i++) {
    const x = (Math.sin(i * 127.1) * 0.5 + 0.5) * W;
    const y = (Math.sin(i * 311.7) * 0.5 + 0.5) * H * 0.4;
    ctx.fillStyle = 'rgba(255,246,220,0.55)';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

function drawRouteMap(ctx, G, x, y, w, h) {
  panel(ctx, x, y, w, h, 0.85);
  label(ctx, 'ROUTE MAP — CALDERA STEPS', x + 16, y + 26, 12, TEAL, 'left', 800);
  const mx = (wx) => x + 18 + ((wx + 4300) / 8600) * (w - 36);
  const my = (wy) => y + h - 20 - ((wy + 3700) / 7400) * (h - 62);
  ctx.fillStyle = 'rgba(22,80,96,0.55)';
  ctx.fillRect(x + 10, y + 38, w - 20, h - 56);
  for (const isl of ISLANDS) {
    const rx = isl.r / 8600 * (w - 36), ry = isl.r / 7400 * (h - 62);
    const grad = ctx.createRadialGradient(mx(isl.x), my(isl.y), 2, mx(isl.x), my(isl.y), rx);
    grad.addColorStop(0, '#7fae72'); grad.addColorStop(0.75, '#3f7a58'); grad.addColorStop(1, 'rgba(63,122,88,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(mx(isl.x), my(isl.y), rx, ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2fd4c4';
    ctx.beginPath(); ctx.ellipse(mx(isl.x), my(isl.y), rx * 0.17, ry * 0.17, 0, 0, 7); ctx.fill();
    if (my(isl.y) + ry < y + h - 30) label(ctx, isl.name, mx(isl.x), my(isl.y) + ry + 12, 10.5, 'rgba(243,233,210,0.85)', 'center', 600);
  }
  ctx.strokeStyle = '#ff7a2f'; ctx.lineWidth = 2.2;
  for (const river of LAVA_RIVERS) {
    ctx.beginPath();
    river.forEach(([px, py], i) => (i ? ctx.lineTo(mx(px), my(py)) : ctx.moveTo(mx(px), my(py))));
    ctx.stroke();
  }
  ctx.fillStyle = GOLD;
  for (const th of THERMALS) {
    ctx.beginPath();
    ctx.moveTo(mx(th.x), my(th.y) - 6); ctx.lineTo(mx(th.x) - 5, my(th.y) + 4); ctx.lineTo(mx(th.x) + 5, my(th.y) + 4);
    ctx.closePath(); ctx.fill();
  }
  // ash fronts as hatched walls
  const sortie = SORTIES[G.sortieIndex];
  ctx.strokeStyle = 'rgba(255,90,77,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
  G.previewFronts.slice(0, sortie.ash).forEach((fr) => {
    const dx = Math.sin(fr.angle) * fr.len / 2, dy = Math.cos(fr.angle) * fr.len / 2;
    ctx.beginPath();
    ctx.moveTo(mx(fr.x - dx), my(fr.y - dy));
    ctx.lineTo(mx(fr.x + dx), my(fr.y + dy));
    ctx.stroke();
  });
  ctx.setLineDash([]);
  // route line home -> objectives
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(mx(LOC.home.x), my(LOC.home.y));
  for (const o of sortie.objectives) ctx.lineTo(mx(o.x), my(o.y));
  ctx.stroke();
  sortie.objectives.forEach((o, i) => {
    ctx.fillStyle = EMBER;
    ctx.beginPath(); ctx.arc(mx(o.x), my(o.y), 12, 0, 7); ctx.fill();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 1.6; ctx.stroke();
    label(ctx, String(i + 1), mx(o.x), my(o.y) + 4.5, 13, '#22142a', 'center', 800);
  });
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(mx(LOC.home.x), my(LOC.home.y), 6, 0, 7); ctx.fill();
  label(ctx, 'HOME', mx(LOC.home.x) + 12, my(LOC.home.y) + 4, 10.5, CREAM, 'left', 800);
  label(ctx, '▲ thermal   ┄ ash front   ● objective', x + 16, y + h - 8, 11, 'rgba(243,233,210,0.75)');
}

export function drawBriefing(ctx, G, t) {
  const { W, H } = G;
  drawBackdrop(ctx, G, t);
  const career = G.career;
  title(ctx, 'EMBERLINE', 36, 62, 52, CREAM);
  label(ctx, 'ash-run courier over the Caldera Steps', 38, 90, 16, GOLD, 'left', 600);
  label(ctx, '9 sorties · 27 objectives · 3 aircraft · 18 refits · 24 feats · 4 ash fronts · 8 thermals',
    38, 116, 14, TEAL, 'left', 700);
  const rank = careerRank(career.stats.stars);
  panel(ctx, W - 360, 26, 324, 92);
  label(ctx, `Guild rank: ${rank.name}`, W - 340, 56, 16, CREAM, 'left', 800);
  label(ctx, `★ ${career.stats.stars}/27 stars · ${career.feats.length}/24 feats`, W - 340, 82, 14, GOLD);
  label(ctx, `Scrip ${career.scrip} · flying the ${AIRCRAFT.find((a) => a.id === career.aircraft).name}`,
    W - 340, 106, 14, CREAM);

  // sortie list
  panel(ctx, 36, 136, 330, 540);
  label(ctx, 'SORTIE BOARD', 56, 166, 13, TEAL, 'left', 800);
  SORTIES.forEach((s, i) => {
    const y = 182 + i * 54;
    const unlocked = i === 0 || career.stars[i - 1] > 0 || G.shotMode;
    const selected = i === G.sortieIndex;
    ctx.fillStyle = selected ? 'rgba(255,122,47,0.24)' : 'rgba(243,233,210,0.05)';
    ctx.strokeStyle = selected ? EMBER : 'rgba(243,233,210,0.18)';
    ctx.beginPath(); ctx.roundRect(50, y, 302, 46, 8); ctx.fill(); ctx.stroke();
    label(ctx, `${i + 1}. ${s.name}`, 64, y + 21, 15, unlocked ? CREAM : 'rgba(243,233,210,0.4)', 'left', 700);
    label(ctx, s.night ? 'night run' : s.route, 64, y + 39, 11.5, 'rgba(243,233,210,0.65)');
    const stars = career.stars[i] || 0;
    label(ctx, unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒',
      338, y + 29, 15, GOLD, 'right', 700);
    if (unlocked) G.buttons.push({ x: 50, y, w: 302, h: 46, action: `sortie:${i}` });
  });

  drawRouteMap(ctx, G, 386, 136, 470, 540);

  // right column: brief, objectives, fuel planner
  const sortie = SORTIES[G.sortieIndex];
  panel(ctx, 876, 136, 368, 540);
  title(ctx, sortie.name, 896, 176, 27, CREAM);
  label(ctx, sortie.route, 896, 202, 13.5, GOLD, 'left', 700);
  wrapText(ctx, sortie.brief, 896, 230, 328, 15, 21, 'rgba(243,233,210,0.92)');
  label(ctx, 'OBJECTIVES', 896, 306, 12, TEAL, 'left', 800);
  sortie.objectives.forEach((o, i) => {
    const y = 320 + i * 52;
    ctx.fillStyle = 'rgba(243,233,210,0.06)';
    ctx.beginPath(); ctx.roundRect(896, y, 328, 44, 8); ctx.fill();
    ctx.fillStyle = EMBER;
    ctx.beginPath(); ctx.arc(918, y + 22, 12, 0, 7); ctx.fill();
    label(ctx, String(i + 1), 918, y + 27, 13, '#22142a', 'center', 800);
    label(ctx, o.label, 940, y + 20, 14, CREAM, 'left', 700);
    label(ctx, o.type === 'land' ? 'precision landing' : o.type === 'drop' ? 'cargo drop · SPACE'
      : o.type === 'glide' ? `thermal glide · bank ${o.glideTime}s`
      : o.type === 'escape' ? `beat the wall · ${o.time}s`
      : o.type === 'beacon' ? 'beacon chase' : 'obsidian gate',
      940, y + 38, 12, TEAL);
  });

  // fuel planner: two tanks, planned burn, reserve verdict
  const ac = AIRCRAFT.find((a) => a.id === career.aircraft);
  const capacity = ac.tank + [0, 25, 55, 95][career.refits.tanks || 0];
  const routeKm = estimateRouteKm(sortie);
  const burn = Math.round(routeKm * 4.6);
  label(ctx, 'FUEL PLANNER — TWIN TANKS', 896, 502, 12, TEAL, 'left', 800);
  label(ctx, `route ≈ ${routeKm.toFixed(1)} km · planned burn ≈ ${burn} L`, 896, 526, 13, CREAM);
  bar(ctx, 896, 538, 250, 16, G.fuelPlan / capacity, GOLD);
  label(ctx, `${G.fuelPlan}/${capacity} L`, 1156, 552, 14, CREAM, 'left', 800);
  button(ctx, G, 896, 564, 52, 34, '−20', 'fuel-');
  button(ctx, G, 956, 564, 52, 34, '+20', 'fuel+');
  const reserve = G.fuelPlan - burn;
  label(ctx, reserve >= 25 ? `reserve ${reserve} L — comfortable`
    : reserve >= 0 ? `reserve ${reserve} L — ride thermals or divert`
    : `SHORT ${-reserve} L — thermals are not optional`,
    1020, 586, 13, reserve >= 25 ? '#2fe673' : reserve >= 0 ? GOLD : '#ff5a4d', 'left', 700);

  button(ctx, G, 386, 692, 300, 58, '✈  LAUNCH SORTIE', 'launch', { primary: true, size: 19 });
  button(ctx, G, 706, 692, 220, 58, '🔧 HANGAR & REFITS', 'hangar', { size: 16 });
  label(ctx, `reward ${sortie.reward} scrip · ${sortie.ash} ash front(s)${sortie.night ? ' · night' : ''}`,
    1244, 726, 14, CREAM, 'right', 700);
  label(ctx, 'Fly: ←→ roll · ↑↓ pitch · E/Q throttle · SPACE drop · T tank transfer · P pause',
    36, H - 22, 13, 'rgba(243,233,210,0.7)');
}

export function estimateRouteKm(sortie) {
  let d = 0, px = LOC.home.x, py = LOC.home.y;
  for (const o of sortie.objectives) {
    d += Math.hypot(o.x - px, o.y - py);
    px = o.x; py = o.y;
  }
  return d / 1000;
}

export function wrapText(ctx, text, x, y, maxW, size, lineH, color) {
  ctx.font = `500 ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, yy);
      line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line.trim()) ctx.fillText(line.trim(), x, yy);
  return yy;
}
