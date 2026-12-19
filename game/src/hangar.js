// Hangar: three aircraft to own and fly, 18 refits across 6 slots, repair bench,
// and the 24-feat wall. Everything priced in scrip earned from the flight recorder.
import { AIRCRAFT, REFIT_SLOTS, FEATS } from './data.js';
import { panel, label, title, bar, button, CREAM, EMBER, TEAL, GOLD } from './hud.js';
import { drawBackdrop, wrapText } from './briefing.js';
import { drawPlaneProfile } from './aircraft.js';

export function drawHangar(ctx, G, t) {
  const { W, H } = G;
  drawBackdrop(ctx, G, t);
  const career = G.career;
  title(ctx, 'Guild Hangar', 36, 58, 44, CREAM);
  label(ctx, '3 aircraft · 18 refits in 6 slots · repairs · 24 feats', 38, 86, 15, GOLD, 'left', 700);
  panel(ctx, W - 300, 24, 264, 62);
  label(ctx, `Scrip ${career.scrip}`, W - 168, 62, 24, GOLD, 'center', 800);
  button(ctx, G, 36, 104, 170, 42, '← BRIEFING', 'briefing', { size: 15 });

  // aircraft cards
  AIRCRAFT.forEach((ac, i) => {
    const x = 36 + i * 414, y = 162, w = 394, h = 300;
    const owned = career.owned.includes(ac.id);
    const flying = career.aircraft === ac.id;
    panel(ctx, x, y, w, h, 0.88);
    if (flying) { ctx.strokeStyle = EMBER; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke(); }
    drawPlaneProfile(ctx, x + w / 2, y + 96, 1.12, ac, flying);
    title(ctx, ac.name, x + 20, y + 196, 25, CREAM);
    label(ctx, ac.role, x + 20, y + 220, 13.5, GOLD, 'left', 700);
    const stats = [
      ['Speed', ac.speed / 180, `${ac.speed} kt`],
      ['Climb', ac.climb / 16, `${ac.climb} m/s`],
      ['Tanks', ac.tank / 200, `${ac.tank} L`],
      ['Plating', ac.armor / 1.6, `×${ac.armor}`],
    ];
    stats.forEach(([name, frac, val], j) => {
      const sy = y + 238 + j * 0; // compact single row handled below
      void sy;
      const sx = x + 20 + j * 92;
      label(ctx, name, sx, y + 240, 11, TEAL, 'left', 700);
      bar(ctx, sx, y + 248, 80, 9, frac, EMBER);
      label(ctx, val, sx, y + 274, 12, CREAM, 'left', 700);
    });
    if (flying) label(ctx, '● FLYING THIS ONE', x + w - 20, y + 196, 14, '#2fe673', 'right', 800);
    else if (owned) button(ctx, G, x + w - 150, y + 172, 130, 36, 'FLY HER', `aircraft:${ac.id}`);
    else button(ctx, G, x + w - 170, y + 172, 150, 36, `BUY · ${ac.price}`, `buy-aircraft:${ac.id}`,
      { primary: career.scrip >= ac.price });
  });

  // refit grid: 6 slots, each with 3 tiers
  panel(ctx, 36, 482, 812, 268);
  label(ctx, 'REFITS — fitted tiers stay fitted', 56, 512, 14, TEAL, 'left', 800);
  REFIT_SLOTS.forEach((slot, i) => {
    const x = 56 + (i % 3) * 264, y = 528 + Math.floor(i / 3) * 108;
    const ownedTier = career.refits[slot.id] || 0;
    label(ctx, `${slot.icon} · ${slot.name}`, x, y + 14, 14, CREAM, 'left', 800);
    slot.tiers.forEach((tier, j) => {
      const ty = y + 24 + j * 26;
      const fitted = ownedTier >= j + 1;
      const next = ownedTier === j;
      ctx.fillStyle = fitted ? 'rgba(47,230,115,0.16)' : next ? 'rgba(255,122,47,0.14)' : 'rgba(243,233,210,0.04)';
      ctx.beginPath(); ctx.roundRect(x, ty, 248, 23, 5); ctx.fill();
      label(ctx, `${fitted ? '✓' : next ? '▸' : '·'} ${tier.name}`, x + 8, ty + 16, 10.5,
        fitted ? '#2fe673' : CREAM, 'left', 600);
      const shortDesc = tier.desc.replace('thermal lift', 'lift').replace('Ash damage', 'ash dmg')
        .replace('Landing tolerance', 'land tol').replace('Gate arrow + range readout', 'gate arrow')
        .replace('Ash fronts drawn on minimap', 'ash on map').replace('Live wind + thermal markers', 'wind+thermal')
        .replace(', faster transfer', '').replace(' total', '');
      label(ctx, fitted ? shortDesc : `${tier.cost}`, x + 240, ty + 16, 10,
        fitted ? 'rgba(243,233,210,0.7)' : GOLD, 'right', 700);
      if (next) G.buttons.push({ x, y: ty, w: 248, h: 23, action: `refit:${slot.id}:${j + 1}` });
    });
  });

  // feat wall + repair
  panel(ctx, 868, 482, 376, 268);
  label(ctx, `FEATS ${career.feats.length}/24`, 888, 512, 14, TEAL, 'left', 800);
  FEATS.forEach((feat, i) => {
    const x = 888 + (i % 2) * 184, y = 532 + Math.floor(i / 2) * 13.8;
    const got = career.feats.includes(feat.id);
    label(ctx, `${got ? '★' : '☆'} ${feat.name}`, x, y, 11.5,
      got ? GOLD : 'rgba(243,233,210,0.42)', 'left', got ? 700 : 500);
  });
  const repairCost = Math.round(G.lastDamage * 3.4);
  if (repairCost > 0) {
    button(ctx, G, 888, 700, 336, 38, `🔧 REPAIR AIRFRAME · ${repairCost} scrip`, 'repair');
  } else {
    label(ctx, 'Airframe clean — no repairs owed.', 888, 724, 13, 'rgba(243,233,210,0.75)');
  }
  if (G.hangarNote) label(ctx, G.hangarNote, W / 2, H - 16, 14, GOLD, 'center', 700);
}
