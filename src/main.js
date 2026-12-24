import './style.css';
import { LoveLetterEngine } from './engine.js';

// Exact 22.8s seamless loop faithfully choreographed after the reel
const DURATION = 22.8;

// Exact facial feature waypoints calibrated directly to her uploaded portrait (0..1 coords)
const WAYPOINTS = {
  center: { x: 0.50, y: 0.50 },
  leftEye: { x: 0.36, y: 0.33 },
  rightEye: { x: 0.59, y: 0.33 },
  lips: { x: 0.47, y: 0.57 },
  ring: { x: 0.53, y: 0.58 },
  jhumka: { x: 0.24, y: 0.51 },
  hair: { x: 0.31, y: 0.20 },
};

// Romantic spotlight tints cycling gently across visits (rose → coral → golden → orchid)
const SPOT_COLORS = {
  rose: [1.0, 0.46, 0.64],
  peach: [1.0, 0.62, 0.48],
  gold: [1.0, 0.80, 0.48],
  orchid: [0.92, 0.56, 0.88],
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpVec3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function easeOutExpo(t) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeInExpo(t) {
  return t === 0 ? 0 : Math.pow(2, 10 * t - 10);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// Compute full camera, spotlight, caption, HUD & code-line state at time `t` (0..DURATION)
function evaluateTimeline(t, hero) {
  const hx = hero.x;
  const hy = hero.y;

  let camX = 0.5;
  let camY = 0.5;
  let zoom = 1.0;
  let spotX = WAYPOINTS.leftEye.x;
  let spotY = WAYPOINTS.leftEye.y;
  let spotActive = 0.0;
  let spotRadius = 0.24;
  let spotColor = SPOT_COLORS.rose;
  let spotShine = 0.0;
  let reveal = 1.0;

  let modeLabel = 'ZOOM OUT • gathering';
  let statusStage = 'zoom out';
  let caption = 'every word, a different language…';
  let captionVisible = true;
  let activeLine = 2;
  let revealedUpTo = 2;
  let tlIndex = 0;

  if (t < 5.2) {
    // 0.0 -> 5.2s: Dramatic macro zoom-out from 40.4× single glowing phrase → full portrait
    const p = t / 5.2;
    const e = easeOutExpo(p);
    zoom = lerp(40.4, 1.0, e);
    camX = lerp(hx, 0.5, e);
    camY = lerp(hy, 0.5, e);
    reveal = smoothstep(0.08, 0.55, p);

    modeLabel = 'ZOOM OUT • gathering';
    statusStage = 'zoom out';
    caption = 'every word, a different language…';
    captionVisible = t < 4.9;
    activeLine = t < 1.2 ? 0 : t < 2.6 ? 1 : 2;
    revealedUpTo = activeLine;
    tlIndex = p < 0.72 ? 0 : 1;
  } else if (t < 7.8) {
    // 5.2 -> 7.8s: Crisp B&W full typographic portrait reveal
    const p = (t - 5.2) / 2.6;
    zoom = 1.0 + Math.sin(p * Math.PI) * 0.04;
    camX = 0.5;
    camY = 0.5;
    reveal = 1.0;

    modeLabel = 'B&W • portrait';
    statusStage = 'portrait';
    caption = '…till the letter became you.';
    captionVisible = true;
    activeLine = 3;
    revealedUpTo = 3;
    tlIndex = 1;
  } else if (t < 10.4) {
    // 7.8 -> 10.4s: Cursor visits EYES behind glasses
    const p = (t - 7.8) / 2.6;
    const enter = easeInOutCubic(Math.min(1, p * 1.6));
    const eyePan = easeInOutCubic(smoothstep(0.45, 0.95, p));

    zoom = lerp(1.0, 1.85, enter);
    spotX = lerp(WAYPOINTS.leftEye.x, WAYPOINTS.rightEye.x, eyePan);
    spotY = lerp(WAYPOINTS.leftEye.y, WAYPOINTS.rightEye.y, eyePan);
    camX = lerp(0.5, lerp(WAYPOINTS.leftEye.x, 0.48, eyePan), enter * 0.75);
    camY = lerp(0.5, 0.39, enter * 0.75);

    spotActive = smoothstep(0.0, 0.25, p);
    spotColor = lerpVec3(SPOT_COLORS.rose, SPOT_COLORS.peach, eyePan);
    spotShine = 0.28 + 0.28 * Math.sin(p * Math.PI);
    spotRadius = 0.24;

    modeLabel = 'CURSOR • colour + shine';
    statusStage = 'cursor • eye';
    caption = '';
    captionVisible = false;
    activeLine = 4;
    revealedUpTo = 4;
    tlIndex = 2;
  } else if (t < 12.8) {
    // 10.4 -> 12.8s: Cursor sweeps softly down to LIPS
    const p = (t - 10.4) / 2.4;
    const e = easeInOutCubic(p);

    zoom = lerp(1.85, 2.02, Math.sin(p * Math.PI));
    spotX = lerp(WAYPOINTS.rightEye.x, WAYPOINTS.lips.x, e);
    spotY = lerp(WAYPOINTS.rightEye.y, WAYPOINTS.lips.y, e);
    camX = lerp(0.48, WAYPOINTS.lips.x, e * 0.65);
    camY = lerp(0.39, 0.52, e * 0.65);

    spotActive = 1.0;
    spotColor = lerpVec3(SPOT_COLORS.peach, SPOT_COLORS.rose, e);
    spotShine = 0.30 + 0.25 * Math.sin(p * Math.PI);
    spotRadius = 0.24;

    modeLabel = 'CURSOR • colour + shine';
    statusStage = 'cursor • lips';
    caption = '';
    captionVisible = false;
    activeLine = 5;
    revealedUpTo = 5;
    tlIndex = 3;
  } else if (t < 15.6) {
    // 12.8 -> 15.6s: Cursor glides onto her silver LIP RING → radiant golden-white shine burst!
    const p = (t - 12.8) / 2.8;
    const toRing = easeInOutCubic(Math.min(1, p * 2.0));
    const peekJhumka = smoothstep(0.62, 0.98, p);

    zoom = lerp(1.88, 2.15, Math.sin(Math.min(1, p * 1.15) * Math.PI));
    spotX = lerp(lerp(WAYPOINTS.lips.x, WAYPOINTS.ring.x, toRing), WAYPOINTS.jhumka.x, peekJhumka * 0.65);
    spotY = lerp(lerp(WAYPOINTS.lips.y, WAYPOINTS.ring.y, toRing), WAYPOINTS.jhumka.y, peekJhumka * 0.65);
    camX = lerp(0.47, spotX * 0.45 + 0.5 * 0.55, 0.6);
    camY = lerp(0.52, spotY * 0.45 + 0.5 * 0.55, 0.6);

    spotActive = 1.0;
    spotColor = lerpVec3(SPOT_COLORS.rose, SPOT_COLORS.gold, Math.sin(p * Math.PI));
    // Radiant golden-white glint right on the lip ring without blowing out words
    spotShine = 0.35 + 0.58 * Math.pow(Math.sin(Math.min(1, p * 1.25) * Math.PI), 2);
    spotRadius = 0.26;

    modeLabel = 'CURSOR • colour + shine';
    statusStage = 'cursor • ring';
    caption = 'every glow is “I love you” in another language.';
    captionVisible = p > 0.22;
    activeLine = 5;
    revealedUpTo = 5;
    tlIndex = 4;
  } else if (t < 17.8) {
    // 15.6 -> 17.8s: Cursor drifts smoothly up across her glossy dark HAIR and widens out
    const p = (t - 15.6) / 2.2;
    const e = easeInOutCubic(p);

    zoom = lerp(2.15, 1.0, e);
    spotX = lerp(WAYPOINTS.jhumka.x * 0.65 + WAYPOINTS.ring.x * 0.35, WAYPOINTS.hair.x, Math.min(1, p * 1.3));
    spotY = lerp(WAYPOINTS.jhumka.y * 0.65 + WAYPOINTS.ring.y * 0.35, WAYPOINTS.hair.y, Math.min(1, p * 1.3));
    camX = lerp(spotX, 0.5, e);
    camY = lerp(spotY, 0.5, e);

    spotActive = 1.0 - smoothstep(0.62, 1.0, p);
    spotColor = lerpVec3(SPOT_COLORS.gold, SPOT_COLORS.orchid, e);
    spotShine = 0.28 * (1.0 - e);
    spotRadius = 0.26;

    modeLabel = 'CURSOR • colour + shine';
    statusStage = 'cursor • hair';
    caption = 'every glow is “I love you” in another language.';
    captionVisible = p < 0.72;
    activeLine = 5;
    revealedUpTo = 5;
    tlIndex = 5;
  } else if (t < 20.1) {
    // 17.8 -> 20.1s: Serene full portrait outro message
    zoom = 1.0;
    camX = 0.5;
    camY = 0.5;
    spotActive = 0.0;

    modeLabel = 'B&W • portrait';
    statusStage = 'portrait';
    caption = '';
    captionVisible = false;
    activeLine = 6;
    revealedUpTo = 6;
    tlIndex = 5;
  } else {
    // 20.1 -> 22.8s: Smooth exponential zoom-in back to 40.4× "I love you" loop seam
    const p = (t - 20.1) / (DURATION - 20.1);
    const e = easeInExpo(p);

    zoom = lerp(1.0, 40.4, e);
    camX = lerp(0.5, hx, e);
    camY = lerp(0.5, hy, e);
    reveal = 1.0 - smoothstep(0.45, 0.92, p);

    modeLabel = 'ZOOM IN • loop';
    statusStage = 'zoom in';
    caption = '';
    captionVisible = false;
    activeLine = 6;
    revealedUpTo = 6;
    tlIndex = 6;
  }

  return {
    camX,
    camY,
    zoom,
    spotX,
    spotY,
    spotActive,
    spotRadius,
    spotColor,
    spotShine,
    reveal,
    modeLabel,
    statusStage,
    caption,
    captionVisible,
    activeLine,
    revealedUpTo,
    tlIndex,
  };
}

// ────────────────── Bootstrap App ──────────────────
const appShell = document.getElementById('appShell');
const stageFrame = document.getElementById('stageFrame');
const glCanvas = document.getElementById('glCanvas');
const macroCanvas = document.getElementById('macroCanvas');
const loader = document.getElementById('loader');

const hudStats = document.getElementById('hudStats');
const hudTime = document.getElementById('hudTime');
const hudMode = document.getElementById('hudMode');
const hudZoom = document.getElementById('hudZoom');
const stageCaption = document.getElementById('stageCaption');

const langTooltip = document.getElementById('langTooltip');
const tooltipLang = document.getElementById('tooltipLang');
const tooltipText = document.getElementById('tooltipText');

const timelineWrap = document.getElementById('timelineWrap');
const timelineFill = document.getElementById('timelineFill');
const tlLabels = Array.from(document.querySelectorAll('.tl-label'));

const btnPlayPause = document.getElementById('btnPlayPause');
const iconPause = document.getElementById('iconPause');
const iconPlay = document.getElementById('iconPlay');
const btnReplay = document.getElementById('btnReplay');
const btnFullscreen = document.getElementById('btnFullscreen');
const iconExpand = document.getElementById('iconExpand');
const iconShrink = document.getElementById('iconShrink');

let engine;
try {
  engine = new LoveLetterEngine(glCanvas, macroCanvas);
} catch (err) {
  loader.innerHTML = `<div class="loader-label">WebGL2 unavailable in this browser</div>`;
  throw err;
}

// State
let playing = true;
let timelineTime = 0;
let lastNow = performance.now();
let lastCaption = '';

// Interactive user cursor/zoom override
let userPointer = {
  active: false,
  lastMove: -9999,
  sx: 0,
  sy: 0,
  wx: 0.5,
  wy: 0.5,
  zoomOverride: null,
  panX: 0.5,
  panY: 0.5,
};

let smoothState = {
  camX: 0.5,
  camY: 0.5,
  zoom: 40.4,
  spotX: 0.5,
  spotY: 0.5,
  spotActive: 0,
};

function updatePlayIcon() {
  iconPause.style.display = playing ? 'block' : 'none';
  iconPlay.style.display = playing ? 'none' : 'block';
}

btnPlayPause.addEventListener('click', (e) => {
  e.stopPropagation();
  playing = !playing;
  updatePlayIcon();
});

btnReplay.addEventListener('click', (e) => {
  e.stopPropagation();
  timelineTime = 0;
  userPointer.active = false;
  userPointer.zoomOverride = null;
  playing = true;
  updatePlayIcon();
});

btnFullscreen.addEventListener('click', (e) => {
  e.stopPropagation();
  const isFull = appShell.classList.toggle('fullscreen');
  iconExpand.style.display = isFull ? 'none' : 'block';
  iconShrink.style.display = isFull ? 'block' : 'none';
  requestAnimationFrame(() => engine.resize());
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    playing = !playing;
    updatePlayIcon();
  } else if (e.code === 'KeyR') {
    timelineTime = 0;
    userPointer.zoomOverride = null;
    playing = true;
    updatePlayIcon();
  } else if (e.code === 'KeyF') {
    btnFullscreen.click();
  }
});

// Timeline scrubbing & marker jump
tlLabels.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const frac = parseFloat(btn.dataset.jump || '0');
    timelineTime = frac * DURATION;
    userPointer.active = false;
    userPointer.zoomOverride = null;
    playing = true;
    updatePlayIcon();
  });
});

