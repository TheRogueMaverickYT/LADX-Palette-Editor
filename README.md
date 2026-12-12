# The Colour Cartridge

Editors and trackers for classic games that run right in your browser, with **save files** that carry your progress from game to game. Served from this repository's GitHub Pages site.

| Page | Path |
|---|---|
| Home: save files and the games shelf | `/` |
| Link's Awakening DX — Palette Editor | `/ladx/editor/` |
| Link's Awakening DX — 100% Tracker | `/ladx/tracker/` |

The old `/editor/` and `/tracker/` addresses redirect to their new homes.

## Save files
Instead of accounts, the site has three **save files**, like a game's file-select screen. A save file is the player's profile for the whole site: each game keeps its own sections inside it (for LADX, editor changes and tracker progress). Names can be up to 12 characters.

- Stored in your browser (IndexedDB, falling back to localStorage); nothing is uploaded and there's no server yet
- Use, rename, copy and erase files on the home page; switch, export or import from the save-file button in any tool
- **Export** a file as `.ccsave` to back it up or move it to another device, and **Import** it there
- **Offline:** download the repo as a ZIP, open `index.html` from the folder, and import your `.ccsave`. Every page carries its own copy of the save code, so it works from disk
- Clearing your browser's site data erases save files, so export the ones you care about

Older data converts automatically and is never deleted: saves from the first version (`ladx-toolkit` storage), `.ladxsav` exports, and progress from before save files existed.

### For developers
- `shared/saves.js` is the source of the save code. After editing it, run `python3 tools/sync-saves.py` to copy it into every page listed in that script.
- A tool page declares its game and the site root on its `<html>` tag, e.g. `<html data-cc-game="ladx" data-cc-root="../../">`. `CC.get(section)` and `CC.put(section, data)` then read and write that game's section of the save file in use.
- To add a game: give it a folder (e.g. `/newgame/`), add an entry to `GAMES` in `shared/saves.js` (title, `summary()`, `started()`), add its pages to `PAGES` in `tools/sync-saves.py`, and add a card to the home page's games shelf (plus a `CARD` renderer for its save-file summary).
- Save file shape: `{name, created, updated, games: {ladx: {editor, tracker}}}`; exports add `format: "The Colour Cartridge save file"` and `v: 2`.

## Link's Awakening DX

### Palette Editor
- Edit all 1,571 colour palettes the game uses (Link, NPCs, enemies, overworld, interiors, dungeons, HUD, intro, ending…) with Final Fantasy-style R/G/B sliders (0–31, the GBC's native scale)
- **Tile & sprite editor** for all 142 graphics sheets: pencil, tile fill, eyedropper, tile copy/paste, PNG export/import
- **Text editor** for all 688 dialogs: automatic 16-character word wrap matching the original, live text-box preview in the game's font, and automatic repacking so text can be longer than the original
- Sprite preview, screen preview from SameBoy save states (BESS format), map viewer for a `.ladxmap` map pack
- Colour grading, "replace every identical colour", undo/redo
- Export a patched `.gbc` or an `.ips` patch; save/load project files

Everything runs locally in your browser. **The editor includes no ROM or game data**: you load your own legally dumped *Link's Awakening DX (USA) v1.2* (SHA-1 `1c091225688d966928cc74336dbef2e07d12a47c`), and it never leaves your computer.

### 100% Tracker
- Every collectible: 26 Secret Seashells, 12 Pieces of Heart, 8 Heart Containers, 8 instruments, 5 Golden Leaves, the 14-step trading sequence, 12 photos, 3 songs, 3 Mad Batters, dungeon keys, inventory items, and all 102 dungeon chests and key drops
- Ticking an item pins it on the map; move the pin to where you actually got it
- Overworld, D1–D8, Color Dungeon and Kanalet Castle maps, with pan/zoom and A–P / 1–16 screen coordinates like the in-game map
- 32 story objectives in order; spoiler-free mode; "show remaining" for the current map
- Progress saves to the save file in use

Item locations come from the [LADXR](https://github.com/daid/LADXR) randomizer's location list and were checked against a ROM built from the disassembly; seashell, heart-piece and chest positions are read from the room data. **The tracker's map images (`ladx/tracker/*.png`) are rendered from the game**, so unlike the editor this part of the site does contain game graphics.

## Credits
LADX palette locations and names come from the [zladx/LADX-Disassembly](https://github.com/zladx/LADX-Disassembly) project. Tracker locations come from [daid/LADXR](https://github.com/daid/LADXR). Save-state support follows SameBoy's [BESS specification](https://github.com/LIJI32/SameBoy/blob/master/BESS.md).

Not affiliated with or endorsed by Nintendo.
