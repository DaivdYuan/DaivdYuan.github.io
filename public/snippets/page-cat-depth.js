// Classify only exposed grey far-paw tips. White fur and shared near-paw contours
// win ties, so occlusion cannot eat into the approved foreground silhouette.
export function farPawOcclusion(rgba,width,height,frames,seeds,scale,inset=1){
 const mask=new Uint8Array(width*height),paws=[];
 const grey=i=>rgba[i*4+3]>200&&rgba[i*4]>110&&rgba[i*4]<225&&rgba[i*4+2]>rgba[i*4]+2&&Math.abs(rgba[i*4]-rgba[i*4+1])<18;
 const white=i=>rgba[i*4+3]>200&&Math.min(rgba[i*4],rgba[i*4+1],rgba[i*4+2])>=235;
 // Include the full illustrated outline and its antialiased outer fringe.
 // Nearest white fur still owns the shared foreground-paw boundary.
 const radius=14,distanceLimit=radius*radius+1,offsets=[];
 for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++)if(x*x+y*y<distanceLimit)offsets.push([x,y,x*x+y*y]);
 for(let f=0;f<frames.length;f++)for(const [sx,sy] of seeds[f]){
  const start=sy*width+sx,fill=new Set(),queue=[start];
  if(!grey(start))throw new Error(`Far paw seed ${f+1}: ${sx},${sy} is not grey fur`);
  fill.add(start);let l=sx,r=sx,t=sy,b=sy;
  for(let j=0;j<queue.length;j++){
   const i=queue[j],x=i%width,y=Math.floor(i/width);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
   for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
    // Some grey paws touch grey belly shading. Keep the component local to
    // its mitten before finding the outline; never follow that shading uphill.
    if(nx<0||nx>=width||ny<0||ny>=height||Math.abs(nx-sx)>34||Math.abs(ny-sy)>27)continue;
    const n=ny*width+nx;if(!fill.has(n)&&grey(n)){fill.add(n);queue.push(n);}
   }
  }
  const cut=frames[f][4]-inset/scale;let hidden=0,contour=0;
  for(let y=Math.max(0,t-radius);y<=Math.min(height-1,b+radius);y++)for(let x=Math.max(0,l-radius);x<=Math.min(width-1,r+radius);x++){
   const i=y*width+x;
   if(!rgba[i*4+3]||Math.min(rgba[i*4],rgba[i*4+1],rgba[i*4+2])>=235)continue;
   let belongs=fill.has(i);
   if(!belongs){
    let dg=distanceLimit,dw=distanceLimit;
    for(const [dx,dy,d] of offsets){
     const xx=x+dx,yy=y+dy;if(xx<0||xx>=width||yy<0||yy>=height)continue;
     const n=yy*width+xx;if(fill.has(n))dg=Math.min(dg,d);if(white(n))dw=Math.min(dw,d);
    }
    belongs=dg<dw;
   }
   if(belongs){contour++;if(x>=cut){mask[i]=255;hidden++;}}
  }
  paws.push({frame:f,seed:[sx,sy],fill:fill.size,bounds:[l,t,r,b],contour,hidden});
 }
 return {mask,paws};
}
