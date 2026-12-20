# Blackwood Manor — Third-Person 3D Escape Room

A browser-optimized, third-person 3D escape room set across a candlelit mysterious mansion and its moonlit outdoor courtyard—featuring an **Explorer’s Backpack** for room-to-room carry puzzles, beginner-to-medium difficulty clues, a **long 6-movement spooky-playful haunted mansion soundtrack**, and native **DualShock 4 / DualSense** controller support via the Web Gamepad API.

## Features

- **Seamless Indoor & Outdoor Exploration**: Walk freely between the candlelit **Manor Study** and the misty **Moonlit Courtyard** through hinged French Terrace Doors with real-time lighting, fog, and acoustic crossfades.
- **Explorer’s Backpack (Room-to-Room Item Storage)**: Store, inspect, and equip objects found in one area (`Brass Lantern`, `Gazebo Brass Key`, `Silver Crescent Crest`, `Estate Gate Key`) and carry them across indoor and outdoor spaces to solve interconnected puzzles.
- **Beginner-to-Medium Puzzle Flow**: Designed to feel clever, tactile, and rewarding (approachable for an 11-year-old and fun for all ages) with clear visual clues, color-coded books, switch diagrams, and progressive on-demand hints in the Clue Journal.
- **Long Spooky-Playful Haunted Mansion Soundtrack (~3m 40s)**: Original 6-movement, 96-bar procedural Web Audio chamber suite inspired by playful haunted-mansion sneaking themes—featuring bouncy pizzicato bass, antique harpsichord, ghostly whistling vibrato lead, celesta bells, warm pipe organ swells, and clockwork ticks, dynamically mixing between indoor and outdoor areas so it never loops short or feels repetitive.
- **Native DualShock 4 & DualSense Support**: Full Web Gamepad API mapping with analog deadzones, dynamic PlayStation (`✕ ○ □ △ L1`) vs. Keyboard HUD prompts, D-Pad/Stick puzzle navigation, dual-rumble haptic feedback, and a **Live Controller Diagnostics & Rumble Tester** in the Menu.
- **Browser-Optimized WebGL**: 100% procedural Canvas2D textures (zero external asset downloads), Vite 8 code-splitting, capped DPR, visibility-aware loop, and selectable **High / Balanced / Performance** graphics presets.

## Controls

### PlayStation DualShock 4 / DualSense (USB or Bluetooth)

| Input | Action |
| --- | --- |
| **Left Stick (L3)** | Move character / Navigate puzzle menus |
| **Right Stick (R3)** | Orbit third-person camera |
| **L2** | Sprint |
| **R2** | Focus / Zoom camera |
| **L1 / Touchpad** | Open Explorer’s Backpack |
| **R1** | Quick-rotate camera |
| **Cross (`✕`)** | Interact / Confirm selection |
| **Circle (`○`)** | Close modal / Back |
| **Square (`□`)** | Toggle Brass Lantern |
| **Triangle (`△`)** | Open Clue Journal & Progressive Hints |
| **D-Pad** | Navigate keypads, books, switches, and dials |
| **Options** | Pause menu, Graphics presets & Live Controller Diagnostics |

### Keyboard & Mouse

| Input | Action |
| --- | --- |
| **W A S D** | Move character |
| **Mouse Drag** or **Q / R** or **Arrow Keys** | Orbit third-person camera |
| **Scroll Wheel** | Adjust camera distance |
| **Shift** | Sprint |
| **E / Space / Click Prompt** | Interact |
| **B / I** | Open Explorer’s Backpack |
| **F** | Toggle Brass Lantern |
| **H / Tab** | Open Clue Journal & Hints |
| **0–9 / Backspace / Enter** | Direct keypad entry |
| **Esc** | Close modal / Open Menu & Gamepad Diagnostics |

## Getting Started Locally

```bash
npm install
npm run dev
```

Open the local Vite URL in Chrome, Edge, Firefox, or Safari. Connect a DualShock 4 or DualSense controller via USB or Bluetooth and press any button—the HUD automatically switches to PlayStation button prompts.

## Production Build & GitHub Pages

```bash
npm run build
npm run preview
```

Because `vite.config.js` uses `base: './'`, the built `dist/` folder deploys cleanly to **GitHub Pages**, Netlify, Vercel, or any static web host.
