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

  // The first three frames correspond to the contact sheet. More scans load on demand.
  const frames=['172.jpg','153.jpg','31.jpg','129.jpg','171.jpg','105.JPG','140.jpg','124.jpg','101.jpg','112.jpg','119.jpg','122.jpg','131.jpg','138.jpg','145.jpg','150.jpg','161.jpg','169.jpg','22.jpg','8.jpg'];
  const descriptions=['Chairlift above a fairground','Sunset behind the trees','A street lit by headlights at night','A kitten curled into a blanket','Ferris wheel at dusk','Neon signs in the rain','An empty tiled hallway','Wind turbines against a cloudy sky','Colored bulbs hanging overhead','Orange shopping bag sign','A sunny day outside a storefront','Portrait by the water','Light leaks in a movie theater','Friends at a party','Sunlight through a row of windows','A friend at a table','Friends over dinner','An evening with friends','A bookcase in the afternoon','Daylight in a glass atrium'];
  // Production can read the remaining originals from the existing archive.
  const packed=window.portfolioScans;
  if(!packed){
    const pinned=new Set(frames.map(f=>parseInt(f,10)));
    for(let i=1;i<=172;i++){
      if(!pinned.has(i))frames.push(i+((i>=41&&i<=100&&![46,57,68,79,90].includes(i)||i>=102&&i<=111||i===114)?'.JPG':'.jpg'));
    }
  }
  const source=filename=>packed?packed[filename]:'photos/'+filename;
  const covers=frames.slice(0,20);
  const initial=covers[Math.floor(Math.random()*covers.length)];
  if(packed)document.querySelectorAll('.portal-status-strip').forEach(el=>{
    if(el.textContent.startsWith('PHOTO ALBUM'))el.textContent='PHOTO ALBUM · '+frames.length+' FILES';
  });
  $('#portal-home').style.setProperty('--picked','url("'+source(initial)+'")');
  const album=$('#album'),viewer=$('.viewer'),mode=$('.trail-toggle'),status=$('.index');
  let current=0,trail=false,started=null,previous=null;
  const mod=i=>(i+frames.length)%frames.length;
  function frame(i){
    const img=new Image();
    img.draggable=false;
    if(!packed){
      img.onerror=()=>{
        const name=frames[i];
        if(!img.dataset.retried){
          img.dataset.retried='true';
          frames[i]=name.endsWith('.jpg')?name.replace('.jpg','.JPG'):name.replace('.JPG','.jpg');
          img.src=source(frames[i]);
        }else{
          img.onerror=null;
          img.alt='Scan unavailable. Select the next frame.';
        }
      };
    }
    img.src=source(frames[i]);
    img.alt=descriptions[i]||'35mm photograph by Aaron Barbosa';
    return img;
  }
  function show(i){
    current=mod(i);
    viewer.replaceChildren(frame(current));
    status.textContent=String(current+1).padStart(2,'0')+' / '+frames.length;
    const next=new Image();next.src=source(frames[mod(i+1)]);
  }
  function stamp(x,y){
    const img=frame(current);
    current=mod(current+1);
    img.style.left=x+'px';img.style.top=y+'px';
    img.style.setProperty('--tilt',(Math.random()*18-9)+'deg');
    viewer.append(img);
    if(viewer.childElementCount>7)viewer.firstChild.remove();
    previous={x,y};
  }
  function switchMode(toTrail){
    trail=toTrail;album.classList.toggle('trails',trail);
    mode.textContent=trail?'Single frame':'Photo trail';
    if(!trail){show(current);return}
    viewer.replaceChildren();
    status.textContent='Move, drag or tap to scatter prints';
    const r=viewer.getBoundingClientRect();
    for(const [x,y] of [[.28,.36],[.65,.6],[.48,.46]])stamp(x*r.width,y*r.height);
  }
  document.querySelectorAll('[data-gallery],[data-frame]').forEach(button=>button.addEventListener('click',e=>{
    e.preventDefault();current=Number(button.dataset.frame||0);album.showModal();switchMode(false);
    $('.close-album').focus({preventScroll:true});
  }));
  $('.close-album').addEventListener('click',()=>album.close());
  album.addEventListener('close',()=>{viewer.replaceChildren();started=null;previous=null});
  $('.prev').addEventListener('click',()=>show(current-1));
  $('.next').addEventListener('click',()=>show(current+1));
  mode.addEventListener('click',()=>switchMode(!trail));
  album.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      if(!trail)show(current+(e.key==='ArrowRight'?1:-1));
      else stamp(viewer.clientWidth*(.22+.56*Math.random()),viewer.clientHeight*(.3+.4*Math.random()));
    }
  });
  const point=e=>{const r=viewer.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  viewer.addEventListener('pointerdown',e=>{
    started=point(e);viewer.setPointerCapture(e.pointerId);
    if(trail)stamp(started.x,started.y);
  });
  viewer.addEventListener('pointermove',e=>{
    if(!trail||(!started&&e.pointerType==='touch'))return;
    const {x,y}=point(e);
    if(!previous || Math.hypot(x-previous.x,y-previous.y)>Math.max(64,viewer.clientWidth*.087))stamp(x,y);
  });
  viewer.addEventListener('pointerup',e=>{
    if(started&&!trail){
      const delta=point(e).x-started.x;
      if(Math.abs(delta)>32)show(current+(delta<0?1:-1));
    }
    started=null;
  });
  viewer.addEventListener('pointercancel',()=>started=null);
})();
