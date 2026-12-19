// EMBERLINE — ash-run courier over the Caldera Steps.
// State machine: briefing -> flight -> debrief, with the hangar beside the briefing.
// Shot mode (?shot=cover|briefing|hangar|debrief) renders deterministic rich scenes.
import { SORTIES, AIRCRAFT, REFIT_SLOTS, FEATS, LOC, ASH_FRONTS_SEED } from './data.js';
import { createFlight, stepFlight, avgDamage } from './flight-model.js';
import { makeAshFronts, stepAshFronts } from './weather.js';
import { checkObjective, dropAccuracy, landingGrade, buildLedger, starCount, evaluateFeats } from './missions.js';
import { drawScene } from './render.js';
import { drawHUD, panel, label, title, button, CREAM, GOLD, TEAL } from './hud.js';
import { drawBriefing } from './briefing.js';
import { drawHangar } from './hangar.js';
import { drawDebrief } from './debrief.js';
import { makeInput } from './input.js';
import { FlightAudio } from './audio.js';
import { heightAt } from './terrain.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function defaultCareer() {
  return {
    scrip: 260, aircraft: 'sparrow', owned: ['sparrow'],
    refits: {}, stars: Array(9).fill(0), feats: [],
    stats: { gates: 0, beacons: 0, sLandings: 0, stars: 0, bestThermalGain: 0, bestDrop: 9999 },
  };
}

function loadCareer() {
  try {
    const raw = localStorage.getItem('emberline-career');
    if (raw) return { ...defaultCareer(), ...JSON.parse(raw) };
  } catch { /* private mode */ }
  return defaultCareer();
}

const G = {
  W: 1280, H: 800,
  screen: 'briefing',
  career: shot ? defaultCareer() : loadCareer(),
  sortieIndex: 0,
  sortie: SORTIES[0],
  flight: null,
  fronts: [],
  previewFronts: ASH_FRONTS_SEED,
  objIndex: 0,
  results: [],
  legThermal: 0,
  elapsed: 0,
  dropped: false,
  crate: null,
  cratesLeft: 2,
  fuelPlan: 100,
  buttons: [],
  mouse: { x: -99, y: -99, down: false },
  message: '', messageUntil: 0,
  paused: false,
  finishTimer: -1,
  debrief: null,
  lastDamage: 0,
  hangarNote: '',
  shotMode: !!shot,
  audio: new FlightAudio(),
  time: 0,
};
window.__emberline = G;

function saveCareer() {
  if (G.shotMode) return;
  try { localStorage.setItem('emberline-career', JSON.stringify(G.career)); } catch { /* ignore */ }
}

function aircraft() {
  return AIRCRAFT.find((a) => a.id === G.career.aircraft);
}

function say(text, seconds = 3.2) {
  G.message = text;
  G.messageUntil = G.time + seconds;
}

function startSortie(index) {
  G.sortieIndex = index;
  G.sortie = SORTIES[index];
  const first = G.sortie.objectives[0];
  const start = { x: LOC.home.x - 650, y: LOC.home.y - 520, alt: 980 };
  start.hdg = Math.atan2(first.x - start.x, first.y - start.y);
  let plan = G.fuelPlan;
  if (index === 7) plan = Math.min(plan, 62); // The Long Glide: half tanks by guild rule
  G.flight = createFlight(aircraft(), G.career.refits, start, plan);
  G.flight.cargo = G.sortie.objectives.some((o) => o.type === 'drop');
  G.fronts = makeAshFronts(G.sortie.ash);
  G.objIndex = 0;
  G.results = G.sortie.objectives.map(() => ({ done: false, detail: '' }));
  G.legThermal = 0;
  G.elapsed = 0;
  G.dropped = false;
  G.crate = null;
  G.cratesLeft = 2;
  G.paused = false;
  G.finishTimer = -1;
  G.screen = 'flight';
  say(`Sortie ${index + 1}: ${G.sortie.name} — ${first.label}`, 4);
}

