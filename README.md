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

- **Reel** — the archive starts at the latest batch with no print selected. A click on a specific homepage print opens that frame. Scroll, drag, or use the arrow keys. Click any print to lift it without advancing the reel. Click it again, tap the background or press Escape to return it. The print follows the current angle and motion of its slot, or slips into the outgoing bend if its frame has passed. A second Escape returns to the portfolio.
- **Trail** — move the mouse, drag on touch screens, or use the next arrow to scatter prints. Select any visible print to inspect it. The pause button and reduced motion preference stop the drift in both modes.
- **Sound** — open the archive from the home page or interact with a print on a direct visit. Use the sound button to mute both the cameras and the ambient notes. Mute persists across visits. Audio stops when the tab is hidden or the gallery closes.
- **Camera actions** — hover over a print to hear the focus motor. Lift a print or finish a swipe for a shutter or instant camera. The recorded rollers guide the print into place. When it goes back, the latch meets the moving slot. Arrow keys and slow turns alternate levers and shutters. Faster turns and rapid scattering switch to quieter dial clicks. Trail opens like a lens extending. Returning to Reel winds the film.
- **Variety** — each action draws without replacement and favors a different camera from the last two choices. At a shuffle boundary the last half of the previous pass stays out of the first draws. The viewer keeps the history when changing modes or muting. Short sounds remain responsive while recordings load or if audio requests fail.

### Camera credits

