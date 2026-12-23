// Camera recordings (see README for credits), soft notes and paper sounds.
window.filmCamera = (() => {
  'use strict';
  const tau = 2 * Math.PI;
  const rand = (a, b) => a + Math.random() * (b - a);
  const rate = 24000;
  const clips = new Map();
  let context, bus, enabled = true, visible = false, pending, phraseTimer, sleepTimer;
  let onChange = () => {};
  try { enabled = localStorage.getItem('film-sound') !== 'off'; } catch {}

  // Warm up just the short film advance on the homepage. Decode only once
  // the viewer has audio permission. A remembered mute skips all requests.
  async function fetchClip(file) {
    try {
      const response = await fetch('assets/audio/' + file);
      if (response.ok) return await response.arrayBuffer();
    } catch { /* Offline, file: URL or unavailable asset. */ }
    return null;
  }
  let motorBytes = enabled ? fetchClip('canon-t50.mp3') : null;
  // Each row names a browsing action and a camera or recording. Per take,
  // times in ms are [offset, length, first click, roller start, stop click].
  // All takes from one recording share a family so we can space them out.
  const reels = {
    mechanisms: [
      ['tick', 'FM2', [0, 157, 21], [193, 158, 18], [387, 156, 21],
        [579, 158, 21], [773, 157, 22]],
      ['advance', 'disposable', [966, 224, 35]],
      ['advance', 'Canon A-1', [1226, 317, 93]],
      ['advance', 'XE-7', [1579, 746, 63]],
      ['latch', 'Spotmatic', [2361, 288, 80]],
      ['motor', 'GW670', [2685, 795, 60, 95, 577]],
      ['lens', 'lens', [3516, 694, 33]],
      ['focus', 'D600', [4246, 594, 47]],
      ['flash', 'flash', [4876, 1167, 44]],
      ['paper', 'print', [6079, 396, 72]],
      ['shutter', 'Agfa', [6511, 836, 145]],
      ['shutter', 'XE-7', [7383, 310, 29]],
      ['shutter', 'disposable', [7729, 217, 30]],
      ['motor', '600', [7982, 2227, 28, 160, 1806]],
      ['motor', '1988 compact', [10245, 1165, 35, 120, 998]],
    ],
    exposures: [
      ['instant', 'polaroidSun', [0, 1175, 20, 120, 757]],
      ['instant', 'polaroidSpirit', [1265, 1177, 22, 133, 722]],
      ['instant', 'polaroidImpulse', [2532, 1020, 24, 141, 647]],
      ['instant', 'polaroidLand', [3642, 1207, 18, 182, 765]],
      ['instant', 'polaroidOne', [4939, 1185, 31, 150, 690]],
      ['instant', 'polaroid636', [6214, 1260, 14, 157, 868]],
      ['instant', 'polaroidWhirr', [7564, 1171, 15, 45, 563], [8825, 1290, 27, 45, 739]],
      ['instant', 'instax', [10205, 1236, 21, 174, 875], [11531, 1138, 25, 177, 871], [12759, 1196, 24, 136, 833]],
      ['motor', 'canonT50', [14045, 841, 32, 129, 641]],
      ['motor', 'pocketFlash', [14976, 1154, 33, 212, 1043], [16220, 1089, 23, 167, 939], [17399, 1232, 31, 237, 1124]],
      ['motor', 'pocket35', [18721, 1337, 20, 215, 1213], [20148, 1040, 24, 178, 902], [21278, 827, 15, 209, 708],
        [22195, 940, 15, 182, 796]],
      ['shutter', 'foldingKodak', [23225, 423, 34], [23738, 363, 21]],
      ['shutter', 'kodakInstamatic', [24191, 397, 26], [24678, 307, 15]],
      ['shutter', 'spotmatic', [25075, 569, 27], [25734, 562, 15], [26386, 697, 15],
        [27173, 469, 33]],
      ['shutter', 'minolta', [27732, 395, 30], [28217, 379, 30], [28686, 350, 22]],
      ['shutter', 'seventies', [29126, 435, 29], [29651, 445, 28]],
      ['shutter', 'olympus', [30186, 345, 15], [30621, 254, 24]],
      ['shutter', 'praktica', [30965, 379, 22]],
      ['shutter', 'polaroidPhoto', [31434, 381, 23]],
      ['shutter', 'instax', [31905, 141, 15]],
      ['shutter', 'cameraSnap', [32136, 611, 28]],
      ['advance', 'minolta', [32837, 806, 15], [33733, 712, 38]],
      ['motor', 'minolta', [34535, 1079, 15, 90, 977]],
      ['advance', 'olympus', [35704, 620, 15], [36414, 746, 8], [37250, 748, 15]],
      ['motor', 'pentax', [38088, 1056, 15, 90, 954], [39234, 1153, 30, 90, 1051]],
      ['motor', 'seventies', [40477, 1008, 15, 90, 906]],
      ['advance', 'seventies', [41575, 406, 15]],
      ['motor', 'praktica', [42071, 1102, 15, 90, 1000]],
      ['advance', 'kodak', [43263, 424, 15]],
    ],
    handling: [
      ['tick', '352875', [0, 132, 12], [199, 132, 11], [398, 132, 14],
        [597, 132, 12], [796, 132, 14], [995, 132, 14],
        [1194, 132, 11], [1393, 132, 13], [1592, 132, 12],
        [1791, 132, 13], [1990, 132, 12]],
      ['tick', '696754', [2189, 127, 12], [2383, 127, 15], [2577, 127, 12],
        [2771, 127, 13], [2965, 127, 12], [3159, 127, 13],
        [3353, 127, 13], [3547, 127, 15], [3741, 127, 15]],
      ['tick', '696760', [3935, 125, 13], [4127, 125, 15], [4319, 125, 14],
        [4511, 125, 10], [4703, 125, 14], [4895, 125, 13]],
      ['advance', '696760', [5087, 175, 16], [5329, 235, 21], [5631, 236, 26],
        [5934, 285, 18], [6286, 269, 26], [6622, 261, 26],
        [6950, 246, 23], [7263, 239, 25]],
      ['advance', '337176', [7569, 436, 48]],
      ['advance', '569535', [8072, 582, 24], [8721, 294, 30], [9082, 573, 24],
        [9722, 331, 24], [10120, 476, 18], [10663, 268, 24],
        [10998, 352, 22], [11417, 457, 28]],
      ['latch', '689006', [11941, 150, 25], [12158, 195, 80], [12420, 288, 27],
        [12775, 224, 23]],
      ['latch', '689004', [13066, 251, 31], [13384, 234, 55]],
      ['latch', '693870', [13685, 259, 117], [14011, 170, 26]],
      ['latch', '516490', [14248, 219, 49], [14534, 215, 65], [14816, 210, 51],
        [15093, 221, 84]],
      ['lens', '696761', [15381, 338, 23], [15786, 424, 20], [16277, 381, 21],
        [16725, 315, 23], [17107, 320, 24], [17494, 291, 20],
        [17852, 361, 28]],
      ['lens', '571483', [18280, 841, 2], [19188, 947, 54]],
      ['lens', '516490', [20202, 472, 30]],
      ['focus', '569179', [20741, 398, 24], [21206, 524, 30], [21797, 330, 25],
        [22194, 362, 24], [22623, 476, 26], [23166, 517, 25],
        [23750, 331, 27], [24149, 469, 22], [24685, 505, 25],
        [25257, 483, 21]],
      ['focus', '209017', [25807, 535, 58], [26409, 541, 53], [27017, 475, 51],
        [27559, 447, 32], [28073, 532, 51], [28672, 373, 43],
        [29112, 316, 48], [29495, 411, 53]],
      ['lens', '154795', [29973, 1093, 21], [31133, 1149, 32]],
      ['paper', '730078', [32349, 445, 13]],
      ['paper', '843344', [32861, 208, 32]],
      ['paper', '464302', [33136, 451, 9]],
      ['paper', '696755', [33654, 408, 34], [34129, 450, 41]],
      ['paper', '842490', [34646, 420, 54], [35133, 409, 32], [35609, 449, 29],
        [36125, 472, 28], [36664, 404, 31]],
      ['shutter', 'minolta', [37135, 483, 21]],
      ['shutter', 'pentax', [37685, 290, 21], [38042, 262, 21], [38371, 320, 21]],
      ['flash', 'flashGun', [38758, 1120, 0]],
      ['flash', 'oldFlash', [39945, 1350, 0]],
      ['flash', 'smallFlash', [41362, 1230, 0]],
    ],
  };

  const pools = new Map();
  function register(group, family, buffer, hit, feed, stop, gain = 1) {
    if (!pools.has(group)) pools.set(group, { all: [], unused: [], recent: [] });
    const pool = pools.get(group);
    const take = { family, buffer, hit, feed, stop, gain };
    pool.all.push(take);
    pool.unused.push(take); // New downloads join the current draw.
  }

  // Each action has its own deck. Share it across modes, mute and re-entry.
  // On the next pass, hold back the last half of the previous pass. Prefer
  // another camera even when several different takes are still available.
  function draw(group) {
    const pool = pools.get(group);
    if (!pool) return;
    const { all, unused, recent } = pool;
    if (!unused.length) unused.push(...all);
    let choices = unused.filter(take => !recent.includes(take));
    if (!choices.length) choices = unused;
    for (const other of recent.slice(0, 2)) {
      const fresh = choices.filter(take => take.family !== other.family);
      if (fresh.length) choices = fresh;
    }
    const take = choices[Math.floor(Math.random() * choices.length)];
    unused.splice(unused.indexOf(take), 1);
    recent.unshift(take);
    if (recent.length > Math.ceil(all.length / 2)) recent.pop();
    return take;
  }

  async function decode(bytes) {
    try {
      const data = await bytes;
      return data ? await context.decodeAudioData(data) : null;
    } catch { return null; }
  }

  async function loadReel(file, groups) {
    const buffer = await decode(fetchClip(file + '.mp3'));
    if (!buffer) return;
    const pcm = buffer.getChannelData(0), rate = buffer.sampleRate;
    for (const [group, family, ...cuts] of groups) {
      for (const [at, length, hit, feed, stop] of cuts) {
        const first = Math.round(at * rate / 1000), size = Math.round(length * rate / 1000);
        if (first + size > pcm.length) continue;
        const audio = context.createBuffer(1, size, rate);
        audio.getChannelData(0).set(pcm.subarray(first, first + size));
        register(group, family, audio, hit, feed, stop);
      }
    }
  }

  async function loadSingle(file, bytes, hit, motor = false) {
    const buffer = await decode(bytes);
    if (!buffer) return;
    // Match the strongest 20 ms of the older, individually encoded cameras.
    const samples = buffer.getChannelData(0), size = Math.round(buffer.sampleRate * .02);
    let peak = 0, energy = 0, loudest = 0;
    for (let i = 0; i < samples.length; i++) {
      peak = Math.max(peak, Math.abs(samples[i]));
      energy += samples[i] ** 2;
      if (i >= size) energy -= samples[i - size] ** 2;
      loudest = Math.max(loudest, energy);
    }
    if (!peak) return;
    const gain = Math.min(.62 / peak, .12 / Math.sqrt(loudest / size));
    if (motor) register('motor', 'canonT50', buffer, hit, 140, 637, gain);
    else register('shutter', file, buffer, hit, null, null, gain);
  }

  let firstMotor, motorSerial = 0;
  function loadCameras() {
    firstMotor = loadSingle('canon-t50.mp3', motorBytes || fetchClip('canon-t50.mp3'), 10, true);
    motorBytes = null;
    for (const [file, hits] of Object.entries(reels)) loadReel(file, hits);
    for (const [file, hit] of [['contarex.mp3', 10], ['nikon-f4.wav', 0], ['canon-350d.wav', 0],
        ['canon-t5i.mp3', 100], ['canon-650d.mp3', 0]]) loadSingle(file, fetchClip(file), hit);
  }

  // Align an actual transient, not the start of the file. Report adjusted
  // landmarks to the renderer so the same playback rate drives both clocks.
  function effect(group, volume, voice = 'action', align = 0) {
    const take = draw(group);
    if (!take) return;
    const speed = group === 'flash' ? rand(.78, .88) : rand(.955, 1.035);
    const trim = Math.max(0, take.hit - Math.max(25, align * speed));
    const delay = Math.max(0, align - (take.hit - trim) / speed);
    sound(take.buffer, take.gain * volume * rand(.89, 1), speed, delay / 1000, voice, trim / 1000);
    const when = mark => delay + (mark - trim) / speed;
    return { duration: when(take.stop ?? take.buffer.duration * 1000),
      feed: take.feed ? when(take.feed) : 0 };
  }

  function rollIn() {
    const ticket = motorSerial;
    if (pools.has('motor')) return effect('motor', .68, 'motor');
    // The first gesture can arrive during decoding. Stick to the original
    // T50 timing and never fire a late motor behind the next interaction.
    const start = performance.now();
    firstMotor.then(() => {
      if (ticket !== motorSerial || !bus || performance.now() - start > 280) return;
      if (!effect('motor', .68, 'motor')) shutter();
    });
    return { duration: 705 };
  }

  function shutter() {
    const cue = effect('shutter', .92);
    if (!cue) sound(sample('shutter', shutters.length), rand(.84, 1), rand(.94, 1.06), 0, 'action');
    return cue;
  }

  // Synthesized alternatives keep the controls responsive while files load.
  // Impact timing, resonant frequency, strength, decay. Different curtains,
  // springs, mirror returns and body resonances give each camera its own rhythm.
  const shutters = [
    // Leaf shutter
    [[0, 1860, .25, .004], [.009, 810, .35, .009], [.037, 1210, .2, .006], [.041, 385, .21, .014]],
    // SLR, with mirror slap
    [[0, 1030, .22, .006], [.008, 225, .45, .023], [.025, 660, .23, .01],
     [.129, 1320, .22, .007], [.151, 315, .37, .019], [.171, 174, .18, .02]],
    // Rangefinder
    [[0, 920, .2, .005], [.012, 364, .28, .008], [.034, 611, .23, .01], [.048, 247, .22, .014]],
    // Instant camera
    [[0, 1420, .24, .006], [.011, 302, .39, .019], [.044, 1680, .15, .005],
     [.078, 480, .34, .016], [.09, 233, .2, .019], [.151, 930, .1, .007]]
  ];

  function strike(data, start, hz, amplitude, decay) {
    let low = 0;
    const offset = Math.round(start * rate);
    const end = Math.min(data.length, offset + Math.ceil(rate * decay * 7));
    for (let i = offset; i < end; i++) {
      const t = (i - offset) / rate;
      const noise = rand(-1, 1);
      low += .53 * (noise - low);
      const phase = tau * hz * t;
      const body = Math.sin(phase) * .42 + Math.sin(phase * 2.41) * .18;
      data[i] += amplitude * Math.exp(-t / decay) *
        (body + low * .78 + (noise - low) * Math.exp(-240 * t));
    }
  }

  function mechanism(kind, variant) {
    const instant = kind === 'shutter' && variant === 3;
    const length = instant ? .62 : .32;
    const buffer = context.createBuffer(1, Math.ceil(rate * length), rate);
    const data = buffer.getChannelData(0);
    if (kind === 'shutter') {
      for (const hit of shutters[variant]) strike(data, ...hit);
      if (instant) {
        // A short, lower-pitched roller after the instant shutter releases.
        let phase = 0, noise = 0;
        for (let i = 0; i < rate * .4; i++) {
          const t = i / rate;
          const spin = Math.min(1, t / .065, (.4 - t) / .08);
          phase += tau * (58 + 75 * spin + 4 * Math.sin(48*t)) / rate;
          noise += .46 * (rand(-1, 1) - noise);
          const buzz = .028 * Math.sin(3 * phase) + .014 * Math.sin(7 * phase);
          data[i + Math.round(rate * .12)] += spin * (buzz + noise * .072);
        }
        strike(data, .53, 350, .16, .013);
      }
    } else if (kind === 'tick') {
      strike(data, 0, 1110 + variant * 240, .135, .004);
      strike(data, .008 + .005 * variant, 670 - variant * 130, .09, .007);
    } else if (kind === 'paper') {
      // Short brush of paper and the little catch when the print seats.
      let low = 0, high = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / rate;
        low += .28 * (rand(-1, 1) - low);
        high += .076 * (low - high);
        data[i] = (low - high) * .14 * Math.sin(Math.PI * i / data.length) ** 3;
      }
      strike(data, .226, 310, .145, .014);
      strike(data, .237, 890, .085, .006);
    }
    return buffer;
  }

  // A slow, slightly detuned bloom underneath a rounded, felt-like note.
  // The stereo taps decay into silence so the gaps between phrases stay quiet.
  function tone(pad) {
    const sr = 16000;
    const length = sr * (pad ? 8 : 5);
    const buffer = context.createBuffer(2, length, sr);
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
    const pitch = pad ? 196 : 392;
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      phase += tau * pitch / sr * (1 + .0008 * Math.sin(3.3 * t) + .00037 * Math.cos(9.4 * t));
      const edge = Math.min(1, (length - i) / (sr * .75));
      const envelope = pad ? (1 - Math.exp(-1.6*t)) * Math.exp(-.29*t)
                           : (1 - Math.exp(-94*t)) * (.56*Math.exp(-3.1*t) + .44*Math.exp(-.73*t));
      const overtone = pad
        ? .19 * Math.sin(phase * 2.001) + .23 * Math.sin(phase * 1.5) + .16 * Math.sin(phase * .5)
        : .41 * Math.sin(2.003 * phase) * Math.exp(-1.9*t) +
          .19 * Math.sin(3.013 * phase) * Math.exp(-3.6*t) +
          .145 * Math.sin(5.042 * phase) * Math.exp(-9.4*t);
      const body = .68 * Math.sin(phase) + overtone;
      const amp = envelope * edge;
      left[i] = amp * (body + .29 * Math.sin(phase * .9981));
      right[i] = amp * (body + .29 * Math.sin(phase * 1.0016));
      if (i >= 907) left[i] += edge * .14 * right[i - 907];
      if (i >= 1231) right[i] += edge * .16 * left[i - 1231];
      if (i >= 2827) left[i] += edge * .32 * right[i - 2827];
      if (i >= 4091) right[i] += edge * .28 * left[i - 4091];
    }
    return buffer;
  }

  const voices = new Set();
  const last = new Map();
  const previous = new Map();
  function sample(kind, count = 1) {
    // Draw from the other profiles so even two adjacent shots sound different.
    let variant = Math.floor(Math.random() * count);
    if (count > 1 && variant === previous.get(kind)) {
      variant = (variant + 1 + Math.floor(Math.random() * (count - 1))) % count;
    }
    previous.set(kind, variant);
    const key = kind + variant;
    if (!clips.has(key)) {
      const musical = kind === 'pad' || kind === 'note';
      clips.set(key, musical ? tone(kind === 'pad') : mechanism(kind, variant));
    }
    return clips.get(key);
  }

  function sound(buffer, volume, speed, offset = 0, kind = 'ambient', trim = 0) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    const start = context.currentTime + offset;
    if (trim > 0) {
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + .002);
    } else gain.gain.value = volume;
    source.connect(gain);
    gain.connect(bus);
    const voice = { source, gain, kind };
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      gain.disconnect();
    };
    source.start(start, trim);
  }

  function fade(kind) {
    for (const voice of voices) {
      if (voice.kind !== kind || voice.stopping) continue;
      voice.stopping = true;
      const now = context.currentTime;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(0, now, .017);
      voice.source.stop(now + .09);
    }
  }

  function endAction() {
    if (pending?.kind !== 'motor') pending = null;
    fade('action');
    fade('focus');
  }

  function stopMotor() {
    motorSerial++;
    if (pending?.kind === 'motor') pending = null;
    fade('motor');
  }

  // Bass, then [delay, note] in semitones from G3 and G4 respectively.
  const phrases = [
    [0, [1.65, 7], [2.52, 2], [4.28, -1]],
    [-5, [.84, 2], [2.65, 7]],
    [-3, [1.13, 4], [1.87, 7], [4.06, 11]],
    [0, [1.45, 9], [3.57, 7]],
    [2, [.72, 4], [2.08, 2], [2.91, -3]],
    [-5, [1.81, 2], [3.53, -1]]
  ];
  let phrase = -1, unusedPhrases = [];
  function ambient() {
    if (!bus) return;
    if (!unusedPhrases.length) unusedPhrases = phrases.map((_, i) => i);
    const options = unusedPhrases.filter(i => i !== phrase);
    phrase = options[Math.floor(Math.random() * options.length)];
    unusedPhrases.splice(unusedPhrases.indexOf(phrase), 1);
    const [root, ...notes] = phrases[phrase];
    sound(sample('pad'), .082, 2 ** (root / 12));
    for (const [delay, pitch] of notes) {
      sound(sample('note'), rand(.05, .075), 2 ** (pitch / 12), delay + rand(-.08, .08));
    }
    phraseTimer = setTimeout(ambient, rand(7600, 10200));
  }

  let untilInstant = 0;
  let untilShutter = 2;
  function play(kind, duration = 0) {
    if (!visible || !enabled || !context) return;
    if (!bus) {
      // A gesture may land just before the device finishes resuming audio.
      pending = { kind, duration, at: performance.now() };
      return;
    }
    const now = context.currentTime;
    const since = key => now - (last.get(key) ?? -Infinity);
    if (kind === 'focus') {
      if (since('focus') < 2.8 || since('shutter') < .8 || since('advance') < .6) return;
      const cue = effect('focus', .19, 'focus');
      if (cue) last.set('focus', now);
      return cue;
    }
    fade('focus');
    const scrubbing = kind === 'advance' && since('advance') < .44;
    const scattering = kind === 'stamp' && since('shutter') < .65;
    if (kind === 'tick' || scattering || scrubbing) {
      if (since('tick') < .115 || since('shutter') < .10 || since('advance') < .11) return;
      last.set('tick', now);
      if (!effect('tick', rand(.28, .42), 'dial')) sound(sample('tick', 3), .65, rand(.89, 1.13), 0, 'dial');
      return;
    }
    // A quick change of direction cancels the previous rollers, flash and
    // any scheduled catch. Never carry them over to a different print.
    stopMotor();
    fade('action');
    if (kind === 'motor') return rollIn();
    if (kind === 'open') {
      effect('latch', .38);
      return effect('lens', .31, 'action', 82) || shutter();
    }
    if (kind === 'return') {
      if (duration > 0) {
        if (!effect('paper', .55, 'action', 58)) sound(sample('paper'), .68, rand(.9, 1.1), .04, 'action');
        // The real slot reappears at 81% of the return flight.
        effect('latch', .39, 'action', duration * .81);
      } else effect('latch', .36);
      return;
    }
    if (kind === 'advance') {
      last.set('advance', now);
      // Manual turns alternate short lever strokes and fresh exposures.
      if (untilShutter-- > 0) {
        const cue = effect('advance', .60);
        if (cue) return cue;
      }
      untilShutter = Math.floor(rand(1, 4));
      return shutter();
    }

    last.set('shutter', now);
    if (kind !== 'eject') return shutter();
    if (untilInstant <= 0 && pools.has('instant')) {
      untilInstant = Math.floor(rand(1, 4));
      return effect('instant', .82);
    }
    untilInstant--;
    shutter();
    // A quieter brush, timed to the middle of the lift. Instant cameras
    // already contain the entire paper feed, so leave those takes alone.
    if (Math.random() < .58) effect('paper', .27, 'action', 165);
    if (since('flash') > 8 && (!last.has('flash') || Math.random() < .35) &&
        effect('flash', .068, 'action', 108)) {
      last.set('flash', now);
      return { flash: true };
    }
  }

  function stop() {
    motorSerial++;
    clearTimeout(phraseTimer);
    pending = null;
    last.clear();
    if (bus) {
      const now = context.currentTime;
      bus.gain.setTargetAtTime(0, now, .012);
      for (const voice of voices) voice.source.stop(now + .065);
      voices.clear();
      bus = null;
    }
    // Let the fade finish before releasing the device. Keep the sample cache.
    clearTimeout(sleepTimer);
    if (context?.state === 'running') {
      sleepTimer = setTimeout(() => {
        if (!bus && context.state === 'running') context.suspend().catch(() => {});
      }, 100);
    }
  }

  function sync() {
    if (!visible || !enabled || context?.state !== 'running') {
      stop();
    } else if (!bus) {
      clearTimeout(sleepTimer);
      bus = context.createGain();
      bus.gain.value = .42;
      bus.connect(context.destination);
      if (pending && performance.now() - pending.at < 350) play(pending.kind, pending.duration);
      pending = null;
      phraseTimer = setTimeout(ambient, 840);
    }
    onChange();
  }

  function unlock() {
    if (!enabled || !visible || bus) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        context.onstatechange = sync;
        loadCameras();
      }
      if (context.state === 'running') sync();
      else context.resume().then(sync).catch(() => { pending = null; });
    } catch { /* The viewer also works without audio support. */ }
  }

  return {
    get enabled() { return enabled; },
    get audible() { return !!bus; },
    get supported() { return !!(window.AudioContext || window.webkitAudioContext); },
    set onChange(fn) { onChange = fn; },
    unlock, play, stopMotor, endAction,
    setActive(value) {
      visible = value;
      if (visible && enabled && context) unlock();
      else sync();
    },
    toggle() {
      enabled = !bus;
      try { localStorage.setItem('film-sound', enabled ? 'on' : 'off'); } catch {}
      if (enabled) unlock();
      else sync();
      return enabled;
    }
  };
})();
