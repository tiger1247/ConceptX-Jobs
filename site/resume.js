'use strict';
// A File is consumed directly in the tab. No document or extracted text is sent over HTTP.
window.readResume=async function(file){
 const ext=file.name.split('.').at(-1).toLowerCase();
 const bad=msg=>{throw Error(msg)};
 if(!file.size||file.size>5242880||!['pdf','docx','txt'].includes(ext))bad('Choose a PDF, DOCX or TXT file up to 5 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 let text='';
 if(ext==='txt'){
  text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  if(text.includes('\0'))bad('Save the text file in UTF-8 or enter your details.');
 }
 if(ext==='docx'){
  const {unzipSync,strFromU8}=await import('./lib/fflate.mjs');
  let total=0;
  const files=unzipSync(bytes,{filter:item=>{
   if(!/^word\/(?:document|header\d+)\.xml$/.test(item.name))return false;
   total+=item.originalSize;
   if(total>6000000)bad('This document is too complex. Try a PDF or enter your details.');
   return true;
  }});
  if(!files['word/document.xml'])bad('Please choose a valid Word document.');
  for(const path of Object.keys(files).sort().reverse()){
   const xml=strFromU8(files[path]);
   if(/<!DOCTYPE|<!ENTITY/i.test(xml))bad('Choose a simpler DOCX or export it as a PDF.');
   const doc=new DOMParser().parseFromString(xml,'application/xml');
   for(const p of doc.getElementsByTagNameNS('*','p')){
    text+=Array.from(p.getElementsByTagNameNS('*','t'),node=>node.textContent).join('')+'\n';
   }
  }
 }
 if(ext==='pdf'){
  const pdfjs=await import('./lib/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./lib/pdf.worker.mjs',document.baseURI).href;
  const task=pdfjs.getDocument({data:bytes,disableFontFace:true,useSystemFonts:false,isEvalSupported:false,useWasm:false,verbosity:0});
  try{
   const pdf=await task.promise;
   if(pdf.numPages>25)bad('Choose a résumé with 25 pages or fewer.');
   for(let i=1;i<=pdf.numPages&&text.length<140000;i++){
    const page=await pdf.getPage(i);
    let y=null,right=0;
    for(const item of (await page.getTextContent()).items){
     if(!item.str)continue;
     const row=item.transform[5],left=item.transform[4];
     if(y!==null&&Math.abs(y-row)>3)text+='\n';
     else if(y!==null&&left-right>1.5)text+=' ';
     text+=item.str+(item.hasEOL?'\n':'');
     y=item.hasEOL?null:row;right=left+item.width;
    }
    text+='\n';page.cleanup();
   }
  }finally{await task.destroy()}
 }
 if(text.trim().length<8)bad('No readable text found. Use a text-based résumé or enter your details.');
 return text.slice(0,150000);
};
