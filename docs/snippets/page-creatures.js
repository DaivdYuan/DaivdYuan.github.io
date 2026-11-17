import {Snippet,reduceMotion} from './shared.js';
import {PageFlock,PageClimber} from './page-life.js';
import {BIRD_PALETTES} from './page-sprite-art.js';
import {createPageSprites,drawPageCat,drawPageBird} from './page-sprites.js';

const screenScale=()=>Math.max(1,window.devicePixelRatio||1);
function sizeCanvas(canvas,width,height,ratio){
 const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 // Simulation coordinates remain CSS pixels; the backing store uses screen pixels.
 canvas.getContext('2d').setTransform(w/width,0,0,h/height,0,0);
}

class PageCreatures extends Snippet {
 connectedCallback(){
  if(this.started)return;this.started=true;
  this.setAttribute('aria-hidden','true');
  this.shadowRoot.innerHTML='<style>:host{position:absolute;inset:0;pointer-events:none}</style>';
  // Flight lives in the viewport, outside the habitat’s clipping boundary.
  this.canvas=document.createElement('canvas');this.canvas.setAttribute('aria-hidden','true');this.canvas.className='page-creature-layer';
  this.canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated;z-index:40';
  document.body.append(this.canvas);this.cleanups.push(()=>this.canvas.remove());
  this.ctx=this.canvas.getContext('2d');this.host=this.parentElement;this.paused=reduceMotion();
  this.flock=new PageFlock(Math.random,this.hasAttribute('bird-count')?Number(this.getAttribute('bird-count')):undefined);
  // Small independent layers keep color styling stable across every pose.
  // CSS filters work across browsers without altering the source artwork.
  this.birdLayers=this.flock.birds.map(b=>{
   const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
   canvas.setAttribute('aria-hidden','true');canvas.className='page-creature-layer';canvas.dataset.birdPalette=BIRD_PALETTES[b.id%BIRD_PALETTES.length].name;
   canvas.style.cssText='position:fixed;left:0;top:0;width:64px;height:64px;pointer-events:none;image-rendering:auto;z-index:40';
   canvas.style.filter=BIRD_PALETTES[b.id%BIRD_PALETTES.length].filter;canvas.hidden=true;
   document.body.append(canvas);this.cleanups.push(()=>canvas.remove());
   return {canvas,ctx:canvas.getContext('2d')};
  });
  this.climber=new PageClimber();this.surfaces=[];this.pointer=null;
  this.images=createPageSprites();
  this.measure();
  this.artReady=false;
  this.images.ready.then(()=>{
   if(!this.isConnected)return;this.artReady=true;
   if(this.paused)this.flock.settleQuietly(this.anchors);
  }).catch(()=>this.report('Our little visitors couldn’t arrive. Reload to try again.',true));
  const resize=new ResizeObserver(()=>this.measure());resize.observe(this.host);for(const el of this.host.querySelectorAll('[data-perch]'))resize.observe(el);this.cleanups.push(()=>resize.disconnect());
  document.fonts?.ready.then(()=>{if(this.isConnected)this.measure();});
  this.on(this.host,'toggle',()=>this.measure(),{capture:true});
  this.on(window,'resize',()=>this.measure(),{passive:true});
  let previousScroll=scrollY,previousTime=performance.now();
  this.on(window,'scroll',()=>{
   const now=performance.now(),distance=Math.abs(scrollY-previousScroll),dt=Math.max(16,now-previousTime);
   this.updateBounds();
   if(!this.paused&&this.flock.rustle(distance/dt,distance,this.anchors,this.viewport))this.report('A rustle of wings.');
   previousScroll=scrollY;previousTime=now;
  },{passive:true});
  const near=e=>{this.pointer={x:e.clientX,y:e.clientY};if(this.paused)return;
   this.updateBounds();const startled=this.flock.startle(this.pointer,this.anchors,this.viewport);
   if(startled)this.report(startled===1?'That one startled. It’ll circle back.':'A little too close for these visitors.');
  };
  this.on(window,'pointermove',near,{passive:true});this.on(window,'pointerdown',near,{passive:true});
  this.on(document,'pointerleave',()=>this.pointer=null);
  this.on(document,'visibilitychange',()=>this.lastTime=0);
  this.animate();
 }
 measure(){
  const r=this.host.getBoundingClientRect();
  this.surfaces=[...this.host.querySelectorAll('[data-perch]')].map((el,index)=>{
   const b=el.getBoundingClientRect(),climb=el.hasAttribute('data-climb');
   let ink=b;
   if(!climb){const range=document.createRange();range.selectNodeContents(el);ink=[...range.getClientRects()].find(line=>line.width>40)||b;}
   // A circular portrait has a small seat at its crown, never rectangular walls.
   if(el.hasAttribute('data-perch-center'))return {x:b.left-r.left+(b.width-64)/2,y:b.top-r.top+2,w:64,h:b.height,climb:false,index};
   const y=!climb&&this.hasAttribute('ink-aligned')?ink.top-r.top+Math.round(parseFloat(getComputedStyle(el).fontSize)*.16):b.top-r.top+(climb?0:7);
   return {x:ink.left-r.left,y,w:ink.width,h:b.height,climb,index,start:el.hasAttribute('data-resident-start')};
  }).filter(s=>s.w>(this.hasAttribute('ink-aligned')?48:60)&&s.y>20);
  if(this.climber.surface===undefined){const start=this.surfaces.findIndex(s=>s.start);if(start>=0)this.climber.surface=start;}
  this.climber.setSurfaces(this.surfaces);
  // Preserve the artwork's detail on Retina screens and at fractional browser zoom.
  this.pixelRatio=screenScale();
  sizeCanvas(this.canvas,document.documentElement.clientWidth,innerHeight,this.pixelRatio);
  for(const layer of this.birdLayers)sizeCanvas(layer.canvas,64,64,this.pixelRatio);
  this.updateBounds();
 }
 updateBounds(){
  this.bounds=this.host.getBoundingClientRect();this.viewport={width:document.documentElement.clientWidth,height:innerHeight};
  this.visible=this.bounds.bottom>0&&this.bounds.top<innerHeight;
  // Many possible seats, reserved independently on arrival rather than by bird ID.
  this.anchors=this.surfaces.flatMap(s=>[.22,.5,.78].map(ratio=>({
   x:this.bounds.left+s.x+Math.max(20,Math.min(s.w-20,s.w*ratio)),y:this.bounds.top+s.y
  })));
 }
 report(message,force=false){const now=performance.now();if(force||now-(this.lastReport||0)>900){this.emit('creature-status',{message});this.lastReport=now;}}
 summon(announce=true){const invited=this.flock.call();if(announce)this.report(invited?'A soft whistle. Someone may stop by.':'The nearby visitors are already exploring.',true);}
 setPaused(paused){this.paused=paused;this.report(paused?'A quiet moment.':'The little wanderers are on the move.',true);}
 animate(){
  let raf;this.lastTime=0;this.clock=0;
  const draw=time=>{
   raf=requestAnimationFrame(draw);if(document.hidden){this.lastTime=0;return;}
   if(this.lastTime&&time-this.lastTime<30)return;
   const dt=this.lastTime?Math.min(.06,(time-this.lastTime)/1000):0;this.lastTime=time;
   if(this.pixelRatio!==screenScale())this.measure();
   this.updateBounds();const ctx=this.ctx;ctx.clearRect(0,0,this.viewport.width,this.viewport.height);
   if(!this.paused&&this.artReady){this.clock+=dt;this.flock.update(dt,this.anchors,this.viewport,this.pointer);if(this.visible)this.climber.update(dt,this.pointer?{x:this.pointer.x-this.bounds.left,y:this.pointer.y-this.bounds.top}:null);}
   else this.flock.followPerches(this.anchors);
   if(this.visible&&this.surfaces.length){
    const m=this.climber;
    ctx.save();ctx.beginPath();ctx.rect(this.bounds.left,this.bounds.top,this.bounds.width,this.bounds.height);ctx.clip();
    drawPageCat(ctx,this.images.cat,m,this.bounds.left,this.bounds.top,this.clock);ctx.restore();
   }
   for(const bird of this.flock.birds){
    const layer=this.birdLayers[bird.id];layer.canvas.hidden=bird.mode==='away';
    if(layer.canvas.hidden)continue;
    layer.canvas.style.transform=`translate(${Math.round((bird.x-32)*this.pixelRatio)/this.pixelRatio}px,${Math.round((bird.y-48)*this.pixelRatio)/this.pixelRatio}px)`;
    layer.ctx.clearRect(0,0,64,64);
    drawPageBird(layer.ctx,this.images.bird,{...bird,x:32,y:48},this.clock);
   }
  };
  raf=requestAnimationFrame(draw);this.cleanups.push(()=>cancelAnimationFrame(raf));
 }
}
customElements.define('page-creatures',PageCreatures);
