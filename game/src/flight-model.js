// Flight model: pitch/roll/throttle discipline, stall, thermal lift, twin-tank fuel
// with transfer, six-part damage from ash, hard landings and terrain strikes.
import { THERMALS, DAMAGE_PARTS } from './data.js';
import { heightAt, surfaceAt } from './terrain.js';
import { ashIntensityAt } from './weather.js';

export function refitBonuses(refits) {
  const t = (id) => refits[id] || 0; // tier 0..3 owned
  return {
    climbMul: 1 + [0, 0.08, 0.16, 0.26][t('engine')],
    speedAdd: [0, 0, 4, 9][t('engine')],
    stallCut: [0, 4, 7, 10][t('wing')],
    thermalMul: 1 + [0, 0, 0.25, 0.5][t('wing')],
    tankAdd: [0, 25, 55, 95][t('tanks')],
    transferRate: t('tanks') >= 3 ? 9 : 5,
    ashCut: [0, 0.3, 0.55, 0.75][t('armor')],
    navTier: t('radio'),
    gearMul: 1 + [0, 0.3, 0.65, 1.1][t('gear')],
  };
}

export function createFlight(aircraft, refits, start, fuelPlan) {
  const b = refitBonuses(refits);
  const capacity = aircraft.tank + b.tankAdd;
  const total = Math.min(capacity, fuelPlan ?? capacity * 0.85);
  const damage = {};
  for (const p of DAMAGE_PARTS) damage[p.id] = 0; // 0 pristine .. 100 wrecked
  return {
    x: start.x, y: start.y, alt: start.alt ?? 900,
    hdg: start.hdg ?? 0.8, speed: 96, vs: 0,
    pitch: 0, roll: 0, throttle: 0.62,
    fuelL: total / 2, fuelR: total / 2, capacity,
    damage, stalled: false, onGround: false,
    thermal: null, thermalTime: 0, thermalGain: 0, thermalsRidden: new Set(),
    ashTime: 0, enteredAsh: false, turbulence: 0,
    time: 0, distance: 0, gates: 0, maxAlt: 0,
    engineOut: false, crashed: false, landed: null,
    bonuses: b, aircraft,
  };
}

export function totalFuel(f) { return f.fuelL + f.fuelR; }
export function fuelPct(f) { return totalFuel(f) / f.capacity; }
export function avgDamage(f) {
  return DAMAGE_PARTS.reduce((s, p) => s + f.damage[p.id], 0) / DAMAGE_PARTS.length;
}

function hurt(f, part, amount, events) {
  const before = f.damage[part];
  f.damage[part] = Math.min(100, before + amount);
  if (before < 60 && f.damage[part] >= 60) events.push({ type: 'damage', part });
}

