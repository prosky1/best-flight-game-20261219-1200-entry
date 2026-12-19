// Debrief: flight-recorder ledger, landing grade, stars, six-part damage diagram,
// newly unlocked feats and guild-rank progress. The paper trail of every sortie.
import { panel, label, title, bar, button, CREAM, EMBER, TEAL, GOLD } from './hud.js';
import { drawBackdrop } from './briefing.js';
import { drawDamageDiagram } from './aircraft.js';
import { careerRank } from './missions.js';

export function drawDebrief(ctx, G, t) {
  const { W, H } = G;
  drawBackdrop(ctx, G, t);
  const d = G.debrief;
  const f = G.flight;
  title(ctx, 'Flight Recorder — Debrief', 36, 58, 42, CREAM);
  label(ctx, `Sortie ${G.sortieIndex + 1}/9 · ${G.sortie.name} · ${f.aircraft.name} · ${Math.round(f.distance / 100) / 10} km flown`,
    38, 88, 15, GOLD, 'left', 700);

  // grade medallion
  panel(ctx, 36, 116, 300, 440);
  const grade = d.gradeInfo ? d.gradeInfo.grade : '—';
  const gradeColor = { S: GOLD, A: '#2fe673', B: TEAL, C: '#ffb26b' }[grade] || CREAM;
  ctx.strokeStyle = gradeColor; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(186, 240, 88, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(243,233,210,0.3)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(186, 240, 100, 0, 7); ctx.stroke();
  title(ctx, grade, 186, 282, 112, gradeColor, 'center');
  label(ctx, d.gradeInfo ? 'LANDING GRADE' : 'NO LANDING RECORDED', 186, 384, 13, TEAL, 'center', 800);
  label(ctx, d.gradeInfo
    ? `touchdown ${d.gradeInfo.sink.toFixed(1)} ft/s · ${Math.round(d.gradeInfo.speed)} kt`
    : 'the strip never saw you', 186, 410, 13, CREAM, 'center');
  // stars
  for (let i = 0; i < 3; i++) {
    label(ctx, i < d.stars ? '★' : '☆', 146 + i * 40, 462, 34,
      i < d.stars ? GOLD : 'rgba(243,233,210,0.35)', 'center', 800);
  }
  label(ctx, d.stars === 3 ? 'a guild-perfect run' : d.stars === 2 ? 'strong flying, courier'
    : d.stars === 1 ? 'the post got through' : 'the ash keeps this one',
    186, 494, 14, CREAM, 'center', 600);

  // ledger
  panel(ctx, 360, 116, 520, 440);
  label(ctx, 'LEDGER — ITEMISED', 384, 150, 14, TEAL, 'left', 800);
  let y = 180;
  for (const line of d.ledger.lines) {
    label(ctx, line.label, 384, y, 15, CREAM, 'left', 700);
    label(ctx, line.detail, 384, y + 19, 12, 'rgba(243,233,210,0.68)');
    label(ctx, `${line.scrip >= 0 ? '+' : ''}${line.scrip}`, 856, y + 8, 16,
      line.scrip >= 0 ? '#2fe673' : '#ff8a3d', 'right', 800);
    ctx.strokeStyle = 'rgba(243,233,210,0.14)';
    ctx.beginPath(); ctx.moveTo(384, y + 30); ctx.lineTo(856, y + 30); ctx.stroke();
    y += 40;
  }
  label(ctx, 'TOTAL PAID', 384, y + 16, 17, CREAM, 'left', 800);
  label(ctx, `${d.ledger.total} scrip`, 856, y + 16, 22, GOLD, 'right', 800);

  // damage + feats + rank
  panel(ctx, 904, 116, 340, 440);
  label(ctx, 'AIRFRAME — 6 PARTS', 928, 150, 14, TEAL, 'left', 800);
  drawDamageDiagram(ctx, 1046, 256, 1.4, f.damage, true);
  label(ctx, 'FEATS UNLOCKED', 928, 386, 13, TEAL, 'left', 800);
  if (d.newFeats.length) {
    d.newFeats.slice(0, 4).forEach((feat, i) => {
      label(ctx, `★ ${feat.name}`, 928, 414 + i * 26, 15, GOLD, 'left', 700);
      label(ctx, feat.desc, 952, 414 + i * 26 + 0, 11, 'rgba(243,233,210,0)', 'left');
    });
  } else {
    label(ctx, 'none this flight — the wall waits', 928, 414, 13.5, 'rgba(243,233,210,0.7)');
  }
  const rank = careerRank(G.career.stats.stars);
  label(ctx, `Guild rank: ${rank.name}`, 928, 496, 15, CREAM, 'left', 800);
  bar(ctx, 928, 510, 292, 12, Math.min(1, G.career.stats.stars / 27), EMBER);
  label(ctx, `★ ${G.career.stats.stars}/27 · next rank at ${rank.nextAt} stars`, 928, 544, 12.5,
    'rgba(243,233,210,0.8)');

  button(ctx, G, 360, 584, 250, 56, '↻ FLY IT AGAIN', 'replay', { size: 16 });
  button(ctx, G, 630, 584, 250, 56,
    G.sortieIndex < 8 ? 'NEXT SORTIE →' : 'BACK TO BOARD', 'next', { primary: true, size: 16 });
  button(ctx, G, 904, 584, 340, 56, '🔧 HANGAR — SPEND SCRIP', 'hangar', { size: 16 });
  label(ctx, `Scrip balance ${G.career.scrip} · feats ${G.career.feats.length}/24 · thermals ridden ${f.thermalsRidden.size} · ash time ${Math.round(f.ashTime)}s`,
    W / 2, H - 24, 13.5, 'rgba(243,233,210,0.8)', 'center', 600);
}
