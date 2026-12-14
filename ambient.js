// A small, softly shaded field behind the page. The browser interpolates it
// to viewport size, so the cost is independent of the screen's pixel density.
(() => {
  'use strict';
  const canvas = document.getElementById('ambient-aurora');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const image = ctx.createImageData(width, height);
  const { data } = image;
  const { sin, cos, exp, PI } = Math;
  const random = (a, b) => a + Math.random() * (b - a);
  const start = random(0, 360);
  const speed = random(4, 6) * (Math.random() < .5 ? -1 : 1);
  const corners = [0, 62, -86, 164].map((offset, i) => ({
    hue: start + offset + random(-20, 20),
    phase: random(0, 2 * PI),
    rate: random(.22, .37),
    bend: random(4, 6),
    right: i % 2 === 1,
    bottom: i >= 2
  }));

  // Travel continuously around the hue wheel. Balance bright greens and
  // yellows so they don't flare up as the light changes color.
  function tint(hue) {
    const channel = offset => {
      const k = ((hue / 60 + offset) % 6 + 6) % 6;
      return .12 + .88 * Math.max(0, Math.min(1, Math.abs(k - 3) - 1));
    };
    const r = channel(0), g = channel(4), b = channel(2);
    const gain = 250 - 48 * g - 22 * r;
    return [r * gain, g * gain, b * gain];
  }

  // Each corner has two broad, overlapping folds. Both feather to zero
  // before the center so the reel and type keep their original contrast.
  function paint(seconds) {
    for (const corner of corners) {
      const t = corner.phase + seconds * corner.rate;
      const hue = corner.hue + seconds * speed + 15 * sin(t * .7);
      const [r, g, b] = tint(hue);
      const [r2, g2, b2] = tint(hue + 54 + 18 * cos(t * .8));
      const glow = 52 + 12 * sin(t);
      for (let x = 0; x < width / 2; x++) {
        const u = 2 * x / width;
        const crest = .36 - .56 * u + .125 * sin(corner.bend * u - t)
          + .042 * cos(11 * u + .7 * t);
        const fold = crest + .13 + .12 * cos(6 * u + t * .75);
        const fade = glow * (1 - u * u) ** 2;
        const col = corner.right ? width - 1 - x : x;
        for (let y = 0; y < height / 2; y++) {
          const v = 2 * y / height;
          const a = .57 * exp(-3.6 * (u * u + v * v)) + .58 * exp(-42 * (v - crest) ** 2);
          const bMix = .73 * exp(-16 * (v - fold) ** 2);
          const blend = bMix / (a + bMix);
          const row = corner.bottom ? height - 1 - y : y;
          const p = 4 * (row * width + col);
          data[p] = r + (r2 - r) * blend;
          data[p + 1] = g + (g2 - g) * blend;
          data[p + 2] = b + (b2 - b) * blend;
          data[p + 3] = fade * (1 - v * v) ** 2 * (a + bMix);
        }
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  // Follow the site's motion switch even when the reel has scrolled away.
  const root = document.documentElement;
  const dialogs = document.querySelectorAll('#album, #theater');
  const forcedColors = matchMedia('(forced-colors: active)');
  let timer, last, time = 0;
  function draw() {
    const now = performance.now();
    time += Math.min(now - last, 150) / 1000;
    last = now;
    paint(time);
  }
  function sync() {
    const active = root.dataset.interfaceTheme === 'modern' &&
      !root.classList.contains('motion-off') && !document.hidden &&
      !forcedColors.matches && !Array.from(dialogs).some(dialog => dialog.open);
    if (active && !timer) {
      last = performance.now();
      timer = setInterval(draw, 50);
    } else if (!active && timer) {
      clearInterval(timer);
      timer = null;
    }
  }
  paint(0);
  const observer = new MutationObserver(sync);
  observer.observe(root, { attributeFilter: ['class', 'data-interface-theme'] });
  dialogs.forEach(dialog => observer.observe(dialog, { attributeFilter: ['open'] }));
  document.addEventListener('visibilitychange', sync);
  forcedColors.addEventListener('change', sync);
  sync();
})();
