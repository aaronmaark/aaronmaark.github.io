# Aaron Barbosa — Dual Interface Portfolio

This edition combines both completed portfolio designs in one static GitHub Pages site:

- **Modern UI:** dark liquid-glass bento layout with randomized chroma hover effects.
- **Personal Portal:** bright AOL/MySpace-era window chrome layered over the same portfolio.

The home page saves the selected interface in `localStorage`. Both themes share the same neutral film viewer, which leaves that setting intact.

## Theme transition

Switching to Personal Portal plays a short AOL-style connection sequence. Switching back runs a glass-and-chroma restoration animation. Reduced-motion preferences are respected.

## Files

- `index.html` — portfolio page
- `photo.html` — interactive photography page
- `style.css` / `style2.css` — portfolio base and film viewer styles
- `retro.css` / `portal.css` — Personal Portal interfaces
- `theme-toggle.css` — persistent switch and transition visuals
- `theme-toggle.js` — theme state, persistence, and transition logic
- `script2.js`, `camera.js`, `film-roll.js` — shared gallery, camera effects and ordered scan manifest
- `retro.js` / `portal.js` — retro interface enhancements

## 35mm gallery

Run `python -m http.server 8000` from the repository root and open
`http://localhost:8000/photo.html` or use **Explore the archive** on the home page.
The standalone page and the portfolio dialog use the same viewer.

- **Reel** — the archive opens in motion with no print selected. A click on a specific homepage print opens that frame. Scroll, drag, or use the arrow keys. Click a print to pull it forward. Click it again or press Escape to put it back. A second Escape returns to the portfolio.
- **Trail** — move the mouse, drag on touch screens, or use the next arrow to scatter prints. Select any visible print to inspect it.
- **Sound** — a recorded film advance accompanies the entrance. Five recorded shutters play in shuffled order over sparse ambient notes. Web Audio handles the music, paper movement, quiet clicks during rapid navigation and fallback shutters when clips are unavailable. Opening the portfolio gallery starts audio. On direct visits to `photo.html`, use Enable sound or interact with the gallery first. Switching from Trail to Reel plays the motor with the entrance animation. The sound toggle remembers mute across visits. Audio stops on exit or when the tab is hidden. The reel honors reduced motion and the portfolio motion setting.

### Camera credits

The six small recordings in `assets/audio/` are hosted with the site. Their creators released them under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Camera | Recording | File source |
| --- | --- | --- |
| Canon T50, motorized film advance | [Fission9](https://freesound.org/people/Fission9/sounds/693867/) | [Memento](https://github.com/arcane-wizard-dev/Memento/blob/f5af823c278beab703d3f8163c686f7abedfb61d/assets/sounds.md) |
| Contarex | [Tonik1105](https://freesound.org/people/Tonik1105/sounds/520684/) | [T3 Code edit](https://github.com/pingdotgg/t3code/blob/c1336dd8f1c1a2b134e04414b5962d40e54353ef/third-party-licenses.config.json) |
| Nikon F4 | [Heigh-hoo](https://freesound.org/people/Heigh-hoo/sounds/16071/) | [Trimmed WAV](https://github.com/stuckoutside/stuckoutside.github.io/blob/3f566b45d1122db49cb67879759af36d88802661/assets/sounds/CREDITS.txt) |
| Canon 350D | [xef6](https://freesound.org/people/xef6/sounds/61059/) | [Trimmed WAV](https://github.com/stuckoutside/stuckoutside.github.io/blob/3f566b45d1122db49cb67879759af36d88802661/assets/sounds/CREDITS.txt) |
| Canon T5i | [igorzets](https://freesound.org/people/igorzets/sounds/661279/) | [Freesound preview](https://github.com/NanmiCoder/ajiang-vibe-coding-skills/blob/1c769858fa635515731260bb58f06ffd17096178/skills/ajiang-koubo-broll/assets/template/public/sfx/src/fs-661279.mp3) |
| Canon 650D | [uEffects](https://freesound.org/people/uEffects/sounds/207865/) | [WBWWB](https://github.com/ncase/wbwwb/blob/7c68c7e44e66b5be95ebd07d22391de707090397/README.md) |

### Preview assets

Each 4 × 4 JPEG in `assets/prints/` holds up to 16 previews. The unselected reel starts with just the sheets for the visible section of the roll. The selected print gets a sharper image after navigation settles. Trail mode keeps at most nine prints on screen and shuffles within shuffled sheets to reduce image requests.

For new scans, update `film-roll.js` with the exact filenames and upright frame numbers. For the homepage, add a web-sized landscape JPEG to `assets/film/` under the same filename, list it in `webSizes` and add a description keyed by filename. The strip, portal cover and slideshow draw different pictures on each page load. The slideshow refreshes between appearances. To rebuild equivalent sheets locally, install Sharp with `npm install --no-save --no-package-lock sharp` and run `node scripts/build-film-sheets.cjs`. Commit the resulting JPEGs with the manifest. Sharp is optional for maintenance and is not used in the browser.

## Deployment

Upload the contents of this folder to the root of the GitHub Pages repository. Keep the original `photos/` folder, `assets/film/`, `assets/audio/` and `assets/prints/` in place.
