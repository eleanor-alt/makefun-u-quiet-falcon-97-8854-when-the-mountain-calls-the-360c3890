// Canvas rendering: the ASCII pass on the left, quest/gear panel on the right,
// encounter choice and log along the bottom. Everything the brief requires is on screen.
import { W, H, RW, RH, REGIONS, GEAR, regionAt } from './regions.js';
import { tileAt, monsterAt, itemAt } from './world.js';
import { encounterOptions, outcome } from './rules.js';

export const VIEW_W = 1280, VIEW_H = 800;
const MX = 14, MY = 66, TW = 15, TH = 19;
const SX = MX + W * TW + 16, SW = VIEW_W - SX - 14;

const COLORS = {
  '#': '#5b6472', T: '#3f7d44', '^': '#8a7f72', '.': '#4a5568', ',': '#5d7a4e',
  ':': '#7a6f57', '*': '#cfe8f2', '~': '#3d7ea6', '"': '#6a9a52', '%': '#9fd8ef',
  v: '#ff7a3c', '=': '#c9a86a', '+': '#e8c872', '<': '#7dff9a', '@': '#ffffff',
  w: '#ff9d9d', b: '#ffb36b', g: '#d8c8ff', W: '#9df2ff', B: '#ff4d6d',
  I: '#6bf2ff', C: '#ffb36b', R: '#c8ff6b', '!': '#ff6bd5', o: '#d8d8d8',
  $: '#ffd94d', '?': '#c89dff', '&': '#ffe95a',
};

function wrap(ctx, text, x, y, width, lineH) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + word).width > width && line) { ctx.fillText(line, x, y); y += lineH; line = ''; }
    line += word + ' ';
  }
  if (line.trim()) { ctx.fillText(line, x, y); y += lineH; }
  return y;
}
function panel(ctx, x, y, w, h, title, accent = '#e8c872') {
  ctx.fillStyle = '#161b26'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = accent; ctx.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(title, x + 10, y + 21);
}

