import {climbingPose,MANTLE_BRACE_END,MANTLE_SCRAMBLE_END,MANTLE_END,MANTLE_RIM_OFFSET} from './page-cat-climb.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const visible=(p,v)=>p&&p.y>42&&p.y<v.height-48&&p.x>0&&p.x<v.width;
const grounded=b=>['perch','alert','settle'].includes(b.mode);
export function bezier(a,b,c,d,t){const q=1-t;return {x:q*q*q*a.x+3*q*q*t*b.x+3*q*t*t*c.x+t*t*t*d.x,y:q*q*q*a.y+3*q*q*t*b.y+3*q*t*t*c.y+t*t*t*d.y};}

export const MAX_PAGE_BIRDS=6;
export class PageFlock {
 constructor(random=Math.random,count=MAX_PAGE_BIRDS){
  this.random=random;
  this.birds=Array.from({length:clamp(Math.floor(count),0,MAX_PAGE_BIRDS)},(_,i)=>({
   id:i,x:-110,y:-110,mode:'away',perch:null,clock:0,
   wait:i===0?.4+random()*1.4:2+random()*22,flip:random()<.5,phase:random()*6,
   wingRate:.82+random()*.36,flightSpeed:.85+random()*.3,
   fearRadius:29+random()*12,reaction:.10+random()*.16,
   scrollTolerance:.8+random()*1.5,scrollDistance:100+random()*100,
   patience:.7+random()*.8,lookWait:1+random()*5,lookPose:0,
   blinkWait:1+random()*5,blink:0
  }));
 }
 target(b,anchors){return b.perch===null?null:anchors[b.perch];}
 choosePerch(b,anchors,v,pointer){
  const available=anchors.map((p,i)=>({p,i})).filter(({p})=>p&&(!v||visible(p,v))&&
   (!pointer||Math.hypot(pointer.x-p.x,pointer.y-(p.y-12))>100)&&
   !this.birds.some(other=>{
    if(other===b||other.mode==='away'||other.mode==='exit')return false;
    const seat=this.target(other,anchors);
    return seat&&Math.hypot(seat.x-p.x,seat.y-p.y)<88;
   }));
  return available.length?available[Math.floor(this.random()*available.length)].i:null;
 }
 followPerches(anchors){for(const b of this.birds){const p=this.target(b,anchors);if(grounded(b)&&p)Object.assign(b,p);}}
 settleQuietly(anchors){
  for(const b of this.birds.slice(0,2)){
   b.perch=this.choosePerch(b,anchors,null,null);const p=this.target(b,anchors);
   if(p){Object.assign(b,p);b.mode='perch';b.wait=12+this.random()*24;}
  }
 }
 call(){
  const absent=this.birds.filter(b=>b.mode==='away');if(!absent.length)return false;
  const b=absent[Math.floor(this.random()*absent.length)];b.wait=Math.min(b.wait,.35+this.random());return true;
 }
 route(b,mode,from,to){
  const incoming=mode==='enter',start={x:from.x,y:from.y},end={x:to.x,y:to.y},dir=Math.sign(end.x-start.x)||1;
  b.mode=mode;b.clock=0;b.from=start;b.to=end;b.x=start.x;b.y=start.y;b.flip=dir<0;
  if(!incoming)b.perch=null;
  b.duration=clamp(Math.hypot(end.x-start.x,end.y-start.y)/((incoming?340:420)*b.flightSpeed),incoming?1.45:1.05,3.8);
  const lift=incoming?8+this.random()*18:75+this.random()*45;
  b.c1={x:start.x+dir*(incoming?Math.abs(end.x-start.x)*.38:90),y:start.y-lift};
  b.c2={x:end.x-dir*(incoming?72:120),y:incoming?end.y-36:end.y+25};
 }
 depart(b,anchors,v,pointer){
  if(['away','exit','alert'].includes(b.mode))return false;
  const p=this.target(b,anchors);if(grounded(b)&&p)Object.assign(b,p);
  let side=b.x<v.width/2?-1:1;
  if(pointer&&Math.abs(b.x-pointer.x)>8)side=Math.sign(b.x-pointer.x);
  const destination={x:side<0?-110:v.width+110,y:clamp(b.y-65-this.random()*110,40,v.height-60)};
  b.wait=9+this.random()*36;b.attentive=false;
  if(grounded(b)){b.mode='alert';b.clock=0;b.launchAfter=b.reaction;b.destination=destination;b.flip=side<0;}
  else this.route(b,'exit',b,destination);
  return true;
 }
 scatter(anchors,v,pointer){let count=0;for(const b of this.birds)if(this.depart(b,anchors,v,pointer))count++;return count;}
 rustle(speed,distance,anchors,v){
  let count=0;
  for(const b of this.birds){
   if(!visible(b,v))continue;
   if(speed>b.scrollTolerance||distance>b.scrollDistance)if(this.depart(b,anchors,v))count++;
  }
  return count;
 }
 startle(pointer,anchors,v){
  let count=0;
  for(const b of this.birds){
   if(['away','exit','alert'].includes(b.mode))continue;
   const p=grounded(b)?this.target(b,anchors):b;
   // Each visitor reacts only to its own personal space; there is no cascade.
   if(p&&Math.hypot(pointer.x-p.x,pointer.y-(p.y-12))<b.fearRadius){
    if(this.depart(b,anchors,v,pointer))count++;
   }
  }
  return count;
 }
 update(dt,anchors,v,pointer){
  for(const b of this.birds){
   b.clock+=dt;const target=this.target(b,anchors);
   if(grounded(b)){
    if(target)Object.assign(b,target);
    if(b.mode==='alert'){
     if(b.clock>=b.launchAfter)this.route(b,'exit',b,b.destination);
    }else if(!target||!visible(target,v)){this.depart(b,anchors,v);}
    else if(b.mode==='settle'){
     if(b.clock>=.22){b.mode='perch';b.clock=0;}
    }else{
     b.wait-=dt;b.lookWait-=dt;b.lookPose=Math.max(0,b.lookPose-dt);
     b.blinkWait-=dt;b.blink=Math.max(0,b.blink-dt);
     if(b.blinkWait<=0){b.blink=.11;b.blinkWait=2+this.random()*6;}
     const watching=pointer&&Math.hypot(pointer.x-b.x,pointer.y-(b.y-12))<110;
     if(watching)b.flip=pointer.x<b.x;
     else if(b.lookWait<=0){b.flip=this.random()<.5;b.lookPose=.4+this.random()*.9;b.lookWait=2+this.random()*6;}
     b.attentive=!!watching||b.lookPose>0;
     if(b.wait<=0)this.depart(b,anchors,v);
    }
   }else if(b.mode==='away'){
    b.wait-=dt;
    if(b.wait<=0){
     b.perch=this.choosePerch(b,anchors,v,pointer);const seat=this.target(b,anchors);
     if(!seat){b.wait=.8+this.random()*2.2;continue;}
     const side=this.random()<.5?-1:1;
     this.route(b,'enter',{x:side<0?-110:v.width+110,y:clamp(seat.y-40-this.random()*100,35,v.height-80)},seat);
    }
   }else{
    if(b.mode==='enter'&&(!visible(target,v)||Math.hypot(target.x-b.to.x,target.y-b.to.y)>90)){this.depart(b,anchors,v);continue;}
    if(b.mode==='enter'&&target){b.to.x=lerp(b.to.x,target.x,Math.min(1,dt*10));b.to.y=lerp(b.to.y,target.y,Math.min(1,dt*10));b.c2.y=b.to.y-36;}
    const t=clamp(b.clock/b.duration,0,1);
    const progress=b.mode==='enter'?1-(1-t)**2:t*t;
    Object.assign(b,bezier(b.from,b.c1,b.c2,b.to,progress));
    if(t===1){
     if(b.mode==='exit'){
      if(b.x>-70&&b.x<v.width+70){b.to.x=b.flip?-110:v.width+110;this.route(b,'exit',b,b.to);}
      else {b.mode='away';b.clock=0;}
     }else if(target&&Math.hypot(b.x-target.x,b.y-target.y)<3){
      Object.assign(b,target);b.mode='settle';b.clock=0;b.wait=(9+this.random()*25)*b.patience;
     }else this.depart(b,anchors,v);
    }
   }
  }
  if(pointer)this.startle(pointer,anchors,v);
 }
}

