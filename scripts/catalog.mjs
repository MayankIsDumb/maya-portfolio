import {CONTENT} from '../js/content.js';
import {writeFile,mkdir} from 'node:fs/promises';

const site='https://mayankisdumb.github.io/maya-portfolio/';
const versions={};
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const loaders=['Fabric','Forge','NeoForge'];
async function get(url){
 const r=await fetch(url,{headers:{'User-Agent':'MayankIsDumb/maya-portfolio/1.0'}});
 if(!r.ok)throw Error(url+' '+r.status);
 return r.json();
}
for(const p of CONTENT.projects){
 const slug=p.listings[0].url.split('/').pop();
 const builds={};
 for(const listing of p.listings){
  const files=listing.mid?await get('https://api.modrinth.com/v2/project/'+listing.mid+'/version'):(await get('https://api.cfwidget.com/'+listing.cid)).files;
  for(const f of files){
   const tags=(f.loaders||f.versions).map(t=>t.toLowerCase());
   for(const loader of loaders.filter(l=>tags.includes(l.toLowerCase()))){
    const versions=builds[loader]??=new Set();
    for(const v of f.game_versions||f.versions) if(/^\d+(\.\d+)+$/.test(v)) versions.add(v);
   }
  }
 }
 if(!Object.keys(builds).length)throw Error('No builds: '+slug);
 versions[slug]=Object.fromEntries(loaders.filter(l=>builds[l]).map(l=>[l,[...builds[l]].sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))]));
 const title=escape(p.title)+' · Maya Da Goat';
 const url=site+'mods/'+slug+'/';
 const preview=site+'assets/cards/'+slug+'.jpg';
 await mkdir('mods/'+slug,{recursive:true});
 await writeFile('mods/'+slug+'/index.html',`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${escape(p.blurb)}">
<meta property="og:image" content="${preview}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${preview}">
<script>location.replace('../../?mod=${slug}')</script>
</head><body><h1>${escape(p.title)}</h1><p>${escape(p.blurb)}</p>
<a href="${p.listings[0].url}">Download</a> · <a href="../../#work">All mods</a></body></html>
`);
}
await writeFile('js/versions.js','// Generated from public release files by scripts/catalog.mjs\nexport const versions = '+JSON.stringify(versions,null,2)+';\n');
