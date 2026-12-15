# Void Drifter

A lightweight, zero-dependency twin-stick neon arcade shooter built with HTML5 Canvas, ES6 JavaScript modules, and procedural Web Audio sound effects.

## Controls

- **W A S D / Arrow Keys** — Move ship
- **Mouse** — Aim and hold click to shoot
- **Space** — Invulnerable dash
- **P / Esc** — Pause

## Features

- Wave-based progression with 3 enemy archetypes (Chaser, Fast Diamond, Mid-Range Shooter)
- Power-up drops (Shield Repair `+`, Spread Shot `S`, Rapid Fire `R`)
- Delta-time physics loop for consistent speed across monitor refresh rates
- Procedural Web Audio synth sound effects (no external audio assets)
- Persistent high score via `localStorage`

## Running Locally

Because the game uses ES6 modules (`type="module"`), serve the folder over a local HTTP server rather than opening `index.html` directly via `file://`:

```bash
# Using Python
python3 -m http.server 8000

# Or using Node.js
npx serve .