timelineWrap.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.tl-label')) return;
  const rect = timelineWrap.getBoundingClientRect();
  const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  timelineTime = frac * DURATION;
  userPointer.active = false;
  userPointer.zoomOverride = null;
});

// Interactive mouse / touch spotlight exploration
function handlePointer(clientX, clientY) {
  const rect = stageFrame.getBoundingClientRect();
  userPointer.sx = clientX - rect.left;
  userPointer.sy = clientY - rect.top;
  userPointer.active = true;
  userPointer.lastMove = performance.now();
  stageFrame.classList.add('cursor-visible');
}

stageFrame.addEventListener('pointermove', (e) => {
  if (e.target.closest('.stage-controls') || e.target.closest('.timeline-wrap')) return;
  handlePointer(e.clientX, e.clientY);
});

stageFrame.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.stage-controls') || e.target.closest('.timeline-wrap')) return;
  handlePointer(e.clientX, e.clientY);
});

stageFrame.addEventListener('pointerleave', () => {
  userPointer.active = false;
  stageFrame.classList.remove('cursor-visible');
});

// Interactive mouse-wheel zoom around cursor (1× to 40.4×)
stageFrame.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const rect = stageFrame.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    const currentZoom = userPointer.zoomOverride ?? smoothState.zoom;
    const worldBefore = engine.screenToWorld(sx, sy, smoothState.camX, smoothState.camY, currentZoom);

    const factor = Math.exp(-e.deltaY * 0.0018);
    const nextZoom = Math.max(1.0, Math.min(40.4, currentZoom * factor));
    userPointer.zoomOverride = nextZoom;
    userPointer.lastMove = performance.now();
    userPointer.active = true;

    // Anchor zoom smoothly at cursor position
    const worldAfter = engine.screenToWorld(sx, sy, smoothState.camX, smoothState.camY, nextZoom);
    const t = Math.min(1, (nextZoom - 1.0) / 1.5);
    userPointer.panX = lerp(0.5, Math.max(0.04, Math.min(0.96, smoothState.camX + (worldBefore.x - worldAfter.x))), t);
    userPointer.panY = lerp(0.5, Math.max(0.04, Math.min(0.96, smoothState.camY + (worldBefore.y - worldAfter.y))), t);
  },
  { passive: false }
);

