(() => {
  'use strict';
  const $ = s=>document.querySelector(s);
  const html=document.documentElement;
  const {min,max}=Math;
  const reel=$('.reel'), space=$('.reel-space'), theater=$('#theater');
  const motion=$('#motion'), enlarge=$('.enlarge'), title=$('.clip-label');
  const shots=[...reel.querySelectorAll('.shot')], bars=[...reel.querySelectorAll('.timeline button')];
  const transparencies=[...reel.querySelectorAll('.transparencies img')];
  const clips=[['3D Paddle Lab','#paddle-lab',12],['Music Visualizer','#music-visualizer',11.1],['35mm film','film/',8.1]];
  const footage=reel.querySelector('.footage');
  const paddles=createPaddleReel(shots[0]);
  const players=[paddles,shots[1]];
  const studios=[...document.querySelectorAll('video.dynasty,video.music-loop')];
  const visibleStudios=new Set();
  const fading=new Set();
  const timers=new Map();
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  // The reel, modern card and retro card all share one local, silent encode.
  // Each 3-second chapter dissolves to the next in its final 600ms.
  const sample=$('#musicSample'), modeName=$('#modeName'), modePlay=$('#mode-play');
  const modes=['Geiss Silk','Resonance Tunnel','Prism Concerto','Filament Kaleidoscope'];
  const modeSeconds=3;
  let mode=1, sampleStopped=mq.matches;
  function showMode(n){
    mode=(n+modes.length)%modes.length;
    if(modeName.textContent!==modes[mode])modeName.textContent=modes[mode];
  }
  function loadStudio(video){
    if(video.hasAttribute('src'))return;
    video.src=video.classList.contains('music-loop')?shots[1].src:$('.dynasty').src;
    if(video===sample)sample.currentTime=modeSeconds*mode;
  }
  function jump(direction){
    showMode(mode+direction);
    // Explicit selection should fetch a still frame even with autoplay disabled.
    sample.preload='auto';
    loadStudio(sample);
    sample.currentTime=mode*modeSeconds+0.04;
  }
  sample.addEventListener('timeupdate',()=>{
    showMode(Math.floor((sample.currentTime+.30)/modeSeconds));
  });
  $('#prev-mode').addEventListener('click',()=>jump(-1));
  $('#next-mode').addEventListener('click',()=>jump(1));
  modePlay.addEventListener('click',()=>{
    sampleStopped=!sampleStopped;
    updateMotionButton(modePlay,sampleStopped,'visualizer');
    sync();
  });
  let paused=mq.matches, onScreen=false, chapter=0, elapsed=0, frameId=0, prev=0;
  function currentVideo(){return players[chapter]||null}
  function portfolioVisible(){return !document.hidden&&!html.classList.contains('film-open')}
  function canRun(){return !paused&&portfolioVisible()}
  function tick(now){
    frameId=0;
    if(!canRun())return;
    const dt=max(0,min(.12,(now-prev)*.001));prev=now;
    if(onScreen){
      const seconds=clips[chapter][2];
      // Keep both loops advancing through the dissolve, including the final second.
      paddles.frame(dt);
      elapsed+=dt;
      if(chapter===2){
        const photo=min(transparencies.length-1, Math.floor(elapsed*transparencies.length/seconds));
        if(!transparencies[photo].classList.contains('lit'))lightPhoto(photo);
      }
      if(elapsed>=seconds)select(chapter+1);
      else bars[chapter].style.setProperty('--played',String(elapsed/seconds));
    }
    schedule();
  }
  function schedule(){
    if(!frameId&&canRun()&&onScreen)frameId=requestAnimationFrame(tick);
  }
  function sync(){
    prev=performance.now();
    const play=canRun()&&onScreen;
    const current=currentVideo();
    for(const studio of studios){
      const enabled=studio===sample?!sampleStopped:!paused;
      if(visibleStudios.has(studio)&&enabled&&portfolioVisible()&&!theater.open){
        loadStudio(studio);
        studio.muted=true;
        if(studio.paused)studio.play().catch(()=>{}); // Poster stays available on autoplay-restricted devices.
      }else studio.pause();
    }
    for(const video of players){
      if((video===current||fading.has(video))&&play){
        if(video!==paddles)video.muted=true;
        video.play().catch(err=>{
          if(video===currentVideo()&&err.name==='NotAllowedError')setPaused(true);
        });
      }else video.pause();
    }
    schedule();
  }
  function lightPhoto(index){
    transparencies.forEach((img,i)=>{
      img.classList.toggle('lit',i===index);
      // Continue the move until the next exposure completely covers this one.
      if(i===index&&!paused&&!mq.matches)img.style.animationName=i%2?'film-return':'film-scan';
    });
  }
  function select(n){
    const outgoing=currentVideo();
    chapter=(n+shots.length)%shots.length;
    reel.dataset.scene=chapter;
    if(outgoing===null && chapter!==2){
      // Keep the last image moving through the outbound fade.
      clearTimeout(timers.get(shots[2]));
      timers.set(shots[2],setTimeout(()=>{
        if(chapter!==2){
          transparencies.forEach(img=>img.style.removeProperty('animation-name'));
          shots[2].dispatchEvent(new Event('filmhidden'));
        }
      },1120));
    }
    elapsed=0;
    const incoming=currentVideo();
    if(outgoing && outgoing!==incoming && !paused){
      fading.add(outgoing);
      timers.set(outgoing,setTimeout(()=>{
        fading.delete(outgoing);timers.delete(outgoing);
        if(currentVideo()!==outgoing)outgoing.pause();
      },1120));
    }
    if(incoming){
      clearTimeout(timers.get(incoming));timers.delete(incoming);
      fading.delete(incoming);
      if(incoming===paddles)paddles.reset();
      else if(incoming.readyState>0)incoming.currentTime=0;
    }else lightPhoto(0);
    shots.forEach((shot,i)=>{
      shot.classList.toggle('current',chapter===i);
      bars[i].setAttribute('aria-current',String(i===chapter));
      bars[i].style.setProperty('--played',String(i<chapter?1:0));
    });
    title.textContent=clips[chapter][0];title.href=clips[chapter][1];
    if(!paused&&!mq.matches&&title.animate){
      title.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:460,easing:'ease-out'});
    }
    sync();
  }
  function setPaused(value){
    paused=value;
    if(paused)recenter();
    html.classList.toggle('motion-off',paused);
    sampleStopped=value;
    updateMotionButton(modePlay,value,'visualizer');
    updateMotionButton(motion,value,'motion');
    sync();
  }
  function updateMotionButton(button,off,subject){
    button.title=(off?'Play ':'Pause ')+subject;
    button.setAttribute('aria-label',button.title);
    button.querySelector('svg').innerHTML=off?'<path d="M6 4 20 12 6 20Z" fill="currentColor"/>':'<path stroke-width="4" d="M8 5.5v13m8-13v13"/>';
  }
  function expand(on){
    recenter();
    if(on){
      theater.append(reel);theater.showModal();
    }else{
      theater.close();space.append(reel);
    }
    enlarge.title=on?'Close expanded reel':'Expand reel';
    enlarge.setAttribute('aria-label',enlarge.title);
    enlarge.querySelector('path').setAttribute('d',on?'M5 5l14 14M5 19 19 5':'M8 4H4v4m12-4h4v4M8 20H4v-4m12 4h4v-4');
    enlarge.focus({preventScroll:true});
    sync();
  }
  theater.addEventListener('cancel',e=>{e.preventDefault();expand(false)});
  theater.addEventListener('click',e=>{if(e.target===theater)expand(false)});
  title.addEventListener('click',()=>{if(theater.open)expand(false)});
  enlarge.addEventListener('click',()=>expand(!theater.open));
  $('#prev-clip').addEventListener('click',()=>select(chapter-1));
  $('#next-clip').addEventListener('click',()=>select(chapter+1));
  bars.forEach((btn,i)=>btn.addEventListener('click',()=>select(i)));
  motion.addEventListener('click',()=>setPaused(!paused));
  mq.addEventListener('change',e=>setPaused(e.matches));
  reel.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();select(chapter+(e.key==='ArrowLeft'?-1:1));
    }
  });
  // A small amount of depth follows the pointer, independent of the page layout.
  function recenter(){
    footage.style.removeProperty('--drift-x');footage.style.removeProperty('--drift-y');
  }
  space.addEventListener('pointermove',e=>{
    if(paused||mq.matches||theater.open||e.pointerType!=='mouse')return;
    const r=space.getBoundingClientRect();
    footage.style.setProperty('--drift-x',((e.clientX-r.left)/r.width-.5)*16+'px');
    footage.style.setProperty('--drift-y',((e.clientY-r.top)/r.height-.5)*13+'px');
  },{passive:true});
  space.addEventListener('pointerleave',recenter);
  let start=null;
  reel.addEventListener('pointerdown',e=>{if(!e.target.closest('.transport')){start=[e.clientX,e.clientY];reel.setPointerCapture(e.pointerId)}});
  reel.addEventListener('pointercancel',()=>start=null);
  reel.addEventListener('pointerup',e=>{
    if(!start)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
    if(Math.abs(dx)>35&&Math.abs(dy)<Math.abs(dx))select(chapter+(dx<0?1:-1));
    else if(Math.hypot(dx,dy)<6)setPaused(!paused);
  });
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('filmviewchange',sync);
  // A paused frame is still useful when the viewport changes.
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && theater.open && !e.defaultPrevented){e.preventDefault();expand(false)}
  });
  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target;
      if(el===reel)onScreen=entry.isIntersecting;
      else if(entry.isIntersecting)visibleStudios.add(el);
      else visibleStudios.delete(el);
    }
    sync();
  });
  visibility.observe(reel);
  studios.forEach(el=>visibility.observe(el));
  setPaused(paused);

  // Preserve the original three chroma layers, with localized light on hover or touch.
