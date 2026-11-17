import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=resolve('public');
async function walk(directory){
 const files=[];
 for(const item of await readdir(directory,{withFileTypes:true})){
  const path=resolve(directory,item.name);
  if(item.isDirectory())files.push(...await walk(path));else files.push(path);
 }
 return files;
}
const files=await walk(root);
let refs=0;
for(const file of files.filter(f=>['.html','.css','.js'].includes(extname(f)))){
 const text=await readFile(file,'utf8');
 const references=extname(file)==='.html'?[...text.matchAll(/(?:href|src)="([^"]+)"/g)].map(m=>m[1]):extname(file)==='.css'?[...text.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)].map(m=>m[1]):[...text.matchAll(/\b(?:from\s*|import\s*\(\s*)['"]([^'"]+)['"]/g)].map(m=>m[1]);
 const ids=extname(file)==='.html'?[...text.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]):[];
 assert.equal(ids.length,new Set(ids).size,'Duplicate IDs: '+file);
 for(const reference of references){
  if(/^(https?:|mailto:|data:)/.test(reference))continue;
  if(reference.startsWith('#')){assert(ids.includes(reference.slice(1)),'Missing anchor: '+reference);continue;}
  const clean=reference.split(/[?#]/)[0];
  let target=clean.startsWith('/')?resolve(root,clean.slice(1)):resolve(dirname(file),clean);
  if(clean.endsWith('/'))target=resolve(target,'index.html');
  assert(target.startsWith(root+'/'),'Asset escapes public: '+reference);
  assert((await stat(target)).isFile(),'Missing asset: '+reference);
  refs++;
 }
 if(extname(file)==='.css')assert(!/url\(['"]?https?:/.test(text),'Fonts/styles must load locally.');
 if(extname(file)==='.js'){
  assert(!/\bfetch\s*\(|\/api\/|visit-beacon|\/playground\//.test(text),'The released little things must run without a backend: '+file);
  for(const match of text.matchAll(/\basset\(['"]([^'"]+)['"]\)/g))assert((await stat(resolve(root,'assets/snippets',match[1]))).isFile(),'Missing sprite: '+match[1]);
 }
}
const html=await readFile(root+'/index.html','utf8');
assert(!/<iframe|\/playground\/|dev-login|dev-logout|dev-toolbar|noindex|Outside research|bgcolor=|class="highlight"/.test(html),'Development UI must not enter production.');
assert.deepEqual([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1].split('?')[0]),['research/companions.js'],'Only the approved Little things entrypoint is released.');
assert(html.includes('id="companion-toggle"')&&html.includes('role="switch"'),'Keep the accessible Little things switch.');
assert(html.includes('id="news"'),'News must be retained.');
assert(!html.includes('Updated November 2026'),'The removed visible footer must stay removed.');
const {RESIDENT_ART}=await import(pathToFileURL(resolve(root,'snippets/page-sprite-art.js')));
async function checkArt(value){
 if(!value||typeof value!=='object')return;
 if(typeof value.file==='string')assert((await stat(resolve(root,'assets/snippets',value.file))).isFile(),'Missing approved artwork: '+value.file);
 for(const child of Object.values(value))await checkArt(child);
}
await checkArt(RESIDENT_ART);
assert((await readFile(root+'/CNAME','utf8')).trim()==='davidyuan.space','Preserve the production domain.');
const bytes=(await Promise.all(files.map(async file=>(await stat(file)).size))).reduce((a,b)=>a+b,0);
console.log(`Verified ${refs} local asset/import references, unique anchors, self-hosted fonts, academic content, and the approved browser-only little things. ${files.length} files, ${(bytes/1024).toFixed(0)} KB total.`);
