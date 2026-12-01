// The HUD and the screens: health and hunger bars, the day/night pill, the
// inventory chips, the control hints, and the title, game-over and victory
// panels. Same hand-drawn style as the world, no images.
import { CYCLE_SECONDS, NIGHTS_TO_WIN, VIEW_H, VIEW_W } from './config.js';
import { SCREEN_OVER, SCREEN_TITLE, SCREEN_WIN, cycleInfo, liveScore } from './world.js';

// A rounded rectangle path, shared by the bars, chips and panels.
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = '#2b2f36';
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    rr(ctx, x, y, Math.max(8, w * frac), h, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 8, y + h / 2 + 0.5);
}

export function drawHud(ctx, state) {
  const p = state.player;
  const info = cycleInfo(state);
  bar(ctx, 16, 16, 220, 20, p.hp / 100, p.hp > 30 ? '#c94f4f' : '#e8862e', '♥ Health', `${Math.ceil(p.hp)}`);
  bar(ctx, 16, 42, 220, 20, p.hunger / 100, '#d99a3d', '◐ Hunger', `${Math.ceil(p.hunger)}`);
  // Day / night pill, with the cycle's progress.
  const night = info.night;
  const label = night ? `Night ${info.nightNumber} of ${NIGHTS_TO_WIN}` : `Day ${info.nightNumber}`;
  const frac = info.t / CYCLE_SECONDS;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, VIEW_W / 2 - 130, 16, 260, 30, 15);
  ctx.fill();
  ctx.fillStyle = night ? '#8fa3d9' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2 - 104, 31, 9, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - 100, 28, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, VIEW_W / 2 - 86, 31);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, VIEW_W / 2 - 86, 40, 200, 3, 2);
  ctx.fill();
  ctx.fillStyle = night ? '#8fa3d9' : '#ffd23e';
  rr(ctx, VIEW_W / 2 - 86, 40, 200 * frac, 3, 2);
  ctx.fill();
  // Inventory chips.
  const inv = [
    ['🪵', 'wood', p.inv.wood],
    ['🪨', 'stone', p.inv.stone],
    ['🫐', 'berries', p.inv.berries],
    ['🌿', 'fibre', p.inv.fibre],
  ];
  let ix = VIEW_W - 16;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (let i = inv.length - 1; i >= 0; i -= 1) {
    const text = `${inv[i][0]} ${inv[i][1]} ${inv[i][2]}`;
    const w = ctx.measureText(text).width + 18;
    ix -= w + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, ix, 16, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(text, ix + 9, 30);
  }
  // Score and controls.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, 16, VIEW_H - 34, 470, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · Click/E gather · Space hatchet · Q eat berry · 1 campfire · 2 trap · R restart', 24, VIEW_H - 22);
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${liveScore(state)} · Gathered ${state.stats.gathered} · Wolves driven off ${state.stats.wolvesDriven}`, VIEW_W - 16, VIEW_H - 22);
  // Toasts.
  ctx.textAlign = 'center';
  let my = 62;
  for (const m of state.messages) {
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, m.t - 2.4) / 0.8);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const w = ctx.measureText(m.text).width + 20;
    rr(ctx, VIEW_W / 2 - w / 2, my, w, 22, 11);
    ctx.fill();
    ctx.fillStyle = m.color;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(m.text, VIEW_W / 2, my + 12);
    my += 28;
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(8,10,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 620;
  const h = 120 + lines.length * 30;
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2;
  ctx.fillStyle = 'rgba(16,20,28,0.95)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, VIEW_W / 2, y + 64);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '16px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 104 + i * 30));
}

export function drawOverlay(ctx, state) {
  if (state.screen === SCREEN_TITLE) {
    panel(ctx, 'EMBER HOLLOW', [
      'A wanderer, a lantern, and three nights in the hollow.',
      'Gather wood, stone, berries and fibre by day.',
      'Build a campfire before dark — the wolves fear its light.',
      'Survive all three nights to see the dawn.',
      '',
      'Click or press Enter to begin',
    ], '#ffd23e');
  } else if (state.screen === SCREEN_OVER) {
    panel(ctx, 'THE HOLLOW CLAIMS YOU', [
      state.overReason,
      `Nights survived: ${state.stats.nightsSurvived} of ${NIGHTS_TO_WIN}`,
      `Gathered: ${state.stats.gathered}  ·  Wolves driven off: ${state.stats.wolvesDriven}`,
      `Score: ${state.score}`,
      '',
      'Press R to try again',
    ], '#c94f4f');
  } else if (state.screen === SCREEN_WIN) {
    panel(ctx, 'DAWN BREAKS', [
      'Three nights survived. The hollow lets you go.',
      `Gathered: ${state.stats.gathered}  ·  Wolves driven off: ${state.stats.wolvesDriven}`,
      `Score: ${state.score}`,
      '',
      'Press R to wander again',
    ], '#ffd23e');
  }
}

