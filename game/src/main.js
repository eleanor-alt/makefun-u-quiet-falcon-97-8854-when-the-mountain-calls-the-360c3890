// Entry point: seed from the URL, keyboard/mouse turns, canvas sized to the window.
import { newGame } from './world.js';
import { act } from './rules.js';
import { draw, VIEW_W, VIEW_H } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W; canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
let seed = params.get('seed') || 'falcon-97';
let state = newGame(seed);
if (params.get('shot')) state = stageShot(params.get('shot'), state);

function paint() {
  draw(ctx, state);
  status.textContent = state.log[state.log.length - 1] || '';
}
function restart(newSeed) {
  seed = newSeed;
  state = newGame(seed);
  history.replaceState(null, '', `?seed=${encodeURIComponent(seed)}`);
  paint();
}

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};
addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === 'r') { restart(seed); return; }
  if (key === 'n' && !MOVES[key]) { restart(`pass-${Math.floor(Math.random() * 90000 + 10000)}`); return; }
  if (e.key === 'N') { restart(`pass-${Math.floor(Math.random() * 90000 + 10000)}`); return; }
  let action = null;
  if (MOVES[key] && !(key === 'n')) action = { type: 'move', dx: MOVES[key][0], dy: MOVES[key][1] };
  else if (key === '1') action = { type: 'strike' };
  else if (key === '2') action = { type: 'heavy' };
  else if (key === '3' || key === 'g') action = { type: 'guard' };
  else if (key === '4' || key === 't') action = { type: 'throw' };
  else if (key === 'q') action = { type: 'quaff' };
  else if (key === '.' || key === ' ') action = { type: 'wait' };
  if (action) { e.preventDefault(); act(state, action); paint(); }
});

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * VIEW_W / rect.width;
  const py = (e.clientY - rect.top) * VIEW_H / rect.height;
  const tx = Math.floor((px - 14) / 15), ty = Math.floor((py - 66 + 15) / 19);
  const dx = Math.sign(tx - state.player.x), dy = Math.sign(ty - state.player.y);
  if ((dx || dy) && Math.abs(tx - state.player.x) <= 1 && Math.abs(ty - state.player.y) <= 1) {
    act(state, { type: 'move', dx, dy }); paint();
  }
});

paint();
