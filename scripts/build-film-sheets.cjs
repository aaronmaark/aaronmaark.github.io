// Optional maintenance tool. Run from the repository root with sharp installed.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const { files, portraits, aspects } = require('../film-roll.js');
const buildPreviews = require('./build-film-previews.cjs');

const width = 336;
const height = 224;
const folder = 'assets/prints';

async function build() {
  const startSheet = Number(process.argv[2] ?? 0);
  if (!Number.isInteger(startSheet) || startSheet < 0 || startSheet * 16 >= files.length) {
    throw new Error('Expected a zero-based starting sheet number.');
  }
  const originals = (await fs.readdir('photos')).filter(name => /\.(jpe?g|webp)$/i.test(name));
  if (new Set(files).size !== files.length || originals.some(file => !files.includes(file)) ||
      files.slice(startSheet * 16).some(file => !originals.includes(file))) {
    throw new Error('List every original exactly once in film-roll.js, preserving case.');
  }
  const vertical = new Set(portraits);
  await fs.mkdir(folder, { recursive: true });
  for (let start = startSheet * 16; start < files.length; start += 16) {
    const tiles = [];
    for (const [slot, name] of files.slice(start, start + 16).entries()) {
      const source = sharp(path.join('photos', name));
      const { width: w, height: h, orientation } = await source.metadata();
      const upright = orientation >= 5 ? w > h : h > w;
      if (upright !== vertical.has(parseInt(name, 10))) {
        throw new Error('Check the portraits list in film-roll.js for ' + name);
      }
      // Normalize EXIF first, then pack portrait frames sideways.
      // The viewer crops away the side padding on narrower cells.
      const fit = aspects[parseInt(name, 10)] ? 'contain' : 'cover';
      const resized = await source.rotate().resize(upright ? height : width, upright ? width : height, { fit })
        .png().toBuffer();
      const input = upright ? await sharp(resized).rotate(270).png().toBuffer() : resized;
      tiles.push({ input, left: (slot % 4) * width, top: Math.floor(slot / 4) * height });
    }
    await sharp({ create: { width: width * 4, height: height * 4, channels: 3, background: '#000' } })
      .composite(tiles).jpeg({ quality: 80, mozjpeg: true })
      .toFile(path.join(folder, 'roll-' + start / 16 + '.jpg'));
  }
  await buildPreviews();
}

build().catch(error => { console.error(error); process.exitCode = 1; });
