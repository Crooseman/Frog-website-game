/**
 * levels.js
 * =========
 * Central data store for all 10 game levels.
 * Each level is a plain JavaScript object describing:
 *   - Grid row types (grass / water / home-row)
 *   - Lane configs (speed, direction, platform type)
 *   - Fly spawn positions
 *   - Fish spawn positions (with lethal flag)
 *   - Disappearing-pad lanes
 *   - Firefly positions (night levels)
 *   - Decoration density
 *   - Night-mode override
 *   - Bounds
 *
 * To add Level 11+, just push another object onto LEVELS.
 */

export const LEVELS = [

  // ─────────────────────────────────────────────────
  // LEVEL 1 – Tutorial: short, mostly pads, forgiving
  // ─────────────────────────────────────────────────
  {
    id: 1,
    season: 'spring',
    name: 'Lily Lane',
    night: false,
    bounds: { minX: -4, maxX: 4, minZ: -6, maxZ: 0 },

    // rowTypes maps every gridZ row to a tile category
    rowTypes: {
      '0': 'grass',
      '-1': 'water',
      '-2': 'water',
      '-3': 'grass',   // mid-level safety checkpoint
      '-4': 'water',
      '-5': 'water',
      '-6': 'home-row'
    },

    // laneConfig: describes moving platforms per water row
    // type: 'lily' | 'log'   speed: units/sec   direction: 1=right, -1=left
    laneConfig: {
      '-1': { speed: 0.7, direction: 1, type: 'lily', count: 3 },
      '-2': { speed: 0.6, direction: -1, type: 'lily', count: 3 },
      '-4': { speed: 0.8, direction: 1, type: 'lily', count: 3 },
      '-5': { speed: 0.7, direction: -1, type: 'lily', count: 3 },
    },

    disappearingLanes: [],   // no disappearing pads yet

    // Fly positions as {gx, gz} grid coords
    flies: [
      { gx: -2, gz: -1 },
      { gx: 2, gz: -3 },
      { gx: 0, gz: -5 },
    ],

    // Fish – decorative only (lethal: false) in level 1
    fish: [
      { gz: -2, lethal: false, speed: 0.4, direction: 1 },
    ],

    fireflies: [],

    decorations: { flowers: 0.4, rocks: 0.0, trees: 0, butterflies: 0, clouds: 0, reeds: 0 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 2 – Larger pond, pads spaced further apart
  // ─────────────────────────────────────────────────
  {
    id: 2,
    season: 'spring',
    gobies: [ { gz: -3, speed: 1.4, direction: 1, lethal: false } ],
    name: 'Wide Waters',
    night: false,
    bounds: { minX: -4, maxX: 4, minZ: -8, maxZ: 0 },

    rowTypes: {
      '0': 'grass',
      '-1': 'water',
      '-2': 'water',
      '-3': 'water',
      '-4': 'grass',
      '-5': 'water',
      '-6': 'water',
      '-7': 'water',
      '-8': 'home-row'
    },

    laneConfig: {
      '-1': { speed: 0.8, direction: 1, type: 'lily', count: 3 },
      '-2': { speed: 0.7, direction: -1, type: 'lily', count: 2 },   // fewer pads!
      '-3': { speed: 0.9, direction: 1, type: 'lily', count: 2 },
      '-5': { speed: 0.8, direction: -1, type: 'lily', count: 3 },
      '-6': { speed: 1.0, direction: 1, type: 'lily', count: 2 },
      '-7': { speed: 0.7, direction: -1, type: 'lily', count: 2 },
    },

    disappearingLanes: [],

    flies: [
      { gx: -3, gz: -2 },
      { gx: 1, gz: -4 },
      { gx: -1, gz: -6 },
      { gx: 3, gz: -8 },
    ],

    fish: [
      { gz: -3, lethal: false, speed: 0.5, direction: -1 },
      { gz: -6, lethal: false, speed: 0.5, direction: 1 },
    ],

    fireflies: [],
    decorations: { flowers: 0.35, rocks: 0.1, trees: 0, butterflies: 0, clouds: 0, reeds: 0.1 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 3 – Moving lily pads, faster speed
  // ─────────────────────────────────────────────────
  {
    id: 3,
    season: 'summer',
    name: 'Flowing Pads',
    night: false,
    bounds: { minX: -4, maxX: 4, minZ: -8, maxZ: 0 },

    rowTypes: {
      '0': 'grass',
      '-1': 'water', '-2': 'water', '-3': 'water',
      '-4': 'grass',
      '-5': 'water', '-6': 'water', '-7': 'water',
      '-8': 'home-row'
    },

    laneConfig: {
      '-1': { speed: 1.2, direction: 1, type: 'lily', count: 3 },
      '-2': { speed: 1.0, direction: -1, type: 'lily', count: 2 },
      '-3': { speed: 1.4, direction: 1, type: 'lily', count: 3 },
      '-5': { speed: 1.1, direction: -1, type: 'lily', count: 2 },
      '-6': { speed: 1.3, direction: 1, type: 'lily', count: 3 },
      '-7': { speed: 1.2, direction: -1, type: 'lily', count: 2 },
    },

    disappearingLanes: [],

    flies: [
      { gx: -2, gz: -1 }, { gx: 2, gz: -2 },
      { gx: -3, gz: -4 }, { gx: 1, gz: -6 },
      { gx: 0, gz: -8 },
    ],

    fish: [
      { gz: -1, lethal: false, speed: 0.6, direction: 1 },
      { gz: -5, lethal: false, speed: 0.7, direction: -1 },
    ],

    sharks: [
      { gx: 0, gz: -2, interval: 3.5 },
      { gx: -2, gz: -6, interval: 3.0 }
    ],

    fireflies: [],
    decorations: { flowers: 0.3, rocks: 0.1, trees: 1, butterflies: 1, clouds: 1, reeds: 0.15 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 4 – Introduce LOGS as platforms
  // ─────────────────────────────────────────────────
  {
    id: 4,
    season: 'summer',
    eels: [ { gz: -2, speed: 0.9, direction: -1, lethal: false } ],
    name: 'Log Rush',
    night: false,
    bounds: { minX: -4, maxX: 4, minZ: -8, maxZ: 0 },

    rowTypes: {
      '0': 'grass',
      '-1': 'water', '-2': 'water', '-3': 'water',
      '-4': 'grass',
      '-5': 'water', '-6': 'water', '-7': 'water',
      '-8': 'home-row'
    },

    laneConfig: {
      '-1': { speed: 1.3, direction: 1, type: 'log', count: 2 },
      '-2': { speed: 1.1, direction: -1, type: 'lily', count: 2 },
      '-3': { speed: 1.5, direction: 1, type: 'log', count: 2 },
      '-5': { speed: 1.2, direction: -1, type: 'lily', count: 2 },
      '-6': { speed: 1.4, direction: 1, type: 'log', count: 2 },
      '-7': { speed: 1.0, direction: -1, type: 'lily', count: 2 },
    },

    disappearingLanes: [],

    flies: [
      { gx: -3, gz: -2 }, { gx: 2, gz: -3 },
      { gx: -1, gz: -4 }, { gx: 3, gz: -6 },
    ],

    fish: [
      { gz: -2, lethal: false, speed: 0.5, direction: -1 },
      { gz: -6, lethal: false, speed: 0.6, direction: 1 },
    ],

    sharks: [
      { gx: 1, gz: -3, interval: 3.2 },
      { gx: -1, gz: -7, interval: 2.8 }
    ],

    fireflies: [],
    decorations: { flowers: 0.25, rocks: 0.15, trees: 2, butterflies: 1, clouds: 2, reeds: 0.2 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 5 – Fish become LETHAL
  // ─────────────────────────────────────────────────
  {
    id: 5,
    season: 'autumn',
    gobies: [ { gz: -5, speed: 1.6, direction: 1, lethal: true } ],
    name: 'Danger Reef',
    night: false,
    bounds: { minX: -4, maxX: 4, minZ: -8, maxZ: 0 },

    rowTypes: {
      '0': 'grass',
      '-1': 'water', '-2': 'water', '-3': 'water',
      '-4': 'grass',
      '-5': 'water', '-6': 'water', '-7': 'water',
      '-8': 'home-row'
    },

    laneConfig: {
      '-1': { speed: 1.3, direction: 1, type: 'lily', count: 2 },
      '-2': { speed: 1.2, direction: -1, type: 'log', count: 2 },
      '-3': { speed: 1.4, direction: 1, type: 'lily', count: 2 },
      '-5': { speed: 1.3, direction: -1, type: 'lily', count: 2 },
      '-6': { speed: 1.5, direction: 1, type: 'log', count: 2 },
      '-7': { speed: 1.2, direction: -1, type: 'lily', count: 2 },
    },

    disappearingLanes: [],

    flies: [
      { gx: -2, gz: -1 }, { gx: 3, gz: -3 },
      { gx: -4, gz: -4 }, { gx: 1, gz: -6 },
    ],

    // LETHAL fish – touching costs a life!
    fish: [
      { gz: -1, lethal: true, speed: 1.2, direction: 1 },
      { gz: -2, lethal: true, speed: 1.0, direction: -1 },
      { gz: -5, lethal: true, speed: 1.3, direction: 1 },
      { gz: -7, lethal: true, speed: 1.1, direction: -1 },
    ],

    sharks: [
      { gx: -2, gz: -2, interval: 3.0 },
      { gx: 2, gz: -6, interval: 2.6 }
    ],

    fireflies: [],
    decorations: { flowers: 0.2, rocks: 0.2, trees: 2, butterflies: 2, clouds: 2, reeds: 0.25 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 6 – Faster platforms, faster fish, longer
  // ─────────────────────────────────────────────────
  {
    id: 6,
    snakes: [ { gz: -5, speed: 1.0, direction: 1, lethal: true } ],
    season: 'autumn',
    eels: [ { gz: -3, speed: 1.2, direction: -1, lethal: true } ],
    name: 'Rapid River',
    night: false,
    bounds: { minX: -4, maxX: 4, minZ: -10, maxZ: 0 },

    rowTypes: {
      '0': 'grass',
      '-1': 'water', '-2': 'water', '-3': 'water', '-4': 'water',
      '-5': 'grass',
      '-6': 'water', '-7': 'water', '-8': 'water', '-9': 'water',
      '-10': 'home-row'
    },

    laneConfig: {
      '-1': { speed: 1.8, direction: 1, type: 'log', count: 2 },
      '-2': { speed: 1.6, direction: -1, type: 'lily', count: 2 },
      '-3': { speed: 2.0, direction: 1, type: 'log', count: 2 },
      '-4': { speed: 1.5, direction: -1, type: 'lily', count: 2 },
      '-6': { speed: 1.9, direction: 1, type: 'lily', count: 2 },
      '-7': { speed: 1.7, direction: -1, type: 'log', count: 2 },
      '-8': { speed: 2.1, direction: 1, type: 'lily', count: 2 },
      '-9': { speed: 1.8, direction: -1, type: 'log', count: 2 },
    },

    disappearingLanes: [],

    flies: [
      { gx: -3, gz: -2 }, { gx: 2, gz: -4 },
      { gx: -1, gz: -5 }, { gx: 3, gz: -7 },
      { gx: -4, gz: -9 },
    ],

    fish: [
      { gz: -1, lethal: true, speed: 1.8, direction: 1 },
      { gz: -3, lethal: true, speed: 1.6, direction: -1 },
      { gz: -6, lethal: true, speed: 2.0, direction: 1 },
      { gz: -8, lethal: true, speed: 1.7, direction: -1 },
    ],

    sharks: [
      { gx: 0, gz: -3, interval: 2.8 },
      { gx: -3, gz: -7, interval: 2.5 }
    ],

    fireflies: [],
    decorations: { flowers: 0.2, rocks: 0.2, trees: 3, butterflies: 2, clouds: 3, reeds: 0.25 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 7 – Disappearing lily pads
  // ─────────────────────────────────────────────────
  {
    id: 7,
    snakes: [ { gz: -5, speed: 1.2, direction: -1, lethal: true } ],
    season: 'autumn',
    gobies: [ { gz: -6, speed: 1.5, direction: 1, lethal: true } ],
    name: 'Vanishing Act',
    night: false,
    bounds: { minX: -4, maxX: 4, minZ: -10, maxZ: 0 },

    rowTypes: {
      '0': 'grass',
      '-1': 'water', '-2': 'water', '-3': 'water', '-4': 'water',
      '-5': 'grass',
      '-6': 'water', '-7': 'water', '-8': 'water', '-9': 'water',
      '-10': 'home-row'
    },

    laneConfig: {
      '-1': { speed: 1.2, direction: 1, type: 'lily', count: 3 },
      '-2': { speed: 1.4, direction: -1, type: 'lily', count: 2 },
      '-3': { speed: 1.3, direction: 1, type: 'log', count: 2 },
      '-4': { speed: 1.5, direction: -1, type: 'lily', count: 2 },
      '-6': { speed: 1.4, direction: 1, type: 'lily', count: 2 },
      '-7': { speed: 1.6, direction: -1, type: 'lily', count: 2 },
      '-8': { speed: 1.3, direction: 1, type: 'log', count: 2 },
      '-9': { speed: 1.5, direction: -1, type: 'lily', count: 2 },
    },

    // These lanes have disappearing pads: visible 3s, invisible 2s
    disappearingLanes: ['-2', '-4', '-7', '-9'],

    flies: [
      { gx: -3, gz: -1 }, { gx: 2, gz: -3 },
      { gx: -1, gz: -5 }, { gx: 3, gz: -7 },
      { gx: 0, gz: -9 },
    ],

    fish: [
      { gz: -1, lethal: true, speed: 1.3, direction: 1 },
      { gz: -6, lethal: true, speed: 1.5, direction: -1 },
    ],

    sharks: [
      { gx: 1, gz: -2, interval: 2.7 },
      { gx: -2, gz: -6, interval: 2.9 }
    ],

    fireflies: [],
    decorations: { flowers: 0.2, rocks: 0.25, trees: 3, butterflies: 3, clouds: 3, reeds: 0.3 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 8 – Night Mode with fireflies
  // ─────────────────────────────────────────────────
  {
    id: 8,
    snakes: [ { gz: -5, speed: 1.1, direction: 1, lethal: true } ],
    season: 'winter',
    eels: [ { gz: -4, speed: 1.1, direction: -1, lethal: true } ],
    gobies: [ { gz: -6, speed: 1.4, direction: 1, lethal: true } ],
    name: 'Midnight Marsh',
    night: true,   // Forces night lighting when loaded
    bounds: { minX: -4, maxX: 4, minZ: -10, maxZ: 0 },

    rowTypes: {
      '0': 'grass',
      '-1': 'water', '-2': 'water', '-3': 'water', '-4': 'water',
      '-5': 'grass',
      '-6': 'water', '-7': 'water', '-8': 'water', '-9': 'water',
      '-10': 'home-row'
    },

    laneConfig: {
      '-1': { speed: 1.2, direction: 1, type: 'lily', count: 2 },
      '-2': { speed: 1.0, direction: -1, type: 'log', count: 2 },
      '-3': { speed: 1.3, direction: 1, type: 'lily', count: 2 },
      '-4': { speed: 1.4, direction: -1, type: 'lily', count: 2 },
      '-6': { speed: 1.1, direction: 1, type: 'lily', count: 2 },
      '-7': { speed: 1.3, direction: -1, type: 'log', count: 2 },
      '-8': { speed: 1.2, direction: 1, type: 'lily', count: 2 },
      '-9': { speed: 1.5, direction: -1, type: 'lily', count: 2 },
    },

    disappearingLanes: ['-3', '-8'],

    flies: [
      { gx: -2, gz: -2 }, { gx: 3, gz: -4 },
      { gx: -3, gz: -5 }, { gx: 1, gz: -7 },
      { gx: 0, gz: -9 },
    ],

    fish: [
      { gz: -2, lethal: true, speed: 1.0, direction: -1 },
      { gz: -7, lethal: true, speed: 1.2, direction: 1 },
    ],

    sharks: [
      { gx: -1, gz: -3, interval: 2.5 },
      { gx: 1, gz: -7, interval: 2.7 }
    ],

    // Firefly positions (gx, gz) – they glow in the dark!
    fireflies: [
      { gx: -3, gz: -1 }, { gx: 3, gz: -2 },
      { gx: -1, gz: -4 }, { gx: 2, gz: -6 },
      { gx: -4, gz: -8 }, { gx: 0, gz: -10 },
    ],

    decorations: { flowers: 0.15, rocks: 0.3, trees: 3, butterflies: 0, clouds: 1, reeds: 0.3 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 9 – Maze-like layout, many paths, bonus flies
  // ─────────────────────────────────────────────────
  {
    id: 9,
    snakes: [ { gz: -6, speed: 1.2, direction: 1, lethal: true } ],
    season: 'winter',
    eels: [ { gz: -2, speed: 1.3, direction: 1, lethal: true } ],
    gobies: [ { gz: -7, speed: 1.6, direction: -1, lethal: true } ],
    name: 'Labyrinth Lake',
    night: false,
    bounds: { minX: -4, maxX: 4, minZ: -12, maxZ: 0 },

    rowTypes: {
      '0': 'grass',
      '-1': 'water', '-2': 'water', '-3': 'grass', '-4': 'water',
      '-5': 'water', '-6': 'grass', '-7': 'water', '-8': 'water',
      '-9': 'grass', '-10': 'water', '-11': 'water',
      '-12': 'home-row'
    },

    laneConfig: {
      '-1': { speed: 1.4, direction: 1, type: 'lily', count: 2 },
      '-2': { speed: 1.6, direction: -1, type: 'log', count: 2 },
      '-4': { speed: 1.5, direction: 1, type: 'lily', count: 2 },
      '-5': { speed: 1.7, direction: -1, type: 'lily', count: 2 },
      '-7': { speed: 1.6, direction: 1, type: 'log', count: 2 },
      '-8': { speed: 1.8, direction: -1, type: 'lily', count: 2 },
      '-10': { speed: 1.7, direction: 1, type: 'lily', count: 2 },
      '-11': { speed: 1.9, direction: -1, type: 'log', count: 2 },
    },

    disappearingLanes: ['-2', '-5', '-8', '-11'],

    flies: [
      // Visible flies
      { gx: -2, gz: -1 }, { gx: 3, gz: -3 },
      { gx: -3, gz: -6 }, { gx: 2, gz: -9 },
      // Bonus hidden flies (on mid-level grass rows – harder to notice)
      { gx: -4, gz: -3 }, { gx: 4, gz: -6 }, { gx: -4, gz: -9 },
    ],

    fish: [
      { gz: -1, lethal: true, speed: 1.5, direction: 1 },
      { gz: -4, lethal: true, speed: 1.7, direction: -1 },
      { gz: -8, lethal: true, speed: 1.8, direction: 1 },
      { gz: -11, lethal: true, speed: 1.6, direction: -1 },
    ],

    sharks: [
      { gx: 0, gz: -2, interval: 2.4 },
      { gx: -2, gz: -7, interval: 2.6 },
      { gx: 2, gz: -10, interval: 2.2 }
    ],

    fireflies: [],
    decorations: { flowers: 0.2, rocks: 0.3, trees: 4, butterflies: 3, clouds: 4, reeds: 0.35 },
  },

  // ─────────────────────────────────────────────────
  // LEVEL 10 – Final Boss: The Megalodon
  // ─────────────────────────────────────────────────
  {
    id: 10,
    season: 'winter',
    name: "The Megalodon's Lair",
    night: true,
    bounds: { minX: -4, maxX: 4, minZ: -10, maxZ: 0 },

    // Flat ground, no water
    rowTypes: {
      '0': 'grass',
      '-1': 'grass', '-2': 'grass', '-3': 'grass',
      '-4': 'grass', '-5': 'grass', '-6': 'grass',
      '-7': 'grass', '-8': 'grass', '-9': 'grass',
      '-10': 'home-row'
    },

    laneConfig: {},
    disappearingLanes: [],
    flies: [],
    fish: [],
    sharks: [],
    fireflies: [],
    isBossLevel: true,
    bossTitle: '🦈 MEGALODON',
    decorations: { flowers: 0.1, rocks: 0.5, trees: 2, butterflies: 0, clouds: 2, reeds: 0 },
  },

];

const BOSS_NAMES = [
  '🦈 MEGALODON', '🐲 ANCIENT LEVIATHAN', '🐙 KRAKEN KING', 
  '🐊 TITAN CROC', '🐉 SEA DRAGON', '🐋 ABYSSAL BEHEMOTH',
  '🦂 DEEP SEA HYDRA', '🦑 CYBER SQUID', '🦕 ISONOMY SHARK'
];

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

/**
 * Returns level config for any level number 1 to 100.
 * Levels 1..10 use handcrafted configurations.
 * Levels 11..100 are procedurally generated, with EVERY level after 10 featuring a random Boss or challenging hazards!
 */
export function getLevelConfig(levelNum) {
  if (levelNum <= LEVELS.length) {
    return LEVELS[levelNum - 1];
  }

  // Generate dynamic procedural level for levels 11 to 100
  const isBossLevel = true; // Every level after 10 is a Random Boss Level!
  const season = SEASONS[Math.floor(Math.random() * SEASONS.length)];
  const bossName = BOSS_NAMES[Math.floor(Math.random() * BOSS_NAMES.length)];
  const isNight = Math.random() > 0.4;

  const rowTypes = {
    '0': 'grass',
    '-1': 'grass', '-2': 'grass', '-3': 'grass',
    '-4': 'grass', '-5': 'grass', '-6': 'grass',
    '-7': 'grass', '-8': 'grass', '-9': 'grass',
    '-10': 'home-row'
  };

  return {
    id: levelNum,
    season: season,
    name: `Level ${levelNum}: ${bossName.split(' ')[1]} Realm`,
    night: isNight,
    bounds: { minX: -4, maxX: 4, minZ: -10, maxZ: 0 },
    rowTypes: rowTypes,
    laneConfig: {},
    disappearingLanes: [],
    flies: [
      { gx: -2, gz: -2 },
      { gx: 2, gz: -5 },
      { gx: 0, gz: -8 }
    ],
    fish: [],
    sharks: [],
    fireflies: [],
    isBossLevel: isBossLevel,
    bossTitle: bossName,
    decorations: { flowers: 0.2, rocks: 0.4, trees: 3, butterflies: 2, clouds: 3, reeds: 0.2 }
  };
}
