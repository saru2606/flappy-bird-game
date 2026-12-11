# Flappy Bird — 2D Arcade Browser Game

A polished, responsive 2D side-scrolling Flappy Bird game built from scratch using **HTML5 Canvas**, **CSS3**, and **Vanilla JavaScript** with original vector-style procedural graphics and synthesized **Web Audio API** sound effects.

---

## Features

- **Smooth 60+ FPS Delta-Time Gameplay** — Frame-rate-independent physics using `requestAnimationFrame` with HiDPI canvas crispness.
- **Original Procedural Graphics** — Multi-layered sky gradients, sun/moon, parallax scenery, scrolling ground, themed pipes, particle effects, and an animated blinking/flapping bird.
- **Responsive Physics & Controls** — Gravity, flap velocity, rotation, and terminal fall speed are all delta-time based.
- **Accurate Rotated Collision Detection** — SAT on a rotated bird hitbox against pipe shafts, pipe caps, ceiling, and ground.
- **10 Distinct Environments** — Each with unique sky, scenery, pipes, ground, and environmental particles.
- **Progressive Difficulty** — Speed increases per level, plus a per-score speed ramp. Maximum speed is capped to stay playable.
- **4 Power-Ups** — Shield, Slow Motion, Score Multiplier (×2), and Bonus Points.
- **Level Selection** — Choose any unlocked starting level and progress forward automatically.
- **5 Bird Skins** — Unlockable based on best score.
- **6 Ranks** — Beginner through Legend.
- **Home, Settings, Bird Collection, Level Selection, and Game Over screens**.
- **Web Audio Sound Effects** — Synthesized, zero external dependencies.
- **Full localStorage Persistence** — Best score, bird selection, level selection, sound and vibration settings.
- **Mobile & Desktop Ready** — Scales cleanly to any viewport.

---

## 10 Environments

| Level | Name | Min Score | Speed Boost |
| --- | --- | --- | --- |
| 1 | Green Valley | 0 | +0 |
| 2 | Sunset Hills | 10 | +15 |
| 3 | Frozen Kingdom | 25 | +30 |
| 4 | Midnight Sky | 50 | +45 |
| 5 | Lava World | 100 | +60 |
| 6 | Ocean Adventure | 150 | +75 |
| 7 | Enchanted Forest | 200 | +90 |
| 8 | Cosmic Galaxy | 250 | +105 |
| 9 | Desert Kingdom | 300 | +120 |
| 10 | Sky Kingdom | 400 | +135 |

---

## Power-Ups

| Power-Up | Effect | Duration |
| --- | --- | --- |
| 🛡 Shield | Absorbs one pipe collision | Until hit |
| ⏱ Slow Motion | Slows pipes to 40% speed | 5 seconds |
| ×2 Multiplier | Doubles points per pipe | 8 seconds |
| +5 Bonus | Instantly grants 5 points | Instant |

---

## Bird Skins & Unlock Requirements

| Bird | Unlock Requirement |
| --- | --- |
| Classic Yellow Bird | Available from the start |
| Blue Bird | Best Score ≥ 10 |
| Fire Bird | Best Score ≥ 25 |
| Royal Purple Bird | Best Score ≥ 50 |
| Golden Bird | Best Score ≥ 100 |

---

## Rank System

| Rank | Best Score |
| --- | --- |
| Beginner | 0 – 9 |
| Rookie | 10 – 49 |
| Skilled | 50 – 99 |
| Expert | 100 – 249 |
| Master | 250 – 399 |
| Legend | 400+ |

---

## Technology Stack

- **HTML5** — Semantic layout, accessible overlays, Canvas element.
- **CSS3** — Responsive viewport scaling, HUD styling, toggle switches, UI animations.
- **Vanilla JavaScript** — Game loop, physics, SAT collision, pipe spawner, power-up system, localStorage, Web Audio synthesizer, Vibration API.
- **HTML5 Canvas 2D API** — All game-world and character rendering.
- **SVG** — Original vector bird favicon.

No frameworks, bundlers, or external runtime dependencies.

---

## Project Structure

```text
flappy-bird-game/
├── index.html          # HTML document and all screen overlays
├── style.css           # Responsive layout, arcade UI, animations
├── script.js           # Game engine, rendering, audio, power-ups, progression
├── README.md           # This file
└── assets/
    └── favicon.svg     # SVG bird icon
```

---

## How to Run Locally

```bash
python -m http.server 8080
```
Then open `http://localhost:8080`.

---

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Start / Retry | Click **Play** / **Retry** or `Space` | Tap **Play** / **Retry** |
| Flap | `Space` or left mouse click | Tap canvas |
| Toggle Sound | Speaker icon or `M` | Tap speaker icon |
| Close sub-screen | `Escape` | **Back** button |

---

## Deploying to GitHub Pages

1. Push to GitHub with `index.html` at the root.
2. **Settings → Pages → Deploy from branch** → `main` / `(root)` → Save.
3. Live at `https://<username>.github.io/<repo>/` within a minute or two.
