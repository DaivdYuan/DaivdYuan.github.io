// The pilot tries its best. Crowded tracks are allowed to beat it.
export const runnerConstants={speed:250,gravity:2160,jumpSpeed:600,triggerDistance:40,bodyWidth:44,bodyHeight:47,respawnDelay:2.2,tallBaseInset:3};
export const createRunner=()=>({x:-60,h:0,v:0,laps:0,mode:'run',duck:false,crashes:0,attempt:1,crashTime:0});
export function restartRunner(actor){Object.assign(actor,{x:-60,h:0,v:0,mode:'run',duck:false,crashTime:0,attempt:(actor.attempt||1)+1});}

// Hit-box dimensions follow Chromium's BSD-licensed dinosaur game sprites.
const runningBoxes=[[22,0,17,16],[1,18,30,9],[10,35,14,8],[1,24,29,5],[5,30,21,4],[9,34,15,4]];
const duckingBoxes=[[1,18,55,25]];
const obstacleBoxes={short:[[0,7,5,27],[4,0,6,34],[10,4,7,14]],tall:[[0,12,7,38],[8,0,7,49],[13,10,10,38]],flyer:[[15,15,16,5],[18,21,24,6],[2,14,4,3],[6,10,4,7],[10,8,6,9]]};
const overlaps=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
export function collisionAt(actor,obstacles){
 const body=actor.duck?duckingBoxes:runningBoxes;
 for(const obstacle of obstacles){
  if(obstacle.x>actor.x+59||obstacle.x+obstacle.width<actor.x)continue;
  const top=obstacle.kind==='flyer'?-65:-obstacle.height+(obstacle.kind==='tall'?runnerConstants.tallBaseInset:0);
  for(const a of body)for(const b of obstacleBoxes[obstacle.kind]||obstacleBoxes.short){
   if(overlaps([actor.x+a[0],-47-actor.h+a[1],a[2],a[3]],[obstacle.x+b[0],top+b[1],b[2],b[3]]))return obstacle;
  }
 }
 return null;
}
function crash(actor){actor.mode='crashed';actor.crashTime=0;actor.v=0;actor.crashes=(actor.crashes||0)+1;return 'crash';}
export function stepRunner(actor,obstacles,dt,width){
 const C=runnerConstants;dt=Math.max(0,Math.min(dt,.04));
 if(actor.mode==='crashed'){
  actor.crashTime+=dt;
  if(actor.crashTime>=C.respawnDelay){restartRunner(actor);return 'restart';}
  return null;
 }
 // A newly planted obstacle can hit the dinosaur immediately, even mid-jump.
 if(collisionAt(actor,obstacles))return crash(actor);
 const slices=Math.max(1,Math.ceil(dt*120)),slice=dt/slices;
 for(let i=0;i<slices;i++){
  actor.x+=C.speed*slice;
  let next=null;
  for(const o of obstacles)if(o.kind!=='flyer'&&o.x+o.width>actor.x+10&&(!next||o.x<next.x))next=o;
  if(actor.h===0&&next&&next.x-(actor.x+C.bodyWidth)<=C.triggerDistance&&next.x>actor.x+15)actor.v=C.jumpSpeed;
  if(actor.h>0||actor.v>0){actor.h+=actor.v*slice-.5*C.gravity*slice*slice;actor.v-=C.gravity*slice;if(actor.h<0){actor.h=0;actor.v=0;}}
  actor.duck=actor.h===0&&obstacles.some(o=>o.kind==='flyer'&&o.x-actor.x<70&&o.x+o.width>actor.x-6);
  actor.mode=actor.h>0?'jump':actor.duck?'duck':'run';
  if(collisionAt(actor,obstacles))return crash(actor);
 }
 if(actor.x>width+50){actor.x=-60;actor.h=0;actor.v=0;actor.laps++;actor.mode='run';return 'lap';}
 return null;
}
