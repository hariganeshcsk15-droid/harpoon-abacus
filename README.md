# Harpoon Abacus

A small, playable 2D HTML5 Canvas puzzle game built with vanilla JavaScript.

## Run it
1. Extract the `harpoon_abacus` folder.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox).
3. Choose Level 1 or Level 2 and drag beads between the three columns.

No install, server, or external assets are required.

## Gameplay
- Each bead contributes its displayed value to the column it occupies.
- Move beads horizontally between columns to match the target sums.
- Level 1 is a calm tutorial stage.
- Level 2 adds periodic wind gusts that can shift beads between neighboring columns.
- Balance all three columns before the timer reaches zero.

## Files
- `index.html` — page structure and HUD
- `style.css` — visual styling and responsive layout
- `game.js` — game state, Canvas rendering, drag controls, levels and timer
