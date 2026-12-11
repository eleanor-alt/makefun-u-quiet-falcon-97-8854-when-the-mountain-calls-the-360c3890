// Screenshot scenes (?shot=cover|gates|return|end): each stages the real game state
// the way play reaches it - gear carried, a foe adjacent, the pass changed, the outcome.
import { act } from './rules.js';
import { changeThePass, monsterAt } from './world.js';

function place(s, x, y) { s.player.x = x; s.player.y = y; }
function takeGear(s, ids) {
  for (const id of ids) s.gear[id] = true;
  s.items = s.items.filter((i) => !(i.kind === 'gear' && ids.includes(i.id)));
}
function clearAround(s, x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
    if (s.grid[y + dy][x + dx] !== '<') s.grid[y + dy][x + dx] = '.';
}

export function stageShot(name, s) {
  if (name === 'gates') {
    // At the icefall: spikes worn, ember cloak still missing - gear gating on screen.
    takeGear(s, ['spikes']);
    place(s, 18, 24); clearAround(s, 18, 24);
    for (let yy = 20; yy < 29; yy++) s.grid[yy][19] = '%';
    s.grid[24][18] = '.';
    s.player.hp = 19; s.turn = 84; s.kills = 3; s.player.gold = 27;
    s.log = ['GEAR: Iron spikes (I) worn - ice % can be crossed.',
      'Ember vents beyond: no EMBER CLOAK (C), no region 9.',
      'The clue was true. Gear opens this pass.'];
    return s;
  }
  if (name === 'return') {
    takeGear(s, ['spikes', 'cloak', 'rope']);
    s.monsters = s.monsters.filter((m) => !m.boss);
    s.objectiveDone = true;
    place(s, 44, 24); clearAround(s, 44, 24);
    changeThePass(s);
    s.player.hp = 14; s.turn = 231; s.kills = 9; s.player.gold = 58; s.player.potions = 1;
    s.log = [s.quest.done,
      'THE PASS HAS CHANGED: rockfalls (#), black ice (%).',
      'Backtrack west to the Pine Gate exit (<).'];
    return s;
  }
  if (name === 'end') {
    takeGear(s, ['spikes', 'cloak']);
    s.monsters = s.monsters.filter((m) => !m.boss);
    s.objectiveDone = true;
    place(s, 20, 14); clearAround(s, 20, 14);
    changeThePass(s);
    place(s, s.start.x - 1, s.start.y);
    s.player.hp = 11; s.turn = 318; s.kills = 12; s.player.gold = 74;
    s.phase = 'won';
    s.log = ['You cross the Pine Gate alive.', 'The quest is done and the pass lets you go.'];
    return s;
  }
  // cover: an ordinary encounter mid-pass, with the real choice on screen.
  takeGear(s, ['spikes']);
  place(s, 26, 14); clearAround(s, 26, 14);
  s.grid[14][25] = '"'; s.grid[15][26] = '~';
  let wolf = s.monsters.find((m) => m.glyph === 'w') || s.monsters[0];
  wolf.x = 27; wolf.y = 14; wolf.hp = 5; wolf.awake = true;
  const bandit = s.monsters.find((m) => m.glyph === 'b');
  if (bandit && !monsterAt(s, 24, 12)) { bandit.x = 24; bandit.y = 12; bandit.awake = true; }
  s.player.hp = 18; s.player.stamina = 4; s.player.stones = 5; s.turn = 57; s.kills = 2; s.player.gold = 19;
  act(s, { type: 'wait' }); // one real turn: the wolf lunges, the choice is live
  s.log.push('A snow wolf blocks the Wind Saddle. Strike, heavy, guard, throw - or use the brush.');
  return s;
}
