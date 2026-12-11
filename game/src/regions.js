// The nine regions of the pass, west gate to summit shrine, and the three quests a seed can set.
export const COLS = 3, ROWS = 3, RW = 18, RH = 10;
export const W = COLS * RW, H = ROWS * RH; // 54 x 30 tiles

export const REGIONS = [
  { n: 1, name: 'Pine Gate',      floor: '.', deco: ',', solid: 'T', tint: '#7fae6a' },
  { n: 2, name: 'Goat Hollow',    floor: '.', deco: ':', solid: '^', tint: '#b8a06a' },
  { n: 3, name: 'Frozen Tarn',    floor: '.', deco: '*', solid: 'T', tint: '#8fc7d9' },
  { n: 4, name: 'Ember Steps',    floor: '.', deco: ':', solid: '^', tint: '#d98a5a' },
  { n: 5, name: 'Wind Saddle',    floor: '.', deco: '"', solid: 'T', tint: '#a8c686' },
  { n: 6, name: 'Raven Crags',    floor: '.', deco: ':', solid: '^', tint: '#9a8fb8' },
  { n: 7, name: 'White Silence',  floor: '.', deco: '*', solid: '^', tint: '#cfe8f2' },
  { n: 8, name: 'Icefall Teeth',  floor: '.', deco: '%', solid: '^', tint: '#a5d8e8' },
  { n: 9, name: 'Summit Shrine',  floor: '.', deco: '*', solid: '^', tint: '#f2d38a' },
];
export const regionAt = (x, y) =>
  REGIONS[Math.min(ROWS - 1, Math.floor(y / RH)) * COLS + Math.min(COLS - 1, Math.floor(x / RW))];

export const QUESTS = {
  relic: {
    title: 'RECOVER THE RELIC',
    goal: 'Take the Sun Relic (&) from the Summit Shrine, then return west to the Pine Gate exit (<).',
    clue: 'True clue: "The relic sleeps in region 9, the Summit Shrine. Ice bars region 8 - wear iron spikes. Ember vents guard region 9 - wear the ember cloak."',
    done: 'Relic in hand. Now the hard part: walk it home.',
  },
  curse: {
    title: 'BREAK THE CURSE',
    goal: 'Touch the 3 curse runes (?) in regions 3, 6 and 9, then return west to the Pine Gate exit (<).',
    clue: 'True clue: "Three runes hold the curse: Frozen Tarn (3), Raven Crags (6), Summit Shrine (9). Spikes for the ice of 8, ember cloak for the vents of 9."',
    done: 'The curse breaks with a sound like distant ice. Run home.',
  },
  beast: {
    title: 'DRIVE OUT THE BEAST',
    goal: 'Slay the pass-beast (B) at the Summit Shrine, then return west to the Pine Gate exit (<).',
    clue: 'True clue: "The beast dens in region 9, the Summit Shrine. Cross region 8 on iron spikes and its ember vents in the ember cloak - or not at all."',
    done: 'The beast is dead and the pass exhales. Now get home alive.',
  },
};

export const GEAR = {
  spikes: { glyph: 'I', name: 'Iron spikes', use: 'cross ice % (region 8)', region: 2 },
  cloak:  { glyph: 'C', name: 'Ember cloak', use: 'cross ember vents v (region 9)', region: 4 },
  rope:   { glyph: 'R', name: 'Climbing rope', use: 'cross chasms = (shortcuts)', region: 6 },
};

export const MONSTERS = {
  w: { name: 'snow wolf', hp: 7,  atk: 2, speed: 1, note: 'fast; lunge hurts, guard blunts it' },
  b: { name: 'pass bandit', hp: 10, atk: 2, speed: 1, note: 'steals a potion if it hits you unguarded' },
  g: { name: 'crag goat', hp: 8,  atk: 3, speed: 1, note: 'charges in straight lines; sidestep it' },
  W: { name: 'wind wraith', hp: 9,  atk: 3, speed: 1, note: 'half of light strikes pass through it' },
  B: { name: 'THE PASS-BEAST', hp: 26, atk: 4, speed: 1, note: 'heavy hits and thrown stones tell' },
};
