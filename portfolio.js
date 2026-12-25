(() => {
  'use strict';
  const $ = s=>document.querySelector(s);
  const mast=$('.mast'),menu=$('#menuButton');
  function openMenu(show){
    mast.classList.toggle('open',show);
    menu.setAttribute('aria-expanded',String(show));
  }
  menu.addEventListener('click',()=>openMenu(!mast.classList.contains('open')));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))openMenu(false)});
  mast.addEventListener('focusout',e=>{if(!mast.contains(e.relatedTarget))openMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && mast.classList.contains('open')){openMenu(false);menu.focus()}
  });
  $('#retroButton').addEventListener('click',()=>$('.interface-toggle').click());
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  function localTime(){
    const now=new Date();
    $('#austinTime').textContent='Austin, TX · '+clock.format(now);
    $('#year').textContent=$('#currentYear').textContent=now.getFullYear();
  }
  localTime();
  setInterval(localTime,30000);

  // The homepage uses a small selection of previews. The full roll, camera
  // recordings and interactive viewer load only after following a film link.
  const { descriptions } = window.filmPreviews;
  const previews = Object.keys(descriptions);
  const previewURL = file => 'assets/film/' + file + '?v=drift-9';
  function draw(pool) {
    const index = Math.floor(Math.random() * pool.length);
    return pool.splice(index, 1)[0];
  }
  for (const link of document.querySelectorAll('.filmstrip a')) {
    const file = draw(previews);
    const image = link.querySelector('img');
    link.href = 'film/?photo=' + encodeURIComponent(file);
    image.alt = descriptions[file];
    image.src = previewURL(file);
  }
  const cover = draw(previews);
  $('#portal-home').style.setProperty('--picked', 'url("' + previewURL(cover) + '")');

  // Swap the slideshow only once the outgoing scene has faded away.
  const slides = $('.transparencies');
  const images = slides.querySelectorAll('img');
  let remaining = [];
  function refreshSlides() {
    if (remaining.length < images.length) {
      const last = new Set(Array.from(images, image => image.dataset.file));
      remaining = previews.filter(file => !last.has(file));
    }
    for (const image of images) {
      const file = draw(remaining);
      image.dataset.file = file;
      image.src = previewURL(file);
    }
  }
  refreshSlides();
  slides.addEventListener('filmhidden', refreshSlides);
})();

// Keep the window that received the tap alive while the separate Film
// document loads. Opening the URL directly still uses the standalone page.
(() => {
  'use strict';
  const home = new URL(document.baseURI);
  const film = new URL('film/', home);
  const root = document.documentElement;
  const color = document.querySelector('meta[name="theme-color"]');
  let visit;

  // After a hard refresh in Film, Back has to reload this document.
  // Ordinary visits keep the portfolio and its scroll position intact.
  if (Number.isFinite(history.state?.filmReturnY)) {
    const { filmReturnY, ...state } = history.state;
    history.replaceState(state, '');
    window.addEventListener('pageshow', () => {
      requestAnimationFrame(() => window.scrollTo({ top: filmReturnY, behavior: 'instant' }));
    }, { once: true });
  }

  function startAudio() {
    try { if (localStorage.getItem('film-sound') === 'off') return; } catch {}
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      // Stay on the synchronous click stack, before any fetch or load event.
      const context = new Audio();
      context.resume().catch(() => {}); // Film retries on the next gesture.
      return context;
    } catch { /* The gallery can still open without audio. */ }
  }

  function openFilm(url, link) {
    const dialog = document.createElement('dialog');
    const frame = document.createElement('iframe');
    const base = document.createElement('base');
    base.href = home.href;
    const back = () => history.back();
    frame.filmEntry = { context: startAudio(), back };
    visit = { dialog, frame, base, link, title: document.title, color: color.content };
    // Preserve the portfolio's relative asset URLs while the address bar
    // shows the same shareable URL as a standalone visit.
    document.head.prepend(base);
    if (link) history.pushState({ film: true, returnY: window.scrollY }, '', url);
    root.classList.add('film-open');
    document.dispatchEvent(new Event('filmviewchange'));
    document.title = '35mm film — Aaron Barbosa';
    color.content = '#fcfcfa';
    dialog.id = 'film-view';
    dialog.setAttribute('aria-label', '35mm film');
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      back();
    });
    frame.title = 'Aaron’s 35mm photography';
    const page = new URL('index.html', film);
    page.search = url.search;
    frame.src = page.href;
    frame.addEventListener('load', () => {
      if (visit?.frame !== frame) return;
      if (frame.contentDocument?.querySelector('#album .desk')) frame.contentWindow.focus();
      else location.replace(url); // Fall back to ordinary navigation.
    }, { once: true });
    dialog.append(frame);
    document.body.append(dialog);
    dialog.showModal();
  }

  function closeFilm() {
    const { dialog, frame, base, link, title, color: previousColor } = visit;
    visit = null;
    frame.contentWindow?.filmCamera?.setActive(false);
    frame.filmEntry.context?.close().catch(() => {});
    dialog.close();
    dialog.remove();
    base.remove();
    document.title = title;
    color.content = previousColor;
    root.classList.remove('film-open');
    document.dispatchEvent(new Event('filmviewchange'));
    link?.focus({ preventScroll: true });
  }

  document.addEventListener('click', event => {
    if (visit || event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== film.origin || url.pathname !== film.pathname ||
        !window.HTMLDialogElement?.prototype.showModal || location.protocol === 'file:') return;
    event.preventDefault();
    openFilm(url, link);
  });
  window.addEventListener('popstate', event => {
    if (visit) closeFilm();
    if (event.state?.film && location.pathname === film.pathname) openFilm(new URL(location.href));
  });
})();
