// EMBERLINE content tables: every counted thing in the title lives here as real data.
// 9 sorties x 3 objectives, 3 aircraft, 6 refit slots x 3 tiers = 18 refits, 24 feats,
// 4 ash fronts, 8 thermals, 6 damage parts, 2 fuel tanks.

export const LOC = {
  home:      { x: -2600, y: -2350, name: 'Ember Steps Field' },
  teras:     { x: -2600, y: -2200, name: 'Teras Awal' },
  kawah:     { x: -600,  y: -900,  name: 'Kawah Biru' },
  sela:      { x: 1400,  y: -1600, name: 'Sela Ridge' },
  observatory:{ x: 2600, y: 350,   name: 'Veyra Observatory' },
  lighthouse:{ x: 400,   y: 1550,  name: 'Obsidian Light' },
  bara:      { x: -2200, y: 1600,  name: 'Bara Hollow' },
  caldera:   { x: 2400,  y: 2600,  name: 'The Grand Caldera' },
  clinic:    { x: -1150, y: 350,   name: 'Ashfall Clinic' },
  depot:     { x: 900,   y: 500,   name: 'Sulphur Depot' },
};

export const ISLANDS = [
  { x: -2600, y: -2200, r: 1550, h: 430, crater: 430, lake: 250, name: 'Teras Awal' },
  { x: -600,  y: -900,  r: 1350, h: 540, crater: 380, lake: 330, name: 'Kawah Biru' },
  { x: 1400,  y: -1600, r: 1150, h: 400, crater: 300, lake: 235, name: 'Sela Ridge' },
  { x: 2600,  y: 200,   r: 1450, h: 660, crater: 460, lake: 410, name: 'Veyra Peak' },
  { x: 400,   y: 1400,  r: 1550, h: 580, crater: 420, lake: 360, name: 'Obsidian Isle' },
  { x: -2200, y: 1600,  r: 1250, h: 500, crater: 350, lake: 300, name: 'Bara Hollow' },
  { x: 2400,  y: 2600,  r: 1100, h: 740, crater: 480, lake: 470, name: 'Grand Caldera' },
];

// Lava rivers run from each crater rim down to the sea; thermals sit above them.
export const LAVA_RIVERS = [
  [[-2250, -1950], [-1850, -1750], [-1500, -1400], [-1250, -1050]],
  [[-350, -650], [50, -450], [420, -250], [760, -60]],
  [[1650, -1400], [1980, -1150], [2280, -880]],
  [[2320, 520], [2050, 850], [1780, 1180], [1560, 1500]],
  [[700, 1150], [1050, 900], [1380, 680]],
  [[-1950, 1350], [-1600, 1100], [-1280, 880]],
  [[2150, 2350], [1820, 2050], [1520, 1780]],
  [[-2850, -1850], [-3150, -1500], [-3400, -1150]],
];

export const THERMALS = LAVA_RIVERS.map((river, i) => {
  const p = river[1];
  return { x: p[0], y: p[1], r: 260, lift: 9 + (i % 3) * 2.5, top: 1500 + (i % 4) * 160, name: 'Thermal ' + 'ABCDEFGH'[i] };
});

export const RUNWAYS = [
  { x: -2600, y: -2350, hdg: 0.5, len: 620, name: 'Ember Steps Field' },
  { x: 1400,  y: -1850, hdg: 1.1, len: 480, name: 'Sela Ridge Strip' },
  { x: 2600,  y: -60,   hdg: 2.6, len: 520, name: 'Veyra Shoulder Strip' },
  { x: 400,   y: 1080,  hdg: 0.2, len: 560, name: 'Obsidian Flats' },
  { x: 2400,  y: 2180,  hdg: 3.4, len: 440, name: 'Caldera Rim Strip' },
];

export const LANDMARKS = [
  { kind: 'observatory', ...LOC.observatory },
  { kind: 'lighthouse', ...LOC.lighthouse },
  { kind: 'clinic', ...LOC.clinic },
  { kind: 'depot', ...LOC.depot },
  { kind: 'tower', x: -600, y: -520, name: 'Kawah Relay' },
  { kind: 'tower', x: -2200, y: 1950, name: 'Bara Relay' },
];

