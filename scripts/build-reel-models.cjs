// Optional offline export. Run with Node and sharp installed:
// node scripts/build-reel-models.cjs /path/to/A3DPV.github.io
// Only use a trusted Paddle Lab checkout. This runs its model and scaling code.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { gzipSync } = require('node:zlib');
const sharp = require('sharp');

const root = process.argv[2];
if (!root) throw Error('Pass the path to the Paddle Lab checkout.');
const target = path.join(__dirname, '../assets/paddles');
const ids = [
  'omni-e', 'perseus-pro-v', 'franklin-whip-dynasty-14mm', 'franklin-whip-hybrid-14mm',
  'luzz-inferno2-m3-tama', 'm105', 'q2-w', 'loco-e'
];
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const lab = vm.runInNewContext(read('js/engine.js') +
  '\n({paddleMeshScale, scalePaddleVertices, cleanGuardLip})', { window: {} });

// Store differences by attribute. Most positions and triangle indices on
// adjacent rows change by the same small amounts, which gzip handles well.
function deltas(values, stride) {
  const packed = new Int16Array(values.length);
  let pos = 0;
  for (let c = 0; c < stride; c++) {
    let last = 0;
    for (let i = c; i < values.length; i += stride) {
      packed[pos++] = values[i] - last;
      last = values[i];
    }
  }
  return Buffer.from(packed.buffer);
}

async function build(id) {
  const window = { PADDLE_LAB_MODELS: {} };
  vm.runInNewContext(read('models/' + id + '.js'), { window });
  const model = window.PADDLE_LAB_MODELS[id];
  const vertices = [], indices = [], parts = [], images = new Map();
  let height = 0;
  function image(n) {
    if (!(n >= 0)) return -1;
    if (!images.has(n)) images.set(n, images.size);
    return images.get(n);
  }
  for (const part of model.parts) {
    if (part.group === 'ball') continue;
    const data = Buffer.from(part.v, 'base64');
    const v = part.quantized
      ? Float32Array.from(new Int16Array(data.buffer, data.byteOffset, data.length / 2),
          (x, i) => x / (i % 8 < 3 ? 40000 : 32767))
      : new Float32Array(data.buffer, data.byteOffset, data.length / 4);
    const tint = lab.cleanGuardLip(id, part, v);
    if (lab.paddleMeshScale.has(id)) lab.scalePaddleVertices(v, lab.paddleMeshScale.get(id));
    const offset = vertices.length / 8;
    const index = Buffer.from(part.i, 'base64');
    for (const n of new Uint16Array(index.buffer, index.byteOffset, index.length / 2)) indices.push(offset + n);
    for (let i = 0; i < v.length; i++) {
      if (i % 8 === 1) height = Math.max(height, v[i]);
      vertices.push(Math.round(v[i] * (i % 8 < 3 ? 40000 : 32767)));
    }
    parts.push({
      count: index.length / 2, color: tint || part.color, tex: tint ? -1 : image(part.tex),
      rough: part.rough, metal: part.metal, map: image(part.metalRoughTex),
      wrap: part.name.startsWith('Flattened'), guard: !!part.guardSurface, inner: !!part.interior
    });
  }
  if (vertices.length / 8 > 65535) throw Error('Too many vertices in ' + id);
  const textures = await Promise.all([...images.keys()].map(async n => {
    const src = model.textures[n];
    const input = src.startsWith('data:') ? Buffer.from(src.split(',')[1], 'base64') : path.join(root, src.split('?')[0]);
    const img = sharp(input);
    const {width, height} = await img.metadata();
    const limit = width > height * 5 ? 1536 : 768;
    return img.resize(limit, limit, {fit: 'inside', withoutEnlargement: true}).webp({quality: 88}).toBuffer();
  }));
  // Four-byte aligned JSON header, then 16-bit vertex and index streams and WebP textures.
  const header = Buffer.from(JSON.stringify({height, parts, vertices: vertices.length / 8,
    indices: indices.length, textures: textures.map(buf => buf.length)}));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(header.length);
  const bytes = gzipSync(Buffer.concat([size, header, Buffer.alloc((-header.length) & 3),
    deltas(vertices, 8), deltas(indices, 3), ...textures]), {level: 9});
  fs.writeFileSync(path.join(target, id + '.bin'), bytes);
  console.log(id, bytes.length);
}

(async () => {
  fs.mkdirSync(target, { recursive: true });
  for (const id of ids) await build(id);
})().catch(error => { console.error(error); process.exitCode = 1; });
