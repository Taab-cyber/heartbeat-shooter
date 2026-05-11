# Heartbeat Shooter

A fast-paced, canvas-based arcade shooter where your heart is the weapon. Survive waves of falling enemies, rack up combos, collect power-ups, and receive a message from the universe when it's all over.

**[Play Now](https://heartbeat-shooter.vercel.app/)**

![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-black?logo=vercel)

---

## Gameplay

- **Move** your cursor (or finger on mobile) to aim the heart turret
- **Click / Tap** to shoot projectiles at incoming enemies
- **Survive** as many waves as possible without letting enemies reach the bottom
- Each wave gets progressively harder with new enemy types and faster spawns
- **Collect power-ups** dropped by defeated enemies for temporary abilities

## Features

- Canvas-rendered game engine with particle effects and smooth animations
- **5 enemy types** — Mini, Broken, Dark, Skull, and Crystal hearts with unique behaviors
- **4 power-ups** — Rapid Fire, Spread Shot, Piercing rounds, and healing
- Wave-based progression with dynamic difficulty scaling
- Combo system with score multipliers
- Procedural audio engine (no audio files needed)
- Responsive design with full mobile touch support
- Game over screen with stats and a randomized oracle message

## Tech Stack

- **Vite** — Build tool and dev server
- **Vanilla JavaScript** — No frameworks, pure canvas rendering
- **Web Audio API** — Procedurally generated sound effects
- **CSS3** — Animations, glassmorphism UI, neon glow effects

## Run Locally

```bash
git clone https://github.com/Taab-cyber/heartbeat-shooter.git
cd heartbeat-shooter
npm install
npm run dev
```

## Project Structure

```
heartbeat-shooter/
├── index.html          # Game HTML with HUD and screen overlays
├── main.js             # Main controller, input handling, game loop
├── style.css           # Root styles imported by Vite
├── public/             # Static assets (favicon, icons)
├── src/
│   ├── engine.js       # Core game engine (enemies, bullets, waves, physics)
│   ├── audio.js        # Procedural audio engine (Web Audio API)
│   ├── counter.js      # Score counter utility
│   ├── style.css       # Full game styles (neon theme, animations, HUD)
│   └── assets/         # Images (hero sprite, icons)
└── package.json
```

## License

MIT