window.addEventListener('resize', () => engine.resize());

// Start loading portrait & building the 7,000+ multilingual word atlas
engine
  .load('/portrait.jpg')
  .then(({ wordCount, langCount }) => {
    hudStats.textContent = `words ${wordCount.toLocaleString()} · langs ${langCount}`;
    loader.classList.add('done');
    lastNow = performance.now();
    requestAnimationFrame(tick);
  })
  .catch((err) => {
    console.error(err);
    loader.innerHTML = `<div class="loader-label">Could not load portrait</div>`;
  });

function tick(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;

  // Return gently to auto-tour after 2.8s of pointer inactivity
  const userIdleMs = now - userPointer.lastMove;
  const exploring = userPointer.active && userIdleMs < 2800;
  if (!exploring && userPointer.zoomOverride !== null && userIdleMs > 3200) {
    userPointer.zoomOverride = null;
  }

  if (playing && !exploring) {
    timelineTime = (timelineTime + dt) % DURATION;
  }

  const auto = evaluateTimeline(timelineTime, engine.heroCoord);

  // Target camera/spotlight blending auto-tour vs live user pointer
  let targetCamX = auto.camX;
  let targetCamY = auto.camY;
  let targetZoom = auto.zoom;
  let targetSpotX = auto.spotX;
  let targetSpotY = auto.spotY;
  let targetSpotActive = auto.spotActive;
  let spotColor = auto.spotColor;
  let spotShine = auto.spotShine;
  let spotRadius = auto.spotRadius;
  let reveal = auto.reveal;

  if (exploring) {
    if (userPointer.zoomOverride !== null) {
      targetZoom = userPointer.zoomOverride;
      targetCamX = userPointer.panX;
      targetCamY = userPointer.panY;
      reveal = targetZoom > 3.5 ? Math.max(0, 1 - (targetZoom - 3.5) / 5.5) : 1.0;
    } else {
      targetZoom = Math.min(1.8, Math.max(1.0, smoothState.zoom * 0.92 + 1.0 * 0.08));
      targetCamX = 0.5;
      targetCamY = 0.5;
      reveal = 1.0;
    }
    const w = engine.screenToWorld(userPointer.sx, userPointer.sy, smoothState.camX, smoothState.camY, smoothState.zoom);
    targetSpotX = Math.max(0, Math.min(1, w.x));
    targetSpotY = Math.max(0, Math.min(1, w.y));
    targetSpotActive = targetZoom < 6.0 ? 1.0 : 0.0;
    spotRadius = 0.25;
    // Gently cycle warm romantic hues as user explores!
    const cycle = (now * 0.00045) % 1;
    spotColor =
      cycle < 0.33
        ? lerpVec3(SPOT_COLORS.rose, SPOT_COLORS.peach, cycle / 0.33)
        : cycle < 0.66
          ? lerpVec3(SPOT_COLORS.peach, SPOT_COLORS.gold, (cycle - 0.33) / 0.33)
          : lerpVec3(SPOT_COLORS.gold, SPOT_COLORS.rose, (cycle - 0.66) / 0.34);
    spotShine = 0.62 + 0.22 * Math.sin(now * 0.004);
  }

  // Smooth exponential damping
  const k = exploring ? Math.min(1, dt * 14) : Math.min(1, dt * 8);
  smoothState.camX = lerp(smoothState.camX, targetCamX, k);
  smoothState.camY = lerp(smoothState.camY, targetCamY, k);
  const zoomLag = Math.abs(smoothState.zoom - targetZoom);
  smoothState.zoom =
    exploring || zoomLag > 0.45
      ? lerp(smoothState.zoom, targetZoom, Math.min(1, dt * 11))
      : targetZoom;
  smoothState.spotX = lerp(smoothState.spotX, targetSpotX, k);
  smoothState.spotY = lerp(smoothState.spotY, targetSpotY, k);
  smoothState.spotActive = lerp(smoothState.spotActive, targetSpotActive, Math.min(1, dt * 7));

  // Instant O(1) lookup for hovered phrase
  const hoveredWord =
    smoothState.spotActive > 0.12 && smoothState.zoom < 6.0
      ? engine.findWordAt(smoothState.spotX, smoothState.spotY)
      : null;

  // Render GPU shader + dynamic vector macro layer
  engine.render({
    camX: smoothState.camX,
    camY: smoothState.camY,
    zoom: smoothState.zoom,
    spotX: smoothState.spotX,
    spotY: smoothState.spotY,
    spotActive: smoothState.spotActive,
    spotRadius,
    spotColor,
    spotShine,
    time: now * 0.001,
    reveal,
    hoveredWord,
    showReticle: !exploring,
  });

  // Update floating language tooltip pill
  if (hoveredWord && smoothState.spotActive > 0.25 && smoothState.zoom < 5.5) {
    const sp = engine.worldToScreen(smoothState.spotX, smoothState.spotY, smoothState.camX, smoothState.camY, smoothState.zoom);
    const clampedX = Math.max(82, Math.min(engine.width - 82, sp.x + 12));
    const clampedY = Math.max(58, Math.min(engine.height - 62, sp.y - 16));
    tooltipLang.textContent = hoveredWord.lang;
    tooltipText.textContent = hoveredWord.text;
    tooltipText.dir = hoveredWord.dir || 'ltr';
    langTooltip.style.transform = `translate(${clampedX}px, ${clampedY}px) translate(-50%, -100%)`;
    langTooltip.classList.add('visible');
  } else {
    langTooltip.classList.remove('visible');
  }

  // Update HUD telemetry
  hudTime.textContent = formatClock(timelineTime);
  hudMode.textContent = exploring ? 'EXPLORE • live cursor' : auto.modeLabel;
  hudZoom.textContent = `zoom ${smoothState.zoom.toFixed(1)}×`;
  timelineFill.style.width = `${(timelineTime / DURATION) * 100}%`;

  // Update poetic caption
  if (exploring) {
    stageCaption.classList.add('hidden');
  } else if (auto.captionVisible && auto.caption) {
    if (auto.caption !== lastCaption) {
      stageCaption.textContent = auto.caption;
      lastCaption = auto.caption;
    }
    stageCaption.classList.remove('hidden');
  } else {
    stageCaption.classList.add('hidden');
  }

  // Update timeline labels
  tlLabels.forEach((el, i) => {
    el.classList.toggle('active', i === auto.tlIndex);
  });

  requestAnimationFrame(tick);
}
