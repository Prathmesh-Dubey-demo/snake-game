# 🐍 Sleek Neon Serpent

A modern, highly polished, premium HTML5 Snake game designed with a Glassmorphism UI, real-time procedural Web Audio synthesis, statistics tracking, and unlockable achievements. 

This game is fully offline-capable, standalone, and built with vanilla technologies (HTML, CSS, JavaScript). It requires zero installation or build steps.

## 🚀 How to Play

### Modes
1. **Single Player**: Maneuver around the board, eating food to gain score. Avoid colliding with walls or your own tail. Special golden food will spawn occasionally for bonus points.
2. **VS AI Opponent**: Go head-to-head with an automated snake (Easy, Medium, or Hard AI). The AI searches for food dynamically using pathfinding algorithms. Colliding with the other snake or boundaries causes elimination.
3. **Local 1v1 Versus**: Control two snakes simultaneously on the same screen! Player 1 (Emerald Green) and Player 2 (Violet Purple) compete to gather food and outlast each other.

### Controls
* **Player 1**: Use **Arrow Keys** or **WASD** to steer.
* **Player 2**: Use **IJKL** to steer.
* **Mobile / Tablet**: Swipe on-screen to change direction, or tap the responsive on-screen Virtual D-Pad buttons.
* **Pause / Resume**: Press **Escape** or **P** key at any time, or click the pause header button.

---

## 🎨 Game Features

* **Glassmorphism Design**: Semi-transparent frosted glass menus, soft drop shadows, and neon lighting accents that scale beautifully across mobile, tablet, and widescreen desktops.
* **Procedural Sound Engine**: Chiptune background music tracks and arcade sound effects (eating, colliding, click pops, level-up chime) are synthesized directly in the browser via the Web Audio API!
* **Statistics Dashboard**: Track your lifetime performance including games played, victory ratio, streak lengths, and total playtime.
* **Trophy Room (Achievements)**: Complete challenges to unlock achievement badges (e.g., First Victory, Perfect Predator, Apex Hunter, streaks, etc.).
* **Tail-Chasing BFS AI**:
  * **Easy**: Randomly strolls about.
  * **Medium**: Solves BFS pathfinding towards food.
  * **Hard**: Predicts traps by running survival loops to maintain paths to its own tail. If trapped, it coils in tail-chasing stall modes to buy time.

---

## 📁 Uploading to Dashboard

To upload this game directly into your Game Dashboard:
1. Bundle all the files (including `manifest.json`, `index.html`, `/css`, `/js`, and `/assets`) into a **ZIP** file.
2. Ensure `manifest.json` remains at the root level of your ZIP package.
3. Upload and play immediately! No compile or node packages are needed.

---

## ⚖️ License
Licensed under the Apache License, Version 2.0. See `/LICENSE` for terms.