export const AIRCRAFT = [
  { id: 'sparrow', name: 'Cinder Sparrow', role: 'Balanced courier', price: 0,
    speed: 132, climb: 11, tank: 120, armor: 1.0, cargo: 2, turn: 1.0, stall: 52,
    paint: '#e8ddc4', accent: '#ff7a2f', desc: 'The guild standard. Honest climb, honest tanks, forgives a rough rim landing.' },
  { id: 'heron', name: 'Basalt Heron', role: 'Heavy cargo hauler', price: 900,
    speed: 112, climb: 8.5, tank: 190, armor: 1.45, cargo: 5, turn: 0.82, stall: 58,
    paint: '#9fb4a8', accent: '#2fd4c4', desc: 'Slow, stubborn, carries the whole clinic in one trip. Ash barely scratches her.' },
  { id: 'dart', name: 'Glasswing Dart', role: 'Fast ash-runner', price: 1600,
    speed: 168, climb: 15, tank: 92, armor: 0.72, cargo: 1, turn: 1.28, stall: 64,
    paint: '#c9d4f2', accent: '#ffd23f', desc: 'Built to outrun an ash front, not to argue with one. Drinks fuel, loves thermals.' },
];

export const REFIT_SLOTS = [
  { id: 'engine', name: 'Engine', icon: 'ENG', tiers: [
    { name: 'Ember-tuned pistons', cost: 180, desc: '+8% climb' },
    { name: 'Twin-scroll supercharger', cost: 420, desc: '+16% climb, +4 kt' },
    { name: 'Caldera-forged radial', cost: 850, desc: '+26% climb, +9 kt' } ] },
  { id: 'wing', name: 'Wing', icon: 'WNG', tiers: [
    { name: 'Terrace slats', cost: 160, desc: 'Stall -4 kt' },
    { name: 'Thermal-camber wing', cost: 400, desc: 'Stall -7 kt, thermal lift +25%' },
    { name: 'Glasswing laminar set', cost: 800, desc: 'Stall -10 kt, thermal lift +50%' } ] },
  { id: 'tanks', name: 'Fuel Tanks', icon: 'TNK', tiers: [
    { name: 'Saddle tanks', cost: 150, desc: '+25 L total' },
    { name: 'Rim-runner bladders', cost: 380, desc: '+55 L total' },
    { name: 'Grand Caldera reserve', cost: 760, desc: '+95 L, faster transfer' } ] },
  { id: 'armor', name: 'Ash Plating', icon: 'ARM', tiers: [
    { name: 'Ceramic leading edges', cost: 170, desc: 'Ash damage -30%' },
    { name: 'Basalt scale coat', cost: 430, desc: 'Ash damage -55%' },
    { name: 'Obsidian shell', cost: 880, desc: 'Ash damage -75%' } ] },
  { id: 'radio', name: 'Radio & Nav', icon: 'NAV', tiers: [
    { name: 'Relay crystal set', cost: 140, desc: 'Gate arrow + range readout' },
    { name: 'Ash-front scope', cost: 360, desc: 'Ash fronts drawn on minimap' },
    { name: 'Guild beacon array', cost: 720, desc: 'Live wind + thermal markers' } ] },
  { id: 'gear', name: 'Landing Gear', icon: 'GER', tiers: [
    { name: 'Terrace skids', cost: 130, desc: 'Landing tolerance +30%' },
    { name: 'Crater-rim oleos', cost: 340, desc: 'Landing tolerance +65%' },
    { name: 'Featherfall gear', cost: 680, desc: 'Landing tolerance +110%' } ] },
];

export const DAMAGE_PARTS = [
  { id: 'engine', name: 'Engine' }, { id: 'wingL', name: 'Wing L' },
  { id: 'wingR', name: 'Wing R' }, { id: 'tail', name: 'Tail' },
  { id: 'gear', name: 'Gear' }, { id: 'radio', name: 'Radio' },
];

