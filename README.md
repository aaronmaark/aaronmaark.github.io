# Aaron Barbosa — Dual Interface Portfolio

This edition combines both completed portfolio designs in one static GitHub Pages site:

- **Modern UI:** dark liquid-glass bento layout with randomized chroma hover effects.
- **Personal Portal:** bright AOL/MySpace-era window chrome layered over the same portfolio.

The home page saves the selected interface in `localStorage`. Both themes share the same neutral film viewer, which leaves that setting intact.

## Theme transition

Switching to Personal Portal plays a short AOL-style connection sequence. Switching back runs a glass-and-chroma restoration animation. Reduced-motion preferences are respected.

## Files

- `index.html` — portfolio page
- `film/index.html` — the standalone photography page at `/film/`
- `photo.html` — redirect for old links
- `assets/film/previews.js` — generated portfolio preview list and archive count
- `style.css` / `style2.css` — portfolio base and film viewer styles
- `retro.css` / `portal.css` — Personal Portal interfaces
- `theme-toggle.css` — persistent switch and transition visuals
- `theme-toggle.js` — theme state, persistence, and transition logic
- `script2.js`, `camera.js`, `film-roll.js` — gallery controls, camera effects and ordered scan manifest
- `retro.js` / `portal.js` — retro interface enhancements

## 35mm gallery

Run `python -m http.server 8000` from the repository root and open
`http://localhost:8000/film/`. Both portfolio themes link to this page. The home page loads a small index and preview images. The viewer, full roll, preview sheets and audio load separately on the film page.

- **Reel** shuffles once when you load the page. Each photo appears once per loop. The order stays fixed as you browse, reverse direction or switch modes. The browser remembers the opening preview sheets so the next visit starts with different photos. Swipe, drag, scroll or use the arrows to browse. Tap or click a print to inspect it. A specific homepage thumbnail opens its matching filename, for example `/film/?photo=213.webp`.
- **Trail** — move the mouse, drag on touch screens, scroll or use the next arrow to scatter prints. Trail mixes photos from two preview sheets at a time. It remembers the filenames shown in this browser until the whole archive has appeared, then reshuffles. If local storage is unavailable, this lasts until you leave the page. Tap an existing print to open it. Pause and reduced motion stop the drift in both modes.
- **Inspect** — when the gallery has keyboard focus, Enter or Space opens the current print. In Reel, the arrow controls step through photos while one is open. A swipe or scroll returns to browsing. Click the selected print, tap the background or press Escape to put it back. The print follows its moving slot or rejoins the outgoing bend. A second Escape returns to the portfolio.
- **Sound** is on by default. A portfolio link starts the audio session during the tap and passes it to the separate Film page in a full-screen frame. The address bar still shows the shareable Film URL. Direct visits, new tabs and refreshes load the standalone page, where the browser may require a tap, swipe, click or key press to start playback. The sound button mutes camera effects and ambient notes together. Mute persists across visits. Audio stops when the tab is hidden or you leave the gallery.
- **Camera actions** — hover over a print for a quiet lens adjustment. Lifting a print triggers the shutter. Swiping through prints makes quiet dial clicks. When you put the print back, a latch clicks as the image settles. Arrow keys and slow turns alternate levers and shutters. Fast turns and rapid scattering use quieter clicks. Opening Trail moves the lens. Returning to Reel winds the film.
- **Variety** — each action draws without replacement and favors a different camera from the last two choices. At a shuffle boundary the last half of the previous pass stays out of the first draws. The viewer keeps the history when changing modes or muting.

### Camera credits