const chromaPalettes = [
  ['rgba(157, 123, 255, 0.62)', 'rgba(99, 217, 255, 0.48)', 'rgba(255, 114, 182, 0.50)'],
  ['rgba(255, 114, 182, 0.58)', 'rgba(255, 174, 92, 0.46)', 'rgba(157, 123, 255, 0.50)'],
  ['rgba(99, 217, 255, 0.56)', 'rgba(92, 132, 255, 0.50)', 'rgba(157, 123, 255, 0.48)'],
  ['rgba(215, 255, 99, 0.46)', 'rgba(99, 217, 255, 0.48)', 'rgba(157, 123, 255, 0.52)'],
  ['rgba(255, 137, 106, 0.54)', 'rgba(255, 114, 182, 0.50)', 'rgba(99, 217, 255, 0.44)'],
  ['rgba(112, 245, 196, 0.48)', 'rgba(99, 217, 255, 0.52)', 'rgba(157, 123, 255, 0.50)'],
  ['rgba(255, 196, 92, 0.48)', 'rgba(255, 114, 182, 0.52)', 'rgba(157, 123, 255, 0.48)'],
  ['rgba(112, 145, 255, 0.54)', 'rgba(157, 123, 255, 0.52)', 'rgba(255, 114, 182, 0.46)']
];
  const surfaces=document.querySelectorAll('.intro-text,.reel-space,.project,.job,.bio-copy,.filmstrip a,#portal-home .card');
  const palettes=chromaPalettes.slice().sort(()=>Math.random()-.5);
  surfaces.forEach((el,i)=>{
    if(!el.classList.contains('card'))el.classList.add('aurora');
    const colors=palettes[i%palettes.length];
    colors.forEach((c,j)=>el.style.setProperty('--burst-'+['a','b','c'][j],c));
    el.style.setProperty('--burst-angle',(96+Math.round(Math.random()*58))+'deg');
    let timeout;
    const move=e=>{
      const r=el.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width*100+'%',y=(e.clientY-r.top)/r.height*100+'%';
      el.style.setProperty('--mouse-x',x);el.style.setProperty('--ratio-x',x);
      el.style.setProperty('--mouse-y',y);el.style.setProperty('--ratio-y',y);
    };
    el.addEventListener('pointerenter',e=>{
      clearTimeout(timeout);move(e);el.classList.add('lit-up');
    },{passive:true});
    el.addEventListener('pointermove',move,{passive:true});
    const reset=e=>{
      clearTimeout(timeout);
      timeout=setTimeout(()=>el.classList.remove('lit-up'),e.pointerType==='touch'?470:0);
    };
    el.addEventListener('pointerleave',reset);
    el.addEventListener('pointercancel',reset);
  });
})();