function finishSortie(crashed) {
  const f = G.flight;
  const landObj = G.sortie.objectives.findIndex((o) => o.type === 'land');
  let gradeInfo = null;
  if (f.landed && !crashed) {
    const target = landObj >= 0 ? G.sortie.objectives[landObj] : f.landed;
    const centre = Math.hypot(f.landed.x - target.x, f.landed.y - target.y);
    gradeInfo = { ...landingGrade(f.landed.sink, f.landed.speed, centre), sink: f.landed.sink, speed: f.landed.speed };
    if (gradeInfo.grade === 'S') G.career.stats.sLandings++;
  }
  const ledger = buildLedger(G.sortie, f, G.results, gradeInfo);
  const stars = crashed ? 0 : starCount(G.results, gradeInfo, f);
  G.career.scrip += ledger.total;
  G.career.stars[G.sortieIndex] = Math.max(G.career.stars[G.sortieIndex], stars);
  G.career.stats.stars = G.career.stars.reduce((s, v) => s + v, 0);
  G.career.stats.bestThermalGain = Math.max(G.career.stats.bestThermalGain, f.thermalGain);
  const newFeats = evaluateFeats(G.career, G.sortie, f, G.results, gradeInfo);
  G.lastDamage = avgDamage(f);
  G.debrief = { ledger, stars, gradeInfo, newFeats };
  G.screen = 'debrief';
  saveCareer();
  G.audio.coin();
}

function advanceObjective(done, detail) {
  const obj = G.sortie.objectives[G.objIndex];
  G.results[G.objIndex] = { done, detail };
  if (done && obj.type === 'ring') { G.career.stats.gates++; G.flight.gates++; }
  if (done && obj.type === 'beacon') G.career.stats.beacons++;
  G.objIndex++;
  G.legThermal = 0;
  G.elapsed = 0;
  G.dropped = false;
  if (G.objIndex >= G.sortie.objectives.length) {
    say('All objectives resolved — bringing her home', 3);
    G.finishTimer = 1.4;
  } else {
    say(`${done ? '✓' : '✗'} ${obj.label} — next: ${G.sortie.objectives[G.objIndex].label}`, 3.6);
  }
  if (done) G.audio.gate();
}

function stepFlightScreen(dt) {
  const f = G.flight;
  const input = G.input.poll();
  if (input.pausePressed) G.paused = !G.paused;
  if (input.mutePressed) { G.audio.muted = !G.audio.muted; say(G.audio.muted ? 'Sound off' : 'Sound on', 1.6); }
  if (G.paused) { G.input.consume(); return; }

  const thermalBefore = f.thermalTime;
  const events = stepFlight(f, input, G.fronts, dt);
  stepAshFronts(G.fronts, dt);
  G.legThermal += Math.max(0, f.thermalTime - thermalBefore);
  G.elapsed += dt;
  G.audio.update(f, true);

  for (const ev of events) {
    if (ev.type === 'touchdown') { G.audio.thud(ev.sink > 9); say(`Touchdown ${ev.sink.toFixed(1)} ft/s at ${Math.round(ev.speed)} kt`, 3); }
    if (ev.type === 'hard-landing') say('Hard landing — gear and tail took it', 3);
    if (ev.type === 'damage') say(`⚠ ${ev.part} damage critical`, 3);
    if (ev.type === 'crash') { say('She went down in the ash…', 3); G.finishTimer = 1.6; G.crashed = true; }
  }

  const obj = G.sortie.objectives[G.objIndex];
  // cargo drop
  if (input.dropPressed && obj && obj.type === 'drop' && !G.crate && G.cratesLeft > 0) {
    G.cratesLeft--;
    G.crate = { x: f.x, y: f.y, alt: f.alt - 12, vx: Math.sin(f.hdg) * f.speed * 0.514, vy: Math.cos(f.hdg) * f.speed * 0.514, vz: 0 };
    f.cargo = G.cratesLeft > 0;
    G.audio.drop();
    say('Cargo away — watch the drift', 2.4);
  }
  if (G.crate) {
    const c = G.crate;
    c.vz -= 9.8 * dt * 0.55; // parachute
    c.x += c.vx * dt; c.y += c.vy * dt; c.alt += c.vz * dt;
    c.vx *= (1 - dt * 0.5); c.vy *= (1 - dt * 0.5);
    if (c.alt <= Math.max(0, heightAt(c.x, c.y)) + 3) {
      const miss = Math.hypot(c.x - obj.x, c.y - obj.y);
      G.career.stats.bestDrop = Math.min(G.career.stats.bestDrop, miss);
      G.crate = null;
      if (miss < 520) { G.dropped = true; advanceObjective(true, `crate down ${Math.round(miss)} m from the mark`); }
      else if (G.cratesLeft > 0) say(`Crate ${Math.round(miss)} m off — one more aboard, come round again`, 3.6);
      else advanceObjective(false, `crate lost ${Math.round(miss)} m from the mark`);
    }
  }

  if (obj && G.finishTimer < 0 && !G.crate) {
    const verdict = checkObjective(f, obj, G);
    if (verdict === 'done') {
      const detail = obj.type === 'ring' ? `threaded at ${Math.round(f.speed)} kt`
        : obj.type === 'glide' ? `${Math.floor(G.legThermal)}s of thermal banked`
        : obj.type === 'land' ? 'on the strip, rolling out'
        : obj.type === 'escape' ? `clear with ${Math.max(0, Math.ceil((obj.time || 150) - G.elapsed))}s to spare`
        : 'beacon reached';
      advanceObjective(true, detail);
    } else if (verdict === 'failed') {
      advanceObjective(false, obj.type === 'escape' ? 'the wall closed first' : 'set down off the strip');
    }
  }

  if (G.finishTimer > 0) {
    G.finishTimer -= dt;
    if (G.finishTimer <= 0) { finishSortie(!!G.crashed); G.crashed = false; }
  }
  G.input.consume();
}

