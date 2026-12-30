// Bundle libraries locally. Opening the catalogue does not download any PDF code.
const path=require('node:path');
const fs=require('node:fs');
const base=path.resolve(__dirname,'..');
const dest=path.join(base,'site/lib');
fs.mkdirSync(dest,{recursive:true});
for(const [source,target] of [
 ['pdfjs-dist/build/pdf.min.mjs','pdf.mjs'],
 ['pdfjs-dist/build/pdf.worker.min.mjs','pdf.worker.mjs'],
 ['pdfjs-dist/LICENSE','pdf-LICENSE.txt'],
 ['fflate/esm/browser.js','fflate.mjs'],
 ['fflate/LICENSE','fflate-LICENSE.txt']
])fs.copyFileSync(path.join(base,'node_modules',source),path.join(dest,target));
