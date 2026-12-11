// Turn rules: movement, the tactical encounter choices, monster turns, quest and outcome.
import { dist } from './rng.js';
import { regionAt, GEAR } from './regions.js';
import { tileAt, monsterAt, itemAt, blockedReason, changeThePass, SOLID } from './world.js';

const say = (s, msg) => { s.log.push(msg); if (s.log.length > 30) s.log.shift(); };
export const adjacentMonsters = (s) =>
  s.monsters.filter((m) => m.hp > 0 && dist(m, s.player) === 1);

/** The ordinary-encounter choice, spelled out for the player (and the screenshot). */
export function encounterOptions(s) {
  const foe = adjacentMonsters(s)[0];
  if (!foe) return null;
  return {
    foe,
    lines: [
      `[1] Strike - steady 3-5 dmg, +1 stamina`,
      `[2] Heavy blow - 6-9 dmg + knockback, costs 2 stamina (${s.player.stamina} left)`,
      `[3] Guard & riposte - halve its hit, strike back, +2 stamina`,
      `[4] Throw stone - 4 dmg, no reply (${s.player.stones} stones)  [Q] draught (${s.player.potions})`,
      `or step away: brush " hides you, meltwater ~ slows it, gates + choke it`,
    ],
  };
}

function hurtMonster(s, m, dmg, how) {
  if (m.glyph === 'W' && how === 'strike' && s.rng.chance(0.5)) {
    say(s, `Your strike passes through the wind wraith! Heavy blows and stones tell.`);
    return;
  }
  m.hp -= dmg;
  say(s, `You ${how} the ${m.name} for ${dmg}. (${Math.max(0, m.hp)}/${m.maxHp} HP)`);
  if (m.hp <= 0) {
    s.kills++;
    say(s, `The ${m.name} falls. +1 draught from its pack.`);
    s.player.potions++;
    if (m.boss) completeObjective(s);
  }
}

function completeObjective(s) {
  if (s.objectiveDone) return;
  s.objectiveDone = true;
  say(s, s.quest.done);
  changeThePass(s);
}

function pickup(s) {
  const it = itemAt(s, s.player.x, s.player.y);
  if (!it) return;
  if (it.kind === 'gear') {
    s.gear[it.id] = true;
    say(s, `GEAR: ${it.name} (${it.glyph}) - now you can ${GEAR[it.id].use}.`);
    s.items = s.items.filter((i) => i !== it);
  } else if (it.kind === 'potion') { s.player.potions++; say(s, 'Picked up a healing draught (!). Press Q to drink.'); s.items = s.items.filter((i) => i !== it); }
  else if (it.kind === 'stones') { s.player.stones += 3; say(s, 'Picked up throwing stones (o): +3.'); s.items = s.items.filter((i) => i !== it); }
  else if (it.kind === 'gold') { s.player.gold += s.rng.int(5, 15); say(s, `Old pass-gold ($). Purse: ${s.player.gold}.`); s.items = s.items.filter((i) => i !== it); }
  else if (it.kind === 'rune') {
    it.touched = true; s.runesTouched++;
    say(s, `Curse rune touched (${s.runesTouched}/3) in ${regionAt(it.x, it.y).name}.`);
    if (s.runesTouched >= 3) completeObjective(s);
  } else if (it.kind === 'relic') {
    it.taken = true; say(s, 'You lift the Sun Relic (&). It is warm as a held coal.');
    completeObjective(s);
  }
}

function monsterTurn(s) {
  for (const m of s.monsters) {
    if (m.hp <= 0 || s.phase === 'dead' || s.phase === 'won') continue;
    const d = dist(m, s.player);
    if (d <= 7) m.awake = true;
    if (!m.awake) continue;
    if (m.stunned > 0) { m.stunned--; continue; }
    if (d === 1) {
      let dmg = Math.max(1, m.atk + s.rng.int(-1, 1));
      const here = tileAt(s, s.player.x, s.player.y);
      if (here === '"' && s.rng.chance(0.45)) { say(s, `The ${m.name} lunges into brush and misses you.`); continue; }
      if (s.guarded) dmg = Math.max(0, Math.floor(dmg / 2));
      s.player.hp -= dmg;
      say(s, `The ${m.name} hits you for ${dmg}. (${Math.max(0, s.player.hp)}/${s.player.maxHp} HP)`);
      if (m.glyph === 'b' && !s.guarded && s.player.potions > 0 && s.rng.chance(0.5)) {
        s.player.potions--; say(s, 'The bandit snatches a draught from your belt!');
      }
      if (s.player.hp <= 0) { s.phase = 'dead'; say(s, `You die in ${regionAt(s.player.x, s.player.y).name}. The mountain keeps you.`); }
      continue;
    }
    if (tileAt(s, m.x, m.y) === '~' && s.turn % 2 === 0) continue; // meltwater slows them
    // Greedy step toward the player, preferring the axis with more ground to cover.
    const steps = [[Math.sign(s.player.x - m.x), 0], [0, Math.sign(s.player.y - m.y)],
                   [0, Math.sign(s.player.y - m.y)], [Math.sign(s.player.x - m.x), 0]];
    for (const [dx, dy] of steps) {
      if (!dx && !dy) continue;
      const x = m.x + dx, y = m.y + dy, t = tileAt(s, x, y);
      if (SOLID.has(t) || t === '%' || t === 'v' || t === '=') continue;
      if (monsterAt(s, x, y) || (x === s.player.x && y === s.player.y)) continue;
      m.x = x; m.y = y; break;
    }
  }
  s.guarded = false;
}

