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

- **Reel** — scroll, drag, or use the arrow keys. Click a print to pull it forward. Click it again or press Escape to put it back. A second Escape returns to the portfolio.
- **Trail** — move the mouse, drag on touch screens, or use the next arrow to scatter prints. Select any visible print to inspect it.
- **Sound** — sparse ambient notes, four shutter profiles, paper movement and a reel motor are synthesized locally. Opening the portfolio gallery starts audio. On direct visits to `photo.html`, use Enable sound or interact with the gallery first. Switching from Trail to Reel plays the motor with the entrance animation. The sound toggle remembers mute across visits. Audio stops on exit or when the tab is hidden. The reel honors reduced motion and the portfolio motion setting.

### Preview assets

Each 4 × 4 JPEG in `assets/prints/` holds up to 16 previews. Startup uses just the sheets intersecting the reel and a web-sized cover. The selected print gets a sharper image after navigation settles. Trail mode keeps at most nine prints on screen and shuffles within shuffled sheets to reduce image requests.

For new scans, update `film-roll.js` with the exact filenames and upright frame numbers. The first three entries match the home page contact strip. To rebuild equivalent sheets locally, install Sharp with `npm install --no-save --no-package-lock sharp` and run `node scripts/build-film-sheets.cjs`. Commit the resulting JPEGs with the manifest. Sharp is optional for maintenance and is not used in the browser.

## Deployment

Upload the contents of this folder to the root of the GitHub Pages repository. Keep the original `photos/` folder, `assets/film/` and `assets/prints/` in place.