The recordings in `assets/audio/` are hosted with the site. Their creators released them under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Camera | Recording | File source |
| --- | --- | --- |
| Canon T50, motorized film advance | [Fission9](https://freesound.org/people/Fission9/sounds/693867/) | [Memento](https://github.com/arcane-wizard-dev/Memento/blob/f5af823c278beab703d3f8163c686f7abedfb61d/assets/sounds.md) |
| Contarex | [Tonik1105](https://freesound.org/people/Tonik1105/sounds/520684/) | [T3 Code edit](https://github.com/pingdotgg/t3code/blob/c1336dd8f1c1a2b134e04414b5962d40e54353ef/third-party-licenses.config.json) |
| Nikon F4 | [Heigh-hoo](https://freesound.org/people/Heigh-hoo/sounds/16071/) | [Trimmed WAV](https://github.com/stuckoutside/stuckoutside.github.io/blob/3f566b45d1122db49cb67879759af36d88802661/assets/sounds/CREDITS.txt) |
| Canon 350D | [xef6](https://freesound.org/people/xef6/sounds/61059/) | [Trimmed WAV](https://github.com/stuckoutside/stuckoutside.github.io/blob/3f566b45d1122db49cb67879759af36d88802661/assets/sounds/CREDITS.txt) |
| Canon T5i | [igorzets](https://freesound.org/people/igorzets/sounds/661279/) | [Freesound preview](https://github.com/NanmiCoder/ajiang-vibe-coding-skills/blob/1c769858fa635515731260bb58f06ffd17096178/skills/ajiang-koubo-broll/assets/template/public/sfx/src/fs-661279.mp3) |
| Canon 650D | [uEffects](https://freesound.org/people/uEffects/sounds/207865/) | [WBWWB](https://github.com/ncase/wbwwb/blob/7c68c7e44e66b5be95ebd07d22391de707090397/README.md) |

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
| Canon autofocus | [Joseph Sardin](https://bigsoundbank.com/autofocus-canon-d600-s0688.html) | Parker Manley |
| Lens opening | [JIM46_PLAYER.TXT](https://freesound.org/people/JIM46_PLAYER.TXT/sounds/738233/) | [Hand Me Down](https://github.com/mikecerisano/hand-me-down/tree/cf718174383bf818a9f25eff8882e5ace9e6a64d/SnapshotDrawer/Sounds) |
| Disposable camera shutter and ratchet | [tmkappelt, shutter](https://freesound.org/people/tmkappelt/sounds/85675/) and [winder](https://freesound.org/people/tmkappelt/sounds/85676/) | Hand Me Down |
| Polaroid 600 | [tomschuetz](https://freesound.org/people/tomschuetz/sounds/331709/) | Hand Me Down |
| Sliding print | [Atrius1](https://freesound.org/people/Atrius1/sounds/470189/) | Hand Me Down |

### Additional camera takes

The two new audio files hold 152 cuts from 49 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings. The gallery loads them on audio activation. Both files together are under 1 MB. The clips are mono excerpts with levels matched, short edge fades and gaps between takes. Short crossfades condense the longer instant-camera motors while retaining the release and the final click. The Polaroid 636 recording used an empty film pack.

The `reels` table in `camera.js` lists positions in **milliseconds**. Each entry groups takes by action and camera or source ID. A take lists its offset, length and first click. For a winding or ejection sound, the last two values locate the feed and stop within that take. The animation uses these marks after correcting for playback speed.

| Action | Available takes including the original sounds |
| --- | ---: |
| Shutter | 31 |
| Instant print | 11 |
| Film wind and reel entrance | 17 |
| Film advance | 27 |
| Dial or button | 31 |
| Autofocus | 19 |
| Lens extension or adjustment | 13 |
| Print handling | 11 |
| Latch | 13 |
| Flash recharge | 4 |

#### Exposures and film transport in `exposures.mp3`

| Sound | Recordist | Takes |
| --- | --- | ---: |
| Polaroid Taking Picture | [satanicupsman](https://freesound.org/people/satanicupsman/sounds/345906/) | 1 |
| Polaroid Spirit 600 shutter | [JamesMontour](https://freesound.org/people/JamesMontour/sounds/151800/) | 1 |
| Polaroid Impulse shutter | [JamesMontour](https://freesound.org/people/JamesMontour/sounds/151795/) | 1 |
| Polaroid shutter and feed | [larspriebe](https://freesound.org/people/larspriebe/sounds/444682/) | 1 |
| Polaroid OneStep with flash | [JamesMontour](https://freesound.org/people/JamesMontour/sounds/151799/) | 1 |
| Polaroid 636 mechanism | [Mihacappy](https://freesound.org/people/Mihacappy/sounds/887007/) | 1 |
| Polaroid click and rollers | [TRP](https://freesound.org/people/TRP/sounds/616967/) | 2 |
| Instax Mini, close | [Headphaze](https://freesound.org/people/Headphaze/sounds/696763/) | 1 |
| Instax Mini, far | [Headphaze](https://freesound.org/people/Headphaze/sounds/696764/) | 1 |
| Instax Mini, medium close | [Headphaze](https://freesound.org/people/Headphaze/sounds/696765/) | 1 |
| Canon T50 motor drive | [Fission9](https://freesound.org/people/Fission9/sounds/693868/) | 1 |
| 35mm Film Camera (with flash) - Shutter | [artem_uanety](https://freesound.org/people/artem_uanety/sounds/745481/) | 3 |
| 35mm Film Camera #2 - Shutter | [artem_uanety](https://freesound.org/people/artem_uanety/sounds/745483/) | 4 |
| Vintage Kodak Camera Shutter | [ThunderQuads](https://freesound.org/people/ThunderQuads/sounds/467185/) | 2 |
| Kodak Instamatic Camera Shutter | [yfjesse](https://freesound.org/people/yfjesse/sounds/579880/) | 3 |
| Pentax Spotmatic, normal shutter | [keverlyhills](https://freesound.org/people/keverlyhills/sounds/585473/) | 3 |
| Pentax Spotmatic, slow shutter | [keverlyhills](https://freesound.org/people/keverlyhills/sounds/585474/) | 1 |
| Pentax Spotmatic, fast shutter | [keverlyhills](https://freesound.org/people/keverlyhills/sounds/585475/) | 2 |
| Minolta shutter and lever | [ThunderQuads](https://freesound.org/people/ThunderQuads/sounds/467186/) | 4 |
| Minolta XG-1 | [drewtait](https://freesound.org/people/drewtait/sounds/676375/) | 2 |
| Film camera mechanism | [ccovi](https://freesound.org/people/ccovi/sounds/718919/) | 4 |
| Olympus XA3 shutter and rewind | [AandGphoto](https://freesound.org/people/AandGphoto/sounds/831762/) | 5 |
| 1968 Praktica Super TL Camera Wind Up + Shutter 02 | [kurumik](https://freesound.org/people/kurumik/sounds/871471/) | 2 |
| Polaroid Camera Shutter | [StevenMyat_](https://freesound.org/people/StevenMyat_/sounds/676387/) | 1 |
| Instax Mini 02 | [Headphaze](https://freesound.org/people/Headphaze/sounds/696762/) | 1 |
| Camera shutter | [Jesus2345](https://freesound.org/people/Jesus2345/sounds/689002/) | 1 |

#### Dials, handling, shutters and flash in `handling.mp3`

| Sound | Recordist | Takes |
| --- | --- | ---: |
| Nikon D5200 aperture wheel | [PotatokingXII](https://freesound.org/people/PotatokingXII/sounds/352875/) | 11 |
| Opening a film camera back | [Jesus2345](https://freesound.org/people/Jesus2345/sounds/689006/) | 4 |
| Closing a film camera back | [Jesus2345](https://freesound.org/people/Jesus2345/sounds/689004/) | 2 |
| Pentax ME SLR film wind | [Anthousai](https://freesound.org/people/Anthousai/sounds/337176/) | 1 |
| Canon lens autofocus | [TravieDoodle](https://freesound.org/people/TravieDoodle/sounds/569179/) | 10 |
| Canon PowerShot S5 IS lens | [Rvgerxini](https://freesound.org/people/Rvgerxini/sounds/571483/) | 2 |
| Instax buttons | [Headphaze](https://freesound.org/people/Headphaze/sounds/696754/) | 9 |
| Instax print handling | [Headphaze](https://freesound.org/people/Headphaze/sounds/696755/) | 2 |
| Instax ratchet wheel | [Headphaze](https://freesound.org/people/Headphaze/sounds/696760/) | 14 |
| Instax lens assembly | [Headphaze](https://freesound.org/people/Headphaze/sounds/696761/) | 7 |
| Loading a 35mm camera | [Fission9](https://freesound.org/people/Fission9/sounds/693870/) | 2 |
| Sliding paper | [brokenmachinery](https://freesound.org/people/brokenmachinery/sounds/730078/) | 1 |
| Sliding card | [BapttX](https://freesound.org/people/BapttX/sounds/843344/) | 1 |
| Sliding paper on a table | [eyesonlegs](https://freesound.org/people/eyesonlegs/sounds/464302/) | 1 |
| Mounting a manual SLR lens | [khenshom](https://freesound.org/people/khenshom/sounds/516490/) | 5 |
| Disposable Camera Wind Up | [bmacphail](https://freesound.org/people/bmacphail/sounds/569535/) | 8 |
| Shuffling paper | [khenshom](https://freesound.org/people/khenshom/sounds/842490/) | 5 |
| Point-and-shoot zoom in and out | [sheepfilms](https://freesound.org/people/sheepfilms/sounds/154795/) | 2 |
| Canon EF lens autofocus | [OwlStorm](https://freesound.org/people/OwlStorm/sounds/209017/) | 8 |
| Additional Minolta shutter | [ThunderQuads](https://freesound.org/people/ThunderQuads/sounds/467186/) | 1 |
| Pentax shutter | [Daniel-Cabanas](https://freesound.org/people/Daniel-Cabanas/sounds/448907/) | 3 |
| External flash charging | [ftpalad](https://freesound.org/people/ftpalad/sounds/119902/) | 1 |
| Vintage flash recharge | [MichelleGrobler](https://freesound.org/people/MichelleGrobler/sounds/410559/) | 1 |
| Camera flash charge | [adeluc4](https://freesound.org/people/adeluc4/sounds/125326/) | 1 |

### Preview assets

Each 4 × 4 JPEG in `assets/prints/` holds up to 16 previews. The unselected reel starts with just the sheets for the visible section of the roll. The selected print gets a sharper image after navigation settles. Trail mode keeps at most nine prints on screen and shuffles within shuffled sheets to reduce image requests.

For new scans, check for duplicates and save upright, metadata-free JPEGs or WebPs in `photos/`. Append exact filenames to `files` in `film-roll.js`. Add portrait numbers to `portraits` and specify the long-to-short side ratio in `aspects` for formats other than 3:2. Set `latest` to the first new filename. Give each file a short note in `captions`, a visual description in `descriptions` and a list of people and subjects in `tags`. Hover over the caption on an open print to read its tags. Only tag people who appear in the picture, even if a caption mentions other people from that day.

For the randomized homepage, list compact landscape scans in `featured` or add smaller copies of large scans to `assets/film/` and list them in `webSizes`. Install Sharp locally with `npm install --no-save --no-package-lock sharp` and run `node scripts/build-film-sheets.cjs`. To rebuild only the affected sheets, pass the first changed sheet number (zero-based). Update the preload in `photo.html` to match the opening sheet and refresh the asset versions in both pages and the viewer when changing an existing sheet. Commit the sheets with the manifest. The browser does not need Sharp.

## Deployment

Upload the contents of this folder to the root of the GitHub Pages repository. Keep the original `photos/` folder, `assets/film/`, `assets/audio/` and `assets/prints/` in place.