function endTurn(s) {
  s.turn++;
  monsterTurn(s);
  if (s.phase === 'return' && s.player.x === s.start.x - 1 && s.player.y === s.start.y) {
    s.phase = 'won';
    say(s, 'You cross the Pine Gate alive. The quest is done and the pass lets you go.');
  }
}

/** One player action. Returns true when a turn was spent. */
export function act(s, action) {
  if (s.phase === 'won' || s.phase === 'dead') return false;
  const p = s.player;
  if (action.type === 'move') {
    const x = p.x + action.dx, y = p.y + action.dy;
    const foe = monsterAt(s, x, y);
    if (foe) { // bump = strike
      p.stamina = Math.min(p.maxStamina, p.stamina + 1);
      hurtMonster(s, foe, s.rng.int(3, 5), 'strike');
      endTurn(s); return true;
    }
    const why = blockedReason(s, x, y);
    if (why) { say(s, why); return false; }
    // No slipping diagonally past a hazard band or through a rock corner.
    if (action.dx && action.dy &&
        (blockedReason(s, p.x + action.dx, p.y) || blockedReason(s, p.x, p.y + action.dy))) {
      say(s, 'No squeezing diagonally past that - find the proper crossing.');
      return false;
    }
    p.x = x; p.y = y;
    const here = tileAt(s, x, y);
    if (here === '<' && !s.objectiveDone) say(s, 'The way home. Not yet - the quest is unfinished.');
    pickup(s);
    endTurn(s); return true;
  }
  const foe = adjacentMonsters(s)[0];
  if (action.type === 'strike' && foe) {
    p.stamina = Math.min(p.maxStamina, p.stamina + 1);
    hurtMonster(s, foe, s.rng.int(3, 5), 'strike'); endTurn(s); return true;
  }
  if (action.type === 'heavy' && foe) {
    if (p.stamina < 2) { say(s, 'Too winded for a heavy blow - strike or guard to recover stamina.'); return false; }
    p.stamina -= 2;
    hurtMonster(s, foe, s.rng.int(6, 9), 'heavy-blow');
    if (foe.hp > 0) { // knockback, if the tile behind it is open
      const bx = foe.x + Math.sign(foe.x - p.x), by = foe.y + Math.sign(foe.y - p.y);
      if (!SOLID.has(tileAt(s, bx, by)) && !monsterAt(s, bx, by)) { foe.x = bx; foe.y = by; foe.stunned = 1; say(s, `Knocked back and stunned - a free turn to reposition.`); }
    }
    endTurn(s); return true;
  }
  if (action.type === 'guard') {
    s.guarded = true;
    p.stamina = Math.min(p.maxStamina, p.stamina + 2);
    if (foe) hurtMonster(s, foe, s.rng.int(2, 3), 'riposte');
    else say(s, 'You guard and catch your breath. +2 stamina.');
    endTurn(s); return true;
  }
  if (action.type === 'throw') {
    const target = foe || s.monsters.filter((m) => m.hp > 0 && dist(m, p) <= 4)
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (!target) { say(s, 'No monster within stone range (4).'); return false; }
    if (p.stones <= 0) { say(s, 'No stones left - look for (o) piles.'); return false; }
    p.stones--;
    hurtMonster(s, target, 4, 'stone');
    endTurn(s); return true;
  }
  if (action.type === 'quaff') {
    if (p.potions <= 0) { say(s, 'No draughts left.'); return false; }
    if (p.hp >= p.maxHp) { say(s, 'Already at full health.'); return false; }
    p.potions--; p.hp = Math.min(p.maxHp, p.hp + 9);
    say(s, `You drink a draught. HP ${p.hp}/${p.maxHp}.`);
    endTurn(s); return true;
  }
  if (action.type === 'wait') {
    p.stamina = Math.min(p.maxStamina, p.stamina + 1);
    say(s, 'You wait, listening to the wind.');
    endTurn(s); return true;
  }
  return false;
}

export function outcome(s) {
  if (s.phase === 'won') return `QUEST COMPLETE - ${s.quest.title}`;
  if (s.phase === 'dead') return `YOU DIED - ${s.quest.title} failed`;
  return null;
}
