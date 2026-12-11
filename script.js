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
    LEVEL_SELECT: 'levelselect',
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
    MAX_SPEED: 320,         // maximum pipe scroll speed (px/s)
    SPEED_STEP: 2.4,        // speed gained per point
    BASE_GAP: 164,          // starting vertical gap between pipes (px)
    MIN_GAP: 110,           // minimum vertical gap at high scores (px)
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
    SELECTED_LEVEL: 'flappy_bird_selected_level',
  });

  // ============================================================================
  // Power-Up Configuration
  // ============================================================================

  const POWERUP_TYPES = Object.freeze({
    SHIELD:     'shield',
    SLOW_MO:    'slowmo',
    MULTIPLIER: 'multiplier',
    BONUS:      'bonus',
  });

  const POWERUP_CONFIG = Object.freeze({
    [POWERUP_TYPES.SHIELD]: {
      color:       '#00e5ff',
      glowColor:   'rgba(0, 229, 255, 0.5)',
      label:       'SHIELD',
      icon:        'S',
      duration:    0,       // 0 = consumed on use (not time-based)
      bgColor:     '#003a4a',
    },
    [POWERUP_TYPES.SLOW_MO]: {
      color:       '#ffe066',
      glowColor:   'rgba(255, 224, 102, 0.5)',
      label:       'SLOW',
      icon:        '⏱',
      duration:    5,       // seconds
      bgColor:     '#3a2e00',
    },
    [POWERUP_TYPES.MULTIPLIER]: {
      color:       '#ff6ef7',
      glowColor:   'rgba(255, 110, 247, 0.5)',
      label:       'x2',
      icon:        '×2',
      duration:    8,       // seconds
      bgColor:     '#3a0038',
    },
    [POWERUP_TYPES.BONUS]: {
      color:       '#aaff66',
      glowColor:   'rgba(170, 255, 102, 0.5)',
      label:       '+5',
      icon:        '+5',
      duration:    0,       // instant
      bgColor:     '#1a3a00',
    },
  });

  const POWERUP_SPAWN_INTERVAL_MIN = 8;   // seconds between spawns (min)
  const POWERUP_SPAWN_INTERVAL_MAX = 15;  // seconds between spawns (max)
  const POWERUP_RADIUS = 13;              // collision / draw radius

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
    { minScore: 135, id: 'legend',  name: 'Legend'  },
    { minScore: 90,  id: 'master',  name: 'Master'  },
    { minScore: 60,  id: 'expert',  name: 'Expert'  },
    { minScore: 30,  id: 'skilled', name: 'Skilled' },
    { minScore: 15,  id: 'rookie',  name: 'Rookie'  },
    { minScore: 0,   id: 'beginner',name: 'Beginner'},
  ]);

  // ============================================================================
  // Level / Environment Themes
  // ============================================================================

  const LEVEL_THEMES = Object.freeze([
    {
      level: 1,
      minScore: 0,
      unlockScore: 0,
      name: 'Green Valley',
      speedBoost: 0,
      // Sky gradient stops [position, color]
      skyStops: [
        [0,    '#3ca8d6'],
        [0.55, '#6cd0e8'],
        [1,    '#bceff7'],
      ],
      sunColor: 'rgba(255, 250, 210, 0.92)',
      sunGlow: 'rgba(255, 245, 180, 0)',
      sunX: 325, sunY: 86,
      showClouds: true,
      // Hill colors: [far, near]
      hillFar: '#97dbe3',
      hillNear: '#73c99b',
      // Ground colors
      groundSoilTop: '#ded195',
      groundSoilBot: '#b89f58',
      groundTopStrip: '#6ec93a',
      groundPattern: '#8de254',
      groundEdge: '#499923',
      groundBorder: '#2c5c15',
      groundPebble: 'rgba(130, 105, 52, 0.24)',
      // Pipe colors: [shadeL, highlight, mid, shadeR, dark, outline, capShadeL, capHi, capMid, capR, capDark]
      pipeL: '#4fa828', pipeHi: '#91e34b', pipeMid: '#70c934',
      pipeR: '#449621', pipeDark: '#317516', pipeOutline: '#255213',
      capL: '#58b72d', capHi: '#9ef058', capMid: '#76d138',
      capR: '#479c22', capDark: '#307415',
      pipeShine: 'rgba(255, 255, 255, 0.28)',
      envParticleType: 'none',
    },
    {
      level: 2,
      minScore: 15,
      unlockScore: 15,
      name: 'Sunset Hills',
      speedBoost: 15,
      skyStops: [
        [0,    '#1a0a2e'],
        [0.22, '#6b2060'],
        [0.52, '#d9622b'],
        [0.78, '#f4a44a'],
        [1,    '#fce07a'],
      ],
      sunColor: 'rgba(255, 200, 100, 0.95)',
      sunGlow: 'rgba(255, 140, 50, 0)',
      sunX: 300, sunY: 110,
      showClouds: false,
      hillFar: '#8b3a62',
      hillNear: '#c05a2a',
      groundSoilTop: '#7a3a18',
      groundSoilBot: '#4a1e08',
      groundTopStrip: '#a04820',
      groundPattern: '#c06030',
      groundEdge: '#7a3010',
      groundBorder: '#3a1200',
      groundPebble: 'rgba(80, 30, 10, 0.3)',
      pipeL: '#9a4a10', pipeHi: '#e88038', pipeMid: '#c05a1a',
      pipeR: '#7a3808', pipeDark: '#4a2008', pipeOutline: '#3a1800',
      capL: '#b05a18', capHi: '#f09040', capMid: '#d06820',
      capR: '#8a4010', capDark: '#502200',
      pipeShine: 'rgba(255, 200, 150, 0.22)',
      envParticleType: 'glow',
    },
    {
      level: 3,
      minScore: 30,
      unlockScore: 30,
      name: 'Frozen Kingdom',
      speedBoost: 30,
      skyStops: [
        [0,    '#0d2b4a'],
        [0.4,  '#1a5f8a'],
        [0.75, '#8ed4f0'],
        [1,    '#d6f0fb'],
      ],
      sunColor: 'rgba(220, 240, 255, 0.85)',
      sunGlow: 'rgba(180, 220, 255, 0)',
      sunX: 70, sunY: 70,
      showClouds: false,
      hillFar: '#b8dff0',
      hillNear: '#dff4fc',
      groundSoilTop: '#c8e8f8',
      groundSoilBot: '#90c8e8',
      groundTopStrip: '#e8f8ff',
      groundPattern: '#ffffff',
      groundEdge: '#c0ddf0',
      groundBorder: '#8ab8d8',
      groundPebble: 'rgba(180, 210, 240, 0.4)',
      pipeL: '#3a8ab8', pipeHi: '#9adcf8', pipeMid: '#5aacd8',
      pipeR: '#287098', pipeDark: '#1a4868', pipeOutline: '#103050',
      capL: '#4a9ac8', capHi: '#b0eeff', capMid: '#70bce8',
      capR: '#3480a8', capDark: '#1e5878',
      pipeShine: 'rgba(220, 245, 255, 0.4)',
      envParticleType: 'snow',
    },
    {
      level: 4,
      minScore: 45,
      unlockScore: 45,
      name: 'Midnight Sky',
      speedBoost: 45,
      skyStops: [
        [0,    '#020814'],
        [0.4,  '#0d1a3a'],
        [0.75, '#1e1058'],
        [1,    '#160838'],
      ],
      sunColor: 'rgba(240, 240, 180, 0.95)',
      sunGlow: 'rgba(220, 220, 100, 0)',
      sunX: 310, sunY: 72,
      showClouds: false,
      hillFar: '#1a0a40',
      hillNear: '#0e0828',
      groundSoilTop: '#12082a',
      groundSoilBot: '#080418',
      groundTopStrip: '#1e0c40',
      groundPattern: '#280f50',
      groundEdge: '#14083a',
      groundBorder: '#080420',
      groundPebble: 'rgba(80, 40, 120, 0.3)',
      pipeL: '#5a1888', pipeHi: '#c060f8', pipeMid: '#8030c0',
      pipeR: '#3c1060', pipeDark: '#220840', pipeOutline: '#100428',
      capL: '#6a20a0', capHi: '#d070ff', capMid: '#9040d8',
      capR: '#4a1878', capDark: '#280c50',
      pipeShine: 'rgba(200, 160, 255, 0.28)',
      envParticleType: 'stars',
    },
    {
      level: 5,
      minScore: 60,
      unlockScore: 60,
      name: 'Lava World',
      speedBoost: 60,
      skyStops: [
        [0,    '#0a0000'],
        [0.3,  '#3a0800'],
        [0.65, '#8a1a00'],
        [1,    '#d04000'],
      ],
      sunColor: 'rgba(255, 140, 20, 0.98)',
      sunGlow: 'rgba(255, 60, 0, 0)',
      sunX: 200, sunY: 100,
      showClouds: false,
      hillFar: '#3a0800',
      hillNear: '#1a0400',
      groundSoilTop: '#2a0800',
      groundSoilBot: '#0e0200',
      groundTopStrip: '#3a0c00',
      groundPattern: '#601800',
      groundEdge: '#1e0400',
      groundBorder: '#0e0000',
      groundPebble: 'rgba(180, 60, 0, 0.35)',
      pipeL: '#5a0800', pipeHi: '#d04010', pipeMid: '#882000',
      pipeR: '#3a0400', pipeDark: '#220200', pipeOutline: '#100000',
      capL: '#6a0a00', capHi: '#e05020', capMid: '#a02800',
      capR: '#440600', capDark: '#280200',
      pipeShine: 'rgba(255, 140, 60, 0.22)',
      envParticleType: 'embers',
    },
    {
      level: 6,
      minScore: 75,
      unlockScore: 75,
      name: 'Ocean Adventure',
      speedBoost: 75,
      skyStops: [
        [0,    '#0a3d5c'],
        [0.4,  '#1a6ea8'],
        [0.75, '#3aa4d8'],
        [1,    '#7dd3f0'],
      ],
      sunColor: 'rgba(255, 240, 180, 0.9)',
      sunGlow: 'rgba(255, 220, 100, 0)',
      sunX: 310, sunY: 85,
      showClouds: true,
      hillFar: '#1a567a',
      hillNear: '#2a7aa8',
      groundSoilTop: '#2a5570',
      groundSoilBot: '#1a3848',
      groundTopStrip: '#3a85b8',
      groundPattern: '#5aa5d8',
      groundEdge: '#2a6590',
      groundBorder: '#1a4560',
      groundPebble: 'rgba(100, 150, 180, 0.35)',
      pipeL: '#1a608a', pipeHi: '#5ab8e8', pipeMid: '#3a90c8',
      pipeR: '#1a4868', pipeDark: '#0a3050', pipeOutline: '#082030',
      capL: '#2a709a', capHi: '#6ac8f8', capMid: '#4aa0d8',
      capR: '#1a5878', capDark: '#0a3850',
      pipeShine: 'rgba(180, 230, 255, 0.35)',
      envParticleType: 'bubbles',
    },
    {
      level: 7,
      minScore: 90,
      unlockScore: 90,
      name: 'Enchanted Forest',
      speedBoost: 90,
      skyStops: [
        [0,    '#1a2838'],
        [0.4,  '#2a4858'],
        [0.75, '#5a8878'],
        [1,    '#8ac898'],
      ],
      sunColor: 'rgba(180, 255, 180, 0.7)',
      sunGlow: 'rgba(120, 255, 120, 0)',
      sunX: 90, sunY: 95,
      showClouds: false,
      hillFar: '#3a5848',
      hillNear: '#5a8868',
      groundSoilTop: '#3a5040',
      groundSoilBot: '#2a3828',
      groundTopStrip: '#4a7850',
      groundPattern: '#6aa870',
      groundEdge: '#3a5840',
      groundBorder: '#2a3820',
      groundPebble: 'rgba(80, 120, 80, 0.4)',
      pipeL: '#2a5838', pipeHi: '#6ac878', pipeMid: '#4a9858',
      pipeR: '#1a4028', pipeDark: '#0a2818', pipeOutline: '#051810',
      capL: '#3a6848', capHi: '#7ad888', capMid: '#5aa868',
      capR: '#2a5038', capDark: '#1a3020',
      pipeShine: 'rgba(180, 255, 180, 0.3)',
      envParticleType: 'fireflies',
    },
    {
      level: 8,
      minScore: 105,
      unlockScore: 105,
      name: 'Cosmic Galaxy',
      speedBoost: 105,
      skyStops: [
        [0,    '#000510'],
        [0.3,  '#0a0a28'],
        [0.65, '#1a1548'],
        [1,    '#2a1a58'],
      ],
      sunColor: 'rgba(255, 200, 255, 0.85)',
      sunGlow: 'rgba(200, 100, 255, 0)',
      sunX: 280, sunY: 70,
      showClouds: false,
      hillFar: '#0a0520',
      hillNear: '#05000a',
      groundSoilTop: '#0a0518',
      groundSoilBot: '#050008',
      groundTopStrip: '#1a0a38',
      groundPattern: '#2a1558',
      groundEdge: '#0a0528',
      groundBorder: '#050010',
      groundPebble: 'rgba(120, 80, 180, 0.35)',
      pipeL: '#1a0a38', pipeHi: '#8a60d8', pipeMid: '#5a30a8',
      pipeR: '#0a0520', pipeDark: '#050010', pipeOutline: '#020008',
      capL: '#2a1548', capHi: '#9a70e8', capMid: '#6a40b8',
      capR: '#1a0a30', capDark: '#0a0518',
      pipeShine: 'rgba(200, 150, 255, 0.28)',
      envParticleType: 'nebula',
    },
    {
      level: 9,
      minScore: 120,
      unlockScore: 120,
      name: 'Desert Kingdom',
      speedBoost: 120,
      skyStops: [
        [0,    '#d87820'],
        [0.4,  '#f8a840'],
        [0.75, '#fcc870'],
        [1,    '#ffe8a8'],
      ],
      sunColor: 'rgba(255, 240, 180, 0.95)',
      sunGlow: 'rgba(255, 200, 80, 0)',
      sunX: 300, sunY: 60,
      showClouds: false,
      hillFar: '#c88820',
      hillNear: '#e8a838',
      groundSoilTop: '#c89040',
      groundSoilBot: '#98682a',
      groundTopStrip: '#d8a850',
      groundPattern: '#f8c878',
      groundEdge: '#a87830',
      groundBorder: '#785820',
      groundPebble: 'rgba(180, 140, 80, 0.4)',
      pipeL: '#a87028', pipeHi: '#f8c870', pipeMid: '#d8a848',
      pipeR: '#886020', pipeDark: '#604018', pipeOutline: '#402810',
      capL: '#b88038', capHi: '#ffd888', capMid: '#e8b858',
      capR: '#987028', capDark: '#684818',
      pipeShine: 'rgba(255, 240, 180, 0.3)',
      envParticleType: 'sand',
    },
    {
      level: 10,
      minScore: 135,
      unlockScore: 135,
      name: 'Sky Kingdom',
      speedBoost: 135,
      skyStops: [
        [0,    '#c8e8ff'],
        [0.4,  '#e8f4ff'],
        [0.75, '#f8fcff'],
        [1,    '#ffffff'],
      ],
      sunColor: 'rgba(255, 250, 220, 0.95)',
      sunGlow: 'rgba(255, 240, 180, 0)',
      sunX: 70, sunY: 80,
      showClouds: true,
      hillFar: '#d8e8f8',
      hillNear: '#e8f4ff',
      groundSoilTop: '#e8f0f8',
      groundSoilBot: '#c8d8e8',
      groundTopStrip: '#f0f8ff',
      groundPattern: '#ffffff',
      groundEdge: '#d8e8f8',
      groundBorder: '#b8c8d8',
      groundPebble: 'rgba(200, 220, 240, 0.35)',
      pipeL: '#c8d8f8', pipeHi: '#ffffff', pipeMid: '#e8f4ff',
      pipeR: '#a8c8e8', pipeDark: '#88a8c8', pipeOutline: '#6888a8',
      capL: '#d8e8ff', capHi: '#ffffff', capMid: '#f0f8ff',
      capR: '#b8d8f8', capDark: '#98b8d8',
      pipeShine: 'rgba(255, 255, 255, 0.5)',
      envParticleType: 'clouds',
    },
  ]);

  function getLevelForScore(score) {
    for (let i = LEVEL_THEMES.length - 1; i >= 0; i -= 1) {
      if (score >= LEVEL_THEMES[i].minScore) {
        return LEVEL_THEMES[i];
      }
    }
    return LEVEL_THEMES[0];
  }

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
  const levelPillEl = document.getElementById('level-pill');
  const levelNumEl = document.getElementById('level-num');
  const levelNameEl = document.getElementById('level-name');
  const soundToggleBtn = document.getElementById('sound-toggle');
  const iconSoundOn = soundToggleBtn.querySelector('.icon-sound-on');
  const iconSoundOff = soundToggleBtn.querySelector('.icon-sound-off');

  const unlockToastEl = document.getElementById('unlock-toast');
  const unlockToastNameEl = document.getElementById('unlock-toast-name');

  // Home Screen
  const homeScreen = document.getElementById('home-screen');
  const homeBestScoreEl = document.getElementById('home-best-score');
  const homeRankEl = document.getElementById('home-rank');
  const playBtn = document.getElementById('play-btn');
  const openCollectionBtn = document.getElementById('open-collection-btn');
  const openLevelSelectBtn = document.getElementById('open-level-select-btn');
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

  // Level Select Screen
  const levelSelectScreen = document.getElementById('level-select-screen');
  const levelSelectBackBtn = document.getElementById('level-select-back-btn');
  const levelProgressEl = document.getElementById('level-progress');
  const levelGridEl = document.getElementById('level-grid');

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

  function loadInitialSelectedLevel(bestScore) {
    const storedLevel = parseInt(readStorage(STORAGE_KEYS.SELECTED_LEVEL, '1'), 10) || 1;
    const theme = LEVEL_THEMES.find((t) => t.level === storedLevel);
    if (theme && bestScore >= theme.unlockScore) {
      return theme;
    }
    writeStorage(STORAGE_KEYS.SELECTED_LEVEL, '1');
    return LEVEL_THEMES[0];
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
  const initialSelectedLevel = loadInitialSelectedLevel(initialBestScore);

  const state = {
    mode: GAME_STATE.HOME,
    activeScreen: SCREEN.HOME,
    score: 0,
    bestScore: initialBestScore,
    isNewBest: false,
    unlockedBirds: initialUnlockedBirds,
    selectedBirdId: initialSelectedBirdId,
    selectedStartLevel: initialSelectedLevel,  // chosen start environment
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
    // Level / environment
    currentLevel: LEVEL_THEMES[0],
    prevLevel: LEVEL_THEMES[0],
    levelTransition: 0,
    levelTransitionName: '',
    levelTransitionNum: 1,
    bgBlendAlpha: 0,
    // Power-ups (active effects)
    shieldActive: false,
    slowMoActive: false,
    slowMoTimer: 0,
    multiplierActive: false,
    multiplierTimer: 0,
    // Power-up spawn timer
    nextPowerupIn: POWERUP_SPAWN_INTERVAL_MIN + Math.random() * (POWERUP_SPAWN_INTERVAL_MAX - POWERUP_SPAWN_INTERVAL_MIN),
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
  const envParticles = []; // Environmental: snow, stars, embers, glow
  const powerups = [];     // Active collectible power-ups on screen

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
    const boost = state.currentLevel ? state.currentLevel.speedBoost : 0;
    const base = Math.min(
      DIFFICULTY.MAX_SPEED,
      DIFFICULTY.BASE_SPEED + boost + state.score * DIFFICULTY.SPEED_STEP
    );
    return state.slowMoActive ? base * 0.4 : base;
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
  // Power-Up System
  // ============================================================================

  function spawnPowerup() {
    const types = [
      POWERUP_TYPES.SHIELD,
      POWERUP_TYPES.SLOW_MO,
      POWERUP_TYPES.MULTIPLIER,
      POWERUP_TYPES.BONUS,
    ];
    const type = types[Math.floor(Math.random() * types.length)];

    // Find the rightmost pipe that is off-screen or near the right edge
    // so the power-up enters with that pipe pair
    let targetPipe = null;
    for (let i = pipes.length - 1; i >= 0; i -= 1) {
      if (pipes[i].x > LOGICAL_WIDTH * 0.5) {
        targetPipe = pipes[i];
        break;
      }
    }

    // Fall back to any pipe ahead of the bird
    if (!targetPipe) {
      for (let i = 0; i < pipes.length; i += 1) {
        if (pipes[i].x > bird.x + 80) {
          targetPipe = pipes[i];
          break;
        }
      }
    }

    // No usable pipe found — skip spawn
    if (!targetPipe) return;

    // Calculate safe Y inside the pipe gap
    const gapTop    = targetPipe.topHeight;        // bottom of top pipe
    const gapBottom = targetPipe.bottomY;          // top of bottom pipe
    const gapHeight = gapBottom - gapTop;

    // Need enough room: 2 * POWERUP_RADIUS clearance from each edge
    const margin    = POWERUP_RADIUS + 8;
    const safeTop   = gapTop + margin;
    const safeBot   = gapBottom - margin;

    if (safeBot <= safeTop) {
      // Gap too tight for the power-up — skip
      return;
    }

    const gapCenter = (safeTop + safeBot) / 2;
    const halfRange = (safeBot - safeTop) / 2;
    const y = gapCenter + (Math.random() - 0.5) * halfRange;

    // Place power-up horizontally at the center of the pipe gap
    const x = targetPipe.x + DIFFICULTY.PIPE_WIDTH / 2;

    powerups.push({ type, x, y, collected: false });
  }

  function updatePowerups(dt, speed) {
    // Countdown spawn timer
    if (state.mode === GAME_STATE.PLAYING) {
      state.nextPowerupIn -= dt;
      if (state.nextPowerupIn <= 0) {
        spawnPowerup();
        state.nextPowerupIn = POWERUP_SPAWN_INTERVAL_MIN + Math.random() * (POWERUP_SPAWN_INTERVAL_MAX - POWERUP_SPAWN_INTERVAL_MIN);
      }
    }

    // Update power-up positions
    for (let i = powerups.length - 1; i >= 0; i -= 1) {
      const pu = powerups[i];
      pu.x -= speed * dt;

      // Check collection
      if (!pu.collected) {
        const dx = pu.x - bird.x;
        const dy = pu.y - bird.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < POWERUP_RADIUS + 14) {
          pu.collected = true;
          collectPowerup(pu.type);
        }
      }

      // Remove off-screen
      if (pu.x < -50) {
        powerups.splice(i, 1);
      }
    }

    // Update active power-up timers
    if (state.slowMoActive) {
      state.slowMoTimer -= dt;
      if (state.slowMoTimer <= 0) {
        state.slowMoActive = false;
        state.slowMoTimer = 0;
      }
    }

    if (state.multiplierActive) {
      state.multiplierTimer -= dt;
      if (state.multiplierTimer <= 0) {
        state.multiplierActive = false;
        state.multiplierTimer = 0;
      }
    }
  }

  function collectPowerup(type) {
    sound.playUnlock();
    vibration.vibrateUnlock();

    switch (type) {
      case POWERUP_TYPES.SHIELD:
        state.shieldActive = true;
        break;

      case POWERUP_TYPES.SLOW_MO:
        state.slowMoActive = true;
        state.slowMoTimer = POWERUP_CONFIG[type].duration;
        break;

      case POWERUP_TYPES.MULTIPLIER:
        state.multiplierActive = true;
        state.multiplierTimer = POWERUP_CONFIG[type].duration;
        break;

      case POWERUP_TYPES.BONUS:
        // Grant +5 points instantly
        for (let i = 0; i < 5; i += 1) {
          incrementScore();
        }
        break;
    }

    // Spawn collection particles
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8;
      const speed = 60 + Math.random() * 40;
      particles.push({
        x: bird.x,
        y: bird.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        radius: 2 + Math.random() * 1.5,
        life: 0.4,
        maxLife: 0.4,
        color: POWERUP_CONFIG[type].color,
      });
    }
  }

  function drawPowerups() {
    for (let i = 0; i < powerups.length; i += 1) {
      const pu = powerups[i];
      if (pu.collected) continue;

      const cfg = POWERUP_CONFIG[pu.type];
      const pulse = 0.9 + Math.sin(state.elapsed * 6) * 0.1;

      // Outer glow
      const glow = ctx.createRadialGradient(pu.x, pu.y, 0, pu.x, pu.y, POWERUP_RADIUS * 2.2);
      glow.addColorStop(0, cfg.glowColor);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, POWERUP_RADIUS * 2.2 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Core circle
      ctx.fillStyle = cfg.bgColor;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, POWERUP_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      // Icon border
      ctx.strokeStyle = cfg.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, POWERUP_RADIUS, 0, Math.PI * 2);
      ctx.stroke();

      // Icon text
      ctx.fillStyle = cfg.color;
      ctx.font = '900 11px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.icon, pu.x, pu.y);
    }
  }

  function drawPowerupHUD() {
    const indicators = [];
    if (state.shieldActive) indicators.push({ cfg: POWERUP_CONFIG[POWERUP_TYPES.SHIELD], time: null });
    if (state.slowMoActive) indicators.push({ cfg: POWERUP_CONFIG[POWERUP_TYPES.SLOW_MO], time: state.slowMoTimer });
    if (state.multiplierActive) indicators.push({ cfg: POWERUP_CONFIG[POWERUP_TYPES.MULTIPLIER], time: state.multiplierTimer });

    if (indicators.length === 0) return;

    const startX = 16;
    const startY = PLAYABLE_HEIGHT + 10;
    const spacing = 70;

    for (let i = 0; i < indicators.length; i += 1) {
      const { cfg, time } = indicators[i];
      const x = startX + i * spacing;
      const y = startY;

      // Background panel
      ctx.fillStyle = 'rgba(10, 20, 36, 0.7)';
      traceRoundedRect(ctx, x, y, 64, 24, 8);
      ctx.fill();

      // Icon
      ctx.fillStyle = cfg.color;
      ctx.font = '900 10px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.icon, x + 6, y + 12);

      // Label or timer
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 9px "Trebuchet MS", system-ui, sans-serif';
      ctx.textAlign = 'right';
      if (time !== null) {
        ctx.fillText(Math.ceil(time) + 's', x + 58, y + 12);
      } else {
        ctx.fillText(cfg.label, x + 58, y + 12);
      }
    }
  }

  function resetPowerups() {
    powerups.length = 0;
    state.shieldActive = false;
    state.slowMoActive = false;
    state.slowMoTimer = 0;
    state.multiplierActive = false;
    state.multiplierTimer = 0;
    state.nextPowerupIn = POWERUP_SPAWN_INTERVAL_MIN + Math.random() * (POWERUP_SPAWN_INTERVAL_MAX - POWERUP_SPAWN_INTERVAL_MIN);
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

    homeBestScoreEl.textContent = String(state.bestScore);
    homeRankEl.textContent = rank.name;
    homeRankEl.setAttribute('data-rank', rank.id);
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
    levelSelectScreen.hidden = targetScreen !== SCREEN.LEVEL_SELECT;
    gameOverScreen.hidden = targetScreen !== SCREEN.GAME_OVER;

    const showQuickSoundBtn =
      targetScreen === SCREEN.HOME ||
      targetScreen === SCREEN.GAME ||
      targetScreen === SCREEN.GAME_OVER;
    soundToggleBtn.hidden = !showQuickSoundBtn;

    liveScoreEl.hidden = targetScreen !== SCREEN.GAME;
    levelPillEl.hidden = targetScreen !== SCREEN.GAME;

    if (targetScreen === SCREEN.HOME) {
      syncHomeScreen();
    } else if (targetScreen === SCREEN.COLLECTION) {
      birdGridEl.scrollTop = 0;
      renderBirdCollection();
    } else if (targetScreen === SCREEN.SETTINGS) {
      syncSettingsUI();
    } else if (targetScreen === SCREEN.LEVEL_SELECT) {
      levelGridEl.scrollTop = 0;
      renderLevelSelection();
    }
  }

  function goToHomeScreen() {
    state.mode = GAME_STATE.HOME;
    state.flashAlpha = 0;
    state.shakeTime = 0;
    pipes.length = 0;
    particles.length = 0;
    resetPowerups();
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
  // Level Selection Screen
  // ============================================================================

  function renderLevelSelection() {
    // Count how many levels are unlocked based on bestScore
    let unlockedCount = 0;
    for (let i = 0; i < LEVEL_THEMES.length; i += 1) {
      if (state.bestScore >= LEVEL_THEMES[i].unlockScore) {
        unlockedCount += 1;
      }
    }
    levelProgressEl.textContent = `${unlockedCount}/${LEVEL_THEMES.length}`;
    levelGridEl.innerHTML = '';

    for (let i = 0; i < LEVEL_THEMES.length; i += 1) {
      const lvl = LEVEL_THEMES[i];
      const isUnlocked = state.bestScore >= lvl.unlockScore;
      const isSelected = isUnlocked && state.selectedStartLevel.level === lvl.level;

      const card = document.createElement('article');
      card.className = 'level-card';
      card.setAttribute('role', 'listitem');
      card.dataset.level = lvl.level;
      if (!isUnlocked) card.classList.add('is-locked');
      if (isSelected) card.classList.add('is-selected');

      // Preview gradient box
      const previewWrap = document.createElement('div');
      previewWrap.className = 'level-preview-wrap';

      const preview = document.createElement('div');
      preview.className = 'level-preview';
      preview.setAttribute('data-level', lvl.level);
      preview.setAttribute('aria-label', `${lvl.name} preview`);
      previewWrap.appendChild(preview);

      const lockBadge = document.createElement('div');
      lockBadge.className = 'level-lock-badge';
      lockBadge.hidden = isUnlocked;
      lockBadge.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2zm-7-2a2 2 0 1 1 4 0v2h-4V7z" fill="currentColor"/></svg>';
      previewWrap.appendChild(lockBadge);

      const nameEl = document.createElement('h3');
      nameEl.className = 'level-card-name';
      nameEl.textContent = lvl.name;

      const reqEl = document.createElement('span');
      reqEl.className = 'level-card-req';
      reqEl.textContent =
        lvl.unlockScore === 0 ? 'Default' : `Best Score: ${lvl.unlockScore}`;

      const statusPill = document.createElement('span');
      statusPill.className = 'level-status-pill';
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
      actionBtn.className = 'level-select-btn';

      if (!isUnlocked) {
        actionBtn.disabled = true;
        actionBtn.textContent = `Need ${lvl.unlockScore}+`;
      } else if (isSelected) {
        actionBtn.disabled = true;
        actionBtn.classList.add('btn-selected');
        actionBtn.textContent = 'Selected';
      } else {
        actionBtn.textContent = 'Select';
        actionBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectStartLevel(lvl.level);
        });
      }

      card.appendChild(previewWrap);
      card.appendChild(nameEl);
      card.appendChild(reqEl);
      card.appendChild(statusPill);
      card.appendChild(actionBtn);
      levelGridEl.appendChild(card);
    }
  }

  function selectStartLevel(levelNum) {
    const theme = LEVEL_THEMES.find((t) => t.level === levelNum);
    if (!theme || state.bestScore < theme.unlockScore) return;

    state.selectedStartLevel = theme;
    writeStorage(STORAGE_KEYS.SELECTED_LEVEL, String(levelNum));
    syncHomeScreen();
    renderLevelSelection();
  }

  // ============================================================================
  // Game Lifecycle & Scoring
  // ============================================================================

  function incrementScore() {
    const points = state.multiplierActive ? 2 : 1;
    state.score += points;
    liveScoreEl.textContent = String(state.score);

    liveScoreEl.classList.remove('bump');
    void liveScoreEl.offsetWidth;
    liveScoreEl.classList.add('bump');
    window.setTimeout(() => liveScoreEl.classList.remove('bump'), 140);

    // Check for level progression (never go backward)
    const newLevel = getLevelForScore(state.score);
    if (newLevel.level > state.currentLevel.level) {
      triggerLevelTransition(newLevel);
    }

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

    // Start from the player's chosen level
    const startTheme = state.selectedStartLevel || LEVEL_THEMES[0];
    state.currentLevel = startTheme;
    state.prevLevel = startTheme;
    state.levelTransition = 0;
    state.bgBlendAlpha = 1;
    levelNumEl.textContent = startTheme.level;
    levelNameEl.textContent = startTheme.name;
    levelPillEl.setAttribute('data-level', startTheme.level);
    resetEnvParticles(startTheme);

    pipes.length = 0;
    particles.length = 0;
    resetPowerups();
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

    updateLevelTransition(dt);

    bird.blinkTimer -= dt;
    if (bird.blinkTimer <= -0.11) {
      bird.blinkTimer = 2.4 + Math.random() * 2.5;
    }

    updateParticles(dt);
    updateEnvParticles(dt, state.currentLevel);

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
      updatePowerups(dt, speed);

      if (checkCollisions()) {
        if (state.shieldActive) {
          // Shield absorbs the hit
          state.shieldActive = false;
          state.flashAlpha = 0.3;
          vibration.vibrateMilestone();
          // Push bird up slightly to escape the pipe
          bird.vy = PHYSICS.FLAP_VELOCITY * 0.6;
        } else {
          triggerGameOver();
        }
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

  // ============================================================================
  // Environment Particle System (snow / stars / embers / glow)
  // ============================================================================

  function spawnEnvParticles(theme) {
    const type = theme.envParticleType;
    if (type === 'snow') {
      // Seed initial snowflakes across the screen
      for (let i = 0; i < 42; i += 1) {
        envParticles.push({
          type: 'snow',
          x: Math.random() * LOGICAL_WIDTH,
          y: Math.random() * PLAYABLE_HEIGHT,
          r: 1.4 + Math.random() * 2.2,
          speed: 28 + Math.random() * 38,
          drift: (Math.random() - 0.5) * 18,
          life: 1,
        });
      }
    } else if (type === 'stars') {
      // Seed a star-field — fixed positions, only twinkle phase varies
      for (let i = 0; i < 55; i += 1) {
        envParticles.push({
          type: 'star',
          x: Math.random() * LOGICAL_WIDTH,
          y: Math.random() * PLAYABLE_HEIGHT * 0.78,
          r: 0.8 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          speed: 0.9 + Math.random() * 1.8,
        });
      }
    } else if (type === 'embers') {
      for (let i = 0; i < 28; i += 1) {
        envParticles.push({
          type: 'ember',
          x: Math.random() * LOGICAL_WIDTH,
          y: PLAYABLE_HEIGHT * (0.4 + Math.random() * 0.6),
          vx: (Math.random() - 0.5) * 30,
          vy: -(18 + Math.random() * 45),
          r: 1.2 + Math.random() * 1.8,
          life: Math.random(),
          maxLife: 0.8 + Math.random() * 1.2,
          color: Math.random() < 0.5 ? '#ff8c20' : '#ffcc40',
        });
      }
    } else if (type === 'glow') {
      // Sunset glow motes — slow horizontal drifters
      for (let i = 0; i < 18; i += 1) {
        envParticles.push({
          type: 'glow',
          x: Math.random() * LOGICAL_WIDTH,
          y: PLAYABLE_HEIGHT * (0.2 + Math.random() * 0.65),
          r: 2.5 + Math.random() * 3.5,
          vx: 4 + Math.random() * 12,
          vy: (Math.random() - 0.5) * 6,
          life: Math.random(),
          maxLife: 2.5 + Math.random() * 2,
          color: Math.random() < 0.5 ? 'rgba(255,180,80,' : 'rgba(255,120,60,',
        });
      }
    } else if (type === 'bubbles') {
      // Ocean bubbles rising up
      for (let i = 0; i < 22; i += 1) {
        envParticles.push({
          type: 'bubble',
          x: Math.random() * LOGICAL_WIDTH,
          y: PLAYABLE_HEIGHT * (0.3 + Math.random() * 0.7),
          r: 1.5 + Math.random() * 3,
          speed: 20 + Math.random() * 30,
          drift: (Math.random() - 0.5) * 10,
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (type === 'fireflies') {
      // Enchanted Forest fireflies
      for (let i = 0; i < 20; i += 1) {
        envParticles.push({
          type: 'firefly',
          x: Math.random() * LOGICAL_WIDTH,
          y: PLAYABLE_HEIGHT * (0.2 + Math.random() * 0.65),
          r: 1.5 + Math.random() * 2,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 18,
          phase: Math.random() * Math.PI * 2,
          speed: 2 + Math.random() * 2.5,
          color: Math.random() < 0.5 ? '#aaff66' : '#66ffaa',
        });
      }
    } else if (type === 'nebula') {
      // Cosmic Galaxy: colorful nebula dots + extra stars
      for (let i = 0; i < 60; i += 1) {
        const colors = ['#ff66aa', '#aa66ff', '#6688ff', '#66ffcc'];
        envParticles.push({
          type: 'star',
          x: Math.random() * LOGICAL_WIDTH,
          y: Math.random() * PLAYABLE_HEIGHT * 0.85,
          r: 0.5 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.5,
          color: i < 45 ? '#ffffee' : colors[Math.floor(Math.random() * colors.length)],
        });
      }
    } else if (type === 'sand') {
      // Desert: sand particles blowing left
      for (let i = 0; i < 35; i += 1) {
        envParticles.push({
          type: 'sand',
          x: Math.random() * LOGICAL_WIDTH,
          y: PLAYABLE_HEIGHT * (0.5 + Math.random() * 0.5),
          r: 1 + Math.random() * 1.5,
          speed: 50 + Math.random() * 60,
          drift: (Math.random() - 0.5) * 15,
          alpha: 0.3 + Math.random() * 0.5,
        });
      }
    } else if (type === 'clouds') {
      // Sky Kingdom: fluffy mini cloud puffs drifting right-to-left
      for (let i = 0; i < 12; i += 1) {
        envParticles.push({
          type: 'minicloud',
          x: Math.random() * LOGICAL_WIDTH,
          y: PLAYABLE_HEIGHT * (0.05 + Math.random() * 0.55),
          scale: 0.3 + Math.random() * 0.4,
          speed: 8 + Math.random() * 12,
          alpha: 0.4 + Math.random() * 0.4,
        });
      }
    }
  }

  function resetEnvParticles(theme) {
    envParticles.length = 0;
    spawnEnvParticles(theme);
  }

  function updateEnvParticles(dt, theme) {
    const type = theme.envParticleType;
    if (type === 'none') return;

    const speed = state.mode === GAME_STATE.PLAYING ? getCurrentPipeSpeed() : 52;

    for (let i = envParticles.length - 1; i >= 0; i -= 1) {
      const p = envParticles[i];

      if (p.type === 'snow') {
        p.x -= speed * 0.08 * dt + p.drift * dt * 0.5;
        p.y += p.speed * dt;
        if (p.y > PLAYABLE_HEIGHT + 6) {
          p.y = -6;
          p.x = Math.random() * LOGICAL_WIDTH;
        }
        if (p.x < -6) p.x = LOGICAL_WIDTH + 6;
      } else if (p.type === 'star') {
        p.phase += p.speed * dt;
        // Stars don't move — they just twinkle
      } else if (p.type === 'ember') {
        p.x += p.vx * dt - speed * 0.05 * dt;
        p.y += p.vy * dt;
        p.vy += 8 * dt; // slight gravity
        p.vx += (Math.random() - 0.5) * 15 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          // Respawn at bottom
          p.x = Math.random() * LOGICAL_WIDTH;
          p.y = PLAYABLE_HEIGHT - Math.random() * 20;
          p.vx = (Math.random() - 0.5) * 30;
          p.vy = -(18 + Math.random() * 45);
          p.life = p.maxLife;
        }
      } else if (p.type === 'glow') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0 || p.x > LOGICAL_WIDTH + 20) {
          p.x = -10;
          p.y = PLAYABLE_HEIGHT * (0.2 + Math.random() * 0.65);
          p.life = p.maxLife;
          p.vx = 4 + Math.random() * 12;
        }
      } else if (p.type === 'bubble') {
        p.x -= speed * 0.04 * dt + p.drift * dt * 0.3;
        p.y -= p.speed * dt;
        p.phase += dt * 2.5;
        p.x += Math.sin(p.phase) * 0.6;
        if (p.y < -8) {
          p.y = PLAYABLE_HEIGHT + 8;
          p.x = Math.random() * LOGICAL_WIDTH;
        }
        if (p.x < -8) p.x = LOGICAL_WIDTH + 8;
      } else if (p.type === 'firefly') {
        p.phase += p.speed * dt;
        p.x += p.vx * dt - speed * 0.03 * dt;
        p.y += p.vy * dt;
        p.vx += (Math.random() - 0.5) * 20 * dt;
        p.vy += (Math.random() - 0.5) * 20 * dt;
        // Clamp velocity
        const maxV = 25;
        p.vx = Math.max(-maxV, Math.min(maxV, p.vx));
        p.vy = Math.max(-maxV, Math.min(maxV, p.vy));
        // Wrap around
        if (p.x < -10) p.x = LOGICAL_WIDTH + 10;
        if (p.x > LOGICAL_WIDTH + 10) p.x = -10;
        if (p.y < 0) p.y = PLAYABLE_HEIGHT;
        if (p.y > PLAYABLE_HEIGHT) p.y = 0;
      } else if (p.type === 'sand') {
        p.x -= p.speed * dt;
        p.y += p.drift * dt * 0.5;
        if (p.x < -8) {
          p.x = LOGICAL_WIDTH + 8;
          p.y = PLAYABLE_HEIGHT * (0.5 + Math.random() * 0.5);
        }
      } else if (p.type === 'minicloud') {
        p.x -= p.speed * dt;
        if (p.x < -60) {
          p.x = LOGICAL_WIDTH + 60;
          p.y = PLAYABLE_HEIGHT * (0.05 + Math.random() * 0.55);
        }
      }
    }
  }

  function drawEnvParticles(theme) {
    const type = theme.envParticleType;
    if (type === 'none' || envParticles.length === 0) return;

    for (let i = 0; i < envParticles.length; i += 1) {
      const p = envParticles[i];

      if (p.type === 'snow') {
        const alpha = 0.55 + 0.35 * Math.sin(state.elapsed * 1.2 + i);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#e8f4ff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'star') {
        const twinkle = 0.5 + 0.5 * Math.sin(p.phase);
        ctx.save();
        ctx.globalAlpha = 0.35 + twinkle * 0.65;
        ctx.fillStyle = p.color || '#ffffee';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.7 + twinkle * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'ember') {
        const alpha = Math.max(0, (p.life / p.maxLife));
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        const eg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2);
        eg.addColorStop(0, p.color);
        eg.addColorStop(1, 'rgba(255,60,0,0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'glow') {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha * 0.5;
        ctx.fillStyle = p.color + '0.6)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'bubble') {
        const alpha = 0.25 + 0.2 * Math.sin(state.elapsed * 2 + i);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = 'rgba(180, 230, 255, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
        // Bubble highlight
        ctx.fillStyle = 'rgba(220, 245, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'firefly') {
        const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(p.phase));
        ctx.save();
        ctx.globalAlpha = twinkle;
        const ffGlow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
        ffGlow.addColorStop(0, p.color);
        ffGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ffGlow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'sand') {
        ctx.save();
        ctx.globalAlpha = p.alpha * 0.6;
        ctx.fillStyle = '#e8c870';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.6, p.r * 0.7, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'minicloud') {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.scale(p.scale, p.scale);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(-20, 6, 14, 0, Math.PI * 2);
        ctx.arc(-2, -1, 18, 0, Math.PI * 2);
        ctx.arc(16, 4, 14, 0, Math.PI * 2);
        ctx.arc(30, 8, 10, 0, Math.PI * 2);
        ctx.fillRect(-22, 5, 54, 14);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // ============================================================================
  // Level Transition — Canvas Banner
  // ============================================================================

  const LEVEL_TRANSITION_DURATION = 2.2; // seconds

  function triggerLevelTransition(newTheme) {
    state.prevLevel = state.currentLevel;
    state.currentLevel = newTheme;
    state.levelTransition = LEVEL_TRANSITION_DURATION;
    state.levelTransitionName = newTheme.name;
    state.levelTransitionNum = newTheme.level;
    state.bgBlendAlpha = 0;

    // Update level pill indicator
    levelNumEl.textContent = newTheme.level;
    levelNameEl.textContent = newTheme.name;
    levelPillEl.setAttribute('data-level', newTheme.level);

    // Reset env particles for new theme
    resetEnvParticles(newTheme);

    vibration.vibrateMilestone();
  }

  function updateLevelTransition(dt) {
    if (state.levelTransition <= 0) return;
    state.levelTransition = Math.max(0, state.levelTransition - dt);
    // bgBlendAlpha ramps from 0 → 1 over first half of transition
    state.bgBlendAlpha = Math.min(1, state.bgBlendAlpha + dt * (2 / LEVEL_TRANSITION_DURATION));
  }

  function drawLevelTransitionBanner() {
    if (state.levelTransition <= 0) return;

    // Fade in for first 0.3s, stay visible, fade out in last 0.4s
    const fadeDur = 0.4;
    let alpha;
    if (state.levelTransition > LEVEL_TRANSITION_DURATION - fadeDur) {
      alpha = 1 - (state.levelTransition - (LEVEL_TRANSITION_DURATION - fadeDur)) / fadeDur;
    } else if (state.levelTransition < fadeDur) {
      alpha = state.levelTransition / fadeDur;
    } else {
      alpha = 1;
    }
    alpha = Math.max(0, Math.min(1, alpha));

    const cx = LOGICAL_WIDTH / 2;
    const cy = PLAYABLE_HEIGHT * 0.38;
    const w = 290;
    const h = 68;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Panel
    ctx.fillStyle = 'rgba(10, 15, 30, 0.72)';
    traceRoundedRect(ctx, cx - w / 2, cy - h / 2, w, h, 16);
    ctx.fill();

    // Border glow
    const glowColor = state.currentLevel.level >= 10 ? '#c8e8ff'
      : state.currentLevel.level === 9  ? '#ffd060'
      : state.currentLevel.level === 8  ? '#c060ff'
      : state.currentLevel.level === 7  ? '#60e880'
      : state.currentLevel.level === 6  ? '#40c8ff'
      : state.currentLevel.level === 5  ? '#ff6020'
      : state.currentLevel.level === 4  ? '#a070ff'
      : state.currentLevel.level === 3  ? '#80ddff'
      : state.currentLevel.level === 2  ? '#ff9050'
      : '#80e040';
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 2;
    traceRoundedRect(ctx, cx - w / 2, cy - h / 2, w, h, 16);
    ctx.stroke();

    // "LEVEL UP!" label
    ctx.fillStyle = glowColor;
    ctx.font = '900 11px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LEVEL UP!', cx, cy - 16);

    // Level number + name
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(
      `Level ${state.levelTransitionNum} — ${state.levelTransitionName}`,
      cx,
      cy + 8
    );

    ctx.restore();
  }

  // ============================================================================
  // Level-Aware Environment Rendering
  // ============================================================================

  function drawSkyForTheme(theme) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, PLAYABLE_HEIGHT);
    for (let i = 0; i < theme.skyStops.length; i += 1) {
      skyGrad.addColorStop(theme.skyStops[i][0], theme.skyStops[i][1]);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, PLAYABLE_HEIGHT);
  }

  function drawSunForTheme(theme) {
    // Moon in Midnight Sky
    if (theme.level === 4) {
      // Moon glow
      const moonGlow = ctx.createRadialGradient(theme.sunX, theme.sunY, 10, theme.sunX, theme.sunY, 55);
      moonGlow.addColorStop(0, 'rgba(230,230,180,0.18)');
      moonGlow.addColorStop(1, 'rgba(220,220,100,0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(theme.sunX, theme.sunY, 55, 0, Math.PI * 2);
      ctx.fill();
      // Moon disk
      ctx.fillStyle = '#f0f0d0';
      ctx.beginPath();
      ctx.arc(theme.sunX, theme.sunY, 20, 0, Math.PI * 2);
      ctx.fill();
      // Moon craters
      ctx.fillStyle = 'rgba(180,180,140,0.35)';
      ctx.beginPath(); ctx.arc(theme.sunX + 6, theme.sunY - 5, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(theme.sunX - 7, theme.sunY + 6, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(theme.sunX + 2, theme.sunY + 10, 2.5, 0, Math.PI * 2); ctx.fill();
      return;
    }

    // Lava World: lava sun
    if (theme.level === 5) {
      const lavaGlow = ctx.createRadialGradient(theme.sunX, theme.sunY, 12, theme.sunX, theme.sunY, 90);
      lavaGlow.addColorStop(0, 'rgba(255,160,20,0.75)');
      lavaGlow.addColorStop(0.4, 'rgba(255,80,0,0.3)');
      lavaGlow.addColorStop(1, 'rgba(255,40,0,0)');
      ctx.fillStyle = lavaGlow;
      ctx.beginPath();
      ctx.arc(theme.sunX, theme.sunY, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8020';
      ctx.beginPath();
      ctx.arc(theme.sunX, theme.sunY, 20, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Default sun / moon
    const sunGrad = ctx.createRadialGradient(theme.sunX, theme.sunY, 8, theme.sunX, theme.sunY, 82);
    sunGrad.addColorStop(0, theme.sunColor);
    sunGrad.addColorStop(0.35, theme.sunColor.replace('0.92', '0.35').replace('0.98', '0.4').replace('0.95', '0.35').replace('0.85', '0.25'));
    sunGrad.addColorStop(1, theme.sunGlow);
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(theme.sunX, theme.sunY, 82, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHillsForTheme(theme, baseY) {
    // Far hill layer
    ctx.save();
    ctx.translate(-state.cityOffset, 0);

    ctx.fillStyle = theme.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(60, baseY - 68, 130, baseY - 22);
    ctx.quadraticCurveTo(210, baseY - 82, 290, baseY - 26);
    ctx.quadraticCurveTo(350, baseY - 64, 400, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Duplicate for seamless scroll
    ctx.save();
    ctx.translate(LOGICAL_WIDTH - state.cityOffset, 0);
    ctx.fillStyle = theme.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(60, baseY - 68, 130, baseY - 22);
    ctx.quadraticCurveTo(210, baseY - 82, 290, baseY - 26);
    ctx.quadraticCurveTo(350, baseY - 64, 400, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Near hill / grass layer
    ctx.save();
    ctx.translate(-state.cityOffset, 0);
    ctx.fillStyle = theme.hillNear;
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

    ctx.save();
    ctx.translate(LOGICAL_WIDTH - state.cityOffset, 0);
    ctx.fillStyle = theme.hillNear;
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

  // Volcano silhouettes for Lava World
  function drawVolcanoes(baseY) {
    const positions = [
      { x: -40 + (LOGICAL_WIDTH - state.cityOffset) % LOGICAL_WIDTH, h: 160, w: 110 },
      { x: 180 + (LOGICAL_WIDTH - state.cityOffset * 0.7) % LOGICAL_WIDTH, h: 120, w: 90 },
      { x: 320 + (LOGICAL_WIDTH - state.cityOffset * 0.5) % LOGICAL_WIDTH, h: 140, w: 100 },
    ];
    for (let i = 0; i < positions.length; i += 1) {
      const { x, h, w } = positions[i];
      ctx.fillStyle = '#1a0400';
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x + w / 2, baseY - h);
      ctx.lineTo(x + w, baseY);
      ctx.closePath();
      ctx.fill();
      // Lava glow at peak
      const lavaPeak = ctx.createRadialGradient(x + w / 2, baseY - h, 0, x + w / 2, baseY - h, 28);
      lavaPeak.addColorStop(0, 'rgba(255,100,0,0.55)');
      lavaPeak.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = lavaPeak;
      ctx.beginPath();
      ctx.arc(x + w / 2, baseY - h, 28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Snow-capped mountains for Frozen Kingdom
  function drawFrozenMountains(baseY) {
    const positions = [
      { x: (-state.cityOffset) % LOGICAL_WIDTH - 60, h: 200, w: 160 },
      { x: ((-state.cityOffset) % LOGICAL_WIDTH) + 180, h: 150, w: 130 },
      { x: ((-state.cityOffset) % LOGICAL_WIDTH) + 340, h: 180, w: 150 },
    ];
    for (let i = 0; i < positions.length; i += 1) {
      const { x, h, w } = positions[i];
      // Rocky base
      ctx.fillStyle = '#4a7a9a';
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x + w / 2, baseY - h);
      ctx.lineTo(x + w, baseY);
      ctx.closePath();
      ctx.fill();
      // Snow cap
      ctx.fillStyle = '#e8f4fc';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.3, baseY - h * 0.6);
      ctx.lineTo(x + w / 2, baseY - h);
      ctx.lineTo(x + w * 0.7, baseY - h * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Night city silhouette for Midnight Sky
  function drawNightCity(baseY) {
    const offset = state.cityOffset * 0.3;
    const buildings = [
      { x: 10, w: 36, h: 90 }, { x: 55, w: 24, h: 70 }, { x: 86, w: 40, h: 110 },
      { x: 134, w: 28, h: 80 }, { x: 170, w: 32, h: 100 }, { x: 210, w: 20, h: 65 },
      { x: 238, w: 44, h: 120 }, { x: 290, w: 26, h: 85 }, { x: 324, w: 36, h: 95 },
      { x: 368, w: 28, h: 75 },
    ];
    ctx.fillStyle = '#0a0520';
    for (let i = 0; i < buildings.length; i += 1) {
      const b = buildings[i];
      const bx = ((b.x - offset % LOGICAL_WIDTH) + LOGICAL_WIDTH) % LOGICAL_WIDTH;
      ctx.fillRect(bx, baseY - b.h, b.w, b.h);
      // Tiny lit windows
      ctx.fillStyle = 'rgba(220,200,80,0.6)';
      for (let wy = baseY - b.h + 8; wy < baseY - 4; wy += 14) {
        for (let wx = bx + 5; wx < bx + b.w - 4; wx += 9) {
          if (Math.sin(wx * 7.3 + wy * 3.1) > 0.2) {
            ctx.fillRect(wx, wy, 4, 5);
          }
        }
      }
      ctx.fillStyle = '#0a0520';
    }
  }

  // Ocean floor coral/seaweed for Ocean Adventure
  function drawOceanFloor(baseY) {
    // Underwater glow at horizon
    const horizonGlow = ctx.createLinearGradient(0, baseY - 80, 0, baseY);
    horizonGlow.addColorStop(0, 'rgba(30, 120, 200, 0)');
    horizonGlow.addColorStop(1, 'rgba(10, 60, 120, 0.4)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, baseY - 80, LOGICAL_WIDTH, 80);

    // Coral formations
    const corals = [
      { x: 30,  h: 40, w: 18, color: '#ff6080' },
      { x: 80,  h: 55, w: 14, color: '#ff8040' },
      { x: 140, h: 35, w: 20, color: '#ff5090' },
      { x: 200, h: 48, w: 16, color: '#ff6060' },
      { x: 260, h: 42, w: 18, color: '#ff4080' },
      { x: 320, h: 50, w: 15, color: '#ff7050' },
      { x: 370, h: 38, w: 20, color: '#ff5070' },
    ];
    const off = state.cityOffset % LOGICAL_WIDTH;
    for (let ci = 0; ci < corals.length; ci += 1) {
      const c = corals[ci];
      const cx = ((c.x - off) + LOGICAL_WIDTH * 2) % LOGICAL_WIDTH;
      ctx.fillStyle = c.color;
      // Coral trunk
      ctx.beginPath();
      ctx.moveTo(cx - c.w / 2, baseY);
      ctx.lineTo(cx - c.w / 2 + 3, baseY - c.h * 0.6);
      ctx.lineTo(cx, baseY - c.h);
      ctx.lineTo(cx + c.w / 2 - 3, baseY - c.h * 0.6);
      ctx.lineTo(cx + c.w / 2, baseY);
      ctx.closePath();
      ctx.fill();
      // Coral top
      ctx.beginPath();
      ctx.arc(cx, baseY - c.h, c.w * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Seaweed
    ctx.strokeStyle = '#3a9a50';
    ctx.lineWidth = 3;
    for (let sx = 10 - (off % 40); sx < LOGICAL_WIDTH + 40; sx += 40) {
      const h = 30 + Math.sin(sx * 0.1) * 10;
      ctx.beginPath();
      ctx.moveTo(sx, baseY);
      for (let sy = 0; sy < h; sy += 6) {
        ctx.quadraticCurveTo(sx + Math.sin((state.elapsed + sy * 0.1) * 2.5) * 8, baseY - sy - 3, sx, baseY - sy - 6);
      }
      ctx.stroke();
    }
  }

  // Twisted magical trees for Enchanted Forest
  function drawEnchantedTrees(baseY) {
    const off = state.cityOffset % LOGICAL_WIDTH;
    const trees = [
      { x: 20,  h: 140, w: 12 },
      { x: 90,  h: 110, w: 10 },
      { x: 160, h: 160, w: 14 },
      { x: 240, h: 130, w: 11 },
      { x: 310, h: 150, w: 13 },
      { x: 380, h: 120, w: 10 },
    ];

    for (let ti = 0; ti < trees.length; ti += 1) {
      const t = trees[ti];
      const tx = ((t.x - off * 0.6) + LOGICAL_WIDTH * 2) % LOGICAL_WIDTH;

      // Trunk
      ctx.fillStyle = '#1a3828';
      ctx.fillRect(tx - t.w / 2, baseY - t.h, t.w, t.h);

      // Canopy
      const canopyGrad = ctx.createRadialGradient(tx, baseY - t.h, 0, tx, baseY - t.h, t.h * 0.5);
      canopyGrad.addColorStop(0, 'rgba(80, 180, 80, 0.85)');
      canopyGrad.addColorStop(0.6, 'rgba(40, 120, 60, 0.7)');
      canopyGrad.addColorStop(1, 'rgba(20, 60, 30, 0)');
      ctx.fillStyle = canopyGrad;
      ctx.beginPath();
      ctx.arc(tx, baseY - t.h, t.h * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Magical glow
      const glowAlpha = 0.3 + 0.2 * Math.sin(state.elapsed * 2 + ti);
      ctx.fillStyle = `rgba(100, 255, 120, ${glowAlpha})`;
      ctx.beginPath();
      ctx.arc(tx, baseY - t.h, t.h * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Galaxy nebula clouds for Cosmic Galaxy
  function drawGalaxyNebula(baseY) {
    // Distant galaxy clouds
    const nebulae = [
      { x: 60,  y: baseY * 0.2, r: 80,  color: 'rgba(100, 40, 160,' },
      { x: 250, y: baseY * 0.35, r: 65, color: 'rgba(40, 60, 180,'  },
      { x: 350, y: baseY * 0.15, r: 55, color: 'rgba(160, 40, 120,' },
    ];

    const off = state.cityOffset * 0.08;
    for (let ni = 0; ni < nebulae.length; ni += 1) {
      const n = nebulae[ni];
      const nx = ((n.x - off) + LOGICAL_WIDTH * 2) % LOGICAL_WIDTH;
      const nebGlow = ctx.createRadialGradient(nx, n.y, 0, nx, n.y, n.r);
      nebGlow.addColorStop(0, n.color + '0.18)');
      nebGlow.addColorStop(0.5, n.color + '0.09)');
      nebGlow.addColorStop(1, n.color + '0)');
      ctx.fillStyle = nebGlow;
      ctx.beginPath();
      ctx.ellipse(nx, n.y, n.r, n.r * 0.55, ni * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Desert dunes for Desert Kingdom
  function drawDesertDunes(baseY) {
    const off = state.cityOffset % LOGICAL_WIDTH;

    // Far dunes
    ctx.fillStyle = '#d8a030';
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(80,  baseY - 72, 170, baseY - 20);
    ctx.quadraticCurveTo(260, baseY - 85, 350, baseY - 18);
    ctx.quadraticCurveTo(410, baseY - 60, 450, baseY);
    ctx.closePath();
    ctx.fill();

    // Near dunes
    ctx.save();
    ctx.translate(-off, 0);
    ctx.fillStyle = '#e8b848';
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(55,  baseY - 52, 120, baseY - 10);
    ctx.quadraticCurveTo(195, baseY - 65, 270, baseY - 8);
    ctx.quadraticCurveTo(335, baseY - 48, 400, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(LOGICAL_WIDTH - off, 0);
    ctx.fillStyle = '#e8b848';
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.quadraticCurveTo(55,  baseY - 52, 120, baseY - 10);
    ctx.quadraticCurveTo(195, baseY - 65, 270, baseY - 8);
    ctx.quadraticCurveTo(335, baseY - 48, 400, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Pyramid silhouettes
    const pyramids = [
      { x: 40,  h: 120, w: 100 },
      { x: 240, h: 100, w: 85  },
      { x: 360, h: 80,  w: 70  },
    ];
    for (let pi = 0; pi < pyramids.length; pi += 1) {
      const p = pyramids[pi];
      const px = ((p.x - off * 0.4) + LOGICAL_WIDTH * 2) % LOGICAL_WIDTH;
      ctx.fillStyle = '#c08020';
      ctx.beginPath();
      ctx.moveTo(px, baseY - 30);
      ctx.lineTo(px + p.w / 2, baseY - p.h);
      ctx.lineTo(px + p.w, baseY - 30);
      ctx.closePath();
      ctx.fill();
      // Pyramid shading
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.beginPath();
      ctx.moveTo(px + p.w / 2, baseY - p.h);
      ctx.lineTo(px + p.w, baseY - 30);
      ctx.lineTo(px + p.w / 2, baseY - 30);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Floating castle platforms for Sky Kingdom
  function drawSkyKingdomCastles(baseY) {
    const off = state.cityOffset * 0.5;
    const castles = [
      { x: 30,  y: baseY * 0.55, w: 70, h: 25 },
      { x: 170, y: baseY * 0.45, w: 55, h: 20 },
      { x: 290, y: baseY * 0.60, w: 65, h: 22 },
      { x: 390, y: baseY * 0.50, w: 50, h: 18 },
    ];

    for (let ci = 0; ci < castles.length; ci += 1) {
      const c = castles[ci];
      const cx = ((c.x - off) + LOGICAL_WIDTH * 2) % LOGICAL_WIDTH;

      // Cloud base of castle
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.ellipse(cx + c.w * 0.5, c.y + c.h, c.w * 0.6, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Castle platform
      ctx.fillStyle = '#d8e8f8';
      ctx.fillRect(cx, c.y, c.w, c.h);

      // Battlements
      ctx.fillStyle = '#c8d8f0';
      const batW = 8;
      const batCount = Math.floor(c.w / (batW * 2 - 2));
      for (let bi = 0; bi < batCount; bi += 1) {
        ctx.fillRect(cx + bi * (batW * 2 - 2), c.y - 8, batW, 8);
      }

      // Tower
      ctx.fillStyle = '#e0eeff';
      const towerX = cx + c.w * 0.4;
      ctx.fillRect(towerX, c.y - 28, 16, 28);
      // Turret top
      ctx.fillStyle = '#7aa8d8';
      ctx.beginPath();
      ctx.moveTo(towerX - 2, c.y - 28);
      ctx.lineTo(towerX + 8, c.y - 42);
      ctx.lineTo(towerX + 18, c.y - 28);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawSkyAndHorizon() {
    const theme = state.currentLevel;

    // If a transition is in progress, blend between prev and current sky
    if (state.bgBlendAlpha < 1 && state.levelTransition > 0 && state.prevLevel !== state.currentLevel) {
      drawSkyForTheme(state.prevLevel);
      ctx.save();
      ctx.globalAlpha = state.bgBlendAlpha;
      drawSkyForTheme(theme);
      ctx.restore();
    } else {
      drawSkyForTheme(theme);
    }

    // Sun / Moon
    drawSunForTheme(theme);

    // Clouds (level 1 only)
    if (theme.showClouds) {
      for (let i = 0; i < clouds.length; i += 1) {
        drawCloud(clouds[i].x, clouds[i].y, clouds[i].scale);
      }
    }

    // Level-specific scenery
    if (theme.level === 3) {
      drawFrozenMountains(PLAYABLE_HEIGHT);
    } else if (theme.level === 4) {
      drawNightCity(PLAYABLE_HEIGHT);
    } else if (theme.level === 5) {
      drawVolcanoes(PLAYABLE_HEIGHT);
    } else if (theme.level === 6) {
      drawOceanFloor(PLAYABLE_HEIGHT);
    } else if (theme.level === 7) {
      drawEnchantedTrees(PLAYABLE_HEIGHT);
    } else if (theme.level === 8) {
      drawGalaxyNebula(PLAYABLE_HEIGHT);
    } else if (theme.level === 9) {
      drawDesertDunes(PLAYABLE_HEIGHT);
    } else if (theme.level === 10) {
      drawSkyKingdomCastles(PLAYABLE_HEIGHT);
    } else {
      drawHillsForTheme(theme, PLAYABLE_HEIGHT);
    }

    // Environmental particles (snow, stars, embers, glow)
    drawEnvParticles(theme);
  }

  function drawPipeColumn(x, y, w, h) {
    if (h <= 0) return;
    const theme = state.currentLevel;

    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0,    theme.pipeL);
    grad.addColorStop(0.22, theme.pipeHi);
    grad.addColorStop(0.45, theme.pipeMid);
    grad.addColorStop(0.82, theme.pipeR);
    grad.addColorStop(1,    theme.pipeDark);

    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = theme.pipeShine;
    ctx.fillRect(x + 8, y, 7, h);

    ctx.strokeStyle = theme.pipeOutline;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);

    // Ice crystal decoration on Frozen pipes
    if (theme.level === 3 && h > 30) {
      ctx.save();
      ctx.strokeStyle = 'rgba(200,240,255,0.5)';
      ctx.lineWidth = 1;
      const midX = x + w / 2;
      const midY = y + Math.min(h * 0.5, 60);
      ctx.beginPath();
      ctx.moveTo(midX, midY - 8); ctx.lineTo(midX, midY + 8);
      ctx.moveTo(midX - 7, midY); ctx.lineTo(midX + 7, midY);
      ctx.moveTo(midX - 5, midY - 5); ctx.lineTo(midX + 5, midY + 5);
      ctx.moveTo(midX + 5, midY - 5); ctx.lineTo(midX - 5, midY + 5);
      ctx.stroke();
      ctx.restore();
    }

    // Purple glow on Midnight pipes
    if (theme.level === 4 && h > 20) {
      ctx.save();
      const glowGrad = ctx.createLinearGradient(x, 0, x + w, 0);
      glowGrad.addColorStop(0, 'rgba(140,60,220,0)');
      glowGrad.addColorStop(0.5, 'rgba(180,80,255,0.18)');
      glowGrad.addColorStop(1, 'rgba(140,60,220,0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(x - 4, y, w + 8, h);
      ctx.restore();
    }

    // Ocean pipe barnacles (level 6)
    if (theme.level === 6 && h > 30) {
      ctx.fillStyle = 'rgba(220, 240, 255, 0.4)';
      for (let by = y + 15; by < y + h; by += 18) {
        ctx.beginPath();
        ctx.arc(x + 8, by, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + w - 10, by + 7, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Enchanted Forest vines (level 7)
    if (theme.level === 7 && h > 25) {
      ctx.strokeStyle = 'rgba(60, 150, 70, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.3, y);
      for (let vy = 0; vy < h; vy += 10) {
        ctx.quadraticCurveTo(x + w * 0.3 + Math.sin((vy + state.elapsed * 100) * 0.08) * 4, y + vy + 5, x + w * 0.3, y + vy + 10);
      }
      ctx.stroke();
    }

    // Cosmic Galaxy starfield on pipes (level 8)
    if (theme.level === 8 && h > 20) {
      ctx.fillStyle = 'rgba(200, 150, 255, 0.3)';
      for (let sy = y + 8; sy < y + h; sy += 15) {
        ctx.beginPath();
        ctx.arc(x + 12 + Math.sin(sy * 0.5) * 10, sy, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Desert Kingdom sand cracks (level 9)
    if (theme.level === 9 && h > 25) {
      ctx.strokeStyle = 'rgba(200, 140, 60, 0.4)';
      ctx.lineWidth = 1;
      for (let cy = y + 10; cy < y + h; cy += 22) {
        ctx.beginPath();
        ctx.moveTo(x + 10, cy);
        ctx.lineTo(x + 20, cy + 6);
        ctx.lineTo(x + 15, cy + 12);
        ctx.stroke();
      }
    }

    // Sky Kingdom cloud wisps (level 10)
    if (theme.level === 10 && h > 30) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      for (let cwy = y + 15; cwy < y + h; cwy += 25) {
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, cwy, 10, 4, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPipeCap(x, y, w, h) {
    const theme = state.currentLevel;

    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0,    theme.capL);
    grad.addColorStop(0.22, theme.capHi);
    grad.addColorStop(0.48, theme.capMid);
    grad.addColorStop(0.84, theme.capR);
    grad.addColorStop(1,    theme.capDark);

    ctx.fillStyle = grad;
    traceRoundedRect(ctx, x, y, w, h, 5);
    ctx.fill();

    ctx.fillStyle = theme.pipeShine;
    ctx.fillRect(x + 9, y + 2, 8, h - 4);

    ctx.strokeStyle = theme.pipeOutline;
    ctx.lineWidth = 2.5;
    traceRoundedRect(ctx, x, y, w, h, 5);
    ctx.stroke();

    // Lava glow rim on pipes
    if (theme.level === 5) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,100,20,0.4)';
      ctx.lineWidth = 3;
      traceRoundedRect(ctx, x - 2, y - 1, w + 4, h + 2, 6);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawGround() {
    const theme = state.currentLevel;
    const y = PLAYABLE_HEIGHT;

    const soilGrad = ctx.createLinearGradient(0, y, 0, LOGICAL_HEIGHT);
    soilGrad.addColorStop(0,    theme.groundSoilTop);
    soilGrad.addColorStop(0.35, theme.groundSoilTop);
    soilGrad.addColorStop(1,    theme.groundSoilBot);
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, y, LOGICAL_WIDTH, GROUND_HEIGHT);

    ctx.fillStyle = theme.groundTopStrip;
    ctx.fillRect(0, y, LOGICAL_WIDTH, 20);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, LOGICAL_WIDTH, 16);
    ctx.clip();

    ctx.fillStyle = theme.groundPattern;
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

    ctx.fillStyle = theme.groundEdge;
    ctx.fillRect(0, y + 16, LOGICAL_WIDTH, 4);
    ctx.fillStyle = theme.groundBorder;
    ctx.fillRect(0, y, LOGICAL_WIDTH, 2.5);

    ctx.fillStyle = theme.groundPebble;
    for (let px = 18 - ((state.groundOffset * 1.5) % 48); px < LOGICAL_WIDTH + 48; px += 48) {
      ctx.beginPath();
      ctx.ellipse(px, y + 42, 6, 3.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(px + 22, y + 66, 4.5, 2.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lava cracks at ground surface
    if (theme.level === 5) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,80,0,0.55)';
      ctx.lineWidth = 1.5;
      for (let lx = 10 - ((state.groundOffset) % 60); lx < LOGICAL_WIDTH + 60; lx += 60) {
        ctx.beginPath();
        ctx.moveTo(lx, y + 2);
        ctx.lineTo(lx + 12, y + 10);
        ctx.lineTo(lx + 6, y + 18);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ice lines at ground surface for Frozen Kingdom
    if (theme.level === 3) {
      ctx.save();
      ctx.strokeStyle = 'rgba(200,240,255,0.5)';
      ctx.lineWidth = 1;
      for (let lx = 5 - ((state.groundOffset) % 40); lx < LOGICAL_WIDTH + 40; lx += 40) {
        ctx.beginPath();
        ctx.moveTo(lx, y + 2);
        ctx.lineTo(lx + 20, y + 2);
        ctx.stroke();
      }
      ctx.restore();
    }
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

  function drawShieldEffect() {
    const pulse = 0.85 + Math.sin(state.elapsed * 8) * 0.15;
    const r = 24 * pulse;

    // Outer ring
    const shieldGlow = ctx.createRadialGradient(bird.x, bird.y, r * 0.5, bird.x, bird.y, r * 1.6);
    shieldGlow.addColorStop(0, 'rgba(0, 229, 255, 0.18)');
    shieldGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = shieldGlow;
    ctx.beginPath();
    ctx.arc(bird.x, bird.y, r * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Ring border
    ctx.strokeStyle = `rgba(0, 229, 255, ${0.65 + Math.sin(state.elapsed * 8) * 0.35})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bird.x, bird.y, r, 0, Math.PI * 2);
    ctx.stroke();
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
    if (state.mode === GAME_STATE.PLAYING) {
      drawPowerups();
    }
    drawGround();
    drawBird();

    // Shield visual effect around bird
    if (state.shieldActive && state.mode === GAME_STATE.PLAYING) {
      drawShieldEffect();
    }

    // Level-up banner drawn on top of everything (except flash)
    if (state.mode === GAME_STATE.PLAYING) {
      drawLevelTransitionBanner();
      drawPowerupHUD();
    }

    ctx.restore();

    // Slow-mo overlay tint
    if (state.slowMoActive) {
      ctx.fillStyle = 'rgba(255, 220, 50, 0.08)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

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
      if (
        state.activeScreen === SCREEN.SETTINGS ||
        state.activeScreen === SCREEN.COLLECTION ||
        state.activeScreen === SCREEN.LEVEL_SELECT
      ) {
        goToHomeScreen();
      }
      return;
    }

    if (e.code === 'Space') {
      if (
        state.activeScreen === SCREEN.SETTINGS ||
        state.activeScreen === SCREEN.COLLECTION ||
        state.activeScreen === SCREEN.LEVEL_SELECT
      ) {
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

  // Level Select screen controls
  openLevelSelectBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    navigateToScreen(SCREEN.LEVEL_SELECT);
  });

  levelSelectBackBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToHomeScreen();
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
    openLevelSelectBtn,
    openSettingsBtn,
    settingsBackBtn,
    settingSoundSwitch,
    settingVibrationSwitch,
    collectionBackBtn,
    levelSelectBackBtn,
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
  spawnEnvParticles(LEVEL_THEMES[0]); // seed initial env particles
  navigateToScreen(SCREEN.HOME);
  render();
  window.requestAnimationFrame(gameLoop);
})();
