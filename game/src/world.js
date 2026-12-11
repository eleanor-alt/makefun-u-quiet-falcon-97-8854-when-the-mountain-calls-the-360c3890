// Seeded generation of the nine-region pass: terrain, gates, gear, hazards, monsters, quest.
import { makeRng, key } from './rng.js';
import { W, H, RW, RH, REGIONS, QUESTS, GEAR, MONSTERS, regionAt } from './regions.js';

export const SOLID = new Set(['#', 'T', '^']);
export const HAZARD = { '%': 'spikes', v: 'cloak', '=': 'rope' };

export function newGame(seedText) {
  const seed = String(seedText || 'falcon-97');
  const rng = makeRng(seed);
  const questKind = rng.pick(['relic', 'curse', 'beast']);
  const grid = [];
  for (let y = 0; y < H; y++) {
    grid.push([]);
    for (let x = 0; x < W; x++) {
      const r = regionAt(x, y);
      let t = rng.chance(0.30) ? r.deco : r.floor;
      if (rng.chance(0.10)) t = r.solid;
      if (rng.chance(0.035)) t = '~';            // meltwater: slows monsters, not you
      if (rng.chance(0.05)) t = '"';             // brush: hides you, enemies miss more
      grid[y].push(t);
    }
  }
  // Region borders are rock walls, opened by two gates on every shared edge.
  for (let x = RW - 1; x < W; x += RW) for (let y = 0; y < H; y++) grid[y][x] = '#';
  for (let y = RH - 1; y < H; y += RH) for (let x = 0; x < W; x++) grid[y][x] = '#';
  for (let x = 0; x < W; x++) { grid[0][x] = '#'; grid[H - 1][x] = '#'; }
  for (let y = 0; y < H; y++) { grid[y][0] = '#'; grid[y][W - 1] = '#'; }
  const gate = (x, y) => { grid[y][x] = '+'; };
  for (const bx of [RW - 1, 2 * RW - 1]) for (const row of [0, 1, 2]) {
    // No gate between regions 8 and 9: each is entered only through its gear band,
    // never sideways from the other's outer strip.
    if (bx === 2 * RW - 1 && row === 2) continue;
    gate(bx, row * RH + rng.int(2, 4)); gate(bx, row * RH + rng.int(5, 7));
  }
  for (const by of [RH - 1, 2 * RH - 1]) for (const col of [0, 1, 2]) {
    gate(col * RW + rng.int(3, 7), by); gate(col * RW + rng.int(10, 15), by);
  }
  // Carve a guaranteed winding path through all nine region centres (snake order),
  // so every seed is solvable; hazards below are the only true gates.
  const centres = REGIONS.map((r, i) => ({
    x: (i % 3) * RW + 8, y: Math.floor(i / 3) * RH + 4,
  }));
  const snake = [0, 1, 2, 5, 4, 3, 6, 7, 8].map((i) => centres[i]);
  // Never carve through a region border: gates (+) are the only crossings, so the
  // ice and ember bands inside regions 8 and 9 cannot be walked around.
  const carved = new Set();
  const carve = (x, y) => {
    if (x % RW === RW - 1 || y % RH === RH - 1) return;
    carved.add(key(x, y));
    if (grid[y][x] !== '+') grid[y][x] = '.';
  };
  let cur = { x: 2, y: 4 };
  for (const target of [...snake, { x: W - 4, y: H - 5 }]) {
    while (cur.x !== target.x) { carve(cur.x, cur.y); cur.x += Math.sign(target.x - cur.x); }
    while (cur.y !== target.y) { carve(cur.x, cur.y); cur.y += Math.sign(target.y - cur.y); }
    carve(cur.x, cur.y);
  }
  const start = { x: 2, y: 4 };
  const shrine = { x: W - 4, y: H - 5 };
  grid[start.y][start.x - 1] = '<';              // the way home
  // Gear-gated hazards: an ice band inside region 8, ember vents inside region 9,
  // and chasm shortcuts (rope) scattered as optional faster lines.
  // L-shaped bands just inside each gated region, covering west and north entries alike.
  for (let y = 2 * RH + 1; y < H - 1; y++) grid[y][RW + 1] = '%';                    // region 8 west
  for (let x = RW + 1; x < 2 * RW - 1; x++) grid[2 * RH + 1][x] = '%';              // region 8 north
  for (let y = 2 * RH + 1; y < H - 1; y++) grid[y][2 * RW + 1] = 'v';               // region 9 west
  for (let x = 2 * RW + 1; x < W - 1; x++) grid[2 * RH + 1][x] = 'v';               // region 9 north
  for (let i = 0; i < 26; i++) {
    const x = rng.int(2, W - 3), y = rng.int(2, H - 3);
    if (!SOLID.has(grid[y][x]) && grid[y][x] !== '+' && !HAZARD[grid[y][x]] && !carved.has(key(x, y))) grid[y][x] = '=';
  }
  // Keep every gate's approaches open (never the hazard bands beyond them),
  // so no seed seals a region shut behind rock or chasm.
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (grid[y][x] !== '+') continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const t = grid[y + dy][x + dx];
      if (t !== '#' && !HAZARD[t]) grid[y + dy][x + dx] = '.';
    }
  }
  // Keep start, shrine and their neighbours clear.
  for (const p of [start, shrine]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
    if (grid[p.y + dy][p.x + dx] !== '<') grid[p.y + dy][p.x + dx] = '.';

  const taken = new Set([key(start.x, start.y), key(shrine.x, shrine.y)]);
  const freeInRegion = (n) => {
    const col = (n - 1) % 3, row = Math.floor((n - 1) / 3);
    for (let tries = 0; tries < 300; tries++) {
      const x = col * RW + rng.int(1, RW - 3), y = row * RH + rng.int(1, RH - 3);
      const t = grid[y][x];
      if (!SOLID.has(t) && !HAZARD[t] && t !== '+' && t !== '<' && !taken.has(key(x, y))) {
        taken.add(key(x, y)); return { x, y };
      }
    }
    return { x: col * RW + 8, y: row * RH + 4 };
  };

  const items = [];
  for (const [id, g] of Object.entries(GEAR))
    items.push({ kind: 'gear', id, glyph: g.glyph, name: g.name, ...freeInRegion(g.region) });
  for (let i = 0; i < 7; i++) items.push({ kind: 'potion', glyph: '!', name: 'healing draught', ...freeInRegion(rng.int(1, 9)) });
  for (let i = 0; i < 8; i++) items.push({ kind: 'stones', glyph: 'o', name: 'throwing stones (+3)', ...freeInRegion(rng.int(1, 9)) });
  for (let i = 0; i < 6; i++) items.push({ kind: 'gold', glyph: '$', name: 'old pass-gold', ...freeInRegion(rng.int(1, 9)) });

  const runes = questKind === 'curse'
    ? [3, 6].map((n) => ({ kind: 'rune', glyph: '?', name: 'curse rune', ...freeInRegion(n) }))
      .concat([{ kind: 'rune', glyph: '?', name: 'curse rune', x: shrine.x, y: shrine.y }])
    : [];
  const relic = questKind === 'relic'
    ? { kind: 'relic', glyph: '&', name: 'the Sun Relic', x: shrine.x, y: shrine.y } : null;

  const monsters = [];
  const kinds = ['w', 'b', 'g', 'W'];
  for (let region = 2; region <= 9; region++) {
    const count = region === 9 ? 2 : 1 + (region > 5 ? 1 : 0) + (rng.chance(0.4) ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const glyph = kinds[Math.min(3, Math.floor((region - 2) / 2) + (rng.chance(0.3) ? 1 : 0))];
      const p = freeInRegion(region);
      monsters.push({ glyph, ...MONSTERS[glyph], maxHp: MONSTERS[glyph].hp, x: p.x, y: p.y, awake: false, stunned: 0 });
    }
  }
  if (questKind === 'beast')
    monsters.push({ glyph: 'B', ...MONSTERS.B, maxHp: MONSTERS.B.hp, x: shrine.x, y: shrine.y, awake: false, stunned: 0, boss: true });

  return {
    seed, rng, questKind, quest: QUESTS[questKind], grid, start, shrine, items, runes, relic, monsters,
    player: { x: start.x, y: start.y, hp: 24, maxHp: 24, stamina: 6, maxStamina: 6, potions: 2, stones: 3, gold: 0 },
    gear: { spikes: false, cloak: false, rope: false },
    phase: 'out', // out -> return -> won | dead
    turn: 0, kills: 0, runesTouched: 0, objectiveDone: false, guarded: false, feint: false,
    log: [`Seed ${seed}. ${QUESTS[questKind].title}.`, 'Find gear before the ice and ember gates.'],
    seen: new Set(),
  };
}