G.onClick = () => {
  const hit = [...G.buttons].reverse().find((b) =>
    G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h);
  if (!hit) return;
  const [kind, arg, arg2] = hit.action.split(':');
  const career = G.career;
  if (kind === 'sortie') { G.sortieIndex = Number(arg); G.sortie = SORTIES[G.sortieIndex]; }
  else if (kind === 'launch') startSortie(G.sortieIndex);
  else if (kind === 'hangar') G.screen = 'hangar';
  else if (kind === 'briefing') G.screen = 'briefing';
  else if (kind === 'fuel-') G.fuelPlan = Math.max(30, G.fuelPlan - 20);
  else if (kind === 'fuel+') {
    const cap = aircraft().tank + [0, 25, 55, 95][career.refits.tanks || 0];
    G.fuelPlan = Math.min(cap, G.fuelPlan + 20);
  } else if (kind === 'aircraft') { career.aircraft = arg; saveCareer(); }
  else if (kind === 'buy-aircraft') {
    const ac = AIRCRAFT.find((a) => a.id === arg);
    if (career.scrip >= ac.price) {
      career.scrip -= ac.price; career.owned.push(ac.id); career.aircraft = ac.id;
      G.hangarNote = `${ac.name} is yours — fly her well.`;
      G.audio.ensure(); G.audio.coin(); saveCareer();
    } else G.hangarNote = `Need ${ac.price - career.scrip} more scrip for the ${ac.name}.`;
  } else if (kind === 'refit') {
    const slot = REFIT_SLOTS.find((s) => s.id === arg);
    const tier = slot.tiers[Number(arg2) - 1];
    if (career.scrip >= tier.cost) {
      career.scrip -= tier.cost;
      career.refits[arg] = Number(arg2);
      G.hangarNote = `Fitted: ${tier.name} (${tier.desc}).`;
      G.audio.ensure(); G.audio.coin(); saveCareer();
    } else G.hangarNote = `Need ${tier.cost - career.scrip} more scrip for ${tier.name}.`;
  } else if (kind === 'repair') {
    const cost = Math.round(G.lastDamage * 3.4);
    if (career.scrip >= cost) {
      career.scrip -= cost; G.lastDamage = 0;
      G.hangarNote = 'Airframe patched, plating re-riveted. She flies clean.';
      saveCareer();
    } else G.hangarNote = 'Not enough scrip — fly a sortie first.';
  } else if (kind === 'replay') startSortie(G.sortieIndex);
  else if (kind === 'next') {
    if (G.sortieIndex < 8) { G.sortieIndex++; G.sortie = SORTIES[G.sortieIndex]; }
    G.screen = 'briefing';
  } else if (kind === 'resume') G.paused = false;
  else if (kind === 'restart') startSortie(G.sortieIndex);
  else if (kind === 'abort') { G.paused = false; G.screen = 'briefing'; }
};
G.input = makeInput(canvas, G);

// ---------------------------------------------------------------- shot scenes
function presetCareer() {
  const c = G.career;
  c.scrip = 1240;
  c.stars = [3, 2, 2, 0, 0, 0, 0, 0, 0];
  c.stats.stars = 7;
  c.stats.gates = 14;
  c.feats = FEATS.slice(0, 9).map((f) => f.id);
  c.refits = { engine: 2, wing: 2, tanks: 1, armor: 1, radio: 2, gear: 1 };
  return c;
}

