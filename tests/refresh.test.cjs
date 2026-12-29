// Run with node --test tests/refresh.test.cjs after installing jsdom for tests.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const source=file=>fs.readFileSync(path.join(__dirname,'..','site',file),'utf8');
const start=1700000000;
const job=n=>['Analyst '+n,'Pune','https://example.org/jobs/'+n,start+n,1,'Remote','Full-time'];
const data=(v,n=24)=>({updated:v,boards:[
 ['Example','https://example.org',Array.from({length:n},(_,i)=>job(i))],
 ['Other','https://other.example/jobs',[['Designer','London','https://other.example/listing',start,2,'Hybrid','Contract']]]
]});
const settle=()=>new Promise(resolve=>setImmediate(resolve));

async function open(t,initial=data(start),backup=null){
 const {window:w}=new JSDOM(source('index.html'),{url:'https://conceptxjobs.pages.dev/',runScripts:'outside-only',pretendToBeVisual:true});
 t.after(()=>w.close());
 const d=w.document, id=name=>d.getElementById(name);
 const state={w,d,id,current:initial,requests:[],scrolls:0};
 let hidden=false;
 Object.defineProperty(d,'hidden',{get:()=>hidden});
 state.hide=async value=>{hidden=value;d.dispatchEvent(new w.Event('visibilitychange'));await settle()};
 state.tick=async()=>{state.poll();await settle()};
 w.scrollTo=()=>state.scrolls++;
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.setInterval=(cb,ms)=>{assert.equal(ms,60000);state.poll=cb};
 w.fetch=async(url,options)=>{
  state.requests.push(url);
  assert.equal(options.credentials,'omit');
  if(state.block)await state.block;
  const meta=url.includes('version.json');
  const body=url==='jobs.json'?backup:meta?{updated:state.current?.updated}:state.current;
  return {ok:!!body&&!(meta&&state.metaDown),json:async()=>body};
 };
 w.eval(source('app.js'));
 await settle();
 return state;
}

test('checks a small version file, updates matching jobs and preserves the active search',async t=>{
 const s=await open(t),{d,id,w}=s;
 const fields=id('query').elements;
 fields.role.value='Analyst';fields.place.value='Pune';fields.years.value='2';
 id('mode').value='Remote';id('order').value='new';
 id('query').dispatchEvent(new w.Event('submit',{cancelable:true}));
 id('more').click();
 d.querySelector('[data-save]').click();
 d.querySelector('[data-open]').focus();
 const focused=d.activeElement.textContent,scrolls=s.scrolls;
 fields.role.value='unfinished draft';
 await s.tick();
 assert.equal(s.requests.length,3);
 assert.match(s.requests[2],/version\.json\?m=/);
 s.current=data(start+3600,25);
 await s.tick();
 assert.equal(s.requests.length,5);
 assert.match(s.requests[4],/jobs\.json\?v=1700003600/);
 assert.equal(id('total').textContent,'25');
 assert.equal(d.querySelectorAll('article').length,25);
 assert.equal(d.querySelector('[data-open]').textContent,'Analyst 24');
 assert.equal(d.activeElement.textContent,focused);
 assert.equal(id('count').textContent,'1');
 assert.equal(d.querySelectorAll('.save.selected').length,1);
 assert.equal(id('mode').value,'Remote');
 assert.equal(fields.role.value,'unfinished draft');
 assert.equal(id('toast').textContent,'1 new job in your results');
 assert.equal(s.scrolls,scrolls);
});

test('hidden tabs pause and check on return, online and restored pages without overlapping',async t=>{
 const s=await open(t),{id,w}=s;
 await s.hide(true);
 s.current=data(start+3600,30);
 await s.tick();
 assert.equal(s.requests.length,2);
 let release;
 s.block=new Promise(resolve=>{release=resolve});
 await s.hide(false);
 await s.tick();
 w.dispatchEvent(new w.Event('online'));
 assert.equal(s.requests.length,3);
 release();await settle();
 assert.equal(id('total').textContent,'31');
 s.current=data(start+7200,12);
 w.dispatchEvent(new w.Event('online'));await settle();
 assert.equal(id('total').textContent,'13');
 s.current=data(start+10800,25);
 w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));await settle();
 assert.equal(id('total').textContent,'26');
});

test('keeps the last good result on errors, malformed data and stale versions',async t=>{
 const s=await open(t),{id}=s;
 const old=id('grid').innerHTML;
 for(const next of [null,data(start-1,2),{updated:start+1,boards:[]},{updated:start+2,boards:[...data(start,2).boards,null]}]){
  s.current=next;await s.tick();
  assert.equal(id('grid').innerHTML,old);
 }
 s.current=data(start+7200,4);
 await s.tick();
 assert.equal(id('total').textContent,'5');
});

test('recovers from backup and preserves company search and saved jobs when listings disappear',async t=>{
 const s=await open(t,null,data(start)),{id,w,d}=s;
 assert.match(id('updated').textContent,/^Backup/);
 d.querySelector('[data-save]').click();
 w.location.hash='companies';w.onhashchange();
 await new Promise(r=>w.setTimeout(r,5));
 id('companyInput').value='Exam';
 id('companyInput').dispatchEvent(new w.Event('input'));
 s.current=data(start+3600,5);await s.tick();
 assert.match(id('updated').textContent,/^Updated/);
 assert.equal(id('companyInput').value,'Exam');
 assert.equal(id('total').textContent,'1');
 assert.match(id('grid').textContent,/5 openings/);
 w.location.hash='saved';w.onhashchange();
 s.current=data(start+7200,0);await s.tick();
 assert.match(id('grid').textContent,/No longer listed/);
 assert.equal(id('total').textContent,'1');
});

test('recovers from an initial outage without a manual retry',async t=>{
 const s=await open(t,null);
 assert.ok(s.id('retry'));
 s.current=data(start);
 await s.tick();
 assert.equal(s.id('total').textContent,'25');
 assert.equal(s.id('retry'),null);
});