The recordings in `assets/audio/` are hosted with the site. Their creators released them under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Camera | Recording | File source |
| --- | --- | --- |
| Canon T50, motorized film advance | [Fission9](https://freesound.org/people/Fission9/sounds/693867/) | [Memento](https://github.com/arcane-wizard-dev/Memento/blob/f5af823c278beab703d3f8163c686f7abedfb61d/assets/sounds.md) |
| Contarex | [Tonik1105](https://freesound.org/people/Tonik1105/sounds/520684/) | [T3 Code edit](https://github.com/pingdotgg/t3code/blob/c1336dd8f1c1a2b134e04414b5962d40e54353ef/third-party-licenses.config.json) |
| Nikon F4 | [Heigh-hoo](https://freesound.org/people/Heigh-hoo/sounds/16071/) | [Trimmed WAV](https://github.com/stuckoutside/stuckoutside.github.io/blob/3f566b45d1122db49cb67879759af36d88802661/assets/sounds/CREDITS.txt) |

The short effects are trimmed, leveled and packed into one file, `mechanisms.mp3`. Each of these source sounds is also CC0.

| Sound | Source recording | Reference edit |
| --- | --- | --- |
| Agfa Billy Record shutter | [Kinoton](https://freesound.org/people/Kinoton/sounds/515652/) | [Latent Image](https://github.com/chanyeong-shin/latent-image/tree/d34807e12e0e4ff0877206f84ff88cc376c55353/audio) |
| Five Nikon FM2 dial turns | [hmilleo](https://freesound.org/people/hmilleo/sounds/412546/) | [Procedural Eye](https://github.com/rock-biter/procedural-eye/tree/42cb2cf50c166927f644fa98ecea30feb864c540) |
| Minolta XE-7 shutter and advance | [kyles](https://freesound.org/people/kyles/sounds/637342/) | Procedural Eye |
| 1988 point-and-shoot motor | [RealSquink](https://freesound.org/people/RealSquink/sounds/851291/) | Procedural Eye |
| Pentax Spotmatic back latch | [keverlyhills](https://freesound.org/people/keverlyhills/sounds/585478/) | [Spektralab-X](https://github.com/Dear-Ded/Spektralab-X/blob/371333878b315ea0aefe2a5a975979964e1d1f7e/NOTICE) |
| Canon A-1 lever | [lisaisanut](https://freesound.org/people/lisaisanut/sounds/734819/) | Spektralab-X |
| Fuji GW670 II crank | [kulmajaba](https://freesound.org/people/kulmajaba/sounds/588608/) | Spektralab-X |
| Flash capacitor | [sammerz_](https://freesound.org/people/sammerz_/sounds/842933/) | [Parker Manley](https://github.com/calebnewtonusc/parker-manley-site/blob/52857eb3f19012d7be9f7032e351497ffd7c53cc/media/sfx/SOURCES.md) |
| Disposable camera shutter and ratchet | [tmkappelt, shutter](https://freesound.org/people/tmkappelt/sounds/85675/) and [winder](https://freesound.org/people/tmkappelt/sounds/85676/) | [Hand Me Down](https://github.com/mikecerisano/hand-me-down/tree/cf718174383bf818a9f25eff8882e5ace9e6a64d/SnapshotDrawer/Sounds) |
| Sliding print | [Atrius1](https://freesound.org/people/Atrius1/sounds/470189/) | [Hand Me Down](https://github.com/mikecerisano/hand-me-down/tree/cf718174383bf818a9f25eff8882e5ace9e6a64d/SnapshotDrawer/Sounds) |

### Film camera recordings

There are 126 takes across the gallery. The cameras use conventional roll or cartridge film. Shutter releases, motor drives, manual lens adjustments, film advances, switches, latches and flash charges accompany the corresponding actions. A quiet paper sound accompanies the return of a print. While recordings load or if they are unavailable, the viewer can synthesize a leaf, SLR or rangefinder shutter.

The `reels` table in `camera.js` lists positions in **milliseconds**. Each entry groups takes by action and camera or source ID. A take lists its offset, length and first audible movement. For a film wind, the last two values mark the start of the advance and the stopping point. The animation uses these marks after correcting for playback speed.

The three MP3 collections contain 123 mono excerpts with short edge fades and quiet gaps. The remaining three files hold individual takes. The table counts both.

| Action | Takes |
| --- | ---: |
| Shutter | 26 |
| Film wind and reel entrance | 16 |
| Film advance | 19 |
| Dial or button | 24 |
| Manual focus and lens handling | 9 |
| Lens movement | 7 |
| Print handling | 9 |
| Latch | 13 |
| Flash recharge | 3 |

#### Exposures and film transport in `exposures.mp3`

| Sound | Recordist | Takes |
| --- | --- | ---: |
| Canon T50 motor drive | [Fission9](https://freesound.org/people/Fission9/sounds/693868/) | 1 |
| 35mm pocket camera with flash | [artem_uanety](https://freesound.org/people/artem_uanety/sounds/745481/) | 3 |
| 35mm pocket camera without flash | [artem_uanety](https://freesound.org/people/artem_uanety/sounds/745483/) | 4 |
| Vintage Kodak Camera Shutter | [ThunderQuads](https://freesound.org/people/ThunderQuads/sounds/467185/) | 2 |
| Kodak Instamatic cartridge film camera | [yfjesse](https://freesound.org/people/yfjesse/sounds/579880/) | 3 |
| Pentax Spotmatic, normal shutter | [keverlyhills](https://freesound.org/people/keverlyhills/sounds/585473/) | 3 |
| Pentax Spotmatic, slow shutter | [keverlyhills](https://freesound.org/people/keverlyhills/sounds/585474/) | 1 |
| Pentax Spotmatic, fast shutter | [keverlyhills](https://freesound.org/people/keverlyhills/sounds/585475/) | 2 |
| Minolta shutter and lever | [ThunderQuads](https://freesound.org/people/ThunderQuads/sounds/467186/) | 4 |
| Minolta XG-1 | [drewtait](https://freesound.org/people/drewtait/sounds/676375/) | 2 |
| Film camera mechanism | [ccovi](https://freesound.org/people/ccovi/sounds/718919/) | 4 |
| Olympus XA3 shutter and rewind | [AandGphoto](https://freesound.org/people/AandGphoto/sounds/831762/) | 5 |
| 1968 Praktica Super TL shutter and wind | [kurumik](https://freesound.org/people/kurumik/sounds/871471/) | 2 |
| Camera shutter | [Jesus2345](https://freesound.org/people/Jesus2345/sounds/689002/) | 1 |

#### Controls, lens movements, prints, shutters and flash in `handling.mp3`

| Sound | Recordist | Takes |
| --- | --- | ---: |
| Pentax ME SLR film wind | [Anthousai](https://freesound.org/people/Anthousai/sounds/337176/) | 1 |
| Disposable Camera Wind Up | [bmacphail](https://freesound.org/people/bmacphail/sounds/569535/) | 8 |
| Opening a film camera back | [Jesus2345](https://freesound.org/people/Jesus2345/sounds/689006/) | 4 |
| Closing a film camera back | [Jesus2345](https://freesound.org/people/Jesus2345/sounds/689004/) | 2 |
| Loading a 35mm camera | [Fission9](https://freesound.org/people/Fission9/sounds/693870/) | 2 |
| Mounting a Konica film SLR lens | [khenshom](https://freesound.org/people/khenshom/sounds/516490/) | 5 |
| Sliding paper | [brokenmachinery](https://freesound.org/people/brokenmachinery/sounds/730078/) | 1 |
| Sliding card | [BapttX](https://freesound.org/people/BapttX/sounds/843344/) | 1 |
| Sliding paper on a table | [eyesonlegs](https://freesound.org/people/eyesonlegs/sounds/464302/) | 1 |
| Shuffling paper | [khenshom](https://freesound.org/people/khenshom/sounds/842490/) | 5 |
| Additional Minolta shutter | [ThunderQuads](https://freesound.org/people/ThunderQuads/sounds/467186/) | 1 |
| Pentax shutter | [Daniel-Cabanas](https://freesound.org/people/Daniel-Cabanas/sounds/448907/) | 3 |
| External flash charging | [ftpalad](https://freesound.org/people/ftpalad/sounds/119902/) | 1 |
| Vintage flash recharge | [MichelleGrobler](https://freesound.org/people/MichelleGrobler/sounds/410559/) | 1 |
| Leica Z2X lens movements and controls | [melokacool](https://freesound.org/people/melokacool/sounds/769991/) | 8 |
| Nikon Nikkormat FTn lens ring and dials | [kulmajaba](https://freesound.org/people/kulmajaba/sounds/588606/) | 23 |
| Canonet QL17 G-III lens and controls | [kulmajaba](https://freesound.org/people/kulmajaba/sounds/588609/) | 3 |

### Preview assets

Each 4 × 4 JPEG in `assets/prints/` holds up to 16 previews. The unselected reel starts with just the sheets for the visible section of the roll. The selected print gets a sharper image after navigation settles. Trail mode keeps at most nine prints on screen and shuffles within shuffled sheets to reduce image requests.

For new scans, check for duplicates and save upright, metadata-free JPEGs or WebPs in `photos/`. Append exact filenames to `files` in `film-roll.js`. Add portrait numbers to `portraits` and specify the long-to-short side ratio in `aspects` for formats other than 3:2. Set `latest` to the first new filename. Give each file a short note in `captions`, a visual description in `descriptions` and a list of people and subjects in `tags`. Hover over the caption on an open print to read its tags. Keep an even mix of first-person memories and short observations, and vary the openings. Name people or label family only when the person is clearly recognizable or the photographer has confirmed the specific scene. Apply that rule to captions, descriptions and tags alike.

For the randomized homepage, list landscape scans in `featured` or list existing smaller copies in `assets/film/` in `webSizes`. Install Sharp locally with `npm install --no-save --no-package-lock sharp` and run `node scripts/build-film-sheets.cjs`. To rebuild only the affected sheets, pass the first changed sheet number (zero-based). This also generates the homepage preview list and small copies of featured images. Use `node scripts/build-film-previews.cjs` on its own to refresh just the homepage previews or their alt text.

Match the preload in `film/index.html` to the opening sheet and update asset versions for changed files. Commit the sheets and previews with the manifest. The browser does not need Sharp.

## Deployment

Upload the contents of this folder to the root of the GitHub Pages repository. Keep `film/`, `photos/`, `assets/film/`, `assets/audio/` and `assets/prints/` in place.