function jumpPath(from,to){
 const rise=Math.max(38,from.y-to.y+32,38+Math.abs(to.x-from.x)*.055),gravity=1050;
 const up=Math.sqrt(2*gravity*rise),duration=(up+Math.sqrt(up*up+2*gravity*(to.y-from.y)))/gravity;
 return {up,gravity,duration};
}
function clearJump(from,to,surfaces){
 const {up,gravity,duration}=jumpPath(from,to);
 // Reject routes through a picture. A wall grip stays outside its edge.
 for(let step=1;step<60;step++){
  const t=step/60,seconds=t*duration,x=lerp(from.x,to.x,to.wall?1-(1-t)**3:t),y=from.y-up*seconds+.5*gravity*seconds*seconds-10;
  if(surfaces.some(s=>s.climb&&x>s.x-7&&x<s.x+s.w+7&&y>s.y&&y<s.y+s.h))return false;
 }
 return true;
}
export class PageClimber {
 constructor(random=Math.random){this.random=random;this.mode='idle';this.wait=4.8;this.clock=0;this.x=0;this.y=0;this.flip=false;this.surfaces=[];this.visits=0;this.wallOffset=12;}
 setSurfaces(surfaces){
  const previous=this.surfaces[this.surface];this.surfaces=surfaces;if(!surfaces.length)return;
  if(this.surface===undefined)this.surface=surfaces.findIndex(s=>s.climb);
  this.surface=clamp(this.surface,0,surfaces.length-1);
  const next=surfaces[this.surface];
  if(previous&&(previous.x!==next.x||previous.y!==next.y||previous.w!==next.w)){
   this.x=next.x+clamp((this.x-previous.x)/previous.w,.1,.9)*next.w;this.rest();
  }
  if(this.mode==='idle'||this.mode==='walk'){const s=surfaces[this.surface];this.x=clamp(this.x||s.x+s.w*.28,s.x+20,s.x+s.w-24);this.y=s.y;}
 }
 beginJump(){
  this.from={x:this.x,y:this.y};this.to={x:this.target.x,y:this.target.y};
  Object.assign(this,jumpPath(this.from,this.to));this.vy=-this.up;this.mode='crouch';this.clock=0;this.flip=this.to.x<this.x;this.afterWalk=null;
 }
 plan(){
  const current=this.surfaces[this.surface];if(!current)return;
  const candidates=this.surfaces.flatMap((s,index)=>{
   if(index===this.surface)return [];
   const wall=s.climb,side=this.x<s.x+s.w/2?'left':'right',edge=side==='left'?s.x:s.x+s.w;
   const x=wall?edge+(side==='left'?-this.wallOffset:this.wallOffset):clamp(this.x,s.x+26,s.x+s.w-26);
   const y=wall?s.y+Math.min(s.h-22,100):s.y,distance=Math.hypot(x-this.x,y-this.y);
   if(distance>=440||y<this.y-260)return [];
   const launch={x:this.x,y:this.y};
   if(current.climb&&y>current.y+30)launch.x=x<current.x+current.w/2?current.x+18:current.x+current.w-18;
   return clearJump(launch,{x,y,wall},this.surfaces)?[{index,wall,side,x,y,distance,launchX:launch.x}]:[];
  });
  if(!candidates.length||this.visits%3===1){
   this.walkTo(clamp(current.x+current.w*(this.random()>.5?.8:.2),current.x+22,current.x+current.w-25));this.visits++;return;
  }
  candidates.sort((a,b)=>(a.distance-(a.wall?100:0))-(b.distance-(b.wall?100:0)));
  this.target=(this.visits%4===2&&candidates.find(c=>c.wall))||candidates[Math.floor(this.random()*Math.min(3,candidates.length))];this.visits++;
  if(current.climb&&this.target.y>current.y+30){
   // Walk to an edge before dropping past a picture instead of falling through it.
   const edge=this.target.launchX;
   if(Math.abs(edge-this.x)>1){this.walkTo(edge,'jump');return;}
  }
  this.beginJump();
 }
 walkTo(x,after=null){
  this.mode='walk';this.clock=0;this.from={x:this.x,y:this.y};this.to={x,y:this.y};
  this.duration=Math.max(.48,Math.abs(x-this.x)/38+.24);this.walkDistance=0;this.walkStage='lower';
  this.flip=x<this.x;this.afterWalk=after;
 }
 update(dt,pointer){
  if(!this.surfaces.length)return;this.clock+=dt;
  this.attentive=this.mode==='idle'&&pointer&&Math.hypot(pointer.x-this.x,pointer.y-(this.y-20))<120;
  if(this.mode==='idle'){if(this.attentive)this.flip=pointer.x<this.x;this.wait-=dt;if(this.wait<=0)this.plan();}
  else if(this.mode==='walk'){
   // Lower into a stroll, cruise at a steady pace, then plant the feet before sitting.
   const t=clamp(this.clock-.16,0,this.duration),ramp=.24;
   const travel=t<ramp?t*t/(2*ramp):t>this.duration-ramp?this.duration-ramp-(this.duration-t)**2/(2*ramp):t-ramp/2;
   this.x=lerp(this.from.x,this.to.x,travel/(this.duration-ramp));
   this.walkDistance=Math.abs(this.x-this.from.x);
   this.walkStage=this.clock<.16?'lower':t>=this.duration?'settle':'move';
   if(this.clock>=this.duration+.30){if(this.afterWalk==='jump')this.beginJump();else this.rest();}
  }else if(this.mode==='crouch'){if(this.clock>=.26){this.mode='jump';this.clock=0;}}
  else if(this.mode==='jump'){
   const t=clamp(this.clock/this.duration,0,1),seconds=t*this.duration;
   this.x=lerp(this.from.x,this.to.x,this.target.wall?1-(1-t)**3:t);this.y=this.from.y-this.up*seconds+.5*this.gravity*seconds*seconds;
   this.vy=-this.up+this.gravity*seconds;
   if(t===1){this.x=this.to.x;this.y=this.to.y;this.surface=this.target.index;this.clock=0;this.mode=this.target.wall?'grip':'land';if(this.target.wall)this.flip=this.target.side==='right';}
  }else if(this.mode==='grip'){
   // Stay outside the image: paws meet its vertical edge, seen from the side.
   if(this.clock>=.32){this.mode='climb';this.clock=0;this.climbStartY=this.y;this.climbPhase=0;}
  }
  else if(this.mode==='climb'){
   // Four independent paws advance in a staggered gecko-like stepping order.
   const s=this.surfaces[this.surface],pose=climbingPose(this.clock,this.climbStartY);
   this.climbPhase=pose.phase;this.y=pose.y;
   if(pose.planted&&pose.pawY<=s.y){
    // Preserve the last climbing pose; let each paw settle onto the rim
    // without shifting the torso or the other planted feet down the wall.
    this.mantlePose=pose;
    this.mode='mantle';this.clock=0;
    this.from={x:this.x,y:this.y};this.to={x:this.target.side==='left'?s.x+24:s.x+s.w-24,y:s.y};
   }
  }else if(this.mode==='mantle'){
   const t=this.clock;
   // Catch the rim from the side, then clear it before moving onto the picture.
   if(t<.24){this.x=this.from.x;this.y=lerp(this.from.y,this.to.y+MANTLE_RIM_OFFSET,smooth(t/.24));}
   else if(t<MANTLE_BRACE_END){this.x=this.from.x;this.y=this.to.y+MANTLE_RIM_OFFSET;}
   else if(t<MANTLE_SCRAMBLE_END){
    const hop=(t-MANTLE_BRACE_END)/(MANTLE_SCRAMBLE_END-MANTLE_BRACE_END);
    this.x=lerp(this.from.x,this.to.x,smooth(hop));
    this.y=lerp(this.to.y+MANTLE_RIM_OFFSET,this.to.y,hop)-Math.sin(hop*Math.PI)*21;
   }else{
    this.x=this.to.x;this.y=this.to.y;
   }
   if(t>=MANTLE_END){this.mode='land';this.clock=.12;}
  }else if(this.mode==='land'&&this.clock>.24)this.rest();
 }
 rest(){this.mode='idle';this.clock=0;this.wait=2.6+this.random()*3.3;this.y=this.surfaces[this.surface].y;}
}
