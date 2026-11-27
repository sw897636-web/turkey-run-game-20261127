// Gobble's Great Escape — shared tuning and stage table.
// One file, one job: every number the rest of the game balances against.
// Revision pass: the kitchen list used to name 'fallingknife', a kind the
// hazard table never defined — picking it threw inside Hazard and froze the
// whole game. Falling knives are spawned separately (see world.js); the list
// below now only names kinds the table knows.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;
export const TURKEY_HOME_X = 250;
export const ESCAPE_DISTANCE = 1200; // metres to the forest gate: reach it and you are free

export const PHYSICS = {
  gravity: 2600,
  jumpVelocity: 880,
  doubleJumpVelocity: 760,
  moveSpeed: 320,
  slideTime: 0.55,
  dashTime: 0.28,
  dashBoost: 520,
  baseScroll: 250,
  maxScroll: 470,
};

export const PLAYER = {
  startHearts: 3,
  startGap: 110, // metres of daylight between the turkey and the farmer
  maxGap: 130, // the farmer never falls further behind than this
  stumbleGapLoss: 26,
  cornGapGain: 2,
  hideGapGain: 42,
  cornScore: 25,
  goldenCornScore: 100,
  distanceScorePerMetre: 2,
  stageBonus: 150,
};

// Stages the run travels through: farmyard, then the barn, then the kitchen,
// then the forest gate. Each stage changes the palette, the scenery and the
// hazards that spawn, and the scroll speed climbs as the turkey gets further.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    from: 0,
    to: 400,
    skyTop: '#f7b267',
    skyBottom: '#f4845f',
    hill: '#c97b2d',
    ground: '#8a5a2b',
    groundTop: '#b07a3e',
    spawnGap: [520, 780],
    drain: 2.5, // metres of daylight the farmer eats per second here
    hazards: ['fence', 'haybale', 'puddle', 'clothesline', 'haystack'],
  },
  {
    id: 'barn',
    name: 'THE BARN',
    from: 400,
    to: 800,
    skyTop: '#e07856',
    skyBottom: '#8c4a3c',
    hill: '#7d4a26',
    ground: '#6b4423',
    groundTop: '#96683a',
    spawnGap: [440, 660],
    drain: 3.5,
    hazards: ['fence', 'haybale', 'crate', 'clothesline', 'haystack', 'puddle'],
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    from: 800,
    to: 1200,
    skyTop: '#5d3a4a',
    skyBottom: '#c65d3b',
    hill: '#4a2c33',
    ground: '#5a3a28',
    groundTop: '#7d5238',
    spawnGap: [380, 580],
    drain: 4.5,
    hazards: ['oven', 'kniferack', 'crate', 'puddle', 'haystack'],
  },
];

export function stageFor(distance) {
  for (const stage of STAGES) {
    if (distance >= stage.from && distance < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

export function scrollSpeedFor(distance) {
  const t = Math.min(1, distance / ESCAPE_DISTANCE);
  return PHYSICS.baseScroll + (PHYSICS.maxScroll - PHYSICS.baseScroll) * t;
}

// mulberry32: a tiny seeded RNG so screenshot shots are reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
