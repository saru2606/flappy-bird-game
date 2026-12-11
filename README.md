# Flappy Bird — 2D Arcade Browser Game

A polished, responsive 2D side-scrolling Flappy Bird game built from scratch using **HTML5 Canvas**, **CSS3**, and **Vanilla JavaScript** with original vector-style procedural graphics and synthesized **Web Audio API** sound effects.

---

## Features

- **Smooth 60+ FPS Delta-Time Gameplay**: Frame-rate-independent physics using `requestAnimationFrame` with HiDPI (`devicePixelRatio`) canvas crispness.
- **Original Procedural Graphics**: Multi-layered sky gradient, sun glow, drifting clouds, parallax hills, scrolling striped grass ground, glossy green pipes, particle effects, and an animated blinking/flapping bird.
- **Responsive Physics & Controls**:
  - Bird hovers in a ready-to-play position on the start screen.
  - Gravity pulls the bird downward once gameplay begins, with smooth upward/downward rotation and wing animation on every flap.
  - Debounced input and key-repeat filtering prevent accidental double-flaps.
- **Accurate Rotated Collision Detection**: Uses the Separating Axis Theorem (SAT) on a rotated bird hitbox against pipe shafts, pipe caps, the ceiling, and the ground.
- **Progressive Difficulty**: Pipe scroll speed gradually increases and pipe gaps subtly narrow as your score climbs, bounded by fair minimum/maximum limits and consecutive gap clamping.
- **Scoring & Medals**:
  - Real-time score counter with pop animation.
  - Persistent high score saved in `localStorage`.
  - Rank medals awarded on Game Over (*Rookie Flyer*, *Bronze Flyer*, *Silver Wing*, *Gold Ace*, *Sky Legend*).
- **Web Audio Sound Effects**: Synthesized sound effects for flapping, scoring, collisions, and Game Over, with an instant on/off toggle (`M` key or corner button).
- **Mobile & Desktop Ready**: Scales cleanly to any viewport while preserving the 5:8 aspect ratio and preventing accidental touch scrolling.

---

## Technology Stack

- **HTML5** (`index.html`) — Semantic layout, accessible overlays, and Canvas element.
- **CSS3** (`style.css`) — Responsive viewport scaling, HUD styling, and UI animations.
- **Vanilla JavaScript** (`script.js`) — Game loop, physics, SAT collision detection, pipe spawner, `localStorage` persistence, and Web Audio synthesizer.
- **HTML5 Canvas 2D API** — All game world and character rendering.
- **SVG** (`assets/favicon.svg`) — Original vector bird favicon.

No frameworks, bundlers, or external runtime dependencies are required.

---

## Project Structure

```text
flappy-bird-game/
├── index.html          # Main HTML document and UI overlays
├── style.css           # Responsive layout and arcade UI styling
├── script.js           # Game engine, physics, rendering, audio, and input
├── README.md           # Project documentation
└── assets/
    └── favicon.svg     # Original SVG bird icon
```

---

## How to Run Locally

### Option 1: Open Directly in a Browser
Double-click `index.html` (or drag it into Chrome, Edge, Firefox, or Safari). The game runs with zero build steps or external assets.

### Option 2: Run a Local Development Server
Using Python:
```bash
python -m http.server 8080
```
Or using Node.js:
```bash
npx serve .
```
Then open `http://localhost:8080` (or the port shown) in your browser.

---

## Controls

| Action | Desktop | Mobile / Tablet |
| --- | --- | --- |
| Start / Restart Game | Click **Play Now** / **Restart**, or press `Space` | Tap **Play Now** / **Restart** |
| Flap Wings | `Space` bar or **Left Mouse Click** | **Tap** anywhere on the game screen |
| Toggle Sound | Click speaker icon or press `M` | Tap speaker icon |

---

## Gameplay Instructions

1. Click **Play Now** (or press `Space`) to launch the bird.
2. Tap, click, or press `Space` repeatedly to keep the bird airborne and steer through the gaps between green pipes.
3. Each pipe pair you pass awards **+1 point**. As your score rises, pipes move faster and gaps gradually tighten.
4. Avoid hitting the pipes, the top boundary of the sky, or the ground.
5. Try to beat your **Best Score** (saved automatically in your browser) and unlock higher rank medals!

---

## Deploying to GitHub Pages

1. Push this repository to GitHub (make sure `index.html` is at the repository root).
2. Open your repository on GitHub and go to **Settings** → **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select your main branch (e.g. `main`) and folder `/ (root)`, then click **Save**.
5. Wait 1–2 minutes and open the published URL shown at the top of the **Pages** settings page (typically `https://<username>.github.io/<repository-name>/`).
