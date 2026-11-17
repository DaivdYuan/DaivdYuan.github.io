// Side-view quadruped: near fore, far hind, far fore, near hind.
// Reference: Han et al., Current Zoology, doi:10.1093/cz/zoag039, Fig. 3d.
export const CLIMB_SCALE=.038;
export const CLIMB_PERIOD=1.16;
// A complete eight-pose cycle now takes about half a second, like walking.
// Retiming the shared gait preserves the step order, grips and short rests.
export const CLIMB_RATE=2.4;
export const CLIMB_STRIDE=5;
const SWING=.18;
const ACTIVE=3*CLIMB_PERIOD,BURST=ACTIVE+.22;
export const MANTLE_BRACE_END=.42;
export const MANTLE_SCRAMBLE_END=.90;
export const MANTLE_END=1.04;
export const MANTLE_RIM_OFFSET=6;
const smooth=t=>t*t*(3-2*t),clamp=t=>Math.max(0,Math.min(1,t));
// Hold the selected face in place and tuck the chest/hips toward the wall.
// The same bind-pose offset drives the artwork and its limb attachments.
export const CLIMB_BODY_TUCK={top:-14,bottom:-9,x:3};
export const climbingBodyOffset=y=>CLIMB_BODY_TUCK.x*smooth(clamp((y-CLIMB_BODY_TUCK.top)/(CLIMB_BODY_TUCK.bottom-CLIMB_BODY_TUCK.top)));
export const CLIMB_LIMBS=[
 {id:'near-fore',kind:'fore',near:true,offset:.04,rootX:-6.3,rootY:-8.8,reach:-9.2,upper:2.8,lower:3.1},
 {id:'far-hind',kind:'hind',near:false,offset:.33,rootX:-6.7,rootY:-1.9,reach:-1.5,upper:3,lower:3.3},
 {id:'far-fore',kind:'fore',near:false,offset:.62,rootX:-6.7,rootY:-9.1,reach:-9.2,upper:3,lower:3.3},
 {id:'near-hind',kind:'hind',near:true,offset:.91,rootX:-6.2,rootY:-1.5,reach:-1.5,upper:2.8,lower:3.1}
];
export function climbJoint(root,toe,upper,lower){
 const dx=toe.x-root.x,dy=toe.y-root.y,d=Math.max(.001,Math.hypot(dx,dy));
 const reach=Math.min(d,upper+lower-.001);
 const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
 const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
 return {x:root.x+dx/d*along-dy/d*bend,y:root.y+dy/d*along+dx/d*bend};
}
function articulate(limb,bodyY){
 const root={x:limb.rootX+climbingBodyOffset(limb.rootY),y:bodyY+limb.rootY};
 return {...limb,root,joint:climbJoint(root,limb.toe,limb.upper,limb.lower)};
}
function travelAt(active){
 const half=CLIMB_PERIOD/2,q=(active-.04)/half,cycle=Math.floor(q),u=q-cycle;
 // A small drift while reaching, then a soft pull after the forepaw grips.
 // The body translates as one shape; it never stretches to manufacture a step.
 return (cycle+.12*u+.88*smooth(clamp((u-SWING/half)/.5)))*CLIMB_STRIDE/2;
}
const travelOrigin=travelAt(0);
const climbTravel=active=>travelAt(active)-travelOrigin;
export function climbingPose(clock,startY){
 clock*=CLIMB_RATE;
 const burst=Math.floor(clock/BURST),local=clock-burst*BURST;
 const active=burst*ACTIVE+Math.min(local,ACTIVE),resting=local>=ACTIVE;
 const phase=active%CLIMB_PERIOD,cycle=Math.floor(active/CLIMB_PERIOD);
 const y=startY-climbTravel(active);
 const limbs=CLIMB_LIMBS.map(limb=>{
  const step=Math.floor((active-limb.offset)/CLIMB_PERIOD);
  const elapsed=active-limb.offset-step*CLIMB_PERIOD;
  const u=clamp(elapsed/SWING),moving=!resting&&elapsed>1e-8&&elapsed<SWING;
  const landing=startY-climbTravel(limb.offset+step*CLIMB_PERIOD+SWING)+limb.reach;
  // The end of each reach is a world coordinate, held until this leg's next turn.
  const clearance=(limb.kind==='fore'?1.3:1.1)*Math.sin(Math.PI*u)*(1+.25*Math.cos(Math.PI*u));
  const reachEase=u*u*u*(10-15*u+6*u*u);
  const toe={x:moving?-clearance:0,y:landing+(elapsed<SWING?CLIMB_STRIDE*(1-reachEase):0)};
  return articulate({...limb,toe,planted:!moving,step},y);
 });
 const fore=limbs.filter(l=>l.kind==='fore'&&l.planted);
 const pawY=Math.min(...fore.map(l=>l.toe.y));
 const settle=smooth(clamp(local/.1))*(resting?1-smooth(clamp((local-ACTIVE)/.18)):1);
 const tailDrag=.65*clamp((climbTravel(active)-climbTravel(active-.12))/.9)*settle;
 const frame=Math.min(7,Math.floor(phase/CLIMB_PERIOD*8));
 return {y,limbs,pawY,planted:limbs.every(l=>l.planted),resting,cycle,phase,frame,tailDrag,
  stage:limbs.find(l=>!l.planted)?.id??'hold'};
}
export function bracedClimbingPose(base,bodyY,clock,rim){
 const rise=Math.max(0,base.y-bodyY);
 const limbs=base.limbs.map(limb=>{
  let toe={...limb.toe};
  if(limb.kind==='fore'){
   const q=smooth(clamp(clock/.18));toe={x:0,y:toe.y+(rim-toe.y)*q};
  }else{
   const q=smooth(clamp((clock-(limb.near?.13:.06))/.18));
   toe={x:-Math.sin(q*Math.PI),y:toe.y-rise*q};
  }
  return articulate({...limb,toe},bodyY);
 });
 return {...base,y:bodyY,limbs,tailDrag:(base.tailDrag??0)*(1-smooth(clamp(clock/.25)))};
}