function setupShot(name) {
  presetCareer();
  if (name === 'cover') {
    G.sortieIndex = 3;
    G.sortie = SORTIES[3];
    G.screen = 'flight';
    G.flight = createFlight(aircraft(), G.career.refits, { x: -430, y: -830, alt: 1110, hdg: 0.98 }, 110);
    const f = G.flight;
    f.roll = -0.46; f.pitch = 0.14; f.speed = 124; f.throttle = 0.78; f.vs = 10.7;
    f.fuelL = 38; f.fuelR = 44; f.cargo = true; f.time = 187;
    f.damage = { engine: 12, wingL: 22, wingR: 9, tail: 6, gear: 4, radio: 18 };
    f.thermal = { name: 'Thermal B', lift: 11.5 };
    G.fronts = [
      { x: 980, y: 300, angle: 0.75, speed: 0, len: 2700, phase: 1.3 },
      { x: -1500, y: 900, angle: 2.2, speed: 0, len: 2400, phase: 3.1 },
    ];
    G.results = G.sortie.objectives.map(() => ({ done: false, detail: '' }));
    G.objIndex = 0;
  } else if (name === 'briefing') {
    G.sortieIndex = 3;
    G.sortie = SORTIES[3];
    G.fuelPlan = 105;
    G.screen = 'briefing';
  } else if (name === 'hangar') {
    G.career.owned = ['sparrow', 'heron'];
    G.career.aircraft = 'heron';
    G.career.scrip = 860;
    G.career.refits = { engine: 2, wing: 2, tanks: 1, armor: 2, radio: 2, gear: 1 };
    G.career.feats = FEATS.slice(0, 11).map((f) => f.id);
    G.lastDamage = 18;
    G.hangarNote = 'Fitted: Ash-front scope (ash fronts drawn on minimap).';
    G.screen = 'hangar';
  } else if (name === 'debrief') {
    G.sortieIndex = 3;
    G.sortie = SORTIES[3];
    G.screen = 'debrief';
    G.flight = createFlight(aircraft(), G.career.refits, { x: 400, y: 1080, alt: 620, hdg: 0.2 }, 110);
    const f = G.flight;
    f.fuelL = 21; f.fuelR = 24; f.time = 412; f.distance = 21400;
    f.thermalTime = 38; f.thermalGain = 1240; f.thermalsRidden = new Set(['Thermal B', 'Thermal E']);
    f.enteredAsh = true; f.ashTime = 14;
    f.damage = { engine: 16, wingL: 24, wingR: 11, tail: 8, gear: 5, radio: 21 };
    f.landed = { x: 400, y: 1080, sink: 3.4, speed: 58, surface: 'terrace', time: 412 };
    const results = [
      { done: true, detail: 'threaded at 124 kt' },
      { done: true, detail: 'threaded at 118 kt' },
      { done: true, detail: 'beacon reached' },
    ];
    const gradeInfo = { grade: 'S', score: 91, sink: 3.4, speed: 58 };
    G.debrief = {
      ledger: buildLedger(G.sortie, f, results, gradeInfo),
      stars: 3,
      gradeInfo,
      newFeats: [FEATS[8], FEATS[3]],
    };
    G.career.stats.stars = 10;
    G.career.stars = [3, 2, 2, 3, 0, 0, 0, 0, 0];
    G.career.scrip = 1712;
  }
}
if (shot) setupShot(shot);

// ---------------------------------------------------------------- main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.buttons = [];
  if (G.shotMode) {
    G.time = 12.5; // frozen, deterministic
  } else {
    G.time += dt;
    if (G.screen === 'flight') stepFlightScreen(dt);
  }
  const t = G.time;
  if (G.screen === 'flight') {
    drawScene(ctx, G, t);
    drawHUD(ctx, G, t);
    if (G.paused) {
      ctx.fillStyle = 'rgba(8,10,24,0.62)';
      ctx.fillRect(0, 0, G.W, G.H);
      panel(ctx, G.W / 2 - 220, 240, 440, 320);
      title(ctx, 'Paused', G.W / 2, 316, 44, CREAM, 'center');
      label(ctx, `${G.sortie.name} · objective ${G.objIndex + 1}/3`, G.W / 2, 350, 15, GOLD, 'center', 700);
      button(ctx, G, G.W / 2 - 150, 380, 300, 50, 'RESUME', 'resume', { primary: true });
      button(ctx, G, G.W / 2 - 150, 444, 300, 50, 'RESTART SORTIE', 'restart');
      button(ctx, G, G.W / 2 - 150, 508, 300, 50, 'ABORT TO BRIEFING', 'abort');
      label(ctx, '←→ roll · ↑↓ pitch · E/Q throttle · SPACE drop · T transfer', G.W / 2, 606, 13, TEAL, 'center');
    }
  } else if (G.screen === 'briefing') drawBriefing(ctx, G, t);
  else if (G.screen === 'hangar') drawHangar(ctx, G, t);
  else if (G.screen === 'debrief') drawDebrief(ctx, G, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