export function stepFlight(f, input, fronts, dt) {
  const events = [];
  if (f.crashed) return events;
  f.time += dt;
  const ac = f.aircraft, b = f.bonuses;

  // --- controls -------------------------------------------------------------
  const rollTarget = (input.roll || 0) * 0.95;
  f.roll += (rollTarget - f.roll) * Math.min(1, dt * 3.2);
  const pitchTarget = (input.pitch || 0) * 0.42;
  f.pitch += (pitchTarget - f.pitch) * Math.min(1, dt * 2.6);
  if (input.throttleUp) f.throttle = Math.min(1, f.throttle + dt * 0.55);
  if (input.throttleDown) f.throttle = Math.max(0, f.throttle - dt * 0.55);
  if (input.wheel) f.throttle = Math.max(0, Math.min(1, f.throttle + input.wheel));

  // tank transfer: pump from the fuller tank to the emptier one
  if (input.transfer) {
    const rate = b.transferRate * dt;
    if (f.fuelL > f.fuelR) { const m = Math.min(rate, f.fuelL); f.fuelL -= m; f.fuelR += m; }
    else { const m = Math.min(rate, f.fuelR); f.fuelR -= m; f.fuelL += m; }
  }

  // --- engine & fuel ----------------------------------------------------------
  const engineHealth = 1 - f.damage.engine / 130;
  f.engineOut = totalFuel(f) <= 0.01 || f.damage.engine >= 100;
  const power = f.engineOut ? 0 : f.throttle * engineHealth;
  const burn = power * dt * 0.55; // litres per second at full throttle
  // the engine draws from both tanks; a dry side starves it to half power
  let draw = burn;
  const fromL = Math.min(f.fuelL, draw / 2), fromR = Math.min(f.fuelR, draw / 2);
  f.fuelL -= fromL; f.fuelR -= fromR;
  const starved = (f.fuelL <= 0.01) !== (f.fuelR <= 0.01) && totalFuel(f) > 0.01;
  const thrust = power * (starved ? 0.55 : 1);

  // --- speed, stall, climb ------------------------------------------------------
  const maxSpeed = ac.speed + b.speedAdd;
  const stallSpeed = ac.stall - b.stallCut + Math.abs(f.roll) * 14;
  const targetSpeed = 40 + thrust * (maxSpeed - 40) - f.pitch * 132;
  f.speed += (targetSpeed - f.speed) * Math.min(1, dt * 0.55);
  f.stalled = f.speed < stallSpeed && !f.onGround;
  if (f.stalled) events.push({ type: 'stall' });

  // thermals: rising air over the lava rivers, the free-altitude mechanic
  f.thermal = null;
  let lift = 0;
  for (const th of THERMALS) {
    const d = Math.hypot(f.x - th.x, f.y - th.y);
    if (d < th.r && f.alt < th.top) {
      const strength = th.lift * b.thermalMul * (1 - d / th.r * 0.55);
      if (strength > lift) { lift = strength; f.thermal = th; }
    }
  }
  if (f.thermal) {
    f.thermalTime += dt;
    f.thermalGain += lift * dt * 3.28;
    f.thermalsRidden.add(f.thermal.name);
  }

  let vs = f.pitch * ac.climb * b.climbMul * (0.35 + thrust * 0.85) * 3.2
    + lift * 3.28
    - Math.max(0, (stallSpeed - f.speed)) * 1.5
    - Math.abs(f.roll) * 6
    - (thrust < 0.05 ? 5.5 : 0); // glide sink with the engine idle
  f.vs += (vs - f.vs) * Math.min(1, dt * 1.8);

  // --- ash front ---------------------------------------------------------------
  const ash = ashIntensityAt(fronts, f.x, f.y, f.alt);
  f.turbulence = ash;
  if (ash > 0.25) {
    f.enteredAsh = true;
    f.ashTime += dt;
    const dmg = ash * dt * 2.6 * (1 - b.ashCut) / ac.armor;
    hurt(f, 'engine', dmg * 0.9, events);
    hurt(f, 'wingL', dmg * 0.55, events);
    hurt(f, 'wingR', dmg * 0.55, events);
    hurt(f, 'radio', dmg * 0.7, events);
    f.roll += Math.sin(f.time * 7.3) * ash * dt * 0.55;
    f.pitch += Math.cos(f.time * 5.9) * ash * dt * 0.3;
  }

  // --- integrate -----------------------------------------------------------------
  const turnRate = Math.tan(f.roll) * 0.42 * ac.turn * (96 / Math.max(48, f.speed));
  f.hdg += turnRate * dt;
  const groundSpeed = f.speed * 0.514; // knots to m/s
  f.x += Math.sin(f.hdg) * groundSpeed * dt;
  f.y += Math.cos(f.hdg) * groundSpeed * dt;
  f.alt += (f.vs / 3.28) * dt;
  f.distance += groundSpeed * dt;
  f.maxAlt = Math.max(f.maxAlt, f.alt);

  // --- ground contact --------------------------------------------------------------
  const ground = Math.max(0, heightAt(f.x, f.y));
  const surf = surfaceAt(f.x, f.y);
  f.onGround = false;
  if (f.alt <= ground + 4) {
    const sink = -f.vs; // ft/s downward
    const tolerance = 9 * b.gearMul;
    if (surf.kind === 'sea' || surf.kind === 'lake' || surf.kind === 'lava' || sink > tolerance * 2.6 || f.speed > 150) {
      f.crashed = true;
      events.push({ type: 'crash', surface: surf.kind });
    } else {
      f.alt = ground + 4;
      f.onGround = true;
      if (sink > tolerance) {
        hurt(f, 'gear', (sink - tolerance) * 4.5, events);
        hurt(f, 'tail', (sink - tolerance) * 1.6, events);
        events.push({ type: 'hard-landing', sink });
      }
      if (!f.landed) {
        f.landed = { x: f.x, y: f.y, sink, speed: f.speed, surface: surf.kind, time: f.time };
        events.push({ type: 'touchdown', sink, speed: f.speed });
      }
      f.vs = Math.max(0, f.vs);
      f.speed = Math.max(0, f.speed - dt * 26); // rollout braking
      f.pitch *= 0.9; f.roll *= 0.9;
    }
  } else if (f.alt > ground + 40) {
    f.landed = null; // airborne again: a go-around clears the touchdown record
  }
  return events;
}

export function headingDeg(f) {
  return ((f.hdg * 180 / Math.PI) % 360 + 360) % 360;
}
