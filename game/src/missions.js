// Mission logic: sequential objectives, landing grades, the flight-recorder ledger,
// star scoring and feat evaluation. Pure functions over flight + career state.
import { FEATS, RANKS } from './data.js';
import { totalFuel, fuelPct, avgDamage } from './flight-model.js';

export function objectiveDistance(f, obj) {
  return Math.hypot(f.x - obj.x, f.y - obj.y);
}

// Returns 'done' | 'failed' | null for the active objective.
export function checkObjective(f, obj, state) {
  const d = objectiveDistance(f, obj);
  const altErr = Math.abs(f.alt - (obj.alt || 0));
  switch (obj.type) {
    case 'ring':
      return d < 150 && altErr < 190 ? 'done' : null;
    case 'beacon':
      return d < 260 && altErr < 340 ? 'done' : null;
    case 'escape':
      if (state.elapsed > (obj.time || 150)) return 'failed';
      return d < 320 ? 'done' : null;
    case 'glide':
      // the gate only counts with real thermal time banked on this leg
      return d < 340 && state.legThermal >= (obj.glideTime || 12) ? 'done' : null;
    case 'drop':
      return state.dropped ? 'done' : null; // resolved by the drop action itself
    case 'land':
      if (f.landed && f.speed < 26) return d < 520 ? 'done' : 'failed';
      return null;
    default:
      return null;
  }
}

export function dropAccuracy(f, obj) {
  const d = objectiveDistance(f, obj);
  // the crate drifts forward with the aircraft's speed while it falls
  const drift = f.speed * 0.514 * Math.sqrt(Math.max(0, f.alt - 300) / 9.8) * 0.55;
  const landX = f.x + Math.sin(f.hdg) * drift;
  const landY = f.y + Math.cos(f.hdg) * drift;
  return Math.hypot(landX - obj.x, landY - obj.y);
}

export function landingGrade(sink, speed, centreDist) {
  const score = 100 - sink * 3.6 - Math.max(0, speed - 62) * 0.5 - centreDist * 0.03;
  if (score >= 86) return { grade: 'S', score };
  if (score >= 70) return { grade: 'A', score };
  if (score >= 52) return { grade: 'B', score };
  return { grade: 'C', score: Math.max(5, score) };
}

export function buildLedger(sortie, f, results, gradeInfo) {
  const lines = [];
  results.forEach((r, i) => {
    const obj = sortie.objectives[i];
    lines.push({
      label: `${obj.label}`,
      detail: r.detail || (r.done ? 'Complete' : 'Missed'),
      scrip: r.done ? Math.round(sortie.reward / 3) : 0,
    });
  });
  if (gradeInfo) lines.push({
    label: `Landing grade ${gradeInfo.grade}`,
    detail: `touchdown ${gradeInfo.sink.toFixed(1)} ft/s at ${Math.round(gradeInfo.speed)} kt`,
    scrip: { S: 140, A: 90, B: 45, C: 15 }[gradeInfo.grade],
  });
  const fuelLeft = fuelPct(f);
  lines.push({
    label: 'Fuel reserve bonus',
    detail: `${Math.round(totalFuel(f))} L remaining (${Math.round(fuelLeft * 100)}%)`,
    scrip: Math.round(fuelLeft * 120),
  });
  if (f.thermalTime > 4) lines.push({
    label: 'Thermal work',
    detail: `${f.thermalsRidden.size} thermal(s), +${Math.round(f.thermalGain)} ft of free lift`,
    scrip: Math.round(Math.min(110, f.thermalTime * 2.2)),
  });
  if (f.enteredAsh) lines.push({
    label: 'Ash-front crossing',
    detail: `${Math.round(f.ashTime)} s inside the wall`,
    scrip: 85,
  });
  const dmg = avgDamage(f);
  if (dmg > 1) lines.push({
    label: 'Repair bill',
    detail: `mean airframe damage ${Math.round(dmg)}%`,
    scrip: -Math.round(dmg * 3.4),
  });
  else lines.push({ label: 'Untouched airframe', detail: 'not a scratch on her', scrip: 70 });
  const total = lines.reduce((s, l) => s + l.scrip, 0);
  return { lines, total: Math.max(0, total) };
}

export function starCount(results, gradeInfo, f) {
  let stars = 0;
  if (results.every((r) => r.done)) stars++;
  if (gradeInfo && (gradeInfo.grade === 'S' || gradeInfo.grade === 'A')) stars++;
  if (avgDamage(f) < 12 && fuelPct(f) > 0.12) stars++;
  return stars;
}

export function careerRank(totalStars) {
  const idx = Math.min(RANKS.length - 1, Math.floor(totalStars / 4));
  return { name: RANKS[idx], index: idx, nextAt: (idx + 1) * 4 };
}

// Evaluate all 24 feats against career + the sortie just flown; returns newly unlocked.
export function evaluateFeats(career, sortie, f, results, gradeInfo) {
  const s = career.stats;
  const checks = {
    'first-gate': s.gates >= 1,
    'gate-9': s.gates >= 9,
    'gate-27': s.gates >= 27,
    'thermal-ride': s.bestThermalGain >= 300,
    'thermal-chain': f.thermalsRidden.size >= 3,
    'glide-master': sortie.objectives.some((o, i) => o.type === 'glide' && results[i].done),
    's-landing': gradeInfo && gradeInfo.grade === 'S',
    'three-s': s.sLandings >= 3,
    'ash-push': f.enteredAsh && results.every((r) => r.done),
    'ash-divert': sortie.ash > 0 && !f.enteredAsh && results.every((r) => r.done),
    'fuel-miser': fuelPct(f) >= 0.4,
    'dry-tank': fuelPct(f) < 0.08 && results.every((r) => r.done),
    'balanced': Math.abs(f.fuelL - f.fuelR) <= 5 && !!f.landed,
    'night-owl': !!sortie.night && results.every((r) => r.done),
    'medevac': sortie.name === 'Night Medevac' && avgDamage(f) < 1,
    'cargo-ace': s.bestDrop <= 60,
    'beacon-runner': s.beacons >= 5,
    'heron-owner': career.owned.includes('heron'),
    'dart-owner': career.owned.includes('dart'),
    'full-refit': Object.values(career.refits).some((t) => t >= 3),
    'all-slots': Object.values(career.refits).filter((t) => t >= 1).length >= 6,
    'star-9': s.stars >= 9,
    'star-27': s.stars >= 27,
    'untouched': avgDamage(f) < 1 && results.every((r) => r.done),
  };
  const fresh = [];
  for (const feat of FEATS) {
    if (checks[feat.id] && !career.feats.includes(feat.id)) {
      career.feats.push(feat.id);
      fresh.push(feat);
    }
  }
  return fresh;
}

export function objectiveHint(obj, state) {
  switch (obj.type) {
    case 'ring': return 'Thread the obsidian gate at its altitude';
    case 'land': return 'Touch down slow and gentle on the strip';
    case 'drop': return 'Press SPACE over the mark — the crate drifts forward';
    case 'glide': return `Bank ${obj.glideTime}s in thermals, then reach the mark (${Math.floor(state.legThermal)}s banked)`;
    case 'beacon': return 'Chase the beacon light to its tower';
    case 'escape': return `Clear the wall before it closes (${Math.max(0, Math.ceil((obj.time || 150) - state.elapsed))}s)`;
    default: return '';
  }
}