// Objective types: ring | land | drop | glide | beacon | escape
const O = (type, label, x, y, alt, extra = {}) => ({ type, label, x, y, alt, ...extra });

export const SORTIES = [
  { name: 'First Light Post', route: 'Ember Steps → Kawah Biru', reward: 220, ash: 0,
    brief: 'Dawn mail over the terraces. Thread the obsidian gates, then set her down on Sela Ridge.',
    objectives: [
      O('ring', 'Gate 1 — Terrace Arch', -1900, -1900, 780),
      O('ring', 'Gate 2 — Kawah Approach', -1050, -1250, 900),
      O('land', 'Land — Sela Ridge Strip', 1400, -1850, 0, { runway: 1 }) ] },
  { name: 'Sulphur for the Depot', route: 'Kawah Biru → Sulphur Depot', reward: 300, ash: 0,
    brief: 'Crates of sulphur cakes for the depot crew. Drop low and slow, then ride a thermal home.',
    objectives: [
      O('ring', 'Gate 1 — Lava River Bend', 50, -450, 850),
      O('drop', 'Cargo drop — Sulphur Depot', 900, 500, 650),
      O('glide', 'Thermal glide — reach Obsidian Flats', 400, 1080, 800, { glideTime: 12 }) ] },
  { name: 'The Observatory Lens', route: 'Sela Ridge → Veyra Observatory', reward: 380, ash: 1,
    brief: 'A ground lens too fragile to jolt. An ash front is sliding off Veyra Peak — push or divert.',
    objectives: [
      O('ring', 'Gate 1 — Sela Saddle', 1950, -950, 1050),
      O('drop', 'Precision drop — Veyra Observatory', 2600, 350, 1100),
      O('land', 'Land — Veyra Shoulder Strip', 2600, -60, 0, { runway: 2 }) ] },
  { name: 'Ash-Run Courier', route: 'Veyra → Obsidian Light', reward: 460, ash: 2,
    brief: 'The signature run: nine gates through the caldera steps with two ash fronts closing the road.',
    objectives: [
      O('ring', 'Gate 6 of 9 — Thermal B crossing', 420, -250, 1150, { gateOf: '6/9' }),
      O('ring', 'Gate 7 of 9 — Depot Chimneys', 1050, 900, 1000, { gateOf: '7/9' }),
      O('beacon', 'Beacon chase — Obsidian Light', 400, 1550, 950) ] },
  { name: 'Night Medevac', route: 'Ashfall Clinic → Ember Steps', reward: 520, ash: 1, night: true,
    brief: 'A fever case at the clinic, beacon-lit all the way home. Smooth hands — the patient feels every bump.',
    objectives: [
      O('beacon', 'Beacon 1 — Ashfall Clinic', -1150, 350, 800),
      O('ring', 'Gate — Bara Hollow Mouth', -1950, 1350, 950),
      O('land', 'Land — Ember Steps Field', -2600, -2350, 0, { runway: 0 }) ] },
  { name: 'Bara Hollow Survey', route: 'Bara Hollow → Kawah Biru', reward: 560, ash: 2,
    brief: 'Survey plates for the guild mapmakers. Low passes, exact gates, no wasted fuel.',
    objectives: [
      O('ring', 'Gate 1 — Bara Relay', -2200, 1950, 900),
      O('glide', 'Thermal glide — Kawah Relay', -600, -520, 900, { glideTime: 16 }),
      O('drop', 'Plate drop — Kawah Biru shore', -600, -900, 750) ] },
  { name: 'Front Runner', route: 'Obsidian Isle → Grand Caldera', reward: 680, ash: 3,
    brief: 'Three fronts stack over the northern road. Outrun the wall or thread the gap it leaves.',
    objectives: [
      O('escape', 'Escape — clear the ash wall', 1500, 1900, 1250, { time: 150 }),
      O('ring', 'Gate — Caldera Rim Arch', 2150, 2350, 1350),
      O('land', 'Land — Caldera Rim Strip', 2400, 2180, 0, { runway: 4 }) ] },
  { name: 'The Long Glide', route: 'Grand Caldera → Ember Steps', reward: 760, ash: 2,
    brief: 'Half tanks by guild rule. Chain four thermals across the steps or walk home through the ash.',
    objectives: [
      O('glide', 'Thermal chain — Thermal G', 1820, 2050, 1300, { glideTime: 14 }),
      O('glide', 'Thermal chain — Thermal D', 2050, 850, 1100, { glideTime: 14 }),
      O('land', 'Land — Ember Steps Field', -2600, -2350, 0, { runway: 0 }) ] },
  { name: 'Emberline', route: 'The full Caldera Steps', reward: 1000, ash: 4, night: true,
    brief: 'The whole road in one flight, four fronts moving. The guild only asks once. Bring her home.',
    objectives: [
      O('ring', 'Gate — Grand Caldera Arch', 2400, 2600, 1450),
      O('escape', 'Escape — the closing wall', 400, 1400, 1100, { time: 180 }),
      O('land', 'Land — Ember Steps Field', -2600, -2350, 0, { runway: 0 }) ] },
];

