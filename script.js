/**
 * Flappy Bird — 2D Arcade Game
 * Built with HTML5 Canvas and Vanilla JavaScript.
 * Features Home, Settings, Bird Collection, Unlock Progression, and Rank System.
 */
(() => {
  'use strict';

  // ============================================================================
  // Constants & Configuration
  // ============================================================================

  const LOGICAL_WIDTH = 400;
  const LOGICAL_HEIGHT = 640;
  const GROUND_HEIGHT = 96;
  const PLAYABLE_HEIGHT = LOGICAL_HEIGHT - GROUND_HEIGHT; // 544

  const GAME_STATE = Object.freeze({
    HOME: 'HOME',
    PLAYING: 'PLAYING',
    GAME_OVER: 'GAME_OVER',
  });

  const SCREEN = Object.freeze({
    HOME: 'home',
    SETTINGS: 'settings',
    COLLECTION: 'collection',
    GAME: 'game',
    GAME_OVER: 'gameover',
  });

  const PHYSICS = Object.freeze({
    GRAVITY: 1480,          // px/s^2
    FLAP_VELOCITY: -435,    // px/s
    INITIAL_HOP: -175,      // gentle upward hop when Play/Retry is clicked
    MAX_FALL_SPEED: 620,    // terminal downward velocity
    BIRD_X: 108,
    BIRD_START_Y: 168,
    MIN_ROTATION: -0.45,    // ~ -26 deg nose up
    MAX_ROTATION: 1.35,     // ~ +77 deg nose down
  });

  const DIFFICULTY = Object.freeze({
    BASE_SPEED: 155,        // starting pipe scroll speed (px/s)
    MAX_SPEED: 250,         // maximum pipe scroll speed (px/s)
    SPEED_STEP: 2.4,        // speed gained per point
    BASE_GAP: 164,          // starting vertical gap between pipes (px)
    MIN_GAP: 120,           // minimum vertical gap at high scores (px)
    GAP_SHRINK: 1.1,        // gap reduction per point
    PIPE_SPACING: 228,      // horizontal spacing between pipe pairs (px)
    PIPE_WIDTH: 62,
    PIPE_CAP_WIDTH: 70,
    PIPE_CAP_HEIGHT: 24,
    EDGE_MARGIN: 62,        // minimum pipe height from top/ground
    MAX_GAP_STEP: 175,      // max vertical shift between consecutive gaps
  });

  const STORAGE_KEYS = Object.freeze({
    BEST_SCORE: 'flappy_bird_best_score',
    SOUND_ENABLED: 'flappy_bird_sound_enabled',
    VIBRATION_ENABLED: 'flappy_bird_vibration_enabled',
    UNLOCKED_BIRDS: 'flappy_bird_unlocked_birds',
    SELECTED_BIRD: 'flappy_bird_selected_bird',
  });

  const BIRD_SKINS = Object.freeze([
    {
      id: 'classic',
      name: 'Classic Yellow Bird',
      unlockScore: 0,
      bodyTop: '#ffe878',
      bodyMid: '#f8b929',
      bodyDark: '#e58317',
      belly: 'rgba(255, 248, 214, 0.76)',
      wing: '#fff3b8',
      tail: '#e07a16',
      beakTop: '#ff6b2b',
      beakBottom: '#e04e16',
      outline: '#3d240c',
      crest: 'none',
      particleColor: '#ffffff',
    },
    {
      id: 'blue',
      name: 'Blue Bird',
      unlockScore: 10,
      bodyTop: '#9beeff',
      bodyMid: '#2d9cf5',
      bodyDark: '#165cc4',
      belly: 'rgba(235, 249, 255, 0.84)',
      wing: '#d8f3ff',
      tail: '#1d4ed8',
      beakTop: '#64748b',
      beakBottom: '#334155',
      outline: '#0f294a',
      crest: 'swept',
      crestColor: '#2563eb',
      particleColor: '#bfefff',
    },
    {
      id: 'fire',
      name: 'Fire Bird',
      unlockScore: 25,
      bodyTop: '#ffe066',
      bodyMid: '#ff6b1a',
      bodyDark: '#b91c1c',
      belly: 'rgba(255, 232, 163, 0.8)',
      wing: '#ffb703',
      tail: '#dc2626',
      beakTop: '#fde047',
      beakBottom: '#ea580c',
      outline: '#450a0a',
      crest: 'flame',
      crestColor: '#ff4d00',
      particleColor: '#ff9e2c',
    },
    {
      id: 'royal',
      name: 'Royal Purple Bird',
      unlockScore: 50,
      bodyTop: '#e9c4ff',
      bodyMid: '#9333ea',
      bodyDark: '#581c87',
      belly: 'rgba(248, 236, 255, 0.8)',
      wing: '#d8b4fe',
      tail: '#6b21a8',
      beakTop: '#fbbf24',
      beakBottom: '#d97706',
      outline: '#2e1065',
      crest: 'crown',
      crestColor: '#facc15',
      particleColor: '#e9d5ff',
    },
    {
      id: 'golden',
      name: 'Golden Bird',
      unlockScore: 100,
      bodyTop: '#fff9cc',
      bodyMid: '#ffd026',
      bodyDark: '#b46904',
      belly: 'rgba(255, 253, 235, 0.9)',
      wing: '#fff1a8',
      tail: '#d97706',
      beakTop: '#fb923c',
      beakBottom: '#c2410c',
      outline: '#5c3300',
      crest: 'halo',
      crestColor: '#fef08a',
      particleColor: '#fde047',
    },
  ]);

  const RANKS = Object.freeze([
    { minScore: 100, id: 'master', name: 'Master' },
    { minScore: 50, id: 'expert', name: 'Expert' },
    { minScore: 25, id: 'skilled', name: 'Skilled' },
    { minScore: 10, id: 'rookie', name: 'Rookie' },
    { minScore: 0, id: 'beginner', name: 'Beginner' },
  ]);

  const RESTART_KEY_COOLDOWN_MS = 450;
  const INPUT_DEBOUNCE_MS = 45;

  // Bird convex hitbox vertices in local coordinates (shared across all skins)
  const BIRD_HITBOX_LOCAL = [
    { x: 16, y: -2 },
    { x: 12, y: -9 },
    { x: 0, y: -12 },
    { x: -12, y: -9 },
    { x: -16, y: 0 },
    { x: -11, y: 9 },
    { x: 1, y: 12 },
    { x: 13, y: 7 },
  ];

  // ============================================================================
  // DOM References
  // ============================================================================

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const liveScoreEl = document.getElementById('live-score');
  const soundToggleBtn = document.getElementById('sound-toggle');
  const iconSoundOn = soundToggleBtn.querySelector('.icon-sound-on');
  const iconSoundOff = soundToggleBtn.querySelector('.icon-sound-off');

  const unlockToastEl = document.getElementById('unlock-toast');
  const unlockToastNameEl = document.getElementById('unlock-toast-name');

  // Home Screen
  const homeScreen = document.getElementById('home-screen');
  const homeBestScoreEl = document.getElementById('home-best-score');
  const homeRankEl = document.getElementById('home-rank');
  const homeSelectedBirdEl = document.getElementById('home-selected-bird');
  const playBtn = document.getElementById('play-btn');
  const openCollectionBtn = document.getElementById('open-collection-btn');
  const openSettingsBtn = document.getElementById('open-settings-btn');

  // Settings Screen
  const settingsScreen = document.getElementById('settings-screen');
  const settingsBackBtn = document.getElementById('settings-back-btn');
  const settingSoundSwitch = document.getElementById('setting-sound-switch');
  const settingVibrationSwitch = document.getElementById('setting-vibration-switch');
  const vibrationDescEl = document.getElementById('vibration-desc');

  // Bird Collection Screen
  const collectionScreen = document.getElementById('collection-screen');
  const collectionBackBtn = document.getElementById('collection-back-btn');
  const collectionProgressEl = document.getElementById('collection-progress');
  const birdGridEl = document.getElementById('bird-grid');

  // Game Over Screen
  const gameOverScreen = document.getElementById('game-over-screen');
  const finalScoreEl = document.getElementById('final-score');
  const gameOverBestScoreEl = document.getElementById('gameover-best-score');
  const newBestBadge = document.getElementById('new-best-badge');
  const rankBadgeEl = document.getElementById('rank-badge');
  const gameOverRankEl = document.getElementById('gameover-rank');
  const gameOverUnlockBanner = document.getElementById('gameover-unlock-banner');
  const gameOverUnlockNamesEl = document.getElementById('gameover-unlock-names');
  const restartBtn = document.getElementById('restart-btn');
  const gameOverHomeBtn = document.getElementById('gameover-home-btn');

  // ============================================================================
  // Storage Helpers
  // ============================================================================

  function readStorage(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value !== null ? value : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  function readJsonStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJsonStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  // ============================================================================
  // Web Audio Synthesizer (Zero external audio dependencies)
  // ============================================================================

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = readStorage(STORAGE_KEYS.SOUND_ENABLED, 'true') !== 'false';
    }

    ensureContext() {
      if (!this.enabled) return null;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!this.ctx) {
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      } catch {
        return null;
      }
    }

    setEnabled(nextEnabled) {
      this.enabled = Boolean(nextEnabled);
      writeStorage(STORAGE_KEYS.SOUND_ENABLED, this.enabled);
      if (this.enabled) {
        this.ensureContext();
      }
    }

    playFlap() {
      const ac = this.ensureContext();
      if (!ac) return;

      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.085);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playScore() {
      const ac = this.ensureContext();
      if (!ac) return;

      const now = ac.currentTime;
      this.scheduleTone(ac, 'sine', 987.77, now, 0.075, 0.12);
      this.scheduleTone(ac, 'sine', 1318.51, now + 0.065, 0.14, 0.13);
    }

    playHit() {
      const ac = this.ensureContext();
      if (!ac) return;

      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    playGameOver() {
      const ac = this.ensureContext();
      if (!ac) return;

      const now = ac.currentTime + 0.14;
      this.scheduleTone(ac, 'triangle', 392.0, now, 0.11, 0.12);
      this.scheduleTone(ac, 'triangle', 329.63, now + 0.11, 0.11, 0.12);
      this.scheduleTone(ac, 'triangle', 261.63, now + 0.22, 0.22, 0.14);
    }

    playUnlock() {
      const ac = this.ensureContext();
      if (!ac) return;

      const now = ac.currentTime;
      this.scheduleTone(ac, 'triangle', 523.25, now, 0.09, 0.13);
      this.scheduleTone(ac, 'triangle', 659.25, now + 0.08, 0.09, 0.13);
      this.scheduleTone(ac, 'triangle', 783.99, now + 0.16, 0.1, 0.13);
      this.scheduleTone(ac, 'sine', 1046.5, now + 0.24, 0.22, 0.14);
    }

    scheduleTone(ac, type, freq, startTime, duration, volume) {
      const osc = ac.createOscillator();
      const gain = ac.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.01);
    }
  }

  // ============================================================================
  // Vibration Helper (Graceful fallback on unsupported devices)
  // ============================================================================

  class VibrationEngine {
    constructor() {
      this.supported =
        typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
      this.enabled = readStorage(STORAGE_KEYS.VIBRATION_ENABLED, 'true') !== 'false';
    }

    setEnabled(nextEnabled) {
      this.enabled = Boolean(nextEnabled);
      writeStorage(STORAGE_KEYS.VIBRATION_ENABLED, this.enabled);
      if (this.enabled) {
        this.pulse(25);
      }
    }

    pulse(pattern) {
      if (!this.enabled || !this.supported) return;
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore vibration errors in restricted contexts
      }
    }

    vibrateHit() {
      this.pulse([70, 35, 100]);
    }

    vibrateUnlock() {
      this.pulse([35, 30, 75]);
    }

    vibrateMilestone() {
      this.pulse(30);
    }
  }

  // ============================================================================
  // Progression, Rank & Bird Skin Helpers
  // ============================================================================

  function getSkinById(skinId) {
    return BIRD_SKINS.find((skin) => skin.id === skinId) || BIRD_SKINS[0];
  }

  function getRankForScore(bestScore) {
    for (let i = 0; i < RANKS.length; i += 1) {
      if (bestScore >= RANKS[i].minScore) {
        return RANKS[i];
      }
    }
    return RANKS[RANKS.length - 1];
  }

  function loadInitialUnlockedBirds(bestScore) {
    const stored = readJsonStorage(STORAGE_KEYS.UNLOCKED_BIRDS, ['classic']);
    const validIds = new Set(BIRD_SKINS.map((s) => s.id));
    const unlocked = new Set(['classic']);

    if (Array.isArray(stored)) {
      for (let i = 0; i < stored.length; i += 1) {
        if (validIds.has(stored[i])) {
          unlocked.add(stored[i]);
        }
      }
    }

    // Also reconcile any birds earned by existing bestScore
    for (let i = 0; i < BIRD_SKINS.length; i += 1) {
      if (bestScore >= BIRD_SKINS[i].unlockScore) {
        unlocked.add(BIRD_SKINS[i].id);
      }
    }

    const result = Array.from(unlocked);
    writeJsonStorage(STORAGE_KEYS.UNLOCKED_BIRDS, result);
    return result;
  }

  function loadInitialSelectedBird(unlockedBirds) {
    const storedId = readStorage(STORAGE_KEYS.SELECTED_BIRD, 'classic');
    if (unlockedBirds.includes(storedId)) {
      return storedId;
    }
    writeStorage(STORAGE_KEYS.SELECTED_BIRD, 'classic');
    return 'classic';
  }

  // ============================================================================
  // Game State
  // ============================================================================

  const sound = new SoundEngine();
  const vibration = new VibrationEngine();

  const initialBestScore = Math.max(
    0,
    parseInt(readStorage(STORAGE_KEYS.BEST_SCORE, '0'), 10) || 0
  );
  const initialUnlockedBirds = loadInitialUnlockedBirds(initialBestScore);
  const initialSelectedBirdId = loadInitialSelectedBird(initialUnlockedBirds);

  const state = {
    mode: GAME_STATE.HOME,
    activeScreen: SCREEN.HOME,
    score: 0,
    bestScore: initialBestScore,
    isNewBest: false,
    unlockedBirds: initialUnlockedBirds,
    selectedBirdId: initialSelectedBirdId,
    newlyUnlockedThisRun: [],
    toastTimerId: null,
    elapsed: 0,
    groundOffset: 0,
    cityOffset: 0,
    flashAlpha: 0,
    shakeTime: 0,
    gameOverAt: 0,
    lastInputAt: 0,
    lastGapCenter: PLAYABLE_HEIGHT * 0.48,
    dpr: 1,
  };

  const bird = {
    x: PHYSICS.BIRD_X,
    y: PHYSICS.BIRD_START_Y,
    vy: 0,
    rotation: 0,
    wingPhase: 0,
    flapBoost: 0,
    blinkTimer: 2.8,
  };

  const pipes = [];
  const particles = [];

  const clouds = [
    { x: 45, y: 88, scale: 1.0, speed: 14 },
    { x: 215, y: 58, scale: 0.78, speed: 10 },
    { x: 350, y: 122, scale: 1.15, speed: 17 },
    { x: 140, y: 162, scale: 0.65, speed: 9 },
  ];

  // ============================================================================
  // Canvas Scaling (HiDPI crispness)
  // ============================================================================

  function updateCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.dpr = dpr;
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
  }

  // ============================================================================
  // Difficulty Helpers
  // ============================================================================

  function getCurrentPipeSpeed() {
    return Math.min(
      DIFFICULTY.MAX_SPEED,
      DIFFICULTY.BASE_SPEED + state.score * DIFFICULTY.SPEED_STEP
    );
  }

  function getCurrentPipeGap() {
    return Math.max(
      DIFFICULTY.MIN_GAP,
      DIFFICULTY.BASE_GAP - state.score * DIFFICULTY.GAP_SHRINK
    );
  }

  // ============================================================================
  // Pipe Management
  // ============================================================================

  function spawnPipe(spawnX) {
    const gap = getCurrentPipeGap();
    const halfGap = gap / 2;
    const minCenter = DIFFICULTY.EDGE_MARGIN + halfGap;
    const maxCenter = PLAYABLE_HEIGHT - DIFFICULTY.EDGE_MARGIN - halfGap;

    const clampedMin = Math.max(minCenter, state.lastGapCenter - DIFFICULTY.MAX_GAP_STEP);
    const clampedMax = Math.min(maxCenter, state.lastGapCenter + DIFFICULTY.MAX_GAP_STEP);

    const gapCenter = clampedMin + Math.random() * Math.max(1, clampedMax - clampedMin);
    state.lastGapCenter = gapCenter;

    pipes.push({
      x: spawnX,
      topHeight: gapCenter - halfGap,
      bottomY: gapCenter + halfGap,
      passed: false,
    });
  }

  function updatePipes(dt, speed) {
    for (let i = pipes.length - 1; i >= 0; i -= 1) {
      const pipe = pipes[i];
      pipe.x -= speed * dt;

      if (!pipe.passed && pipe.x + DIFFICULTY.PIPE_WIDTH / 2 < bird.x) {
        pipe.passed = true;
        incrementScore();
      }

      if (pipe.x + DIFFICULTY.PIPE_CAP_WIDTH < -12) {
        pipes.splice(i, 1);
      }
    }

    const rightmostPipe = pipes[pipes.length - 1];
    if (!rightmostPipe) {
      spawnPipe(LOGICAL_WIDTH + 90);
    } else if (rightmostPipe.x <= LOGICAL_WIDTH - DIFFICULTY.PIPE_SPACING) {
      spawnPipe(rightmostPipe.x + DIFFICULTY.PIPE_SPACING);
    }
  }

  // ============================================================================
  // Particles
  // ============================================================================

  function spawnFlapParticles() {
    const skin = getSkinById(state.selectedBirdId);
    for (let i = 0; i < 4; i += 1) {
      particles.push({
        x: bird.x - 10 + (Math.random() - 0.5) * 6,
        y: bird.y + 4 + (Math.random() - 0.5) * 6,
        vx: -50 - Math.random() * 55,
        vy: 30 + Math.random() * 55,
        radius: 2.2 + Math.random() * 2,
        life: 0.32 + Math.random() * 0.12,
        maxLife: 0.44,
        color: skin.particleColor,
      });
    }
  }

  function spawnScoreParticles() {
    for (let i = 0; i < 7; i += 1) {
      const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.3;
      const speed = 55 + Math.random() * 55;
      particles.push({
        x: bird.x + 8,
        y: bird.y - 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        radius: 2.5 + Math.random() * 1.5,
        life: 0.45,
        maxLife: 0.45,
        color: '#ffe066',
      });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
      }
    }
  }

  // ============================================================================
  // Rotated Collision Detection (Separating Axis Theorem)
  // ============================================================================

  function getBirdWorldVertices() {
    const cos = Math.cos(bird.rotation);
    const sin = Math.sin(bird.rotation);

    return BIRD_HITBOX_LOCAL.map((pt) => ({
      x: bird.x + pt.x * cos - pt.y * sin,
      y: bird.y + pt.x * sin + pt.y * cos,
    }));
  }

  function polygonIntersectsAABB(poly, rx, ry, rw, rh) {
    const rectVerts = [
      { x: rx, y: ry },
      { x: rx + rw, y: ry },
      { x: rx + rw, y: ry + rh },
      { x: rx, y: ry + rh },
    ];

    let polyMinX = Infinity;
    let polyMaxX = -Infinity;
    let polyMinY = Infinity;
    let polyMaxY = -Infinity;

    for (let i = 0; i < poly.length; i += 1) {
      const v = poly[i];
      if (v.x < polyMinX) polyMinX = v.x;
      if (v.x > polyMaxX) polyMaxX = v.x;
      if (v.y < polyMinY) polyMinY = v.y;
      if (v.y > polyMaxY) polyMaxY = v.y;
    }

    if (polyMaxX < rx || polyMinX > rx + rw || polyMaxY < ry || polyMinY > ry + rh) {
      return false;
    }

    for (let i = 0; i < poly.length; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const nx = -(b.y - a.y);
      const ny = b.x - a.x;

      let minA = Infinity;
      let maxA = -Infinity;
      for (let j = 0; j < poly.length; j += 1) {
        const proj = poly[j].x * nx + poly[j].y * ny;
        if (proj < minA) minA = proj;
        if (proj > maxA) maxA = proj;
      }

      let minB = Infinity;
      let maxB = -Infinity;
      for (let j = 0; j < rectVerts.length; j += 1) {
        const proj = rectVerts[j].x * nx + rectVerts[j].y * ny;
        if (proj < minB) minB = proj;
        if (proj > maxB) maxB = proj;
      }

      if (maxA < minB || maxB < minA) {
        return false;
      }
    }

    return true;
  }

  function checkCollisions() {
    const birdVerts = getBirdWorldVertices();

    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < birdVerts.length; i += 1) {
      const y = birdVerts[i].y;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    if (minY <= 0) {
      bird.y += -minY;
      return true;
    }
    if (maxY >= PLAYABLE_HEIGHT) {
      bird.y -= maxY - PLAYABLE_HEIGHT;
      return true;
    }

    const capOffset = (DIFFICULTY.PIPE_CAP_WIDTH - DIFFICULTY.PIPE_WIDTH) / 2;

    for (let i = 0; i < pipes.length; i += 1) {
      const pipe = pipes[i];
      if (
        pipe.x - capOffset > bird.x + 24 ||
        pipe.x + DIFFICULTY.PIPE_WIDTH + capOffset < bird.x - 24
      ) {
        continue;
      }

      if (
        pipe.topHeight > DIFFICULTY.PIPE_CAP_HEIGHT &&
        polygonIntersectsAABB(
          birdVerts,
          pipe.x,
          0,
          DIFFICULTY.PIPE_WIDTH,
          pipe.topHeight - DIFFICULTY.PIPE_CAP_HEIGHT
        )
      ) {
        return true;
      }
      if (
        polygonIntersectsAABB(
          birdVerts,
          pipe.x - capOffset,
          pipe.topHeight - DIFFICULTY.PIPE_CAP_HEIGHT,
          DIFFICULTY.PIPE_CAP_WIDTH,
          DIFFICULTY.PIPE_CAP_HEIGHT
        )
      ) {
        return true;
      }

      if (
        polygonIntersectsAABB(
          birdVerts,
          pipe.x - capOffset,
          pipe.bottomY,
          DIFFICULTY.PIPE_CAP_WIDTH,
          DIFFICULTY.PIPE_CAP_HEIGHT
        )
      ) {
        return true;
      }
      if (
        polygonIntersectsAABB(
          birdVerts,
          pipe.x,
          pipe.bottomY + DIFFICULTY.PIPE_CAP_HEIGHT,
          DIFFICULTY.PIPE_WIDTH,
          PLAYABLE_HEIGHT - (pipe.bottomY + DIFFICULTY.PIPE_CAP_HEIGHT)
        )
      ) {
        return true;
      }
    }

    return false;
  }

  // ============================================================================
  // Screen Navigation, HUD & Settings Synchronization
  // ============================================================================

  function showUnlockToast(skinName) {
    if (state.toastTimerId) {
      window.clearTimeout(state.toastTimerId);
    }
    unlockToastNameEl.textContent = skinName;
    unlockToastEl.hidden = false;

    state.toastTimerId = window.setTimeout(() => {
      unlockToastEl.hidden = true;
      state.toastTimerId = null;
    }, 2600);
  }

  function hideUnlockToast() {
    if (state.toastTimerId) {
      window.clearTimeout(state.toastTimerId);
      state.toastTimerId = null;
    }
    unlockToastEl.hidden = true;
  }

  function updateSwitchUI(buttonEl, enabled) {
    buttonEl.setAttribute('aria-checked', String(enabled));
    const label = buttonEl.querySelector('.toggle-label');
    if (label) {
      label.textContent = enabled ? 'ON' : 'OFF';
    }
  }

  function syncSettingsUI() {
    iconSoundOn.toggleAttribute('hidden', !sound.enabled);
    iconSoundOff.toggleAttribute('hidden', sound.enabled);
    soundToggleBtn.setAttribute('aria-pressed', String(sound.enabled));
    soundToggleBtn.title = sound.enabled ? 'Sound On (M)' : 'Sound Off (M)';

    updateSwitchUI(settingSoundSwitch, sound.enabled);
    updateSwitchUI(settingVibrationSwitch, vibration.enabled);

    if (!vibration.supported) {
      vibrationDescEl.textContent = 'Not supported on this browser/device (saved safely)';
    } else {
      vibrationDescEl.textContent = 'Haptic feedback on collisions & unlocks';
    }
  }

  function syncHomeScreen() {
    const rank = getRankForScore(state.bestScore);
    const activeSkin = getSkinById(state.selectedBirdId);

    homeBestScoreEl.textContent = String(state.bestScore);
    homeRankEl.textContent = rank.name;
    homeRankEl.setAttribute('data-rank', rank.id);
    homeSelectedBirdEl.textContent = activeSkin.name;
  }

  function syncAllUI() {
    syncSettingsUI();
    syncHomeScreen();
  }

  function navigateToScreen(targetScreen) {
    state.activeScreen = targetScreen;

    homeScreen.hidden = targetScreen !== SCREEN.HOME;
    settingsScreen.hidden = targetScreen !== SCREEN.SETTINGS;
    collectionScreen.hidden = targetScreen !== SCREEN.COLLECTION;
    gameOverScreen.hidden = targetScreen !== SCREEN.GAME_OVER;

    const showQuickSoundBtn =
      targetScreen === SCREEN.HOME ||
      targetScreen === SCREEN.GAME ||
      targetScreen === SCREEN.GAME_OVER;
    soundToggleBtn.hidden = !showQuickSoundBtn;

    liveScoreEl.hidden = targetScreen !== SCREEN.GAME;

    if (targetScreen === SCREEN.HOME) {
      syncHomeScreen();
    } else if (targetScreen === SCREEN.COLLECTION) {
      birdGridEl.scrollTop = 0;
      renderBirdCollection();
    } else if (targetScreen === SCREEN.SETTINGS) {
      syncSettingsUI();
    }
  }

  function goToHomeScreen() {
    state.mode = GAME_STATE.HOME;
    state.flashAlpha = 0;
    state.shakeTime = 0;
    pipes.length = 0;
    particles.length = 0;
    hideUnlockToast();

    bird.x = PHYSICS.BIRD_X;
    bird.y = PHYSICS.BIRD_START_Y;
    bird.vy = 0;
    bird.rotation = 0;
    bird.flapBoost = 0;

    navigateToScreen(SCREEN.HOME);
  }

  // ============================================================================
  // Bird Collection & Unlock Progression
  // ============================================================================

  function checkAndApplyBirdUnlocks(notify) {
    const newlyUnlocked = [];

    for (let i = 0; i < BIRD_SKINS.length; i += 1) {
      const skin = BIRD_SKINS[i];
      if (state.bestScore >= skin.unlockScore && !state.unlockedBirds.includes(skin.id)) {
        state.unlockedBirds.push(skin.id);
        newlyUnlocked.push(skin);
      }
    }

    if (newlyUnlocked.length > 0) {
      writeJsonStorage(STORAGE_KEYS.UNLOCKED_BIRDS, state.unlockedBirds);
      for (let i = 0; i < newlyUnlocked.length; i += 1) {
        if (!state.newlyUnlockedThisRun.some((item) => item.id === newlyUnlocked[i].id)) {
          state.newlyUnlockedThisRun.push(newlyUnlocked[i]);
        }
      }

      if (notify) {
        const names = newlyUnlocked.map((s) => s.name).join(', ');
        showUnlockToast(names);
        sound.playUnlock();
        vibration.vibrateUnlock();
      }
    }

    return newlyUnlocked;
  }

  function selectBird(skinId) {
    if (!state.unlockedBirds.includes(skinId)) return;
    state.selectedBirdId = skinId;
    writeStorage(STORAGE_KEYS.SELECTED_BIRD, skinId);
    syncHomeScreen();
    renderBirdCollection();
  }

  function renderBirdPreviewCanvas(previewCanvas, skin, isLocked) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 76;
    const height = 52;
    previewCanvas.width = width * dpr;
    previewCanvas.height = height * dpr;
    previewCanvas.style.width = width + 'px';
    previewCanvas.style.height = height + 'px';

    const pCtx = previewCanvas.getContext('2d');
    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pCtx.clearRect(0, 0, width, height);

    renderBirdSprite(pCtx, skin, {
      x: width * 0.48,
      y: height * 0.55,
      rotation: -0.06,
      wingPhase: 0.9,
      isCrashed: false,
      isBlinking: false,
      scale: 0.96,
      elapsed: 1.2,
      hideHalo: isLocked,
    });
  }

  function renderBirdCollection() {
    collectionProgressEl.textContent = `${state.unlockedBirds.length}/${BIRD_SKINS.length}`;
    birdGridEl.innerHTML = '';

    for (let i = 0; i < BIRD_SKINS.length; i += 1) {
      const skin = BIRD_SKINS[i];
      const isUnlocked = state.unlockedBirds.includes(skin.id);
      const isSelected = isUnlocked && state.selectedBirdId === skin.id;

      const card = document.createElement('article');
      card.className = 'bird-card';
      card.setAttribute('role', 'listitem');
      card.dataset.birdId = skin.id;
      if (!isUnlocked) card.classList.add('is-locked');
      if (isSelected) card.classList.add('is-selected');
      if (state.newlyUnlockedThisRun.some((s) => s.id === skin.id)) {
        card.classList.add('just-unlocked');
      }

      const previewWrap = document.createElement('div');
      previewWrap.className = 'bird-preview-wrap';

      const previewCanvas = document.createElement('canvas');
      previewCanvas.className = 'bird-preview-canvas';
      previewCanvas.setAttribute('aria-label', `${skin.name} preview`);
      renderBirdPreviewCanvas(previewCanvas, skin, !isUnlocked);
      previewWrap.appendChild(previewCanvas);

      const lockBadge = document.createElement('div');
      lockBadge.className = 'bird-lock-badge';
      lockBadge.hidden = isUnlocked;
      lockBadge.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2zm-7-2a2 2 0 1 1 4 0v2h-4V7z" fill="currentColor"/></svg>';
      previewWrap.appendChild(lockBadge);

      const nameEl = document.createElement('h3');
      nameEl.className = 'bird-card-name';
      nameEl.textContent = skin.name;

      const reqEl = document.createElement('span');
      reqEl.className = 'bird-card-req';
      reqEl.textContent =
        skin.unlockScore === 0 ? 'Starter Bird' : `Best Score: ${skin.unlockScore}`;

      const statusPill = document.createElement('span');
      statusPill.className = 'bird-status-pill';
      if (!isUnlocked) {
        statusPill.classList.add('status-locked');
        statusPill.textContent = 'Locked';
      } else if (isSelected) {
        statusPill.classList.add('status-selected');
        statusPill.textContent = 'Selected';
      } else {
        statusPill.classList.add('status-unlocked');
        statusPill.textContent = 'Unlocked';
      }

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'bird-select-btn';

      if (!isUnlocked) {
        actionBtn.disabled = true;
        actionBtn.textContent = `Need ${skin.unlockScore}+`;
      } else if (isSelected) {
        actionBtn.disabled = true;
        actionBtn.classList.add('btn-selected');
        actionBtn.textContent = 'Selected';
      } else {
        actionBtn.textContent = 'Select';
        actionBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectBird(skin.id);
        });
      }

      card.appendChild(previewWrap);
      card.appendChild(nameEl);
      card.appendChild(reqEl);
      card.appendChild(statusPill);
      card.appendChild(actionBtn);
      birdGridEl.appendChild(card);
    }
  }

  // ============================================================================
  // Game Lifecycle & Scoring
  // ============================================================================

  function incrementScore() {
    state.score += 1;
    liveScoreEl.textContent = String(state.score);

    liveScoreEl.classList.remove('bump');
    void liveScoreEl.offsetWidth;
    liveScoreEl.classList.add('bump');
    window.setTimeout(() => liveScoreEl.classList.remove('bump'), 140);

    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      state.isNewBest = true;
      writeStorage(STORAGE_KEYS.BEST_SCORE, state.bestScore);
      checkAndApplyBirdUnlocks(true);
    }

    if (state.score > 0 && state.score % 10 === 0) {
      vibration.vibrateMilestone();
    }

    sound.playScore();
    spawnScoreParticles();
  }

  function startGame() {
    sound.ensureContext();
    hideUnlockToast();

    state.mode = GAME_STATE.PLAYING;
    state.score = 0;
    state.isNewBest = false;
    state.newlyUnlockedThisRun = [];
    state.flashAlpha = 0;
    state.shakeTime = 0;
    state.lastGapCenter = PLAYABLE_HEIGHT * 0.48;

    pipes.length = 0;
    particles.length = 0;

    bird.x = PHYSICS.BIRD_X;
    bird.y = PHYSICS.BIRD_START_Y;
    bird.vy = PHYSICS.INITIAL_HOP;
    bird.rotation = -0.2;
    bird.flapBoost = 0.6;

    spawnPipe(LOGICAL_WIDTH + 90);

    liveScoreEl.textContent = '0';
    navigateToScreen(SCREEN.GAME);

    sound.playFlap();
  }

  function triggerGameOver() {
    if (state.mode === GAME_STATE.GAME_OVER) return;

    state.mode = GAME_STATE.GAME_OVER;
    state.gameOverAt = performance.now();
    state.flashAlpha = 0.65;
    state.shakeTime = 0.24;

    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      state.isNewBest = true;
      writeStorage(STORAGE_KEYS.BEST_SCORE, state.bestScore);
    }

    checkAndApplyBirdUnlocks(false);

    const rank = getRankForScore(state.bestScore);
    rankBadgeEl.setAttribute('data-rank', rank.id);
    gameOverRankEl.textContent = rank.name;

    finalScoreEl.textContent = String(state.score);
    gameOverBestScoreEl.textContent = String(state.bestScore);
    newBestBadge.hidden = !state.isNewBest;

    if (state.newlyUnlockedThisRun.length > 0) {
      gameOverUnlockNamesEl.textContent = state.newlyUnlockedThisRun
        .map((s) => s.name)
        .join(', ');
      gameOverUnlockBanner.hidden = false;
    } else {
      gameOverUnlockBanner.hidden = true;
    }

    navigateToScreen(SCREEN.GAME_OVER);
    syncAllUI();

    vibration.vibrateHit();
    sound.playHit();
    sound.playGameOver();
  }

  function flap() {
    if (state.mode !== GAME_STATE.PLAYING) return;

    const now = performance.now();
    if (now - state.lastInputAt < INPUT_DEBOUNCE_MS) return;
    state.lastInputAt = now;

    bird.vy = PHYSICS.FLAP_VELOCITY;
    bird.flapBoost = 1;
    spawnFlapParticles();
    sound.playFlap();
  }

  function toggleSound() {
    sound.setEnabled(!sound.enabled);
    syncSettingsUI();
  }

  function toggleVibration() {
    vibration.setEnabled(!vibration.enabled);
    syncSettingsUI();
  }

  // ============================================================================
  // Update Loop
  // ============================================================================

  function updateClouds(dt) {
    for (let i = 0; i < clouds.length; i += 1) {
      const cloud = clouds[i];
      cloud.x -= cloud.speed * dt;
      if (cloud.x < -90) {
        cloud.x = LOGICAL_WIDTH + 90;
      }
    }
  }

  function update(dt) {
    state.elapsed += dt;

    if (state.flashAlpha > 0) {
      state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.4);
    }
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
    }

    bird.blinkTimer -= dt;
    if (bird.blinkTimer <= -0.11) {
      bird.blinkTimer = 2.4 + Math.random() * 2.5;
    }

    updateParticles(dt);

    if (state.mode === GAME_STATE.HOME) {
      const idleSpeed = 52;
      state.groundOffset = (state.groundOffset + idleSpeed * dt) % 32;
      state.cityOffset = (state.cityOffset + idleSpeed * 0.18 * dt) % LOGICAL_WIDTH;
      updateClouds(dt);

      bird.y = PHYSICS.BIRD_START_Y + Math.sin(state.elapsed * 3.8) * 8;
      bird.rotation = Math.sin(state.elapsed * 3.8) * 0.05;
      bird.wingPhase += dt * 11;
      return;
    }

    if (state.mode === GAME_STATE.PLAYING) {
      const speed = getCurrentPipeSpeed();
      state.groundOffset = (state.groundOffset + speed * dt) % 32;
      state.cityOffset = (state.cityOffset + speed * 0.16 * dt) % LOGICAL_WIDTH;
      updateClouds(dt);

      bird.vy = Math.min(PHYSICS.MAX_FALL_SPEED, bird.vy + PHYSICS.GRAVITY * dt);
      bird.y += bird.vy * dt;

      let targetRotation;
      if (bird.vy < 40) {
        targetRotation = PHYSICS.MIN_ROTATION;
      } else {
        const fallRatio = Math.min(1, (bird.vy - 40) / 420);
        targetRotation =
          PHYSICS.MIN_ROTATION + fallRatio * (PHYSICS.MAX_ROTATION - PHYSICS.MIN_ROTATION);
      }
      const rotRate = bird.vy < 0 ? 15 : 7.5;
      bird.rotation += (targetRotation - bird.rotation) * (1 - Math.exp(-rotRate * dt));

      bird.flapBoost = Math.max(0, bird.flapBoost - dt * 2.4);
      bird.wingPhase += dt * (10 + bird.flapBoost * 16);

      updatePipes(dt, speed);

      if (checkCollisions()) {
        triggerGameOver();
      }
      return;
    }

    // GAME_OVER: let bird drop gently to the ground if hit in mid-air
    const floorCenterY = PLAYABLE_HEIGHT - 13;
    if (bird.y < floorCenterY) {
      bird.vy = Math.min(PHYSICS.MAX_FALL_SPEED, bird.vy + PHYSICS.GRAVITY * dt);
      bird.y = Math.min(floorCenterY, bird.y + bird.vy * dt);
      bird.rotation += (PHYSICS.MAX_ROTATION - bird.rotation) * (1 - Math.exp(-10 * dt));
    }
  }

  // ============================================================================
  // Canvas Rendering
  // ============================================================================

  function traceRoundedRect(targetCtx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    targetCtx.beginPath();
    targetCtx.moveTo(x + radius, y);
    targetCtx.lineTo(x + w - radius, y);
    targetCtx.quadraticCurveTo(x + w, y, x + w, y + radius);
    targetCtx.lineTo(x + w, y + h - radius);
    targetCtx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    targetCtx.lineTo(x + radius, y + h);
    targetCtx.quadraticCurveTo(x, y + h, x, y + h - radius);
    targetCtx.lineTo(x, y + radius);
    targetCtx.quadraticCurveTo(x, y, x + radius, y);
    targetCtx.closePath();
  }

  function drawSkyAndHorizon() {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, PLAYABLE_HEIGHT);
    skyGrad.addColorStop(0, '#3ca8d6');
    skyGrad.addColorStop(0.55, '#6cd0e8');
    skyGrad.addColorStop(1, '#bceff7');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, PLAYABLE_HEIGHT);

    const sunGrad = ctx.createRadialGradient(325, 86, 8, 325, 86, 82);
    sunGrad.addColorStop(0, 'rgba(255, 250, 210, 0.92)');
    sunGrad.addColorStop(0.35, 'rgba(255, 245, 180, 0.35)');
    sunGrad.addColorStop(1, 'rgba(255, 245, 180, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(325, 86, 82, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < clouds.length; i += 1) {
      drawCloud(clouds[i].x, clouds[i].y, clouds[i].scale);
    }

    drawHillsLayer(-state.cityOffset, PLAYABLE_HEIGHT);
    drawHillsLayer(LOGICAL_WIDTH - state.cityOffset, PLAYABLE_HEIGHT);
  }

  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(-22, 6, 15, 0, Math.PI * 2);
    ctx.arc(-4, -2, 20, 0, Math.PI * 2);
    ctx.arc(17, 4, 16, 0, Math.PI * 2);
    ctx.arc(32, 9, 11, 0, Math.PI * 2);
    ctx.fillRect(-24, 6, 56, 15);
    ctx.fill();

    ctx.fillStyle = 'rgba(216, 244, 252, 0.7)';
    traceRoundedRect(ctx, -28, 16, 66, 6, 3);
    ctx.fill();

    ctx.restore();
  }

  function drawHillsLayer(offsetX, baseY) {
    ctx.save();
    ctx.translate(offsetX, 0);

    ctx.fillStyle = '#97dbe3';
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(60, baseY - 68, 130, baseY - 22);
    ctx.quadraticCurveTo(210, baseY - 82, 290, baseY - 26);
    ctx.quadraticCurveTo(350, baseY - 64, 400, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#73c99b';
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= 400; x += 40) {
      const peak = 22 + ((x * 17) % 18);
      ctx.quadraticCurveTo(x + 20, baseY - peak, x + 40, baseY - 6);
    }
    ctx.lineTo(400, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawPipes() {
    const capWidth = DIFFICULTY.PIPE_CAP_WIDTH;
    const capHeight = DIFFICULTY.PIPE_CAP_HEIGHT;
    const width = DIFFICULTY.PIPE_WIDTH;
    const capOffset = (capWidth - width) / 2;

    for (let i = 0; i < pipes.length; i += 1) {
      const pipe = pipes[i];

      if (pipe.topHeight > 0) {
        drawPipeColumn(pipe.x, 0, width, Math.max(0, pipe.topHeight - capHeight));
        drawPipeCap(pipe.x - capOffset, pipe.topHeight - capHeight, capWidth, capHeight);
      }

      const bottomShaftY = pipe.bottomY + capHeight;
      const bottomShaftH = Math.max(0, PLAYABLE_HEIGHT - bottomShaftY);
      drawPipeColumn(pipe.x, bottomShaftY, width, bottomShaftH);
      drawPipeCap(pipe.x - capOffset, pipe.bottomY, capWidth, capHeight);
    }
  }

  function drawPipeColumn(x, y, w, h) {
    if (h <= 0) return;

    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#4fa828');
    grad.addColorStop(0.22, '#91e34b');
    grad.addColorStop(0.45, '#70c934');
    grad.addColorStop(0.82, '#449621');
    grad.addColorStop(1, '#317516');

    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x + 8, y, 7, h);

    ctx.strokeStyle = '#255213';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);
  }

  function drawPipeCap(x, y, w, h) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#58b72d');
    grad.addColorStop(0.22, '#9ef058');
    grad.addColorStop(0.48, '#76d138');
    grad.addColorStop(0.84, '#479c22');
    grad.addColorStop(1, '#307415');

    ctx.fillStyle = grad;
    traceRoundedRect(ctx, x, y, w, h, 5);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x + 9, y + 2, 8, h - 4);

    ctx.strokeStyle = '#255213';
    ctx.lineWidth = 2.5;
    traceRoundedRect(ctx, x, y, w, h, 5);
    ctx.stroke();
  }

  function drawGround() {
    const y = PLAYABLE_HEIGHT;

    const soilGrad = ctx.createLinearGradient(0, y, 0, LOGICAL_HEIGHT);
    soilGrad.addColorStop(0, '#ded195');
    soilGrad.addColorStop(0.35, '#d2c07a');
    soilGrad.addColorStop(1, '#b89f58');
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, y, LOGICAL_WIDTH, GROUND_HEIGHT);

    ctx.fillStyle = '#6ec93a';
    ctx.fillRect(0, y, LOGICAL_WIDTH, 20);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, LOGICAL_WIDTH, 16);
    ctx.clip();

    ctx.fillStyle = '#8de254';
    for (let sx = -32 - state.groundOffset; sx < LOGICAL_WIDTH + 32; sx += 32) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 16);
      ctx.lineTo(sx + 12, y);
      ctx.lineTo(sx + 24, y);
      ctx.lineTo(sx + 12, y + 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#499923';
    ctx.fillRect(0, y + 16, LOGICAL_WIDTH, 4);
    ctx.fillStyle = '#2c5c15';
    ctx.fillRect(0, y, LOGICAL_WIDTH, 2.5);

    ctx.fillStyle = 'rgba(130, 105, 52, 0.24)';
    for (let px = 18 - ((state.groundOffset * 1.5) % 48); px < LOGICAL_WIDTH + 48; px += 48) {
      ctx.beginPath();
      ctx.ellipse(px, y + 42, 6, 3.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(px + 22, y + 66, 4.5, 2.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles() {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBirdCrest(targetCtx, skin, elapsed) {
    if (skin.crest === 'swept') {
      targetCtx.fillStyle = skin.crestColor;
      targetCtx.strokeStyle = skin.outline;
      targetCtx.lineWidth = 1.8;
      targetCtx.beginPath();
      targetCtx.moveTo(-2, -12);
      targetCtx.quadraticCurveTo(-8, -22, -15, -18);
      targetCtx.quadraticCurveTo(-9, -14, -8, -11);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();
    } else if (skin.crest === 'flame') {
      targetCtx.fillStyle = skin.crestColor;
      targetCtx.strokeStyle = skin.outline;
      targetCtx.lineWidth = 1.7;
      targetCtx.beginPath();
      targetCtx.moveTo(-6, -11);
      targetCtx.lineTo(-10, -21);
      targetCtx.lineTo(-2, -15);
      targetCtx.lineTo(2, -23);
      targetCtx.lineTo(5, -12);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();
    } else if (skin.crest === 'crown') {
      targetCtx.fillStyle = skin.crestColor;
      targetCtx.strokeStyle = skin.outline;
      targetCtx.lineWidth = 1.7;
      targetCtx.beginPath();
      targetCtx.moveTo(-6, -12);
      targetCtx.lineTo(-8, -21);
      targetCtx.lineTo(-2, -16);
      targetCtx.lineTo(2, -22);
      targetCtx.lineTo(6, -16);
      targetCtx.lineTo(10, -20);
      targetCtx.lineTo(8, -11);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();
    } else if (skin.crest === 'halo') {
      const pulse = 1 + Math.sin(elapsed * 5) * 0.06;
      targetCtx.save();
      targetCtx.translate(1, -18);
      targetCtx.scale(pulse, pulse);
      targetCtx.strokeStyle = skin.crestColor;
      targetCtx.lineWidth = 2.6;
      targetCtx.beginPath();
      targetCtx.ellipse(0, 0, 10, 3.3, 0, 0, Math.PI * 2);
      targetCtx.stroke();
      targetCtx.restore();
    }
  }

  function renderBirdSprite(targetCtx, skin, opts) {
    targetCtx.save();
    targetCtx.translate(opts.x, opts.y);
    if (opts.scale && opts.scale !== 1) {
      targetCtx.scale(opts.scale, opts.scale);
    }
    targetCtx.rotate(opts.rotation || 0);

    // Golden aura on Golden Bird
    if (skin.crest === 'halo' && !opts.hideHalo) {
      const aura = targetCtx.createRadialGradient(0, 0, 8, 0, 0, 27);
      aura.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
      aura.addColorStop(1, 'rgba(254, 240, 138, 0)');
      targetCtx.fillStyle = aura;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 27, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Tail feathers
    targetCtx.fillStyle = skin.tail;
    targetCtx.strokeStyle = skin.outline;
    targetCtx.lineWidth = 2;
    targetCtx.beginPath();
    targetCtx.moveTo(-14, -2);
    targetCtx.lineTo(-23, -7);
    targetCtx.lineTo(-20, 0);
    targetCtx.lineTo(-24, 5);
    targetCtx.lineTo(-14, 5);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.stroke();

    // Crest / Crown / Halo
    drawBirdCrest(targetCtx, skin, opts.elapsed || 0);

    // Body gradient
    const bodyGrad = targetCtx.createRadialGradient(-3, -5, 3, 0, 0, 20);
    bodyGrad.addColorStop(0, skin.bodyTop);
    bodyGrad.addColorStop(0.6, skin.bodyMid);
    bodyGrad.addColorStop(1, skin.bodyDark);

    targetCtx.fillStyle = bodyGrad;
    targetCtx.beginPath();
    targetCtx.ellipse(0, 0, 18, 13.5, 0, 0, Math.PI * 2);
    targetCtx.fill();

    // Belly highlight
    targetCtx.fillStyle = skin.belly;
    targetCtx.beginPath();
    targetCtx.ellipse(1, 6, 11, 5.5, 0, 0, Math.PI * 2);
    targetCtx.fill();

    // Body outline
    targetCtx.strokeStyle = skin.outline;
    targetCtx.lineWidth = 2.4;
    targetCtx.beginPath();
    targetCtx.ellipse(0, 0, 18, 13.5, 0, 0, Math.PI * 2);
    targetCtx.stroke();

    // Expressive eye
    targetCtx.fillStyle = '#ffffff';
    targetCtx.beginPath();
    targetCtx.arc(8, -4.5, 6.2, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.lineWidth = 1.8;
    targetCtx.stroke();

    if (opts.isCrashed) {
      targetCtx.strokeStyle = '#1f2937';
      targetCtx.lineWidth = 2;
      targetCtx.beginPath();
      targetCtx.moveTo(6, -6.5);
      targetCtx.lineTo(10, -2.5);
      targetCtx.moveTo(10, -6.5);
      targetCtx.lineTo(6, -2.5);
      targetCtx.stroke();
    } else if (opts.isBlinking) {
      targetCtx.strokeStyle = '#1f2937';
      targetCtx.lineWidth = 2;
      targetCtx.beginPath();
      targetCtx.moveTo(5, -4.5);
      targetCtx.lineTo(11, -4.5);
      targetCtx.stroke();
    } else {
      targetCtx.fillStyle = '#18212b';
      targetCtx.beginPath();
      targetCtx.arc(9.5, -4.5, 2.7, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.fillStyle = '#ffffff';
      targetCtx.beginPath();
      targetCtx.arc(10.5, -5.6, 1, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Beak (upper + lower)
    targetCtx.fillStyle = skin.beakTop;
    targetCtx.strokeStyle = skin.outline;
    targetCtx.lineWidth = 1.8;
    targetCtx.beginPath();
    targetCtx.moveTo(13, -1);
    targetCtx.quadraticCurveTo(24, -1, 24, 3);
    targetCtx.lineTo(13, 4);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.stroke();

    targetCtx.fillStyle = skin.beakBottom;
    targetCtx.beginPath();
    targetCtx.moveTo(13, 4);
    targetCtx.lineTo(22, 4);
    targetCtx.quadraticCurveTo(20, 8, 13, 7.5);
    targetCtx.closePath();
    targetCtx.fill();
    targetCtx.stroke();

    // Animated flapping wing
    const wingYOffset = Math.sin(opts.wingPhase || 0) * 4.5;
    const wingAngle = Math.sin(opts.wingPhase || 0) * 0.35;
    targetCtx.save();
    targetCtx.translate(-3, 1 + wingYOffset * 0.35);
    targetCtx.rotate(wingAngle);

    targetCtx.fillStyle = skin.wing;
    targetCtx.strokeStyle = skin.outline;
    targetCtx.lineWidth = 2;
    targetCtx.beginPath();
    targetCtx.ellipse(0, 0, 9.5, 5.8, -0.15, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.stroke();
    targetCtx.restore();

    targetCtx.restore();
  }

  function drawBird() {
    const activeSkin = getSkinById(state.selectedBirdId);
    const isBlinking = bird.blinkTimer < 0 && state.mode !== GAME_STATE.GAME_OVER;

    renderBirdSprite(ctx, activeSkin, {
      x: bird.x,
      y: bird.y,
      rotation: bird.rotation,
      wingPhase: bird.wingPhase,
      isCrashed: state.mode === GAME_STATE.GAME_OVER,
      isBlinking,
      elapsed: state.elapsed,
    });
  }

  function render() {
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    ctx.save();
    if (state.shakeTime > 0) {
      const intensity = (state.shakeTime / 0.24) * 6;
      const sx = (Math.random() - 0.5) * intensity * 2;
      const sy = (Math.random() - 0.5) * intensity * 2;
      ctx.translate(sx, sy);
    }

    drawSkyAndHorizon();
    drawPipes();
    drawParticles();
    drawGround();
    drawBird();

    ctx.restore();

    if (state.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${state.flashAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
  }

  // ============================================================================
  // Animation Frame Loop
  // ============================================================================

  let lastFrameTime = performance.now();

  function gameLoop(now) {
    const rawDt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;

    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    update(dt);
    render();
    window.requestAnimationFrame(gameLoop);
  }

  // ============================================================================
  // Input & Event Listeners
  // ============================================================================

  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    flap();
  });

  // Prevent touch scrolling/zooming only on the gameplay canvas (keeps Bird Collection scrollable)
  canvas.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !e.repeat) {
      if (state.activeScreen === SCREEN.SETTINGS || state.activeScreen === SCREEN.COLLECTION) {
        goToHomeScreen();
      }
      return;
    }

    if (e.code === 'Space') {
      if (state.activeScreen === SCREEN.SETTINGS || state.activeScreen === SCREEN.COLLECTION) {
        return;
      }

      e.preventDefault();
      if (e.repeat) return;

      if (state.mode === GAME_STATE.HOME && state.activeScreen === SCREEN.HOME) {
        startGame();
      } else if (state.mode === GAME_STATE.PLAYING) {
        flap();
      } else if (
        state.mode === GAME_STATE.GAME_OVER &&
        performance.now() - state.gameOverAt >= RESTART_KEY_COOLDOWN_MS
      ) {
        startGame();
      }
      return;
    }

    if (e.code === 'KeyM' && !e.repeat) {
      toggleSound();
    }
  });

  // Home screen navigation
  playBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });

  openCollectionBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    navigateToScreen(SCREEN.COLLECTION);
  });

  openSettingsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    navigateToScreen(SCREEN.SETTINGS);
  });

  // Settings screen controls
  settingsBackBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToHomeScreen();
  });

  settingSoundSwitch.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSound();
  });

  settingVibrationSwitch.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleVibration();
  });

  // Bird Collection screen controls
  collectionBackBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToHomeScreen();
  });

  // Game Over screen controls
  restartBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });

  gameOverHomeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToHomeScreen();
  });

  // Quick Sound HUD button
  soundToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSound();
  });

  // Prevent pointerdown on interactive UI buttons from bubbling to canvas
  const interactiveButtons = [
    soundToggleBtn,
    playBtn,
    openCollectionBtn,
    openSettingsBtn,
    settingsBackBtn,
    settingSoundSwitch,
    settingVibrationSwitch,
    collectionBackBtn,
    restartBtn,
    gameOverHomeBtn,
  ];
  for (let i = 0; i < interactiveButtons.length; i += 1) {
    interactiveButtons[i].addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  window.addEventListener('resize', updateCanvasResolution);

  // ============================================================================
  // Initialization
  // ============================================================================

  updateCanvasResolution();
  syncAllUI();
  navigateToScreen(SCREEN.HOME);
  render();
  window.requestAnimationFrame(gameLoop);
})();