export const tileAt = (s, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : s.grid[y][x]);
export const monsterAt = (s, x, y) => s.monsters.find((m) => m.hp > 0 && m.x === x && m.y === y);
export const itemAt = (s, x, y) =>
  s.items.find((i) => i.x === x && i.y === y) ||
  s.runes.find((i) => i.x === x && i.y === y && !i.touched) ||
  (s.relic && !s.relic.taken && s.relic.x === x && s.relic.y === y ? s.relic : null);

/** Can the player stand on (x,y)? Returns a reason string when gear or rock says no. */
export function blockedReason(s, x, y) {
  const t = tileAt(s, x, y);
  if (SOLID.has(t)) return t === '#' ? 'Solid mountain rock.' : 'Too steep and tangled to enter.';
  const need = HAZARD[t];
  if (need && !s.gear[need]) {
    if (t === '%') return 'Black ice! You need IRON SPIKES (I) - search Goat Hollow, region 2.';
    if (t === 'v') return 'Ember vents! You need the EMBER CLOAK (C) - search Ember Steps, region 4.';
    return 'A chasm (=). You need the CLIMBING ROPE (R) - search Raven Crags, region 6.';
  }
  return null;
}

/** The pass changes on the way back: storm, rockfalls, frozen rivers, fresh wolves. */
export function changeThePass(s) {
  const rng = s.rng;
  let falls = 0, iced = 0;
  for (let i = 0; i < 900 && (falls < 34 || iced < 60); i++) {
    const x = rng.int(1, W - 2), y = rng.int(1, H - 2), t = s.grid[y][x];
    if (Math.abs(x - s.player.x) + Math.abs(y - s.player.y) < 4) continue;
    if (t === '~') { s.grid[y][x] = '%'; iced++; }
    else if ((t === '.' || t === ',') && falls < 34 && rng.chance(0.5)) { s.grid[y][x] = '#'; falls++; }
    else if (t === '.' && iced < 60) { s.grid[y][x] = '%'; iced++; }
  }
  // Guarantee a way home still exists: re-carve the snake if rockfalls sealed it.
  if (!reachable(s, s.player, { x: s.start.x - 1, y: s.start.y })) {
    let cur = { ...s.player };
    const target = { x: s.start.x, y: s.start.y };
    while (cur.x !== target.x) { if (s.grid[cur.y][cur.x] === '#') s.grid[cur.y][cur.x] = ':'; cur.x += Math.sign(target.x - cur.x); }
    while (cur.y !== target.y) { if (s.grid[cur.y][cur.x] === '#') s.grid[cur.y][cur.x] = ':'; cur.y += Math.sign(target.y - cur.y); }
  }
  for (const region of [3, 5, 7]) {
    const col = (region - 1) % 3, row = Math.floor((region - 1) / 3);
    const x = col * RW + 8, y = row * RH + 4;
    if (!monsterAt(s, x, y))
      s.monsters.push({ glyph: 'w', ...MONSTERS.w, maxHp: MONSTERS.w.hp, x, y, awake: true, stunned: 0, storm: true });
  }
  s.phase = 'return';
  s.log.push('THE PASS HAS CHANGED: storm, rockfalls (#), black ice (%). Get home to <.');
}

function reachable(s, from, to) {
  const seen = new Set([key(from.x, from.y)]);
  const queue = [from];
  while (queue.length) {
    const p = queue.pop();
    if (p.x === to.x && p.y === to.y) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x + dx, y = p.y + dy;
      if (seen.has(key(x, y)) || blockedReason(s, x, y)) continue;
      seen.add(key(x, y)); queue.push({ x, y });
    }
  }
  return false;
}
