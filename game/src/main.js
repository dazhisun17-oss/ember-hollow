// Ember Hollow — bootstrap and the frame loop. The game runs on a fixed
// 1/60 s step so a screenshot seed replays the same world every time.
import { STEP, VIEW_H, VIEW_W } from './config.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';
import { draw } from './render.js';
import { Input } from './input.js';
import { unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 1;
const shot = params.get('shot');
const state = createWorld(seed);
const input = new Input(canvas);
let frozen = false;

if (shot) {
  // A screenshot scene: stage it synchronously, then hold the frame still.
  stageShot(shot, state);
  frozen = true;
}

function startGame() {
  resetWorld(state);
  state.screen = SCREEN_PLAY;
  unlockAudio();
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const t = now / 1000;
  if (!frozen) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    if (input.anyGesture) unlockAudio();
    if (state.screen === SCREEN_TITLE && (input.wasPressed('Enter') || input.mouse.clicked)) startGame();
    else if ((state.screen === SCREEN_OVER || state.screen === SCREEN_WIN) && input.wasPressed('KeyR')) startGame();
    else if (state.screen === SCREEN_PLAY) {
      while (acc >= STEP) {
        stepWorld(state, STEP, input);
        input.endStep();
        acc -= STEP;
        if (state.screen !== SCREEN_PLAY) break;
      }
    } else {
      input.endStep();
    }
  }
  draw(ctx, state, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