export const FEATS = [
  ['first-gate', 'First Gate', 'Thread your first obsidian gate'],
  ['gate-9', 'Nine Gates', 'Clear 9 gates in one career'],
  ['gate-27', 'Every Gate on the Road', 'Clear 27 gates'],
  ['thermal-ride', 'Thermal Rider', 'Gain 300 ft in one thermal'],
  ['thermal-chain', 'Chain of Fire', 'Ride 3 thermals in one sortie'],
  ['glide-master', 'Silent Courier', 'Complete a glide objective'],
  ['s-landing', 'Feather on Basalt', 'Earn an S landing grade'],
  ['three-s', 'Three Feathers', 'Earn 3 S landing grades'],
  ['ash-push', 'Push Through', 'Cross an ash front and finish'],
  ['ash-divert', 'The Long Way Round', 'Finish a sortie without entering ash'],
  ['fuel-miser', 'Fuel Miser', 'Finish with 40% fuel remaining'],
  ['dry-tank', 'On Fumes', 'Finish with under 8% fuel'],
  ['balanced', 'Balanced Tanks', 'Land with tanks within 5 L'],
  ['night-owl', 'Night Owl', 'Complete a night sortie'],
  ['medevac', 'Gentle Hands', 'Finish Night Medevac with no damage'],
  ['cargo-ace', 'Cargo Ace', 'Drop within 60 m of the mark'],
  ['beacon-runner', 'Beacon Runner', 'Chase down 5 beacons'],
  ['heron-owner', 'Heavy Hauler', 'Own the Basalt Heron'],
  ['dart-owner', 'Ash-Runner', 'Own the Glasswing Dart'],
  ['full-refit', 'Guild Certified', 'Fit a tier-3 refit'],
  ['all-slots', 'Every Slot Filled', 'Fit a refit in all 6 slots'],
  ['star-9', 'Nine Stars', 'Earn 9 sortie stars'],
  ['star-27', 'Emberline Legend', 'Earn all 27 sortie stars'],
  ['untouched', 'Untouched', 'Finish any sortie with zero damage'],
].map(([id, name, desc]) => ({ id, name, desc }));

export const RANKS = ['Ash Runner', 'Gate Threader', 'Thermal Rider', 'Rim Courier',
  'Front Runner', 'Guild Courier', 'Caldera Master', 'Emberline Legend'];

export const ASH_FRONTS_SEED = [
  { x: 1750, y: -300, angle: 0.9, speed: 7, len: 2600 },
  { x: -300, y: 900, angle: 2.2, speed: 6, len: 2400 },
  { x: 1200, y: 2300, angle: 1.4, speed: 8, len: 2800 },
  { x: -1700, y: -300, angle: 2.8, speed: 5.5, len: 2200 },
];