export function draw(ctx, s) {
  ctx.fillStyle = '#0d1017'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textBaseline = 'alphabetic';
  // Title bar
  ctx.fillStyle = '#f2d38a'; ctx.font = 'bold 27px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 16, 36);
  ctx.fillStyle = '#9fb4c8'; ctx.font = '15px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('an original ASCII roguelike - nine regions, one quest, gear-gated danger', 16, 56);
  const phase = s.phase === 'return' ? 'RETURN: THE PASS HAS CHANGED'
    : s.phase === 'won' ? 'QUEST COMPLETE' : s.phase === 'dead' ? 'YOU DIED' : 'OUTWARD JOURNEY';
  ctx.fillStyle = s.phase === 'return' ? '#ff9d6b' : '#7dff9a';
  ctx.font = 'bold 17px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(phase, VIEW_W - 14 - ctx.measureText(phase).width, 36);

  // Map frame + region name plates
  ctx.fillStyle = '#11161f'; ctx.fillRect(MX - 4, MY - 4, W * TW + 8, H * TH + 8);
  ctx.strokeStyle = '#39445a'; ctx.lineWidth = 2; ctx.strokeRect(MX - 4, MY - 4, W * TW + 8, H * TH + 8);
  ctx.font = 'bold 16px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let glyph = tileAt(s, x, y);
    const item = itemAt(s, x, y);
    const mon = monsterAt(s, x, y);
    if (item) glyph = item.glyph;
    if (mon) glyph = mon.glyph;
    const isPlayer = s.player.x === x && s.player.y === y;
    if (isPlayer) {
      ctx.fillStyle = '#f2d38a';
      ctx.fillRect(MX + x * TW - 1, MY + y * TH - 15, TW + 2, TH);
      glyph = '@';
    }
    ctx.fillStyle = isPlayer ? '#14100a' : (COLORS[glyph] || '#c8d4e4');
    ctx.fillText(glyph, MX + x * TW + TW / 2, MY + y * TH + 3);
  }
  ctx.textAlign = 'left';
  ctx.font = 'bold 11px ui-monospace, Menlo, Consolas, monospace';
  for (const [i, r] of REGIONS.entries()) {
    const x = MX + (i % 3) * RW * TW + 5, y = MY + Math.floor(i / 3) * RH * TH + 14;
    const label = `${r.n} ${r.name.toUpperCase()}`;
    ctx.fillStyle = 'rgba(10,13,20,0.78)';
    ctx.fillRect(x - 3, y - 11, ctx.measureText(label).width + 6, 15);
    ctx.fillStyle = r.tint; ctx.fillText(label, x, y);
  }

  // Sidebar: seed / region / quest / clue / gear / vitals
  const region = regionAt(s.player.x, s.player.y);
  let y = MY;
  panel(ctx, SX, y, SW, 118, `SEED ${s.seed}   REGION ${region.n} OF 9`);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(region.name, SX + 10, y + 46);
  ctx.fillStyle = '#c8d4e4'; ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`Turn ${s.turn}   Kills ${s.kills}   Gold ${s.player.gold}`, SX + 10, y + 68);
  ctx.fillText(`HP ${Math.max(0, s.player.hp)}/${s.player.maxHp}   Stamina ${s.player.stamina}/${s.player.maxStamina}`, SX + 10, y + 88);
  ctx.fillStyle = '#3a2b33'; ctx.fillRect(SX + 10, y + 96, SW - 20, 10);
  ctx.fillStyle = s.player.hp > 8 ? '#7dff9a' : '#ff4d6d';
  ctx.fillRect(SX + 10, y + 96, (SW - 20) * Math.max(0, s.player.hp) / s.player.maxHp, 10);
  y += 128;
  panel(ctx, SX, y, SW, 168, `QUEST: ${s.quest.title}`);
  ctx.fillStyle = '#e8eef7'; ctx.font = '14.5px ui-monospace, Menlo, Consolas, monospace';
  let ty = wrap(ctx, s.quest.goal, SX + 10, y + 44, SW - 20, 19);
  ctx.fillStyle = '#c89dff';
  wrap(ctx, s.quest.clue, SX + 10, ty + 4, SW - 20, 19);
  y += 178;
  panel(ctx, SX, y, SW, 148, 'GEAR GATES THE DANGER');
  ctx.font = '14.5px ui-monospace, Menlo, Consolas, monospace';
  let gy = y + 46;
  for (const [id, g] of Object.entries(GEAR)) {
    ctx.fillStyle = s.gear[id] ? '#7dff9a' : '#ff9d9d';
    ctx.fillText(`${s.gear[id] ? '[x]' : '[ ]'} ${g.glyph} ${g.name}`, SX + 10, gy);
    ctx.fillStyle = '#9fb4c8';
    ctx.fillText(`     ${g.use}`, SX + 10, gy + 17);
    gy += 40;
  }
  y += 158;
  panel(ctx, SX, y, SW, 102, 'KEYS');
  ctx.fillStyle = '#c8d4e4'; ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
  const keys = ['Arrows / WASD / HJKL move (bump = strike)', '1 strike  2 heavy  3 guard  4 throw stone',
    'Q drink draught   . wait   R retry seed', 'N new seed   click a neighbouring tile'];
  keys.forEach((k, i) => ctx.fillText(k, SX + 10, y + 42 + i * 17));

  // Bottom: encounter choice (the tactical heart) or legend, plus the log
  const by = MY + H * TH + 16, bh = VIEW_H - by - 26;
  const enc = encounterOptions(s);
  if (enc && s.phase !== 'won' && s.phase !== 'dead') {
    panel(ctx, MX - 4, by, W * TW + 8, bh, `ENCOUNTER: ${enc.foe.name.toUpperCase()} (${enc.foe.hp}/${enc.foe.maxHp} HP) - ${enc.foe.note}`, '#ff9d6b');
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15.5px ui-monospace, Menlo, Consolas, monospace';
    enc.lines.forEach((line, i) => ctx.fillText(line, MX + 8, by + 42 + i * 18));
  } else {
    panel(ctx, MX - 4, by, W * TW + 8, bh, s.phase === 'return' ? 'RETURN JOURNEY - storm, rockfalls and ice; reach < at Pine Gate' : 'LEGEND');
    ctx.fillStyle = '#c8d4e4'; ctx.font = '15px ui-monospace, Menlo, Consolas, monospace';
    const legend = ['@ you   < way home   + gate   # rock   T pine   ^ crag   ~ meltwater (slows monsters)',
      '" brush (hides you)  % ice  v ember  = chasm  ! draught  o stones  $ gold',
      'w wolf  b bandit  g goat  W wraith  B beast   I spikes  C cloak  R rope  ? rune  & relic'];
    legend.forEach((line, i) => ctx.fillText(line, MX + 8, by + 48 + i * 23));
  }
  panel(ctx, SX, by, SW, bh, 'LOG');
  ctx.fillStyle = '#dfe9f5'; ctx.font = '13.5px ui-monospace, Menlo, Consolas, monospace';
  let ly = by + 42;
  for (const msg of s.log.slice(-3)) ly = wrap(ctx, msg, SX + 10, ly, SW - 20, 17) + 2;

  // Credits, visible in every screenshot
  ctx.fillStyle = '#7d8ea3'; ctx.font = '12.5px ui-monospace, Menlo, Consolas, monospace';
  const credit = 'Art: original ASCII glyphs drawn in code - no external art pack used.';
  ctx.fillText(credit, VIEW_W - 14 - ctx.measureText(credit).width, VIEW_H - 4);

  const out = outcome(s);
  if (out) {
    const ow = 620, oh = 250, ox = (VIEW_W - ow) / 2, oy = 240;
    ctx.fillStyle = 'rgba(8,10,15,0.92)'; ctx.fillRect(ox, oy, ow, oh);
    ctx.strokeStyle = s.phase === 'won' ? '#7dff9a' : '#ff4d6d'; ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, ow, oh);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'won' ? '#7dff9a' : '#ff4d6d';
    ctx.font = 'bold 34px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(s.phase === 'won' ? 'QUEST COMPLETE' : 'YOU DIED', VIEW_W / 2, oy + 58);
    ctx.fillStyle = '#ffffff'; ctx.font = '17px ui-monospace, Menlo, Consolas, monospace';
    const lines = [
      `${s.quest.title} - seed ${s.seed}`,
      `Outcome: ${s.phase === 'won' ? 'returned home alive through the changed pass' : `died in ${region.name} (region ${region.n} of 9)`}`,
      `Turns ${s.turn}   Kills ${s.kills}   Gold ${s.player.gold}   HP ${Math.max(0, s.player.hp)}/${s.player.maxHp}`,
      `Gear carried: ${Object.entries(GEAR).filter(([id]) => s.gear[id]).map(([, g]) => g.name).join(', ') || 'none'}`,
      'Press R to retry this seed, N for a new mountain.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, oy + 100 + i * 29));
    ctx.textAlign = 'left';
  }
}
