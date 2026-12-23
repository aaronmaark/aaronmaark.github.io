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

  // Sample copies of the preview list. The sheet and gallery order stays fixed.
  const { files, descriptions, webSizes, featured } = window.filmRoll;
  const previews = webSizes.concat(featured);
  const previewURL = file => (webSizes.includes(file) ? 'assets/film/' : 'photos/') + file + '?v=turn-1';
  function draw(pool) {
    const index = Math.floor(Math.random() * pool.length);
    return pool.splice(index, 1)[0];
  }
  for (const button of document.querySelectorAll('.filmstrip button')) {
    const file = draw(previews);
    const image = button.querySelector('img');
    button.dataset.frame = String(files.indexOf(file));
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
