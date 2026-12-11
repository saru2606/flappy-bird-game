# Flappy Bird — 2D Arcade Browser Game

A polished, responsive 2D side-scrolling Flappy Bird game built from scratch using **HTML5 Canvas**, **CSS3**, and **Vanilla JavaScript** with original vector-style procedural graphics and synthesized **Web Audio API** sound effects.

---

## Features

- **Smooth 60+ FPS Delta-Time Gameplay**: Frame-rate-independent physics using `requestAnimationFrame` with HiDPI (`devicePixelRatio`) canvas crispness.
- **Original Procedural Graphics**: Multi-layered sky gradient, sun glow, drifting clouds, parallax hills, scrolling striped grass ground, glossy green pipes, particle effects, and an animated blinking/flapping bird.
- **Responsive Physics & Controls**:
  - Bird hovers and bobs on the home screen in a ready-to-play state.
  - Gravity, flap velocity, rotation, and terminal fall speed are all delta-time based.
  - Debounced input and key-repeat filtering prevent accidental double-flaps.
- **Accurate Rotated Collision Detection**: Separating Axis Theorem (SAT) on a rotated bird hitbox against pipe shafts, pipe caps, the ceiling, and the ground.
- **Progressive Difficulty**: Pipe scroll speed gradually increases and pipe gaps subtly narrow as your score climbs.
- **Home Screen**: Game title, best score, player rank, active bird name, and navigation to Play, Bird Collection, and Settings.
- **Settings Screen**: Sound Effects and Vibration toggles with ON/OFF state saved to `localStorage`. Vibration uses the browser Vibration API with graceful fallback.
- **Bird Collection Screen**: Five unlockable bird skins displayed in a responsive card grid with bird previews drawn on Canvas.
- **Bird Unlocking Progression**: Birds unlock permanently based on best score. Once unlocked they remain available after refresh.
- **Selected Bird in Gameplay**: The bird chosen in the collection screen is used in every game run, with its own unique color palette, crest, and wing style.
- **Rank System**: Five ranks (Beginner → Rookie → Skilled → Expert → Master) determined by best score and shown on the home screen and game over screen.
- **Game Over Screen**: Final score, best score, rank medal, newly unlocked bird banner, Retry and Home buttons.
- **In-Game Unlock Toast**: Animated notification appears mid-game when a new bird is unlocked.
- **Web Audio Sound Effects**: Synthesized flap, score, collision, game-over, and unlock sounds. Toggle via `M` key or the corner speaker button.
- **localStorage Persistence**: Best score, selected bird, unlocked birds, sound setting, and vibration setting all persist across sessions.
- **Mobile & Desktop Ready**: Scales cleanly to any viewport while preserving the 5:8 aspect ratio.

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

| Rank | Best Score Range |
| --- | --- |
| Beginner | 0 – 9 |
| Rookie | 10 – 24 |
| Skilled | 25 – 49 |
| Expert | 50 – 99 |
| Master | 100+ |

---

## Technology Stack

- **HTML5** (`index.html`) — Semantic layout, accessible overlays, and Canvas element.
- **CSS3** (`style.css`) — Responsive viewport scaling, HUD styling, toggle switches, and UI animations.
- **Vanilla JavaScript** (`script.js`) — Game loop, physics, SAT collision detection, pipe spawner, `localStorage` persistence, Web Audio synthesizer, and Vibration API.
- **HTML5 Canvas 2D API** — All game world and character rendering, including bird skin previews.
- **SVG** (`assets/favicon.svg`) — Original vector bird favicon.

No frameworks, bundlers, or external runtime dependencies are required.

---

## Project Structure

```text
flappy-bird-game/
├── index.html          # Main HTML document and all screen overlays
├── style.css           # Responsive layout, arcade UI styling, animations
├── script.js           # Game engine, physics, rendering, audio, input, progression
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
Then open `http://localhost:8080` in your browser.

---

## Controls

| Action | Desktop | Mobile / Tablet |
| --- | --- | --- |
| Start / Retry Game | Click **Play** / **Retry**, or press `Space` | Tap **Play** / **Retry** |
| Flap Wings | `Space` bar or **Left Mouse Click** | **Tap** anywhere on the game canvas |
| Toggle Sound | Click speaker icon or press `M` | Tap speaker icon |
| Close Sub-screen | Press `Escape` | Tap **Back** button |

---

## Gameplay Instructions

1. Open the game to reach the **Home Screen**. Your best score and current rank are shown.
2. Optionally visit **Bird Collection** to select an unlocked bird skin or view unlock requirements.
3. Visit **Settings** to toggle sound effects and vibration.
4. Click **Play** (or press `Space`) to launch the bird.
5. Tap, click, or press `Space` repeatedly to keep the bird airborne and steer through pipe gaps.
6. Each pipe pair you pass awards **+1 point**. Pipes move faster and gaps narrow as your score rises.
7. Avoid hitting the pipes, the top boundary, or the ground.
8. On **Game Over**, your score, best score, and rank are shown. If you unlocked a new bird, it appears in a banner.
9. Click **Retry** to play again, or **Home** to return to the home screen.

---

## Deploying to GitHub Pages

1. Push this repository to GitHub with `index.html` at the root.
2. Go to **Settings** → **Pages** in your repository.
3. Set **Source** to **Deploy from a branch**, choose your `main` branch and `/ (root)`, then click **Save**.
4. After 1–2 minutes the game will be live at `https://<username>.github.io/<repository-name>/`.
