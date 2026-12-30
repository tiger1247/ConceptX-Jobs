const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const port=8371, host='127.0.0.1:'+port, origin='http://'+host;
const root=path.resolve(__dirname,'..','site');
const types={svg:'image/svg+xml',woff2:'font/woff2',png:'image/png',css:'text/css',html:'text/html',js:'text/javascript',mjs:'text/javascript',json:'application/json',txt:'text/plain'};
function server(){
 return http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self' https://tiger1247.github.io; img-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'");
  function stop(status){res.statusCode=status;res.end()}
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin)return stop(403);
  if(!['GET','HEAD'].includes(req.method))return stop(405);
  try{
   const url=new URL(req.url,origin);
   if(url.origin!==origin)return stop(403);
   const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
   const ext=path.extname(file).slice(1);
   if(!/^(?:(?:logos|lib)\/)?[\w.-]+$/.test(file)||!Object.hasOwn(types,ext))return stop(404);
   const data=await fs.promises.readFile(path.join(root,file));
   res.writeHead(200,{'Content-Type':types[ext]});res.end(req.method==='HEAD'?undefined:data);
  }catch{stop(404)}
 });
}
if(require.main===module){
 require('./build.cjs');
 const url=origin+'/#matches';
 function show(){
  console.log('Open '+url);
  if(process.argv.includes('--open')&&process.platform==='win32'){
   require('node:child_process').spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('Open the link above in your browser.'));
  }
 }
 server().on('error',async e=>{
  if(e.code==='EADDRINUSE'){
   const current=await fetch(origin,{redirect:'error',signal:AbortSignal.timeout(2000)}).then(r=>r.text()).catch(()=>'');
   if(current.includes('ConceptX Jobs')&&current.includes('matches.js'))return show();
  }
  console.error('Could not start the ConceptX preview on port '+port+'. Error '+e.code);
  process.exitCode=1;
 }).listen(port,'127.0.0.1',show);
}
module.exports={server,origin};
