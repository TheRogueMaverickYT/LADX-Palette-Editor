# LADX Toolkit

Browser tools for **The Legend of Zelda: Link's Awakening DX** (Game Boy Color, English v1.2), served from this repository's GitHub Pages site:

| Page | Path | What it is |
|---|---|---|
| Home | `/` | Links to both tools; shows your tracker progress and whether the editor has an autosave |
| Palette Editor | `/editor/` | Colour palette, graphics and text editor that works on your own ROM |
| 100% Tracker | `/tracker/` | Completion checklist with pinnable overworld and dungeon maps |

## Save files
Instead of accounts, the site has three **save files**, like the game's file-select screen. A save file holds your editor changes and your tracker progress together. Pick one on the home page, or from the save-file button in either tool.

- Stored in your browser (IndexedDB, falling back to localStorage); nothing is uploaded and there's no server
- Use, rename, copy and erase files on the home page
- **Export** a file as `.ladxsav` to back it up or move it to another device, and **Import** it there
- **Offline:** download the repo as a ZIP, open `index.html` from the folder, and import your `.ladxsav`. Every page carries its own copy of the save code, so it works from disk
- Clearing your browser's site data erases save files, so export the ones you care about

`shared/saves.js` is the source of the save code; after editing it, run `python3 tools/sync-saves.py` to copy it into each page.

## Palette Editor
- Edit all 1,571 colour palettes the game uses (Link, NPCs, enemies, overworld, interiors, dungeons, HUD, intro, ending…) with Final Fantasy-style R/G/B sliders (0–31, the GBC's native scale)
- **Tile & sprite editor** for all 142 graphics sheets (characters, items, overworld/interior/dungeon tiles, menus, fonts, intro, ending, photos): pencil, tile fill, eyedropper, tile copy/paste, PNG export/import
- **Text editor** for all 688 dialogs: automatic 16-character word wrap matching the original, live text-box preview in the game's font, and automatic repacking so text can be longer than the original
- Sprite preview, live while you edit
- Screen preview from SameBoy save states (BESS format) — click any pixel to edit that colour
- Map viewer for a `.ladxmap` map pack
- Colour grading (hue / saturation / lightness / contrast / tint), "replace every identical colour", undo/redo for colours and graphics
- Export a patched `.gbc` or an `.ips` patch; save/load project files (palette, graphics and text edits)

Everything runs locally in your browser. **The editor includes no ROM or game data** — you load your own legally dumped ROM, and it never leaves your computer.

### Requirements
- Your own dump of *Link's Awakening DX (USA) v1.2*  
  SHA-1 `1c091225688d966928cc74336dbef2e07d12a47c`
- A modern browser (Safari, Chrome, Firefox)

## 100% Tracker
- Every collectible: 26 Secret Seashells, 12 Pieces of Heart, 8 Heart Containers, 8 instruments, 5 Golden Leaves, the 14-step trading sequence, 12 photos, 3 songs, 3 Mad Batters, dungeon keys, inventory items, and all 102 dungeon chests and key drops
- Ticking an item pins it on the map; move the pin to where you actually got it
- Overworld, D1–D8, Color Dungeon and Kanalet Castle maps, with pan/zoom and A–P / 1–16 screen coordinates like the in-game map
- 32 story objectives in order
- Spoiler-free mode, and "show remaining" to see what's left on the current map
- Progress saves to the save file in use

Item locations come from the [LADXR](https://github.com/daid/LADXR) randomizer's location list and were checked against a ROM built from the disassembly; seashell, heart-piece and chest positions are read from the room data. **The tracker's map images (`tracker/*.png`) are rendered from the game**, so unlike the editor this part of the site does contain game graphics.

## Credits
Palette locations and names come from the [zladx/LADX-Disassembly](https://github.com/zladx/LADX-Disassembly) project. Tracker locations come from [daid/LADXR](https://github.com/daid/LADXR). Save-state support follows SameBoy's [BESS specification](https://github.com/LIJI32/SameBoy/blob/master/BESS.md).

Not affiliated with or endorsed by Nintendo.
