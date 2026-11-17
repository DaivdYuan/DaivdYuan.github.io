import {asset} from './shared.js';
import {RESIDENT_ART} from './page-sprite-art.js';
import {farPawOcclusion} from './page-cat-depth.js';
import {climbingPose,MANTLE_BRACE_END,MANTLE_SCRAMBLE_END} from './page-cat-climb.js';

export function createPageSprites(){
 const result={},loaded=[];
 const load=file=>{const image=new Image();image.src=asset(file);loaded.push(image);return image;};
 for(const [name,art] of Object.entries(RESIDENT_ART)){
  const image=load(art.file);
  const frameOverrides=Object.fromEntries(Object.entries(art.frameOverrides||{}).map(([index,pose])=>[index,{...pose,image:load(pose.file)}]));
  result[name]={...art,image,frameOverrides,walk:art.walk?{...art.walk,image:load(art.walk.file)}:null,climb:art.climb?{...art.climb,image:load(art.climb.file)}:null};
 }
 result.ready=Promise.all(loaded.map(image=>image.decode())).then(()=>{
  if(result.cat?.climb)result.cat.climb.depth=climbingDepth(result.cat.climb);
 });
 return result;
}
function climbingDepth(art){
 const mask=document.createElement('canvas');mask.width=art.image.naturalWidth;mask.height=art.image.naturalHeight;
 const ctx=mask.getContext('2d',{willReadFrequently:true});ctx.drawImage(art.image,0,0);
 const pixels=ctx.getImageData(0,0,mask.width,mask.height),inset=1;
 const classified=farPawOcclusion(pixels.data,mask.width,mask.height,art.frames,art.farPawSeeds,art.scale,inset);
 // An opaque silhouette trims edges without multiplying the source artwork's
 // own alpha, which would fade eyes and shading on repeated intersections.
 const silhouette=document.createElement('canvas');silhouette.width=mask.width;silhouette.height=mask.height;
 const shape=ctx.createImageData(mask.width,mask.height);
 for(let i=0;i<classified.mask.length;i++)shape.data[i*4+3]=pixels.data[i*4+3]>32?255:0;
 silhouette.getContext('2d').putImageData(shape,0,0);
 for(let i=0;i<classified.mask.length;i++){pixels.data[i*4]=0;pixels.data[i*4+1]=0;pixels.data[i*4+2]=0;pixels.data[i*4+3]=classified.mask[i];}
 ctx.putImageData(pixels,0,0);
 return {mask,inset,silhouette,frame:document.createElement('canvas')};
}
function placeSprite(ctx,x,y,flip){
 // Walking and climbing share one source-to-display reduction and the same
 // device-pixel anchoring. Do not requantize only one animation to a second grid.
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const transform=ctx.getTransform(),sx=Math.abs(transform.a)||1,sy=Math.abs(transform.d)||1;
 ctx.translate(Math.round(x*sx)/sx,Math.round(y*sy)/sy);ctx.scale(flip?-1:1,1);
}
function climbingSprite(ctx,art,index,edge,bodyY,flip,rim){
 const depth=art.depth;if(!depth)return sprite(ctx,art,index,edge,bodyY,flip);
 const [l,t,r,b,ax,ay]=art.frames[index],w=r-l,h=b-t,scale=art.scale,frame=depth.frame;
 if(frame.width!==w)frame.width=w;if(frame.height!==h)frame.height=h;
 const p=frame.getContext('2d');p.clearRect(0,0,w,h);
 // Compose the source artwork, contour treatment and wall mask at source resolution,
 // then draw the complete character once. Foreground fur stays fully opaque.
 p.drawImage(art.image,l,t,w,h,0,0,w,h);
 if(art.outlineInset){
  // Gently trim only the exterior ink edge. Opaque interior fur, eyes and
  // paw creases keep their original pixels. Do this before wall occlusion
  // so its cut edges cannot shave the foreground paw or face.
  const radius=art.outlineInset/scale;
  p.save();p.globalCompositeOperation='destination-in';
  for(let i=0;i<8;i++){const angle=i*Math.PI/4;p.drawImage(depth.silhouette,l,t,w,h,Math.cos(angle)*radius,Math.sin(angle)*radius,w,h);}
  p.restore();
 }
 const from=Math.max(0,Math.ceil((rim-bodyY)/scale+ay-t));
 if(from<h){
  p.save();p.beginPath();p.rect(0,from,w,h-from);p.clip();p.globalCompositeOperation='destination-out';
  p.drawImage(depth.mask,l,t,w,h,0,0,w,h);p.restore();
 }
 ctx.save();placeSprite(ctx,edge,bodyY,flip);
 ctx.drawImage(frame,(l-ax)*scale+depth.inset,(t-ay)*scale,w*scale,h*scale);
 ctx.restore();
}
function sprite(ctx,art,index,x,y,flip,angle){
 const override=art.frameOverrides?.[index];
 const image=override?.image||art.image,scale=override?.scale??art.scale;
 if(image.complete===false||!(image.naturalWidth??image.width))return;
 const [l,t,r,b,ax,ay]=override?.frame||art.frames[index];ctx.save();
 // These large illustrated atlases are reduced to tiny residents. Averaging the
 // source pixels preserves thin outlines instead of randomly dropping them.
 placeSprite(ctx,x,y,flip);
 if(art.angles)ctx.rotate(angle??art.angles[index]);
 const clip=override?override.clip:art.clips?.[index];
 if(clip){
  // The two widest wing poses share empty atlas corners; exclude the neighbor.
  ctx.beginPath();clip.forEach(([sx,sy],i)=>ctx[i?'lineTo':'moveTo']((sx-ax)*scale,(sy-ay)*scale));ctx.closePath();ctx.clip();
 }
 ctx.drawImage(image,l,t,r-l,b-t,(l-ax)*scale,(t-ay)*scale,(r-l)*scale,(b-t)*scale);ctx.restore();
}
export function drawPageCat(ctx,art,m,left,top,time){
 if(m.mode==='walk'&&m.walkStage==='move'){
  // Half a gait is nine CSS pixels: each paw takes its turn supporting the body.
  // Distance, rather than a free-running timer, keeps the steps paced to travel.
  sprite(ctx,art.walk,Math.floor(m.walkDistance/2.25)%8,left+m.x,top+m.y,m.flip);
  return;
 }
 if(m.mode==='grip'||m.mode==='climb'||(m.mode==='mantle'&&m.clock<MANTLE_BRACE_END)){
  const pose=m.mode==='climb'?climbingPose(m.clock,m.climbStartY):m.mode==='mantle'?m.mantlePose:climbingPose(0,m.y);
  // The locomotion clock freezes this frame for breaths and the rim catch.
  const index=pose?.frame??0;
  const edge=Math.round(left+m.x+(m.flip?-m.wallOffset:m.wallOffset)),rim=Math.round(top+m.surfaces[m.surface].y);
  const bodyY=top+(m.mode==='climb'?pose.y:m.y),depthInset=art.climb.depth?.inset??0;
  // Allow the atlas's illustrated grip depth: cropping at an older model's
  // reach cuts the new cheek and rounded foreground mitten tips flat.
  const wrap=art.climb.wallWrap??3;
  ctx.save();ctx.beginPath();
  ctx.rect(m.flip?edge-wrap-depthInset:-10000,-10000,10000+(m.flip?wrap+depthInset:edge+wrap+depthInset),20000);
  ctx.rect(-10000,-10000,20000,10000+rim);ctx.clip();
  climbingSprite(ctx,art.climb,index,edge,bodyY,m.flip,rim);
  ctx.restore();
  return;
 }
 let index=0;
 if(m.mode==='walk')index=3;
 else if(m.mode==='crouch')index=3;
 else if(m.mode==='land')index=m.clock<.16?3:0;
 else if(m.mode==='jump')index=m.vy<80?6:7;
 else if(m.mode==='mantle')index=m.clock<.60?6:m.clock<MANTLE_SCRAMBLE_END?7:3;
 else index=time%6.7<.12?1:m.attentive?2:0;
 sprite(ctx,art,index,left+m.x,top+m.y,m.flip);
}
export function drawPageBird(ctx,art,b,time){
 const flying=b.mode==='enter'||b.mode==='exit';let index=0;
 if(flying){
  const beat=(b.clock*(b.wingRate??1)+b.phase)%.96;
  index=beat>.64?5:[4,5,6,5][Math.floor(beat*(b.mode==='exit'&&b.clock<.4?16:12))%4];
  if(b.mode==='enter'&&b.clock/b.duration>.83)index=7;
 }else if(b.mode==='alert')index=b.clock<b.launchAfter*.55?2:3;
 else if(b.mode==='settle')index=b.clock<.06?7:b.clock<.18?3:0;
 else index=(b.blink===undefined?(time+b.phase)%5.3<.1:b.blink>0)?1:b.attentive?2:0;
 sprite(ctx,art,index,b.x,b.y,b.flip);
}
