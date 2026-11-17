// Production subset: the approved residents and dino use local Lato fonts.
// Omit the lab font loader and eager pocket-pet / legacy bird / desert images.
export const asset = name => new URL(`../assets/snippets/${name}`, import.meta.url).href;
export const styles = `
:host{display:block;--ink:#20283d;--paper:#fff2d4;--mint:#cde79f;--line:#43536b;font-family:'VT323',monospace;font-size:20px;color:var(--paper);font-synthesis:none}
*,*:before,*:after{box-sizing:border-box}button,input,textarea,select{font:inherit}button{cursor:pointer;color:inherit;border-radius:0}button:disabled{opacity:.4;cursor:default}button:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible{outline:3px solid #f6b279;outline-offset:4px}button:active{transform:translateY(2px)}h1,h2,h3,p{margin:0}h2,h3{font-family:'Pixelify Sans',monospace;font-weight:500}h2{font-size:30px}h3{font-size:24px}button,a{-webkit-tap-highlight-color:transparent}img,canvas{image-rendering:pixelated}canvas{display:block}input,textarea{border-radius:0}input[type=range]{appearance:none;height:6px;background:#617381;border:1px solid #82969a;cursor:pointer}input[type=range]::-webkit-slider-thumb{appearance:none;width:13px;height:16px;border:2px solid #fff1cd;background:#f2b47b;border-radius:0}input[type=range]::-moz-range-thumb{width:11px;height:14px;border:2px solid #fff1cd;background:#f2b47b;border-radius:0}.label{font:12px/1.5 'Silkscreen',monospace;letter-spacing:.4px}.button{border:2px solid #70887f;box-shadow:0 3px #152d35;background:#d8e9b1;color:#273c3b;min-height:40px;padding:9px 14px;font:12px/1.4 'Silkscreen',monospace}.button:hover{background:#edf6c4}.button.secondary{background:#304352;color:#d5ded3;border-color:#627682}.small{font-size:17px}.muted{color:#9cb1b7}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}[hidden]{display:none!important}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;
export class Snippet extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this.cleanups=[];this.abort=new AbortController();}
  $(selector){return this.shadowRoot.querySelector(selector);}
  $$(selector){return [...this.shadowRoot.querySelectorAll(selector)];}
  on(target,event,handler,options={}){target.addEventListener(event,handler,{...options,signal:this.abort.signal});}
  later(fn,ms){const id=setTimeout(fn,ms);this.cleanups.push(()=>clearTimeout(id));return id;}
  every(fn,ms){const id=setInterval(fn,ms);this.cleanups.push(()=>clearInterval(id));return id;}
  emit(name,detail){this.dispatchEvent(new CustomEvent(name,{detail,bubbles:true,composed:true}));}
  disconnectedCallback(){queueMicrotask(()=>{if(this.isConnected)return;this.abort.abort();this.cleanups.splice(0).forEach(fn=>fn());this.abort=new AbortController();this.started=false;});}
}
export const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const readStore=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
export const writeStore=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
export function frameImage(src){const image=new Image();image.src=src;return image;}
export function pixelText(ctx,text,x,y,color='#2b473e',size=10){ctx.fillStyle=color;ctx.font=`${size}px 'VT323',monospace`;ctx.fillText(text,Math.round(x),Math.round(y));}
export function seeded(n){let x=n;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};}
