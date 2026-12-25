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

  // Warm up the short film advance for the intro. A remembered mute skips
  // all audio requests.
  async function fetchClip(file, priority = 'auto') {
    try {
      const response = await fetch('assets/audio/' + file, { priority });
      if (response.ok) return await response.arrayBuffer();
    } catch { /* Offline, file: URL or unavailable asset. */ }
    return null;
  }
  let motorBytes = enabled ? fetchClip('canon-t50.mp3', 'high') : null;
  // Each row names a browsing action and a camera or recording. Per take,
  // times in ms are [offset, length, first click, wind start, stop click].
  // All takes from one recording share a family so we can space them out.
  const reels = {
    mechanisms: [
      ['tick', 'FM2', [0, 157, 21], [229, 158, 18], [459, 156, 21],
        [687, 158, 21], [917, 157, 22]],
      ['advance', 'disposable', [1146, 224, 35]],
      ['advance', 'Canon A-1', [1442, 317, 93]],
      ['advance', 'XE-7', [1831, 746, 63]],
      ['latch', 'Spotmatic', [2649, 288, 80]],
      ['motor', 'GW670', [3009, 795, 60, 95, 577]],
      ['flash', 'flash', [3876, 1167, 44]],
      ['paper', 'print', [5115, 352, 28]],
      ['shutter', 'Agfa', [5539, 836, 145]],
      ['shutter', 'XE-7', [6447, 310, 29]],
      ['shutter', 'disposable', [6829, 217, 30]],
      ['motor', '1988 compact', [7118, 1165, 35, 120, 998]],
    ],
    exposures: [
      ['motor', 'canonT50', [0, 841, 32, 129, 641]],
      ['motor', 'pocketFlash', [913, 1154, 33, 212, 1043], [2139, 1089, 23, 167, 939], [3300, 1232, 31, 237, 1124]],
      ['motor', 'pocket35', [4604, 1337, 20, 215, 1213], [6013, 1040, 24, 178, 902], [7125, 827, 15, 209, 708],
        [8024, 940, 15, 182, 796]],
      ['shutter', 'foldingKodak', [9036, 423, 34], [9531, 363, 21]],
      ['shutter', 'kodakInstamatic', [9966, 397, 26], [10435, 307, 15]],
      ['shutter', 'spotmatic', [10814, 569, 27], [11455, 562, 15], [12089, 697, 15],
        [12858, 469, 33]],
      ['shutter', 'minolta', [13399, 395, 30], [13866, 379, 30], [14317, 350, 22]],
      ['shutter', 'seventies', [14739, 435, 29], [15246, 445, 28]],
      ['shutter', 'olympus', [15763, 345, 15], [16180, 254, 24]],
      ['shutter', 'praktica', [16506, 379, 22]],
      ['shutter', 'cameraSnap', [16957, 611, 28]],
      ['advance', 'minolta', [17640, 806, 15], [18518, 712, 38]],
      ['motor', 'minolta', [19302, 1079, 15, 90, 977]],
      ['advance', 'olympus', [20453, 620, 15], [21145, 746, 8], [21963, 748, 15]],
      ['motor', 'pentax', [22783, 1056, 15, 90, 954], [23911, 1153, 30, 90, 1051]],
      ['motor', 'seventies', [25136, 1008, 15, 90, 906]],
      ['advance', 'seventies', [26216, 406, 15]],
      ['motor', 'praktica', [26694, 1102, 15, 90, 1000]],
      ['advance', 'kodak', [27868, 424, 15]],
    ],
    handling: [
      ['advance', '337176', [0, 436, 48]],
      ['advance', '569535', [508, 582, 24], [1162, 294, 30], [1528, 573, 24],
        [2173, 331, 24], [2576, 476, 18], [3124, 268, 24],
        [3464, 352, 22], [3888, 457, 28]],
      ['latch', '689006', [4417, 150, 25], [4639, 195, 80], [4906, 288, 27],
        [5266, 224, 23]],
      ['latch', '689004', [5562, 251, 31], [5885, 234, 55]],
      ['latch', '693870', [6191, 259, 117], [6522, 170, 26]],
      ['latch', '516490', [6764, 219, 49], [7055, 215, 65], [7342, 210, 51],
        [7624, 221, 84]],
      ['lens', '516490', [7917, 472, 30]],
      ['paper', '730078', [8461, 445, 13]],
      ['paper', '843344', [8978, 204, 28]],
      ['paper', '464302', [9254, 451, 9]],
      ['paper', '842490', [9777, 420, 54], [10269, 405, 28], [10746, 449, 29],
        [11267, 472, 28], [11811, 404, 31]],
      ['shutter', 'minolta', [12287, 483, 21]],
      ['shutter', 'pentax', [12842, 290, 21], [13204, 262, 21], [13538, 320, 21]],
      ['flash', 'flashGun', [13930, 1120, 0]],
      ['flash', 'oldFlash', [15122, 1350, 0]],
      ['lens', '769991', [16544, 759, 104], [17375, 797, 93], [18244, 715, 81],
        [19031, 994, 38], [20097, 895, 66], [21064, 742, 99]],
      ['focus', '588606', [21878, 402, 9], [22352, 410, 8], [22834, 496, 28],
        [23402, 546, 34], [24020, 399, 28], [24491, 487, 13],
        [25050, 356, 8], [25478, 451, 28]],
      ['focus', '588609', [26001, 475, 28]],
      ['tick', '588606', [26548, 134, 19], [26754, 134, 22], [26960, 134, 24],
        [27166, 134, 17], [27372, 134, 12], [27578, 134, 17],
        [27784, 134, 13], [27990, 134, 17], [28196, 134, 16],
        [28402, 134, 18], [28608, 56, 28], [28736, 89, 28],
        [28897, 134, 17], [29103, 134, 42], [29309, 134, 56]],
      ['tick', '588609', [29515, 187, 1], [29774, 200, 45]],
      ['tick', '769991', [30046, 149, 24], [30267, 161, 28]],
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
    const buffer = await decode(fetchClip(file + '.mp3?v=film-8'));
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
    for (const [file, hit] of [['contarex.mp3', 10], ['nikon-f4.wav', 0]]) loadSingle(file, fetchClip(file), hit);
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
    // Give the recording a short head start. On a slow connection use the
    // existing shutter fallback once, and never play a second, late motor.
    const deadline = new Promise(resolve => setTimeout(resolve, 150));
    Promise.race([firstMotor, deadline]).then(() => {
      if (ticket !== motorSerial || !bus) return;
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
    const length = .32;
    const buffer = context.createBuffer(1, Math.ceil(rate * length), rate);
    const data = buffer.getChannelData(0);
    if (kind === 'shutter') {
      for (const hit of shutters[variant]) strike(data, ...hit);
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

  let untilShutter = 2;
  function play(kind, duration = 0) {
    if (!visible || !enabled || !context) return;
    if (!bus) {
      // Keep just the latest action while waiting for a permitted gesture.
      // Hovering over a print shouldn't replace the opening cue.
      if (kind === 'focus') return;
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
    // A quick change of direction cancels the previous wind, flash and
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
    const cue = shutter();
    if (kind !== 'lift') return cue;
    // An exposure starts the lift. Keep the soft paper sound for the return.
    if (since('flash') > 8 && (!last.has('flash') || Math.random() < .35) &&
        effect('flash', .068, 'action', 108)) {
      last.set('flash', now);
      return { ...cue, flash: true };
    }
    return cue;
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
    if (!visible || !enabled) {
      stop();
    } else if (context?.state !== 'running') {
      if (bus) stop();
    } else if (!bus) {
      clearTimeout(sleepTimer);
      bus = context.createGain();
      bus.gain.value = .42;
      bus.connect(context.destination);
      // A browser can hold the intro for several seconds. Keep it until the
      // first interaction, but discard stale actions from an earlier print.
      const cue = pending;
      pending = null;
      if (cue && (cue.kind === 'motor' || cue.kind === 'shutter' || cue.kind === 'tick' ||
          performance.now() - cue.at < 350)) play(cue.kind, cue.duration);
      phraseTimer = setTimeout(ambient, 0);
    }
  }

  function unlock() {
    if (!enabled || !visible || bus) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        // Portfolio taps already started a context in the hosting window.
        // Direct gallery visits and unmuting still work independently.
        context = window.frameElement?.filmEntry?.context || new Audio();
        context.onstatechange = sync;
        loadCameras();
      }
      if (context.state === 'running') sync();
      else context.resume().then(sync).catch(() => { /* Retry on the next gesture. */ });
    } catch { /* The viewer also works without audio support. */ }
  }

  return {
    get enabled() { return enabled; },
    get audible() { return !!bus; },
    get supported() { return !!(window.AudioContext || window.webkitAudioContext); },
    set onChange(fn) { onChange = fn; onChange(); },
    unlock, play, stopMotor, endAction,
    setActive(value) {
      visible = value;
      // Try on entry, then retry on a gesture if autoplay is restricted.
      if (visible && enabled) unlock();
      else sync();
    },
    toggle() {
      // A suspended audio context is still opted in until the visitor mutes.
      enabled = !enabled;
      try { localStorage.setItem('film-sound', enabled ? 'on' : 'off'); } catch {}
      onChange();
      if (enabled) unlock();
      else sync();
      return enabled;
    }
  };
})();
