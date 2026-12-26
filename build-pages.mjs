// Explicit UI allowlist: no catalogs, local paths, source assets or access settings.
import { mkdir, readFile, writeFile, cp } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=dirname(fileURLToPath(import.meta.url)),out=resolve(root,'pages-dist');
const files=['index.html','style.css','icon.svg','app.js','viewer.js','data-source.js','crafted-work.js','artwork-selection.js','model-feedback.js','game-library.js','game-library.css','dk4-portraits.js','dk4-artwork.js','dk4-anno.js','dk4-anno.css','uncharted-chronicles.js','uncharted-chronicles.css','uncharted-chronicle.js','uncharted-chronicle.css','dk4-voyage.css','dk4-voyage.js','pdf-reader.js','target-comparison.html','target-comparison.js','target-comparison.css','town-assets.html','town-assets.js','town-assets.css'];
files.push('uncharted.html','voyagers.js','voyagers.css','apple-touch-icon.png','favicon-16x16.png','favicon-32x32.png','favicon-48x48.png','favicon.ico','icon-1024.png','icon-192.png','icon-512.png','maskable-icon-192.png','maskable-icon-512.png','manifest.webmanifest');
await mkdir(out,{recursive:true});
for(const name of files){
  if(/\.(png|ico)$/.test(name)){
    await cp(resolve(root,'web',name),resolve(out,name));continue;
  }
  let content=await readFile(resolve(root,'web',name),'utf8');
  if(name.endsWith('.html'))content=content.replace('<head>','<head><meta name="arcturus-local-files" content="true">');
  await writeFile(resolve(out,name),content);
}
for(const pkg of ['three','marked','dompurify']){
  const target=resolve(out,'vendor',pkg);await mkdir(target,{recursive:true});
  for(const part of pkg==='three'?['build','examples/jsm','LICENSE']:pkg==='marked'?['lib','LICENSE']:['dist','LICENSE','LICENSE-MPL'])await cp(resolve(root,'node_modules',pkg,part),resolve(target,part),{recursive:true});
}
await writeFile(resolve(out,'.nojekyll'),'');
const pdfTarget=resolve(out,'vendor/pdfjs-dist');await mkdir(resolve(pdfTarget,'build'),{recursive:true});
for(const part of ['build/pdf.mjs','build/pdf.worker.mjs','cmaps','standard_fonts','wasm','LICENSE'])await cp(resolve(root,'node_modules/pdfjs-dist',part),resolve(pdfTarget,part),{recursive:true});
console.log('Static UI built in pages-dist. Local assets and catalogs are excluded.');
