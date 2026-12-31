/**
 * DOM motion layer for the React portfolio.
 * React owns language, filters, intro and modal state; this module owns only
 * ephemeral animation styles, observers and native scroll/pointer events.
 */
export function createPortfolioMotion() {
 const controller = new AbortController();
 const observers = [];
 let destroyed = false;
 const listen = (target, type, handler, options = {}) =>
   target.addEventListener(type, handler, { ...options, signal: controller.signal });
 const hero = document.querySelector('.hero');
 const portrait = document.querySelector('.portrait');
 const site = document.querySelector('#site');
 const modal = document.querySelector('#preview');
 const replay = document.querySelector('#again');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const introRunning = () => site.inert || document.body.classList.contains('intro-running');
 listen(hero, 'pointermove', e => {
   if (e.pointerType !== 'mouse' || reduced.matches || introRunning()) return;
   const r = portrait.getBoundingClientRect();
   if (r.width && e.clientX >= r.left && e.clientX <= r.right) {
     portrait.style.setProperty('--split', Math.max(0, Math.min(100, (e.clientX-r.left)*100/r.width))+'%');
   } else portrait.style.removeProperty('--split');
 }, { passive: true });
 listen(hero, 'pointerleave', () => portrait.style.removeProperty('--split'));

 // Unified frame scheduler for inertial wheel scroll and pointer motion. No external animation libraries.
 const bar=document.querySelector('.topbar');
 const progressBar=document.querySelector('.scroll-progress');
 const sections=[...document.querySelectorAll('main section[id]')];
 const navLinks=[...document.querySelectorAll('.links a')];
 const covers=[...document.querySelectorAll('.project .cover')];
 const creatorCard=document.querySelector('.creator-card');
 let frameId=0,frameRunning=false,scrollDirty=true,pointerDirty=false,lastActive='';
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 function requestFrame(){if(!destroyed&&!frameId&&!frameRunning)frameId=requestAnimationFrame(renderFrame)}
 function scheduleMotion(){scrollDirty=true;requestFrame()}
 function updateMotion(){
  const vh=window.innerHeight||1, y=window.scrollY||0;
  const limit=Math.max(1,document.documentElement.scrollHeight-vh);
  const headerHeight=bar.offsetHeight;
  const heroRect=hero.getBoundingClientRect();
  let active=sections[0]?.id||'home';
  // Choose the section passing the sticky header, and contact when reaching page end.
  const activeLine=headerHeight+vh*.22;
  for(const section of sections){if(section.getBoundingClientRect().top<=activeLine)active=section.id}
  if(y>=limit-8&&sections.length)active=sections[sections.length-1].id;
  const lightMotion=!reduced.matches;
  const desktop=window.innerWidth>650;
  const scrollPart=clamp((headerHeight-heroRect.top)/Math.max(heroRect.height,1),0,1);
  const coverOffsets=lightMotion?covers.map(cover=>{
   const rect=cover.getBoundingClientRect();
   if(!rect.height||rect.bottom<0||rect.top>vh)return [cover,0];
   const proportion=clamp((vh/2-(rect.top+rect.height/2))/(vh/2+rect.height/2),-1,1);
   return [cover,proportion*Math.min(6,rect.height*.016)*(desktop?1:.55)];
  }):[];
  const creatorRect=creatorCard.getBoundingClientRect();
  const creatorOffset=lightMotion&&creatorRect.bottom>0&&creatorRect.top<vh
   ?clamp((vh/2-(creatorRect.top+creatorRect.height/2))*.035,-13,13):0;
  // DOM writes after all geometry reads to avoid forced layout on each card.
  progressBar.style.setProperty('--progress',String(clamp(y/limit,0,1)));
  bar.classList.toggle('scrolled',y>20);
  if(active!==lastActive){
   navLinks.forEach(a=>{if(a.hash==='#'+active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
   lastActive=active;
  }
  hero.style.setProperty('--copy-y',(lightMotion?scrollPart*(desktop?28:10):0).toFixed(2)+'px');
  hero.style.setProperty('--portrait-y',(lightMotion?scrollPart*(desktop?61:18):0).toFixed(2)+'px');
  hero.style.setProperty('--glow-y',(lightMotion?scrollPart*(desktop?40:12):0).toFixed(2)+'px');
  for(const [cover,offset] of coverOffsets)cover.style.setProperty('--image-y',offset.toFixed(2)+'px');
  creatorCard.style.setProperty('--creator-y',creatorOffset.toFixed(2)+'px');
 }
 function setupReveal(){
  if(!('IntersectionObserver' in window)||reduced.matches)return;
  const headingEls=[...document.querySelectorAll('.mask-title')];
  const staggerGroups=[...document.querySelectorAll('.project-grid,.skill-grid,.activity-list,.socials')];
  staggerGroups.forEach(group=>[...group.children].forEach((el,i)=>{
   el.classList.add('reveal');
   const step=group.matches('.activity-list,.socials')?50:76;
   el.style.setProperty('--reveal-delay',((i%(group.matches('.project-grid')?3:group.matches('.skill-grid')?2:4))*step)+'ms');
  }));
  const observer=new IntersectionObserver(entries=>{
   if(destroyed)return;
   for(const e of entries)if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}
  },{threshold:.07,rootMargin:'0px 0px -5% 0px'});
  observers.push(observer);
  const targets=[...new Set([...document.querySelectorAll('.reveal'),...headingEls])];
  for(const el of targets){
   el.classList.add('ready');
   // Keep anything already in the viewport visible; elements below enter when scrolled to.
   const r=el.getBoundingClientRect();
   if(r.top<(window.innerHeight||0)*.88&&r.bottom>0){el.classList.add('visible')}
   else observer.observe(el);
  }
  // Keyboard navigation must never land on an invisible focusable element.
  listen(document,'focusin',e=>{
   let target=e.target.closest?.('.reveal.ready,.mask-title.ready');
   while(target){target.classList.add('visible');observer.unobserve(target);target=target.parentElement?.closest('.reveal.ready,.mask-title.ready')}
  });
 }
 function setupMagnetic(){
  if(!matchMedia('(hover: hover) and (pointer: fine)').matches||reduced.matches)return;
  document.querySelectorAll('.hero .btn,.creator-card .btn,.project .btn,.brand').forEach(btn=>{
   listen(btn,'pointermove',e=>{
    if(reduced.matches||e.pointerType!=='mouse'||introRunning()||modal.open)return;
    const r=btn.getBoundingClientRect();
    btn.classList.add('magnetic-active');
    btn.style.setProperty('--magnet-x',clamp((e.clientX-r.left-r.width/2)*.10,-6,6).toFixed(1)+'px');
    btn.style.setProperty('--magnet-y',clamp((e.clientY-r.top-r.height/2)*.12,-4,4).toFixed(1)+'px');
   });
   const reset=()=>{btn.classList.remove('magnetic-active');btn.style.removeProperty('--magnet-x');btn.style.removeProperty('--magnet-y')};
   listen(btn,'pointerleave',reset);listen(btn,'blur',reset);
  });
 }
 
 
 // Fine-pointer-only interaction layer. All effects are visual, never intercept a click or scroll.
 const pointerMedia=matchMedia('(hover: hover) and (pointer: fine)');
 const pointerFollower=document.querySelector('.pointer-follower');
 let pointerSeen=false,pointerInside=false,pointerDown=false;
 let mouseTargetX=0,mouseTargetY=0,mouseX=0,mouseY=0,lastPointerTime=0;
 let pointerMode='',litSurface=null,heroPointerActive=false;
 const pointerAllowed=()=>pointerMedia.matches&&!reduced.matches&&!introRunning()&&!modal.open&&!document.hidden;
 function clearHeroPointer(){
  if(!heroPointerActive)return;
  heroPointerActive=false;
  ['--mouse-copy-x','--mouse-copy-y','--mouse-photo-x','--mouse-photo-y','--mouse-glow-x','--mouse-glow-y','--hero-spot-x','--hero-spot-y'].forEach(v=>hero.style.removeProperty(v));
 }
 function clearLitSurface(){
  if(!litSurface)return;
  litSurface.classList.remove('pointer-lit','pointer-tilt');
  ['--light-x','--light-y','--tilt-x','--tilt-y','--creator-mx','--creator-my'].forEach(v=>litSurface.style.removeProperty(v));
  litSurface=null;
 }
 function hidePointer(){
  pointerInside=false;pointerSeen=false;pointerDown=false;lastPointerTime=0;
  pointerFollower.classList.remove('visible','link','view','pressed');
  document.body.classList.remove('cursor-view');
  pointerMode='';clearHeroPointer();clearLitSurface();
  pointerDirty=false;
 }
 function pointerSchedule(){if(pointerInside){pointerDirty=true;requestFrame()}}
 function pointerTick(time){
  if(!pointerAllowed()||!pointerInside){hidePointer();return}
  if(!pointerSeen)return;
  const dt=lastPointerTime?Math.min(40,Math.max(1,time-lastPointerTime)):16.7;
  lastPointerTime=time;
  const easing=1-Math.exp(-dt/58);
  mouseX+=(mouseTargetX-mouseX)*easing;
  mouseY+=(mouseTargetY-mouseY)*easing;
  const settled=Math.abs(mouseTargetX-mouseX)+Math.abs(mouseTargetY-mouseY)<.3;
  if(settled){mouseX=mouseTargetX;mouseY=mouseTargetY;lastPointerTime=0}
  // Hit-test the real pointer position so cursor mode is accurate, even during scrolling.
  const target=document.elementFromPoint(mouseTargetX,mouseTargetY);
  if(!target||!site.contains(target)){hidePointer();return}
  const cover=target.closest('.cover');
  const interactive=target.closest('a,button,summary');
  const mode=cover?'view':interactive?'link':'normal';
  // When the native cursor is hidden on a project image, keep the replacement close to the real hit point.
  if(mode==='view'){const gap=Math.hypot(mouseX-mouseTargetX,mouseY-mouseTargetY);if(gap>28){mouseX=mouseTargetX+(mouseX-mouseTargetX)*28/gap;mouseY=mouseTargetY+(mouseY-mouseTargetY)*28/gap}}
  const inHero=!!target.closest('.hero');
  const surface=target.closest('.project,.skill,.social,.creator-card');
  // Read geometry before styling; preserve the previous scroll-driven offsets.
  let heroAttrs=null,surfaceAttrs=null;
  if(inHero){
   const r=hero.getBoundingClientRect();
   if(r.width&&r.height){
    const px=clamp((mouseX-r.left)/r.width,0,1),py=clamp((mouseY-r.top)/r.height,0,1);
    heroAttrs=[px,py,(px-.5)*2,(py-.5)*2];
   }
  }
  if(surface){
   const r=surface.getBoundingClientRect();
   if(r.width&&r.height){
    const px=clamp((mouseX-r.left)/r.width,0,1),py=clamp((mouseY-r.top)/r.height,0,1);
    surfaceAttrs=[px,py,(px-.5)*2,(py-.5)*2];
   }
  }
  pointerFollower.style.transform='translate3d('+mouseX.toFixed(2)+'px,'+mouseY.toFixed(2)+'px,0)';
  pointerFollower.classList.add('visible');
  if(mode!==pointerMode){
   pointerFollower.classList.toggle('link',mode==='link');
   pointerFollower.classList.toggle('view',mode==='view');
   document.body.classList.toggle('cursor-view',mode==='view');
   pointerMode=mode;
  }
  pointerFollower.classList.toggle('pressed',pointerDown);
  if(heroAttrs){
   const [px,py,nx,ny]=heroAttrs;
   heroPointerActive=true;
   const set=(name,value)=>hero.style.setProperty(name,value.toFixed(2)+'px');
   set('--mouse-copy-x',nx*-5);set('--mouse-copy-y',ny*-4);
   set('--mouse-photo-x',nx*12);set('--mouse-photo-y',ny*8);
   set('--mouse-glow-x',nx*21);set('--mouse-glow-y',ny*16);
   hero.style.setProperty('--hero-spot-x',(px*100).toFixed(1)+'%');
   hero.style.setProperty('--hero-spot-y',(py*100).toFixed(1)+'%');
  }else clearHeroPointer();
  if(surface!==litSurface){clearLitSurface();litSurface=surface}
  if(surface&&surfaceAttrs){
   const [px,py,nx,ny]=surfaceAttrs;
   surface.classList.add('pointer-lit');
   surface.style.setProperty('--light-x',(px*100).toFixed(1)+'%');
   surface.style.setProperty('--light-y',(py*100).toFixed(1)+'%');
   if(surface.matches('.project')&&window.innerWidth>800){
    surface.classList.add('pointer-tilt');
    surface.style.setProperty('--tilt-x',(-ny*2.1).toFixed(2)+'deg');
    surface.style.setProperty('--tilt-y',(nx*2.4).toFixed(2)+'deg');
   }else surface.classList.remove('pointer-tilt');
   if(surface.matches('.creator-card')){
    surface.style.setProperty('--creator-mx',(nx*10).toFixed(2)+'px');
    surface.style.setProperty('--creator-my',(ny*7).toFixed(2)+'px');
   }
  }
  if(!settled)pointerSchedule();
 }
 function receivePointer(e){
  if(e.pointerType!=='mouse'||!pointerAllowed()){hidePointer();return}
  mouseTargetX=e.clientX;mouseTargetY=e.clientY;
  if(!pointerInside){mouseX=mouseTargetX;mouseY=mouseTargetY;lastPointerTime=0}
  pointerInside=true;pointerSeen=true;pointerSchedule();
 }
 listen(document,'pointermove',receivePointer,{passive:true});
 listen(document,'pointerdown',e=>{if(e.pointerType==='mouse'&&pointerAllowed()){pointerDown=true;receivePointer(e)}else hidePointer()},{passive:true});
 listen(document,'pointerup',()=>{pointerDown=false;pointerSchedule()},{passive:true});
 listen(document,'pointercancel',hidePointer,{passive:true});
 listen(document.documentElement,'pointerleave',hidePointer,{passive:true});
 listen(document,'visibilitychange',()=>{if(document.hidden)hidePointer()});
 listen(document,'keydown',e=>{if(e.key==='Tab'||e.key==='Escape')hidePointer()});
 listen(window,'blur',hidePointer);
 
 if(typeof pointerMedia.addEventListener==='function')listen(pointerMedia,'change',hidePointer);
 if(typeof reduced.addEventListener==='function')listen(reduced,'change',hidePointer);
 listen(modal,'close',hidePointer);
 // Close the visual layer immediately for previews and intro playback.
 document.querySelectorAll('.cover').forEach(b=>listen(b,'click',hidePointer));
 listen(replay,'click',hidePointer);
 
 
 const smooth={active:false,current:0,target:0,lastApplied:0,lastTime:0,tau:110};
 const root=document.documentElement;
 function maxScroll(){return Math.max(0,root.scrollHeight-(window.innerHeight||0))}
 function stopSmoothScroll(){
  if(!smooth.active)return;
  smooth.active=false;smooth.lastTime=0;
  root.classList.remove('smooth-scroll-active');
 }
 // Preserve zoom, sideways gestures, nested scroll areas, form controls, touch & keyboard.
 function nativeWheelTarget(target){
  if(!target||typeof target.closest!=='function')return false;
  if(target.closest('dialog,textarea,input,select,[contenteditable="true"]'))return true;
  let el=target;
  while(el&&el!==document.body&&el!==root){
   if(el.scrollHeight>el.clientHeight+2){
    const overflow=getComputedStyle(el).overflowY;
    if(overflow==='auto'||overflow==='scroll'||overflow==='overlay')return true;
   }
   el=el.parentElement;
  }
  return false;
 }
 function receiveWheel(e){
  if(!pointerMedia.matches||reduced.matches||introRunning()||modal.open||document.hidden||e.defaultPrevented||!e.cancelable||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||Math.abs(e.deltaX||0)>Math.abs(e.deltaY||0)*.85||!e.deltaY||nativeWheelTarget(e.target)){
   stopSmoothScroll();return;
  }
  const limit=maxScroll();
  if(!limit)return;
  const vh=window.innerHeight||800;
  const factor=e.deltaMode===1?22:e.deltaMode===2?vh*.85:1;
  const delta=clamp(e.deltaY*factor,-vh*.9,vh*.9);
  const real=window.scrollY||0;
  if(!smooth.active){
   if((real<=0&&delta<0)||(real>=limit-1&&delta>0))return;
   smooth.active=true;smooth.current=real;smooth.target=real;smooth.lastApplied=real;smooth.lastTime=0;
   root.classList.add('smooth-scroll-active');
  }
  e.preventDefault();
  // Cap accumulated motion to about two viewports so rapid wheel gestures never run away.
  smooth.target=clamp(smooth.target+delta,Math.max(0,real-vh*2.1),Math.min(limit,real+vh*2.1));
  smooth.tau=e.deltaMode===0&&Math.abs(e.deltaY)<28?75:115;
  requestFrame();
 }
 function advanceSmoothScroll(time){
  if(!smooth.active)return false;
  if(reduced.matches||!pointerMedia.matches||introRunning()||modal.open||document.hidden){stopSmoothScroll();return false}
  const limit=maxScroll();
  smooth.target=clamp(smooth.target,0,limit);smooth.current=clamp(smooth.current,0,limit);
  const dt=smooth.lastTime?clamp(time-smooth.lastTime,1,45):16.7;
  smooth.lastTime=time;
  smooth.current+=(smooth.target-smooth.current)*(1-Math.exp(-dt/smooth.tau));
  const done=Math.abs(smooth.target-smooth.current)<.65;
  if(done)smooth.current=smooth.target;
  const next=clamp(Math.round(smooth.current),0,limit);
  const before=window.scrollY||0;
  if(Math.abs(next-before)>=.5)window.scrollTo({top:next,behavior:'auto'});
  smooth.lastApplied=window.scrollY||0;
  if(done)stopSmoothScroll();
  return smooth.lastApplied!==before;
 }
 function renderFrame(time){
  if(destroyed)return;
  frameId=0;frameRunning=true;
  try{
   const moved=advanceSmoothScroll(time);
   if(scrollDirty||moved){scrollDirty=false;updateMotion()}
   if(pointerDirty||(moved&&pointerInside)){pointerDirty=false;pointerTick(time)}
  }finally{
   frameRunning=false;
   if(scrollDirty||pointerDirty||smooth.active)requestFrame();
  }
 }
 function onNativeScroll(){
  // Scrollbar drags, programmatic navigation and other native scrolling take priority.
  if(smooth.active&&Math.abs((window.scrollY||0)-smooth.lastApplied)>2)stopSmoothScroll();
  scheduleMotion();pointerSchedule();
 }
 listen(window,'wheel',receiveWheel,{passive:false});
 listen(window,'scroll',onNativeScroll,{passive:true});
 listen(window,'resize',()=>{stopSmoothScroll();scheduleMotion();pointerSchedule()},{passive:true});
 listen(window,'load',scheduleMotion,{once:true});
 listen(window,'blur',stopSmoothScroll);
 listen(document,'pointerdown',stopSmoothScroll,{capture:true,passive:true});
 listen(document,'touchstart',stopSmoothScroll,{passive:true});
 listen(document,'keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Spacebar','Tab','Escape'].includes(e.key))stopSmoothScroll()},{capture:true});
 listen(document,'visibilitychange',()=>{if(document.hidden)stopSmoothScroll()});
 listen(document,'click',e=>{if(e.target.closest?.('a[href^="#"],.cover,#again'))stopSmoothScroll()},{capture:true});
 if('ResizeObserver' in window){const resizeObserver=new ResizeObserver(scheduleMotion);resizeObserver.observe(site);observers.push(resizeObserver)}
 if(typeof reduced.addEventListener==='function')listen(reduced,'change',()=>{stopSmoothScroll();scheduleMotion()});
 if(typeof pointerMedia.addEventListener==='function')listen(pointerMedia,'change',()=>{stopSmoothScroll();scheduleMotion()});
 setupReveal();setupMagnetic();scheduleMotion();

 return {
   refresh() {
     if (introRunning() || modal.open) { stopSmoothScroll(); hidePointer(); }
     scheduleMotion();
     pointerSchedule();
   },
   pause() { stopSmoothScroll(); hidePointer(); },
   destroy() {
     destroyed = true;
     controller.abort();
     observers.forEach(observer => observer.disconnect());
     if (frameId) cancelAnimationFrame(frameId);
     frameId = 0;
     stopSmoothScroll();
     hidePointer();
     document.querySelectorAll('.reveal,.mask-title').forEach(el => {
       el.classList.remove('ready', 'visible');
       el.style.removeProperty('--reveal-delay');
     });
     document.querySelectorAll('.magnetic-active').forEach(el => {
       el.classList.remove('magnetic-active');
       el.style.removeProperty('--magnet-x');
       el.style.removeProperty('--magnet-y');
     });
     ['--copy-y','--portrait-y','--glow-y'].forEach(name => hero.style.removeProperty(name));
     portrait.style.removeProperty('--split');
     covers.forEach(cover => cover.style.removeProperty('--image-y'));
     creatorCard.style.removeProperty('--creator-y');
     progressBar.style.removeProperty('--progress');
     bar.classList.remove('scrolled');
     navLinks.forEach(link => link.removeAttribute('aria-current'));
   },
 };
}
