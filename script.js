/**
 * Flappy Bird — 2D Arcade Game
 * Built with HTML5 Canvas and Vanilla JavaScript.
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
    START: 'START',
    PLAYING: 'PLAYING',
    GAME_OVER: 'GAME_OVER',
  });

  const PHYSICS = Object.freeze({
    GRAVITY: 1480,          // px/s^2
    FLAP_VELOCITY: -435,    // px/s
    INITIAL_HOP: -175,      // gentle upward hop when Play/Restart is clicked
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
  });

  const RESTART_KEY_COOLDOWN_MS = 450;
  const INPUT_DEBOUNCE_MS = 45;

  // Bird convex hitbox vertices in local coordinates (for accurate rotated SAT)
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
  const canvasStage = document.getElementById('canvas-stage');

  const liveScoreEl = document.getElementById('live-score');
  const soundToggleBtn = document.getElementById('sound-toggle');
  const iconSoundOn = soundToggleBtn.querySelector('.icon-sound-on');
  const iconSoundOff = soundToggleBtn.querySelector('.icon-sound-off');

  const startScreen = document.getElementById('start-screen');
  const startBestScoreEl = document.getElementById('start-best-score');
  const playBtn = document.getElementById('play-btn');

  const gameOverScreen = document.getElementById('game-over-screen');
  const finalScoreEl = document.getElementById('final-score');
  const gameOverBestScoreEl = document.getElementById('gameover-best-score');
  const newBestBadge = document.getElementById('new-best-badge');
  const medalBadge = document.getElementById('medal-badge');
  const medalNameEl = document.getElementById('medal-name');
  const restartBtn = document.getElementById('restart-btn');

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
      this.scheduleTone(ac, 'sine', 987.77, now, 0.075, 0.12);       // B5
      this.scheduleTone(ac, 'sine', 1318.51, now + 0.065, 0.14, 0.13); // E6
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
      this.scheduleTone(ac, 'triangle', 392.0, now, 0.11, 0.12);        // G4
      this.scheduleTone(ac, 'triangle', 329.63, now + 0.11, 0.11, 0.12); // E4
      this.scheduleTone(ac, 'triangle', 261.63, now + 0.22, 0.22, 0.14); // C4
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
  // Game State
  // ============================================================================

  const sound = new SoundEngine();

  const state = {
    mode: GAME_STATE.START,
    score: 0,
    bestScore: parseInt(readStorage(STORAGE_KEYS.BEST_SCORE, '0'), 10) || 0,
    isNewBest: false,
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

      // Award point once when bird passes pipe center
      if (!pipe.passed && pipe.x + DIFFICULTY.PIPE_WIDTH / 2 < bird.x) {
        pipe.passed = true;
        incrementScore();
      }

      // Remove off-screen pipes
      if (pipe.x + DIFFICULTY.PIPE_CAP_WIDTH < -12) {
        pipes.splice(i, 1);
      }
    }

    // Spawn next pipe pair at consistent spacing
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
    for (let i = 0; i < 4; i += 1) {
      particles.push({
        x: bird.x - 10 + (Math.random() - 0.5) * 6,
        y: bird.y + 4 + (Math.random() - 0.5) * 6,
        vx: -50 - Math.random() * 55,
        vy: 30 + Math.random() * 55,
        radius: 2.2 + Math.random() * 2,
        life: 0.32 + Math.random() * 0.12,
        maxLife: 0.44,
        color: '#ffffff',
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

    // Check AABB X and Y bounds first (also satisfies the 2 AABB axes of SAT)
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

    // Check rotated polygon edge normals (only 4 unique axes due to symmetry, check all edges cleanly)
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

    // Top boundary or ground collision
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
      // Broadphase X skip
      if (
        pipe.x - capOffset > bird.x + 24 ||
        pipe.x + DIFFICULTY.PIPE_WIDTH + capOffset < bird.x - 24
      ) {
        continue;
      }

      // Top pipe shaft + cap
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

      // Bottom pipe cap + shaft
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
  // Game Lifecycle & Scoring
  // ============================================================================

  function syncHudAndOverlays() {
    startBestScoreEl.textContent = String(state.bestScore);
    gameOverBestScoreEl.textContent = String(state.bestScore);

    iconSoundOn.toggleAttribute('hidden', !sound.enabled);
    iconSoundOff.toggleAttribute('hidden', sound.enabled);
    soundToggleBtn.setAttribute('aria-pressed', String(sound.enabled));
    soundToggleBtn.title = sound.enabled ? 'Sound On (M)' : 'Sound Off (M)';
  }

  function incrementScore() {
    state.score += 1;
    liveScoreEl.textContent = String(state.score);

    liveScoreEl.classList.remove('bump');
    // Force reflow so rapid consecutive scores re-trigger the CSS bump cleanly
    void liveScoreEl.offsetWidth;
    liveScoreEl.classList.add('bump');
    window.setTimeout(() => liveScoreEl.classList.remove('bump'), 140);

    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      state.isNewBest = true;
      writeStorage(STORAGE_KEYS.BEST_SCORE, state.bestScore);
    }

    sound.playScore();
    spawnScoreParticles();
  }

  function getMedalForScore(score) {
    if (score >= 40) return { tier: 'platinum', name: 'Sky Legend' };
    if (score >= 25) return { tier: 'gold', name: 'Gold Ace' };
    if (score >= 12) return { tier: 'silver', name: 'Silver Wing' };
    if (score >= 5) return { tier: 'bronze', name: 'Bronze Flyer' };
    return { tier: 'none', name: 'Rookie Flyer' };
  }

  function startGame() {
    sound.ensureContext();

    state.mode = GAME_STATE.PLAYING;
    state.score = 0;
    state.isNewBest = false;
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
    liveScoreEl.hidden = false;
    startScreen.hidden = true;
    gameOverScreen.hidden = true;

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

    const medal = getMedalForScore(state.score);
    medalBadge.setAttribute('data-tier', medal.tier);
    medalNameEl.textContent = medal.name;

    finalScoreEl.textContent = String(state.score);
    gameOverBestScoreEl.textContent = String(state.bestScore);
    newBestBadge.hidden = !state.isNewBest;

    liveScoreEl.hidden = true;
    gameOverScreen.hidden = false;
    syncHudAndOverlays();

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
    syncHudAndOverlays();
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

    // Bird eye blink timer
    bird.blinkTimer -= dt;
    if (bird.blinkTimer <= -0.11) {
      bird.blinkTimer = 2.4 + Math.random() * 2.5;
    }

    updateParticles(dt);

    if (state.mode === GAME_STATE.START) {
      const idleSpeed = 52;
      state.groundOffset = (state.groundOffset + idleSpeed * dt) % 32;
      state.cityOffset = (state.cityOffset + idleSpeed * 0.18 * dt) % LOGICAL_WIDTH;
      updateClouds(dt);

      // Gentle ready-to-play hover animation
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

      // Bird vertical physics
      bird.vy = Math.min(PHYSICS.MAX_FALL_SPEED, bird.vy + PHYSICS.GRAVITY * dt);
      bird.y += bird.vy * dt;

      // Smooth bird rotation based on vertical velocity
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

      // Wing speed responds to recent flaps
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

  function drawSkyAndHorizon() {
    // Rich sky-blue gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, PLAYABLE_HEIGHT);
    skyGrad.addColorStop(0, '#3ca8d6');
    skyGrad.addColorStop(0.55, '#6cd0e8');
    skyGrad.addColorStop(1, '#bceff7');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, PLAYABLE_HEIGHT);

    // Subtle warm sun glow
    const sunGrad = ctx.createRadialGradient(325, 86, 8, 325, 86, 82);
    sunGrad.addColorStop(0, 'rgba(255, 250, 210, 0.92)');
    sunGrad.addColorStop(0.35, 'rgba(255, 245, 180, 0.35)');
    sunGrad.addColorStop(1, 'rgba(255, 245, 180, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(325, 86, 82, 0, Math.PI * 2);
    ctx.fill();

    // Clouds
    for (let i = 0; i < clouds.length; i += 1) {
      drawCloud(clouds[i].x, clouds[i].y, clouds[i].scale);
    }

    // Distant parallax rolling hills + soft silhouettes
    drawHillsLayer(-state.cityOffset, PLAYABLE_HEIGHT);
    drawHillsLayer(LOGICAL_WIDTH - state.cityOffset, PLAYABLE_HEIGHT);
  }

  function traceRoundedRect(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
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
    traceRoundedRect(-28, 16, 66, 6, 3);
    ctx.fill();

    ctx.restore();
  }

  function drawHillsLayer(offsetX, baseY) {
    ctx.save();
    ctx.translate(offsetX, 0);

    // Back soft teal hills
    ctx.fillStyle = '#97dbe3';
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(60, baseY - 68, 130, baseY - 22);
    ctx.quadraticCurveTo(210, baseY - 82, 290, baseY - 26);
    ctx.quadraticCurveTo(350, baseY - 64, 400, baseY);
    ctx.closePath();
    ctx.fill();

    // Front lush sage bushes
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

      // Top pipe
      if (pipe.topHeight > 0) {
        drawPipeColumn(pipe.x, 0, width, Math.max(0, pipe.topHeight - capHeight));
        drawPipeCap(pipe.x - capOffset, pipe.topHeight - capHeight, capWidth, capHeight);
      }

      // Bottom pipe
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

    // Specular highlight strip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x + 8, y, 7, h);

    // Outline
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
    traceRoundedRect(x, y, w, h, 5);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x + 9, y + 2, 8, h - 4);

    ctx.strokeStyle = '#255213';
    ctx.lineWidth = 2.5;
    traceRoundedRect(x, y, w, h, 5);
    ctx.stroke();
  }

  function drawGround() {
    const y = PLAYABLE_HEIGHT;

    // Sandy soil body
    const soilGrad = ctx.createLinearGradient(0, y, 0, LOGICAL_HEIGHT);
    soilGrad.addColorStop(0, '#ded195');
    soilGrad.addColorStop(0.35, '#d2c07a');
    soilGrad.addColorStop(1, '#b89f58');
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, y, LOGICAL_WIDTH, GROUND_HEIGHT);

    // Top grass strip
    ctx.fillStyle = '#6ec93a';
    ctx.fillRect(0, y, LOGICAL_WIDTH, 20);

    // Scrolling diagonal stripes on the grass border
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

    // Grass border lines
    ctx.fillStyle = '#499923';
    ctx.fillRect(0, y + 16, LOGICAL_WIDTH, 4);
    ctx.fillStyle = '#2c5c15';
    ctx.fillRect(0, y, LOGICAL_WIDTH, 2.5);

    // Subtle pebbles in soil
    ctx.fillStyle = 'rgba(130, 105, 52, 0.24)';
    for (let px = 18 - (state.groundOffset * 1.5) % 48; px < LOGICAL_WIDTH + 48; px += 48) {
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

  function drawBird() {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.rotate(bird.rotation);

    // Tail feathers
    ctx.fillStyle = '#e07a16';
    ctx.strokeStyle = '#3d240c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(-23, -7);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-24, 5);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Plump bird body
    const bodyGrad = ctx.createRadialGradient(-3, -5, 3, 0, 0, 20);
    bodyGrad.addColorStop(0, '#ffe878');
    bodyGrad.addColorStop(0.6, '#f8b929');
    bodyGrad.addColorStop(1, '#e58317');

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft cream belly highlight
    ctx.fillStyle = 'rgba(255, 248, 214, 0.72)';
    ctx.beginPath();
    ctx.ellipse(1, 6, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body outline
    ctx.strokeStyle = '#3d240c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 13.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Expressive eye
    const isBlinking = bird.blinkTimer < 0 && state.mode !== GAME_STATE.GAME_OVER;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(8, -4.5, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (state.mode === GAME_STATE.GAME_OVER) {
      // Dizzy X eye on crash
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, -6.5);
      ctx.lineTo(10, -2.5);
      ctx.moveTo(10, -6.5);
      ctx.lineTo(6, -2.5);
      ctx.stroke();
    } else if (isBlinking) {
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(5, -4.5);
      ctx.lineTo(11, -4.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#18212b';
      ctx.beginPath();
      ctx.arc(9.5, -4.5, 2.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(10.5, -5.6, 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Orange beak (upper + lower)
    ctx.fillStyle = '#ff6b2b';
    ctx.strokeStyle = '#3d240c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(13, -1);
    ctx.quadraticCurveTo(24, -1, 24, 3);
    ctx.lineTo(13, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e04e16';
    ctx.beginPath();
    ctx.moveTo(13, 4);
    ctx.lineTo(22, 4);
    ctx.quadraticCurveTo(20, 8, 13, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated flapping wing
    const wingYOffset = Math.sin(bird.wingPhase) * 4.5;
    const wingAngle = Math.sin(bird.wingPhase) * 0.35;
    ctx.save();
    ctx.translate(-3, 1 + wingYOffset * 0.35);
    ctx.rotate(wingAngle);

    ctx.fillStyle = '#fff3b8';
    ctx.strokeStyle = '#3d240c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 5.8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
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

    // Collision flash overlay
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

    // Clamp dt to protect physics when tab loses focus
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

  // Prevent touch scrolling/zooming inside the game stage
  canvasStage.addEventListener(
    'touchstart',
    (e) => {
      if (e.target === canvas) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  canvasStage.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.repeat) return;

      if (state.mode === GAME_STATE.START) {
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

  playBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });

  restartBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
  });

  soundToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSound();
  });

  // Prevent pointerdown on buttons from bubbling to canvas/stage
  soundToggleBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  playBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  restartBtn.addEventListener('pointerdown', (e) => e.stopPropagation());

  window.addEventListener('resize', updateCanvasResolution);

  // ============================================================================
  // Initialization
  // ============================================================================

  updateCanvasResolution();
  syncHudAndOverlays();
  render();
  window.requestAnimationFrame(gameLoop);
})();
