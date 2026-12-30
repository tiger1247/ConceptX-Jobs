const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {JSDOM}=require('jsdom');
const {server,origin}=require('../local/server.cjs');
const read=file=>fs.readFileSync(path.join(__dirname,'../site',file),'utf8');
const settle=()=>new Promise(r=>setImmediate(r));
const now=Math.floor(Date.now()/1000);
const row=(n,days)=>['Data Analyst '+n,'Bengaluru, India','https://example.org/job/'+n,now-days*86400,2,'Hybrid','Full-time',['SQL','Python']];
const snapshot=(date,list)=>({updated:date,boards:[['Example','https://example.org',list]]});
async function open(t){
 const {window:w}=new JSDOM(read('index.html'),{url:origin+'/#matches',runScripts:'outside-only',pretendToBeVisual:true});
 t.after(()=>w.close());
 const d=w.document,id=k=>d.getElementById(k);
 const s={w,d,id,requests:[],feed:snapshot(now,[row(1,3),row(2,12)])};
 w.scrollTo=()=>{};w.setInterval=cb=>{s.tick=cb};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.fetch=async(url,options)=>{
  s.requests.push([url,options]);
  const body=url==='skills.json'?JSON.parse(read('skills.json')):url==='skill-index.json'?{}:url.includes('version.json')?{updated:s.feed.updated}:s.feed;
  return {ok:true,json:async()=>body};
 };
 w.eval(['matcher.js','resume.js','matches.js','app.js'].map(read).join('\n'));
 await settle();return s;
}
test('sample, filters, explanations, hourly refresh, save, manual application link and profile clearing',async t=>{
 const s=await open(t),{d,id,w}=s;
 id('tryDemo').click();await settle();
 assert.equal(id('matchTotal').textContent,'2');
 assert.equal(id('region').value,'india');
 d.querySelector('[data-period="7"]').click();
 assert.equal(id('matchTotal').textContent,'1');
 d.querySelector('[data-explain]').click();
 assert.equal(id('reason-0').hidden,false);
 assert.match(id('reason-0').textContent,/SQL, Python/);
 assert.equal(d.querySelector('#matchedList a.primary').href,'https://example.org/job/1');
 assert.equal(d.querySelector('#matchedList a.primary').target,'_blank');
 s.feed=snapshot(now+3600,[row(3,1),row(1,3),row(2,12)]);
 s.tick();await settle();
 assert.equal(id('matchTotal').textContent,'2');
 assert.equal(d.querySelector('#matchedList a.primary').href,'https://example.org/job/3');
 assert.match(id('profileDetails').textContent,/3 years/);
 d.querySelector('#matchedList [data-save]').click();
 assert.equal(id('count').textContent,'1');
 d.querySelector('[aria-label="Remove skill Python"]').click();
 assert.doesNotMatch(id('reason-0').textContent,/Python/);
 id('clearResume').click();
 assert.equal(id('matchStart').hidden,false);
 assert.equal(id('profileDetails').textContent,'');
 assert.equal(id('matchedList').textContent,'');
 assert.equal(w.localStorage.length,1);
 assert.ok(w.localStorage.getItem('cxjobs:saved'));
 assert.ok(s.requests.every(([url,opts])=>!opts.body&&(!opts.method||opts.method==='GET')&&!/Ananya|Data Analyst|@/.test(url)));
});
test('manual profile edits stay within the tab, are escaped and do not initiate applications',async t=>{
 const {id,d,w,requests}=await open(t);
 id('manual').click();
 const f=id('profileForm').elements;
 f.targetTitle.value='Data Analyst';f.city.value='Calgary';f.experience.value='3';
 f.skills.value='Python, SQL, <b>Budget planning</b>';
 id('profileForm').dispatchEvent(new w.Event('submit',{cancelable:true}));await settle();
 assert.equal(id('matchTotal').textContent,'0');
 assert.equal(id('profileSkills').querySelector('b'),null);
 id('broaden').click();
 assert.equal(id('matchTotal').textContent,'2');
 assert.equal(w.localStorage.length,0);
 assert.ok(requests.every(([url])=>!url.includes('/api/')));
 assert.equal(d.querySelector('[data-tab=applications]'),null);
});
test('local preview rejects all former upload and submission routes',async t=>{
 const app=server();await new Promise(r=>app.listen(0,'127.0.0.1',r));t.after(()=>app.close());
 for(const path of ['/api/extract','/api/prepare','/api/status','/']){
  const code=await new Promise((resolve,reject)=>{
   const req=http.request({host:'127.0.0.1',port:app.address().port,path,method:'POST',headers:{Host:new URL(origin).host,Origin:origin}},r=>{r.resume();resolve(r.statusCode)});
   req.on('error',reject);req.end();
  });
  assert.equal(code,405);
 }
});
