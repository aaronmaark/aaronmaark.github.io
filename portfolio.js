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

  // The portal cover only needs a web-sized image, never a full-resolution scan.
  const covers=['172.jpg','153.jpg','31.jpg','105.JPG','101.jpg'];
  const cover=covers[Math.floor(Math.random()*covers.length)];
  $('#portal-home').style.setProperty('--picked','url("assets/film/'+cover+'")');
})();
