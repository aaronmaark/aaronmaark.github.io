(() => {
  'use strict';

  const album = document.getElementById('album');
  const { files, portraits, descriptions, captions, tags, aspects } = window.filmRoll;
  const camera = window.filmCamera;
  const portrait = new Set(portraits);
  const count = files.length;
  const wrap = i => (i % count + count) % count;
  const requested = files.indexOf(new URLSearchParams(location.search).get('photo'));
  const behind = 8, slotCount = 31;
  // Reel positions change between visits. Frame IDs always address the
  // original manifest, including preview tiles, captions and full scans.
  const reel = createReel();
  const positionOf = [];
  reel.forEach((frame, step) => { positionOf[frame] = step; });
  const frameAt = step => reel[wrap(step)];
  const title = i => descriptions[files[i]];
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const random = (a, b) => a + Math.random() * (b - a);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const $ = selector => album.querySelector(selector);

  album.innerHTML = `
    <div class="rail rail-top">
      <button type="button" class="leave" aria-label="Back to Aaron Barbosa’s portfolio">
        <span class="arrow" aria-hidden="true"></span>Aaron Barbosa
      </button>
      <h1 class="signature">35mm film</h1>
      <div class="rail-group tools">
        <button type="button" class="sound" aria-label="Ambient music and camera sounds">
          <span class="meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          <span class="sound-label"></span>
        </button>
        <button type="button" class="playback"></button>
      </div>
    </div>
    <div class="desk" role="group" tabindex="0" aria-label="Film photographs" aria-describedby="film-help" aria-keyshortcuts="ArrowLeft ArrowRight Enter">
      <div class="ribbon"></div>
      <div class="film-feedback" role="status" hidden></div>
    </div>
    <div class="rail rail-bottom">
      <div class="rail-group pager">
        <button type="button" class="direction back" aria-label="Previous photo"><span class="arrow"></span></button>
        <span class="counter"><b>001</b> / ${count}</span>
        <span class="spoken" role="status"></span>
        <button type="button" class="direction forward" aria-label="Next photo"><span class="arrow"></span></button>
      </div>
      <div class="modes" role="group" aria-label="Gallery mode">
        <button type="button" class="reel-mode"><i aria-hidden="true"></i>Reel</button>
        <button type="button" class="trail-mode"><i class="trail-icon" aria-hidden="true"></i>Trail</button>
      </div>
      <p class="instruction" id="film-help"></p>
    </div>`;

  const desk = $('.desk'), ribbon = $('.ribbon'), feedback = $('.film-feedback');
  const counter = $('.counter b'), playback = $('.playback'), help = $('.instruction');
  let trail = false, paused = false, calm = reduced.matches;
  let width, height, narrow, unit;
  let detail = null, selected = null, current = 0, displayed = 0, lifted = null;
  let position = 0, goal = 0, time = 0, last = 0, raf = 0, intro = 0, introStart = 0, windStart = 0, windStop = 990;
  let pointer = null, lastStamp = null, stamps = [], slots = [], returns = [];
  let returning = null, opening = null, focusTimer;
  let wheel = 0, wheelAt = -Infinity, hold = 0;

  function updateSound() {
    const button = $('.sound');
    button.hidden = !camera.supported;
    button.setAttribute('aria-pressed', String(camera.enabled));
    button.title = camera.enabled ? 'Mute music and camera sounds' : 'Enable music and camera sounds';
    $('.sound-label').textContent = camera.enabled ? 'Sound on' : 'Sound off';
  }
  camera.onChange = updateSound;

  function updateControls() {
    $('.reel-mode').setAttribute('aria-pressed', String(!trail));
    $('.trail-mode').setAttribute('aria-pressed', String(trail));
    playback.hidden = calm;
    playback.classList.toggle('paused', paused);
    playback.title = (paused ? 'Play ' : 'Pause ') + (trail ? 'trail' : 'reel');
    playback.setAttribute('aria-label', playback.title);
    $('.back').hidden = trail;
    $('.forward').setAttribute('aria-label', trail ? 'Scatter another print' : 'Next photo');
    help.textContent = trail
      ? (coarse.matches ? 'Drag to scatter · Tap to view' : 'Move to scatter · Click to view')
      : (coarse.matches ? 'Swipe to browse · Tap to view' : 'Scroll or drag · Click to view');
  }

  function showNumber(i) {
    current = i;
    const number = (trail ? i : positionOf[i]) + 1;
    if (displayed !== number) {
      displayed = number;
      counter.textContent = String(number).padStart(3, '0');
    }
  }

  function report(message) {
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  // Only mounted prints reference a sheet. The browser shares a single decoded
  // image across up to 16 windows. The long edge is horizontal on every sheet.
  function setFrame(node, i) {
    if (node.frame === i) return;
    node.frame = i;
    const id = parseInt(files[i], 10);
    const upright = portrait.has(id);
    const aspect = aspects[id] ?? 3 / 2;
    node.ratio = upright ? aspect : 1 / aspect;
    node.style.setProperty('--scan-height', node.ratio);
    node.classList.toggle('upright', upright);
    node.setAttribute('aria-label', title(i));
    node.dataset.tags = tags[files[i]].join(' · ');
    const tile = node.querySelector('.tile');
    const sheet = Math.floor(i / 16);
    const version = sheet === 13 ? 'family-6' : 'coast-5';
    tile.style.backgroundImage = 'url("assets/prints/roll-' + sheet + '.jpg?v=' + version + '")';
    tile.style.backgroundPosition = (i % 4) * 100 / 3 + '% ' + (Math.floor(i / 4) % 4) * 100 / 3 + '%';
  }

  function print(kind, i) {
    const back = kind === 'reverse';
    const node = document.createElement(back ? 'span' : 'button');
    node.className = 'print ' + kind;
    node.phase = random(-.6, .6);
    const photo = '<span class="window"><span class="tile"></span></span>';
    node.innerHTML = kind.includes('native') ? photo : '<span class="mount">' + photo + '</span>';
    if (back) {
      node.setAttribute('aria-hidden', 'true');
    } else {
      node.type = 'button';
      node.tabIndex = -1; // The arrow controls reach every frame without 30 tab stops.
      if (i !== undefined) setFrame(node, i);
    }
    return node;
  }

  // A selected frame is the only reason to touch the original. Wait for
  // scrubbing to settle, cancel stale downloads, and serialize bitmap decodes.
  const webSizes = new Set(window.filmRoll.webSizes);
  let delay, request, decoding = Promise.resolve();
  function cancelDetail() {
    clearTimeout(delay);
    request?.abort();
    request = null;
  }

  function sharpen(node, i) {
    const file = files[i];
    const url = (webSizes.has(file) ? 'assets/film/' : 'photos/') + file + '?v=turn-1';
    const controller = new AbortController();
    request = controller;
    const { signal } = controller;
    const mask = node.querySelector('.window');
    // Also support opening the static folder directly, without a server.
    async function load() {
      if (signal.aborted) return;
      let surface;
      if (location.protocol === 'file:' || !window.createImageBitmap || webSizes.has(file)) {
        surface = new Image();
        surface.decoding = 'async';
        surface.alt = '';
        signal.addEventListener('abort', () => surface.removeAttribute('src'), { once: true });
        surface.src = url;
        await surface.decode();
      } else {
        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error('Missing scan');
        const blob = await response.blob();
        if (signal.aborted) return;
        const pixels = Math.min(clamp(Math.ceil(mask.clientWidth * (window.devicePixelRatio || 1)), 720, 1728),
          Math.round(1728 / node.ratio));
        const bitmap = await createImageBitmap(blob, { resizeWidth: pixels, resizeQuality: 'high' });
        try {
          if (signal.aborted) return;
          surface = document.createElement('canvas');
          surface.width = pixels;
          surface.height = Math.round(pixels * bitmap.height / bitmap.width);
          surface.getContext('2d').drawImage(bitmap, 0, 0, surface.width, surface.height);
        } finally {
          bitmap.close();
        }
      }
      if (signal.aborted || node !== detail) return;
      // The return animation still needs the decoded image on this print.
      if (request === controller) request = null;
      // Keep the lightweight cell underneath while the sharper layer fades in.
      mask.append(surface);
      if (!calm) surface.animate([{ opacity: 0 }, { opacity: 1 }], 160);
    }
    delay = setTimeout(() => {
      decoding = decoding.then(load).catch(() => {
        if (!signal.aborted && node === detail) report('Showing the preview. Full scan unavailable.');
      });
    }, webSizes.has(file) ? 0 : 230);
  }

  // Knots: distance in frames, x, y, size, yaw, slant, roll. Separate paths
  // keep the bend in reach on tall screens without shrinking the hit areas.
  const widePath = [
    [-2, 1.12,.145,.66,  48,-12,-19],
    [ 2,  .96,.217,.73,  34, -9,-13],
    [ 7,  .80,.343,.75,  39,  8,  6],
    [12, .692,.312,.74,  58, 10, -5],
    [16, .548,.355,.81,  31,  7, -3],
    [18, .509,.437,.91,   6,  2, -2],
    [20, .525,.547,1.04, -6, -8,  1],
    [22, .613,.657,1.17,-27,-15,  2],
    [24, .757,.794,1.30,-85,-13,  8],
    [26, .911,.862,1.36,-137, 5, 14],
    [29, 1.18,.94,1.51,-154, 9, 19]
  ];
  const tallPath = [
    [-2, 1.23,.19,.72, 48,  5,-15],
    [ 3,  .82,.166,.79,41,  9,  8],
    [ 7,  .49,.214,.85,47,  8, -6],
    [10,  .29,.269,.94,25,  2,-10],
    [13,  .26,.428,1,   1, -4,  2],
    [16,  .32,.602,1.1,-6,-10,  6],
    [20,  .62,.676,1.18,-27,-9,-8],
    [23,  .94,.671,1.22,-62, 2,-14],
    [26, 1.18,.52,1.26,-89, 6, -6],
    [29, 1.34,.41,1.3,-110,10, -3]
  ];
  const returnPath = [
    [-1,.51,-.085,.64, 86, 8,-12],
    [ 3,.32,.045,.66, 55,17,-18],
    [ 6,.218,.168,.71,31, 7, -5],
    [ 9,.172,.366,.82,21, 0, -3],
    [12,.049,.422,.85,54, 4, -4],
    [15,-.12,.405,.86,71, 6, -5]
  ];

  // Cubic Hermite interpolation with slopes in frame units.
  function pose(path, t, result) {
    let k = 1;
    while (k < path.length - 1 && path[k][0] < t) k++;
    const a = path[k - 2] || path[0], b = path[k - 1];
    const c = path[k], d = path[k + 1] || c;
    const span = c[0] - b[0], u = clamp((t - b[0]) / span, 0, 1);
    const ease = u * u * (3 - 2 * u);
    for (let j = 1; j < 7; j++) {
      const m = (c[j] - a[j]) / (c[0] - a[0]);
      const n = (d[j] - b[j]) / (d[0] - b[0]);
      result[j] = b[j] + ease * (c[j] - b[j]) + span * u * (1 - u) * (m * (1 - u) - n * u);
      // Keep the tangent continuous across knots, including on reverse swipes.
      if (j <= 2) result[6 + j] = 6 * u * (1 - u) * (c[j] - b[j]) / span
        + (1 - u) * (1 - 3 * u) * m + u * (3 * u - 2) * n;
    }
  }
  // Change broad sections of the curve together. Each segment starts with
  // the last one's final pose, so random choices never move a print abruptly.
  const randomBend = () => Array.from({ length: 7 }, () => random(-1, 1));
  const bend = new Float64Array(7);
  let former = randomBend(), next = randomBend(), elapsed = 0, span = random(9, 16);
  function drift(dt) {
    elapsed += dt;
    if (elapsed >= span) {
      elapsed -= span;
      former = next;
      next = randomBend();
      span = random(9, 16);
    }
    const u = elapsed / span, ease = u * u * (3 - 2 * u);
    for (let i = 0; i < bend.length; i++) bend[i] = former[i] + (next[i] - former[i]) * ease;
  }

  function transform(x, y, scale, size, angle, skew, yaw) {
    return 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) +
      'px,0) translate(-50%,-50%) scale(' + scale.toFixed(4) + ') perspective(' + (size * 6) +
      'px) rotate(' + angle.toFixed(2) + 'deg) skewX(' + skew.toFixed(2) +
      'deg) rotateY(' + yaw.toFixed(2) + 'deg)';
  }

  function smoothStep(u) {
    u = clamp(u, 0, 1);
    return u * u * (3 - 2 * u);
  }

  const coords = new Float64Array(9);
  function place(node, path, t, index, enter) {
    pose(path, t, coords);
    const u = path === returnPath ? (t + 1) / 16 : (t + 2) / 31;
    const arc = Math.sin(Math.PI * u);
    const wave = Math.sin(2 * Math.PI * u);
    const bob = calm ? 0 : Math.sin(time * .72 + index * .73 + node.phase);
    let x = width * (coords[1] + arc * (.022 * bend[0] + .017 * bend[1] * wave));
    let y = height * (coords[2] + arc * (.025 * bend[2] + .02 * bend[3] * wave))
      + bob * unit * .012;
    let angle = coords[6] + bob * .55 + arc * bend[4] * 2;
    coords[4] += arc * wave * bend[5] * 2.5;
    const scale = coords[3] * enter * (1 + arc * bend[5] * .017);
    if (!calm && path !== returnPath && t > 4 && t < 24) {
      // Keep the prints in one line with a little variation along the bend.
      // Ease that variation away before the flip.
      const spread = smoothStep((t - 4) / 11) * smoothStep((24 - t) / 5);
      const side = Math.sin(index * 1.7 + node.phase);
      const phase = time * (.4 + node.phase * .1) + index * 1.23 + node.phase;
      const dx = coords[7] * width, dy = coords[8] * height;
      const offset = unit * spread * (.065 * side + .045 * Math.sin(phase));
      const distance = offset / Math.max(1, Math.hypot(dx, dy));
      x -= dy * distance;
      y += dx * distance;
      angle += spread * (1.4 * side + .7 * Math.cos(phase));
      coords[4] += spread * 1.6 * Math.sin(phase);
    }
    // Cache the pose before perspective projection. A bounding box loses the
    // depth and tilt needed to put an angled print back in the same place.
    const p = node.pose ??= {};
    p.x = x; p.y = y; p.width = unit * scale; p.angle = angle;
    p.skew = coords[5]; p.yaw = coords[4]; p.square = 1;
    node.style.transform = transform(x, y, scale, unit, angle, p.skew, p.yaw);
    node.style.zIndex = String(Math.floor(4 + t * 2));
  }

  function draw() {
    const first = Math.floor(position) - behind;
    const path = narrow ? tallPath : widePath;
    for (let j = 0; j < slots.length; j++) {
      const index = first + j, t = 20 + position - index;
      const node = slots[(index % slots.length + slots.length) % slots.length];
      const back = t > 24.16 && !narrow;
      if (node.back !== back) {
        node.back = back;
        node.classList.toggle('reverse', back);
        node.disabled = back;
        node.setAttribute('aria-hidden', String(back));
      }
      node.step = index;
      if (!back) setFrame(node, frameAt(index));
      const missing = !back && (selected === node.frame || returning?.frame === node.frame);
      if (node.missing !== missing) {
        node.missing = missing;
        node.style.visibility = missing ? 'hidden' : '';
      }
      place(node, path, t, index, clamp((intro - t * .015) * 4, 0, 1));
    }
    if (!narrow) for (let i = 0; i < returns.length; i++) {
      const t = (position % 16 + i + 16) % 16 - 1;
      place(returns[i], returnPath, t, i, clamp((intro - t * .019) * 4, 0, 1));
    }
    if (selected === null) showNumber(frameAt(Math.round(position)));
  }

  function wake() {
    if (!document.hidden && !raf) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const moving = !calm && !paused;
    if (moving) {
      time += dt;
      drift(dt);
    }
    if (trail) {
      if (moving) {
        for (const node of stamps) {
          const phase = time * node.pace + node.phase;
          const dx = (Math.sin(phase) + bend[0]) * Math.min(10, width * .012);
          const dy = (Math.cos(.83 * phase) + bend[2]) * Math.min(11, height * .016);
          node.pose.x = node.left + dx;
          node.pose.y = node.top + dy;
          node.pose.angle = node.angle + 2.1 * Math.sin(.67 * phase);
          node.style.transform = 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) rotate(' +
            node.pose.angle.toFixed(2) + 'deg)';
        }
      }
      fly(now);
      if (moving || opening || returning) wake();
      return;
    }
    if (moving) {
      if (!pointer && now > hold) {
        // A stationary cursor should not stop the loop indefinitely.
        if (lifted) unlift();
        goal += dt * (.61 + .105 * bend[6]);
      }
    }
    // The last print settles just as the film advance clicks off.
    if (!moving) intro = 1;
    if (intro < 1) {
      // Start the ribbon with the wind and reach the last slot at the stop
      // click. Use elapsed time so dropped frames don't stretch the sound.
      const elapsed = now - introStart - windStart;
      intro = Math.min(1, .15 + .535 * Math.max(0, elapsed) / (windStop - windStart));
    }
    position += (goal - position) * (calm ? 1 : 1 - Math.exp(-dt * 13));
    if (Math.abs(goal - position) < .001) position = goal;
    draw();
    fly(now);
    if (moving || position !== goal || opening || returning) wake();
  }

  function measure() {
    width = desk.clientWidth;
    height = desk.clientHeight;
    narrow = width / height < .9;
    unit = narrow ? Math.min(width * .217, height * .127) : Math.min(width * .108, height * .19);
    ribbon.style.setProperty('--size', unit + 'px');
    for (const node of returns) node.hidden = narrow;
    for (const node of stamps) sizeStamp(node);
    if (detail) { opening = null; positionDetail(detail); }
    endReturn();
    if (!trail) draw();
  }

  function positionDetail(node) {
    const available = Math.max(96, Math.min(narrow ? .49 * height : .76 * height, height - 142));
    node.size = Math.min(width * (narrow ? .82 : .421), available / (.187 + .906 * node.ratio));
    node.style.setProperty('--size', node.size + 'px');
    node.rest = { x: width * (narrow ? .5 : .253), y: height * (narrow ? .46 : .49),
      width: node.size, angle: -.65, skew: 0, yaw: 0, square: 0 };
    renderPrint(node, node.rest, 1);
  }

  function unlift() {
    clearTimeout(focusTimer);
    lifted?.classList.remove('lift');
    lifted = null;
  }

  function pickup(node) {
    const p = { ...node.pose };
    if (typeof getComputedStyle !== 'function') return p;
    if (trail) {
      // A newly scattered stamp may still be growing into place.
      const bounds = node.getBoundingClientRect();
      p.x = bounds.left + bounds.width / 2;
      p.y = bounds.top + bounds.height / 2;
      p.width *= parseFloat(getComputedStyle(node).scale) || 1;
      return p;
    }
    const mount = node.querySelector('.mount');
    const matrix = getComputedStyle(mount).transform;
    if (matrix !== 'none') {
      const lift = new DOMMatrixReadOnly(matrix);
      const dy = lift.m42 * p.width / unit, angle = p.angle * Math.PI / 180;
      const dx = Math.tan(p.skew * Math.PI / 180) * dy;
      p.x += dx * Math.cos(angle) - dy * Math.sin(angle);
      p.y += dx * Math.sin(angle) + dy * Math.cos(angle);
      p.width *= lift.m11;
    }
    return p;
  }

  // Animate a single sheet of paper. Its square crop opens out to reveal
  // the whole scan, then closes in reverse without stretching the image.
  function renderPrint(node, p, reveal) {
    node.pose = p;
    node.reveal = reveal;
    const style = node.style;
    style.transform = transform(p.x, p.y, p.width / node.size, node.size, p.angle, p.skew, p.yaw);
    style.setProperty('--square', p.square);
    style.setProperty('--scan-height', node.ratio + (1 - node.ratio) * p.square);
    node.legend.style.opacity = clamp((reveal - .54) / .46, 0, 1);
  }

  function endReturn(cancel = true) {
    if (!returning) return;
    const { node, source } = returning;
    returning = null;
    if (cancel) camera.endAction();
    node.remove();
    if (source && source.frame === node.frame) {
      source.style.visibility = '';
      source.missing = false;
    }
  }

  function fly(now) {
    const flight = returning || opening;
    if (!flight) return;
    const { node, from, start, duration } = flight;
    const t = clamp((now - start) / duration, 0, 1);
    if (t === 1) {
      if (returning) endReturn(false);
      else { opening = null; renderPrint(node, node.rest, 1); }
      return;
    }
    // Sample the moving target after draw(), including its current yaw.
    const to = returning ? flight.target.pose : node.rest;
    const u = t * t * (3 - 2 * t);
    const arc = 4 * u * (1 - u);
    const blend = key => from[key] + (to[key] - from[key]) * u;
    const lift = Math.min(58, height * .062, .16 * Math.hypot(to.x - from.x, to.y - from.y));
    renderPrint(node, {
      x: blend('x'), y: blend('y') - lift * arc, width: blend('width'),
      angle: blend('angle') - 3 * arc * Math.sign(to.x - from.x),
      skew: blend('skew'), yaw: blend('yaw'), square: blend('square')
    }, returning ? flight.reveal * (1 - u) : u);
    if (returning && t > .81) {
      // Reveal the live print underneath before the overlaid copy fades.
      // If the original has passed, tuck into the outgoing bend instead.
      if (flight.source) {
        flight.frame = null;
        flight.source.style.visibility = '';
        flight.source.missing = false;
      }
      node.style.opacity = (1 - t) / .19;
    }
  }

  function dismiss(animate = true) {
    endReturn();
    if (!detail) return;
    cancelDetail();
    opening = null;
    const node = detail;
    const source = trail ? node.origin : slots.find(s => !s.back && s.frame === node.frame);
    detail = selected = null;
    $('.spoken').textContent = '';
    report('');
    const target = source || slots.find(s => s.step === Math.round(position) - 2);
    if (!animate || calm || !target) {
      if (animate) camera.play('return');
      else camera.endAction();
      node.remove();
      if (trail && source) source.style.visibility = '';
      if (!trail) draw();
      return;
    }
    node.inert = true;
    node.classList.add('returning');
    returning = { node, source, target, frame: node.frame, from: node.pose,
      reveal: node.reveal, start: performance.now(), duration: 540 };
    camera.play('return', returning.duration);
    wake();
  }

  function select(i, origin, action = origin ? 'lift' : 'shutter') {
    const from = origin && !calm ? pickup(origin) : null;
    const replacing = !!detail;
    unlift();
    dismiss(false);
    selected = i;
    showNumber(i);
    const node = detail = print('native detail', i);
    node.tabIndex = 0;
    const note = captions[files[i]];
    const reading = note + ' — ' + title(i);
    node.setAttribute('aria-label', reading + '. Return print');
    node.title = 'Return print';
    if (trail) {
      node.origin = origin || stamps.find(s => s.frame === i);
      if (node.origin) node.origin.style.visibility = 'hidden';
    }
    $('.spoken').textContent = reading + ', ' + displayed + ' of ' + count;
    node.legend = document.createElement('span');
    node.legend.className = 'legend';
    node.legend.textContent = note;
    node.legend.title = node.dataset.tags;
    node.append(node.legend);
    desk.append(node);
    positionDetail(node);
    if (!trail) draw();
    const cue = action && camera.play(calm && action === 'lift' ? 'shutter' : action);
    if (!calm) {
      const start = from || { ...node.rest, x: node.rest.x + 14,
        y: node.rest.y + 12, angle: 1, width: node.size * .95 };
      let duration = from ? 520 : replacing ? 205 : 320;
      if (action === 'advance' && cue) duration = clamp(cue.duration, 185, 375);
      // The shutter opens on pickup. Let the print settle with the mirror
      // return, allowing enough time to travel from a distant slot.
      if (action === 'lift' && cue?.duration) {
        duration = from ? clamp(cue.duration, 420, 560) : clamp(cue.duration, 205, 340);
      }
      opening = { node, from: start, start: performance.now(), duration };
      renderPrint(node, start, 0);
      if (cue?.flash) {
        node.querySelector('.window').animate([
          { filter: 'brightness(1.14)' }, { filter: 'brightness(1)' }
        ], { duration: 315, easing: 'ease-out' });
      }
      wake();
    }
    sharpen(node, i);
  }

  function mix(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  // Shuffle in pairs of preview sheets so neighboring frames share downloads.
  function shuffledFrames(exclude, recentSheets = new Set()) {
    const sheets = Array.from({ length: Math.ceil(count / 16) }, () => []);
    files.forEach((file, i) => {
      if (!exclude.has(file)) sheets[Math.floor(i / 16)].push(i);
    });
    const stack = mix(sheets.filter(sheet => sheet.length));
    const deferred = sheet => Number(recentSheets.has(Math.floor(sheet[0] / 16)));
    stack.sort((a, b) => deferred(a) - deferred(b));
    const order = [];
    while (stack.length) {
      const pair = stack.splice(0, 2).map(mix);
      while (pair.some(sheet => sheet.length)) {
        for (const sheet of pair) if (sheet.length) order.push(sheet.pop());
      }
    }
    return order;
  }

  function createReel() {
    // Defer the last opening's sheets on the next ordinary visit. A direct
    // photo link has its own starting point and leaves that history alone.
    const key = 'film-reel-opening';
    let previous = new Set();
    if (requested < 0) {
      try { previous = new Set(JSON.parse(localStorage.getItem(key))); } catch {}
    }
    const order = shuffledFrames(new Set(), previous);
    if (requested < 0) {
      const opening = new Set(order.slice(0, slotCount).map(i => Math.floor(i / 16)));
      try { localStorage.setItem(key, JSON.stringify([...opening])); } catch {}
    }
    // The first visible group includes slots on both sides of position zero.
    return order.slice(behind).concat(order.slice(0, behind));
  }

  // Keep filenames across visits so reordering the archive can't mix up
  // which prints have already appeared. Storage is optional in private tabs.
  const trailKey = 'film-trail-seen';
  let bag = [], seen;
  function refillTrail() {
    if (!seen) {
      seen = new Set();
      try {
        const saved = JSON.parse(localStorage.getItem(trailKey));
        if (Array.isArray(saved)) seen = new Set(saved.filter(file => files.includes(file)));
      } catch {}
    }
    const recent = new Set([...seen].slice(-9));
    recent.add(files[current]);
    if (seen.size === count) seen.clear();
    bag = shuffledFrames(seen);
    // Keep the opening clear of the Reel selection and the last nine prints.
    // Only reorder the opening, so the same photos don't always finish last.
    const opening = bag.splice(0, 9 + recent.size);
    const defer = i => Number(recent.has(files[i]));
    bag.unshift(...opening.sort((a, b) => defer(a) - defer(b)));
  }
  function nextRandom() {
    if (!bag.length) refillTrail();
    const i = bag.shift();
    seen.add(files[i]);
    try { localStorage.setItem(trailKey, JSON.stringify([...seen])); } catch {}
    return i;
  }

  function sizeStamp(node) {
    const ratio = .187 + .906 * node.ratio;
    const size = node.factor * Math.min(width * (narrow ? .55 : .264), height * .46 / ratio, 395);
    node.style.setProperty('--size', size + 'px');
    const margin = Math.min(size * .34, width / 2);
    node.left = clamp(node.x * width, margin, width - margin);
    node.top = clamp(node.y * height, 64 + size * .24, height - 91 - size * .24);
    node.style.left = node.left + 'px';
    node.style.top = node.top + 'px';
    node.style.marginTop = -size * ratio / 2 + 'px';
    node.pose = { x: node.left, y: node.top, width: size, angle: node.angle, yaw: 0, skew: 0, square: 0 };
  }
  function stamp(x, y, delay = null) {
    const i = nextRandom();
    const node = print('native stamp', i);
    node.factor = random(.83, 1.06);
    node.x = x / width;
    node.y = y / height;
    node.phase = random(0, Math.PI * 2);
    node.pace = random(.23, .47);
    node.angle = random(-13, 13);
    node.style.setProperty('--tilt', node.angle + 'deg');
    sizeStamp(node);
    stamps.push(node);
    ribbon.append(node);
    if (stamps.length > 9) stamps.shift().remove();
    if (!calm && !paused) node.animate([
      { opacity: .2, scale: .76, translate: '0 14px' },
      { opacity: 1, scale: 1, translate: '0 0' }
    ], { duration: 300, delay: delay || 0, fill: 'backwards', easing: 'cubic-bezier(.16,.85,.26,1)' });
    lastStamp = { x, y, at: performance.now() };
    showNumber(i);
    if (delay === null) camera.play('stamp');
  }

  function release() {
    if (pointer && desk.hasPointerCapture(pointer.id)) desk.releasePointerCapture(pointer.id);
    pointer = null;
  }

  function reset() {
    cancelAnimationFrame(raf);
    raf = last = 0;
    unlift();
    release();
    dismiss(false);
    ribbon.replaceChildren();
    desk.querySelectorAll('.detail').forEach(node => node.remove());
    stamps = []; slots = []; returns = []; bag = [];
    wheel = 0; lastStamp = null;
  }

  function mode(scatter, frame = current) {
    reset();
    trail = scatter;
    desk.classList.toggle('scattering', trail);
    updateControls();
    if (trail) {
      camera.stopMotor();
      const points = narrow ? [[.32,.25],[.68,.59],[.32,.71],[.57,.40]]
                            : [[.22,.4],[.72,.38],[.55,.68],[.42,.45]];
      const cue = camera.play('open');
      const stagger = clamp(((cue?.duration || 540) - 300) / 3, 24, 215);
      points.forEach(([x, y], j) => stamp((x + random(-.046, .046)) * width,
        (y + random(-.033, .033)) * height, j * stagger));
      wake();
      return;
    }
    position = goal = positionOf[frame];
    intro = calm || paused ? 1 : .15;
    hold = 0;
    slots = Array.from({ length: slotCount }, () => print('slot'));
    returns = Array.from({ length: 16 }, () => print('reverse'));
    ribbon.append(...returns, ...slots);
    measure();
    const cue = camera.play(calm || paused ? 'shutter' : 'motor');
    // The last slot finishes growing at intro = .685, starting from .15.
    introStart = performance.now();
    windStart = cue?.feed || 0;
    windStop = cue?.duration || 990;
    wake();
  }

  function advance(delta, browseOnly = false) {
    unlift();
    if (trail) {
      dismiss(false);
      stamp(random(.2,.8) * width, random(.26,.66) * height);
      return;
    }
    hold = performance.now() + 900;
    // Accumulate steps against the destination, even during a quick scroll.
    goal = Math.round(goal) + delta;
    if (detail && !browseOnly) {
      // Explicit previous/next controls still work inside an open photo.
      select(frameAt(positionOf[selected] + delta), null, 'advance');
    } else {
      dismiss(false);
      camera.play('advance');
      $('.spoken').textContent = title(frameAt(goal));
    }
    wake();
  }

  // Refreshing a portfolio entry loads the standalone document. Back can
  // still change just its URL, so restore the portfolio document as well.
  const fromPortfolio = history.state;
  if (fromPortfolio?.film) {
    const path = location.pathname;
    window.addEventListener('popstate', event => {
      if (location.pathname === path) return;
      history.replaceState({ ...event.state, filmReturnY: fromPortfolio.returnY }, '');
      location.reload();
    });
  }
  function exit() {
    const entry = window.frameElement?.filmEntry;
    if (entry) return entry.back();
    if (fromPortfolio?.film && history.length > 1) return history.back();
    const home = new URL('./', document.baseURI);
    if (document.referrer && history.length > 1) {
      const from = new URL(document.referrer);
      if (from.origin === home.origin &&
          (from.pathname === home.pathname || from.pathname === home.pathname + 'index.html')) {
        history.back();
        return;
      }
    }
    let retro = false;
    try { retro = localStorage.getItem('aaron-interface-theme') === 'retro'; } catch {}
    home.hash = retro ? 'portal-home' : 'photos';
    location.assign(home);
  }
  $('.leave').addEventListener('click', exit);
  $('.sound').addEventListener('click', () => {
    if (camera.toggle()) camera.play(trail || calm || paused ? 'open' : 'motor');
  });
  playback.addEventListener('click', () => {
    paused = !paused;
    if (paused) {
      goal = position;
      camera.stopMotor();
    }
    camera.play('tick');
    updateControls();
    wake();
  });
  $('.back').addEventListener('click', () => advance(-1));
  $('.forward').addEventListener('click', () => advance(1));
  $('.reel-mode').addEventListener('click', () => {
    if (trail) mode(false);
  });
  $('.trail-mode').addEventListener('click', () => {
    if (!trail) mode(true);
  });
  // Some mobile browsers only allow playback at the end of a touch.
  // A swipe can unlock audio even when it doesn't produce a click.
  function enableAudio(e) {
    if (e.target.closest?.('.sound, .leave')) return;
    if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
    camera.unlock();
  }
  for (const event of ['pointerdown', 'pointerup', 'touchend', 'click']) {
    album.addEventListener(event, enableAudio, { capture: true, passive: true });
  }

  function activate(node) {
    if (node === detail && detail) {
      dismiss();
    } else if (node && node.isConnected && !node.classList.contains('reverse')) {
      // Lift only the chosen print, keeping the reel on its own timeline.
      if (!trail) hold = performance.now();
      select(node.frame, node);
      wake();
    } else if (detail) {
      dismiss();
    }
  }
  // Pointer events handle taps on prints. Avoid a second native touch
  // gesture that can swallow the next tap on the controls after a flick.
  desk.addEventListener('touchstart', e => {
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  desk.addEventListener('pointerdown', e => {
    if (!e.isPrimary) {
      // A two-finger gesture should never turn into a tap on the first finger.
      release();
      return;
    }
    if (e.button !== 0) return;
    const target = e.target.closest('button.print');
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, start: goal, target, axis: null };
    desk.setPointerCapture(e.pointerId);
    if (trail && !target && !detail && !returning) stamp(e.clientX, e.clientY);
  });

  // Once a gesture has crossed the tap threshold, keep it a drag even if
  // the finger returns to its starting point. Lock its dominant axis so a
  // diagonal swipe can't suddenly switch direction as it curves.
  function trackDrag(x, y) {
    const dx = pointer.x - x, dy = pointer.y - y;
    if (!pointer.axis) {
      if (Math.hypot(dx, dy) < 7) return;
      pointer.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      unlift();
      dismiss(false);
    }
    if (trail) return;
    const previous = Math.round(goal);
    goal = pointer.start + (pointer.axis === 'x' ? dx : dy) / Math.max(42, unit * .52);
    if (Math.round(goal) !== previous) camera.play('tick');
    wake();
  }

  desk.addEventListener('pointermove', e => {
    if (!e.isPrimary || (pointer && e.pointerId !== pointer.id)) return;
    const x = e.clientX, y = e.clientY;
    if (pointer) trackDrag(x, y);
    if (trail) {
      if (detail || returning || (!pointer && (e.pointerType === 'touch' || calm)) || (pointer && !pointer.axis)) return;
      const step = clamp(width * .081, 55, 125);
      if (!lastStamp || (Math.hypot(x - lastStamp.x, y - lastStamp.y) >= step &&
        performance.now() - lastStamp.at >= 58)) stamp(x,y);
    } else if (!pointer && e.pointerType === 'mouse') {
      const target = e.target.closest('.slot:not(.reverse)');
      if (target !== lifted) {
        unlift();
        lifted = target;
        lifted?.classList.add('lift');
        if (lifted) {
          hold = performance.now() + 1400;
          focusTimer = setTimeout(() => {
            if (lifted !== target || detail || returning || pointer) return;
            const cue = camera.play('focus');
            if (cue && !calm) target.querySelector('.tile').animate([
              { filter: 'blur(0)' }, { filter: 'blur(.8px)', offset: .22 }, { filter: 'blur(0)' }
            ], { duration: cue.duration, easing: 'ease-out' });
          }, 145);
        }
      }
    }
  });
  desk.addEventListener('pointerleave', unlift);
  desk.addEventListener('pointerup', e => {
    if (e.pointerId !== pointer?.id) return;
    // Short flicks can end before the browser delivers a pointermove.
    trackDrag(e.clientX, e.clientY);
    const { axis, target } = pointer;
    release();
    if (!axis) {
      activate(target);
    } else if (!trail) {
      goal = Math.round(goal);
      hold = performance.now() + 1100;
      wake();
    }
  });
  for (const event of ['lostpointercapture', 'pointercancel']) {
    desk.addEventListener(event, e => { if (e.pointerId === pointer?.id) release(); });
  }
  desk.addEventListener('click', e => {
    // Native keyboard and assistive-technology activations have no pointerup.
    if (!e.detail && !e.pointerType) {
      const button = e.target.closest('button.print');
      if (button) activate(button);
    }
  });

  album.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || pointer) return;
    e.preventDefault();
    const now = performance.now();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (now - wheelAt > 180 || Math.sign(wheel) !== Math.sign(delta)) wheel = 0;
    wheelAt = now;
    wheel += delta * (e.deltaMode ? 25 : 1);
    if (Math.abs(wheel) >= 48) {
      advance(Math.sign(wheel), true);
      wheel = 0;
    }
  }, { passive: false });

  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) enableAudio(e);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      advance(e.key === 'ArrowLeft' ? -1 : 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (detail) dismiss();
      else exit();
    } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) {
      e.preventDefault();
      if (detail) dismiss();
      else select(trail ? current : frameAt(Math.round(goal)));
    }
  });
  function syncVisibility(show) {
    if (!show) release();
    camera.setActive(show && !document.hidden);
    cancelAnimationFrame(raf);
    raf = last = 0;
    unlift();
    if (show) wake();
  }
  document.addEventListener('visibilitychange', () => syncVisibility(!document.hidden));
  window.addEventListener('pagehide', () => syncVisibility(false));
  window.addEventListener('pageshow', () => syncVisibility(true));
  window.addEventListener('resize', measure);
  reduced.addEventListener('change', () => {
    calm = reduced.matches;
    if (calm) {
      endReturn();
      opening = null;
      if (detail) positionDetail(detail);
      bend.fill(0);
      for (const node of stamps) { node.style.removeProperty('transform'); sizeStamp(node); }
    }
    updateControls();
    wake();
  });

  // An ordinary visit always starts in browse mode. A portfolio thumbnail
  // links to an exact filename, so reordering scans cannot change its target.
  camera.setActive(!document.hidden);
  measure();
  mode(false, requested >= 0 ? requested : reel[0]);
  if (requested >= 0) select(requested, null, false);
})();
