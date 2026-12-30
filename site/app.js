'use strict';
const $=id=>document.getElementById(id);
const icon=name=>'<svg aria-hidden="true"><use href="icons.svg?v=match-1#'+name+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=n=>n.toLocaleString('en-US');
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('cxjobs:'+k))??d}catch{return d}};
function write(k,v){try{localStorage.setItem('cxjobs:'+k,JSON.stringify(v))}catch{toast('Storage unavailable. Changes last until this tab closes.')}}
let timer;
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2300)}
let saved=read('saved',{}), all=[], boards=[], updated=0, matches=[], limit=18, tab='jobs', selected='', fallback=false;
let matching;
let appliedRole='', appliedPlace='';
const form=$('query'), role=form.elements.role, place=form.elements.place, years=form.elements.years;
const filters=['mode','kind','days'];
for(let i=0;i<=40;i++)years.add(new Option(i===0?'Fresher (0 years)':i===1?'1 year':i+' years',i));
const cities=['India','Bengaluru','Hyderabad','Gurugram','Pune','Mumbai','Delhi','Chennai','Noida','Kolkata','Remote','London','Singapore','New York','San Francisco','United States','Canada','Germany'];
$('places').innerHTML=cities.map(c=>'<option>'+c+'</option>').join('');
function theme(dark){document.documentElement.classList.toggle('dark',dark); $('theme').innerHTML=icon(dark?'sun':'moon')}
theme(read('dark',false));
$('theme').onclick=()=>{let v=!document.documentElement.classList.contains('dark');theme(v);write('dark',v)};
function age(s){
 if(!s)return 'Date unavailable';
 let m=Math.max(0,Math.floor(Date.now()/60000-s/60));
 if(m<60)return m<1?'Just now':m+'m ago';
 if(m<1440)return Math.floor(m/60)+'h ago';
 return Math.floor(m/1440)+'d ago';
}
function logo(n){
 if(['JPMorgan Chase','Bazaarvoice','HackerRank','Zeta'].includes(n))return '<div class="logo">'+esc(n[0])+'</div>';
 return '<div class="logo"><img alt="" data-initial="'+esc(n[0])+'" src="logos/'+n.toLowerCase().replace(/[^a-z0-9]/g,'')+'.png"></div>'}
document.addEventListener('error',e=>{if(e.target.dataset?.initial)e.target.parentNode.textContent=e.target.dataset.initial},true);
const ext=' target="_blank" rel="noopener noreferrer"';
const safe=u=>typeof u==='string'&&/^https:\/\/[a-z0-9.-]+(?:\/|$)/i.test(u);
function link(u,title,cl=''){return safe(u)?'<a class="'+cl+'" href="'+esc(u)+'"'+ext+'>'+title+icon('arrow-up-right')+'</a>':''}
const normalize=t=>t.toLowerCase().replace(/bangalore/g,'bengaluru').replace(/gurgaon/g,'gurugram').replace(/\bind\b/g,'india').replace(/\b(usa|us)\b/g,'united states').replace(/\buk\b/g,'united kingdom').replace(/[-,|/()]/g,' ').replace(/\s+/g,' ').trim();
function test(q){
 const groups=q.split(',').map(s=>normalize(s).split(' ').filter(Boolean)).filter(g=>g.length);
 return text=>!groups.length||groups.some(g=>g.every(w=>w.length<=2?text.split(' ').includes(w):text.includes(w)));
}
function level(t){
 if(/\bintern(ship)?\b/i.test(t))return 'Internship';
 if(/\b(junior|graduate|fresher|entry.level|new grad)\b/i.test(t))return 'Entry level';
 if(/\b(staff|principal|director|lead|head of)\b/i.test(t))return 'Lead / Staff';
 if(/\b(senior|sr)\b/i.test(t))return 'Senior';
 return '';
}
function tags(j){
 const chips=[[j.min!=null?j.min+'+ yrs':level(j.t),'level'],[j.mode,'work'],[j.kind,''],[j.field,'']];
 return '<div class="tags">'+[...new Map(chips.filter(([k])=>k)).entries()].slice(0,3).map(([k,c])=>'<span class="'+c+'">'+esc(k)+'</span>').join('')+'</div>';
}
function field(t){
 for(const [re,n] of [[/data sci|analyst|analytics/i,'Data'],[/engineer|develop|sre|devops/i,'Engineering'],[/design|ux/i,'Design'],[/product (manager|owner|management|lead)/i,'Product'],[/sales|account executive/i,'Sales'],[/finance|accounting/i,'Finance'],[/marketing/i,'Marketing'],[/operations/i,'Operations'],[/recruit|talent/i,'People']])if(re.test(t))return n;
 return '';
}
function row(j){return '<div class="row">'+logo(j.n)+'<div><div class="company">'+esc(j.n)+'</div><small>'+(!j.closed?age(j.date):'No longer listed')+'</small></div></div>'}
function saveButton(j,i){
 const on=Object.hasOwn(saved,j.u);
 return '<button data-save="'+i+'" class="save '+(on?'selected':'')+'" aria-pressed="'+on+'" aria-label="'+(on?'Unsave ':'Save ')+esc(j.t)+'">'+icon('bookmark')+'</button>'
}
function card(j,i){
 return '<article><div class="row">'+row(j)+saveButton(j,i)+'</div><div><h3><button data-open="'+i+'">'+esc(j.t)+'</button></h3><div class="loc">'+icon('map-pin')+'<span title="'+esc(j.l)+'">'+esc(j.l)+'</span></div></div>'+tags(j)+'<div class="row end"><button data-open="'+i+'">View details</button>'+link(j.u,j.closed?'Check listing':'Apply now')+'</div></article>'
}
function companyCard(b){
 return '<article><div class="row">'+logo(b.n)+'<div><h3>'+esc(b.n)+'</h3><small>'+(b.failed?'Feed unavailable':fmt(b.size)+' openings')+'</small></div></div><div class="row end">'+(b.size?'<button data-board="'+esc(b.n)+'">View jobs</button>':'<small>Check directly</small>')+link(b.url,'Careers')+'</div></article>'
}
function display(){
 $('grid').innerHTML=matches.slice(0,limit).map(tab==='companies'?companyCard:card).join('');
 $('total').textContent=fmt(matches.length);
 $('more').hidden=matches.length<=limit;
 if(!matches.length){
 const empty=tab==='saved';
 $('grid').innerHTML='<div class="empty"><h3>'+(empty?'No saved jobs yet':'No matches found')+'</h3><p>'+(empty?'Tap the bookmark on a job to keep it on this device.':'Try a broader title or remove a filter.')+'</p><button id="clear">'+(empty?'Explore jobs':'Clear search')+'</button></div>';
 $('clear').onclick=()=>{if(tab==='companies'){$('companyInput').value='';render()}else{reset();location.hash='jobs'}}
 }
}
function render({refresh=false}={}){
 $('count').textContent=Object.keys(saved).length;
 if(tab==='matches'){matching.draw();return}
 if(!updated)return;
 if(!refresh){
  limit=18;
  appliedRole=role.value;
  appliedPlace=place.value;
 }
 const browse=tab==='jobs', companies=tab==='companies';
 const year=years.value;
 $('strict').hidden=year==='';
 $('filters').hidden=!browse;$('order').parentElement.hidden=!browse;
 $('heading').textContent=companies?'Companies':browse?(selected||'Explore jobs'):'Saved jobs';
 $('reset').hidden=!(role.value||place.value||year||selected||filters.some(k=>$(k).value));
 for(const k of filters)$(k).parentElement.classList.toggle('active',!!$(k).value);
 if(companies){
 matches=boards.filter(b=>normalize(b.n).includes(normalize($('companyInput').value)));
 }else if(!browse){
 const live=new Map(all.map(j=>[j.u,j]));
 matches=Object.values(saved).reverse().map(j=>live.get(j.u)||{...j,closed:true}).filter(j=>safe(j.u));
 }else{
 const nameOK=test(appliedRole), placeOK=test(appliedPlace.trim().toLowerCase()==='anywhere'?'':appliedPlace), after=$('days').value?Date.now()/1000-$('days').value*86400:0;
 const order=$('order').value;
 matches=all.filter(j=>(!selected||j.n===selected)&&nameOK(j.key)&&placeOK(j.loc)&&
  (year===''||(j.min!=null?j.min<=Number(year):!$('known').checked))&&
  (!$('mode').value||j.mode===$('mode').value)&&(!$('kind').value||j.kind===$('kind').value)&&j.date>=after);
 if(order==='new')matches.sort((a,b)=>b.date-a.date);
 if(order==='az')matches.sort((a,b)=>a.n.localeCompare(b.n)||b.date-a.date);
 if(order==='featured'&&year!=='')matches.sort((a,b)=>Number(a.min==null)-Number(b.min==null));
 }
 display();
}
function switchTab(){
 const target=location.hash.slice(1);
 tab=['matches','applications'].includes(target)&&matching?'matches':['saved','companies'].includes(target)?target:'jobs';
 $('workspace').hidden=tab!=='matches';
 document.querySelector('.results').hidden=tab==='matches';
 document.body.classList.toggle('inner',tab!=='jobs');
 document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('on',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')});
 $('context').hidden=tab==='jobs';
 $('context').innerHTML=tab==='companies'?'<label class="company-search">'+icon('search')+'<input type="search" placeholder="Search companies" id="companyInput" aria-label="Search companies"></label>':'Saved on this browser only. Check the company site for current availability.';
 if($('companyInput'))$('companyInput').oninput=render;
 render();window.scrollTo(0,0);
}
function persist(){write('query',[role.value,place.value,years.value])}
function reset(){form.reset();selected='';filters.forEach(k=>$(k).value='');$('known').checked=false;$('order').value='featured';persist();render()}
$('reset').onclick=reset;
form.onsubmit=e=>{e.preventDefault();selected='';persist();render();document.querySelector('.results').scrollIntoView({behavior:'smooth'})};
years.onchange=()=>{persist();render()};
for(const id of [...filters,'order','known'])$(id).onchange=render;
$('more').onclick=()=>{limit+=18;display()};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(b.dataset.tab==='jobs')selected='';if(tab===b.dataset.tab)switchTab();else location.hash=b.dataset.tab});
window.onhashchange=switchTab;
function show(body){
 $('body').innerHTML='<div class="detail">'+body+'</div>';
 $('modal').showModal();
}
$('modal').querySelector('.close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()};
$('help').onclick=$('about').onclick=()=>show('<h2>How it works</h2><p>Search job titles or companies. Separate alternatives with commas, like “designer, engineer”. Search locations the same way.</p><p>Experience uses the lowest requirement detected in the text. It can miss qualifications. Jobs without a known minimum stay visible unless you select “Stated experience only”. Check the original listing before applying.</p><p>Recommended results mix companies and prioritize recent India openings. Dates can be approximate. Coverage varies by board. We collect jobs about once an hour. This page checks for updates every minute while visible and when you return to it.</p><p>'+ (updated?'Snapshot from '+new Date(updated*1000).toLocaleString()+(fallback?' (backup copy)':'')+'. ':'')+'Searches and bookmarks stay in this browser.</p><p>Résumé match reads text on your device. Its ranking uses job titles, skills mentioned in available listing text, location, detected experience and recency. A skill mention is not necessarily a requirement. No résumé or profile is saved by ConceptX. Open an employer link to apply yourself.</p><p> External sites have their own privacy policies. ConceptX Jobs is independent of the employers shown.</p>'+link('https://github.com/tiger1247/ConceptX-Jobs','View source'));
function toggleBookmark(j){
 const on=Object.hasOwn(saved,j.u);
 if(on)delete saved[j.u];else saved[j.u]=j;
 toast(on?'Removed from saved jobs':'Saved on this device');write('saved',saved);
 $('count').textContent=Object.keys(saved).length;
}
$('grid').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.board){reset();selected=b.dataset.board;location.hash='jobs';return}
 if(b.dataset.save!=null){
 const j=matches[b.dataset.save];
 toggleBookmark(j);
 if(tab==='saved')render();else{b.outerHTML=saveButton(j,b.dataset.save);$('count').textContent=Object.keys(saved).length}
 }
 if(b.dataset.open!=null){
 const j=matches[b.dataset.open];
 show(row(j)+'<h2>'+esc(j.t)+'</h2><p>'+esc(j.l)+'</p>'+tags(j)+'<p>'+(j.min==null?'No minimum experience detected.':'Detected experience requirement: '+j.min+'+ years.')+' Check the full qualifications and availability on the company’s site.</p>'+link(j.u,'View listing & apply','primary')+link('https://www.linkedin.com/search/results/people/?keywords='+encodeURIComponent(j.n+' '+j.t),'Find people on LinkedIn')+'<button id="copy">'+icon('link-2')+'Copy job link</button>');
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(j.u);$('copy').textContent='Link copied'}catch{$('copy').textContent=j.u}}
 }
};
const feed='https://tiger1247.github.io/ConceptX-Jobs/';
const checkInterval=60000;
let checking=false;
async function getJSON(url,timeout=14000){
 const r=await fetch(url,{signal:AbortSignal.timeout?.(timeout),credentials:'omit',cache:'no-store'});
 if(!r.ok)throw Error('Catalogue unavailable');
 return r.json();
}
function updateAge(){
 if(updated)$('updated').textContent=(fallback?'Backup updated ':'Updated ')+age(updated);
 matching?.age();
}
function applySnapshot(data,backup=false){
 if(!Number.isSafeInteger(data?.updated)||data.updated<=0||!Array.isArray(data.boards)||!data.boards.length)throw Error('Invalid catalogue');
 if(data.updated<updated||(data.updated===updated&&!fallback))return;
 // Build separately so a partial or malformed download cannot replace the last good list.
 const groups=[],nextBoards=[],nextJobs=[];
 for(const [n,url,rows] of data.boards){
 if(typeof n!=='string'||!safe(url)||(rows!==null&&!Array.isArray(rows)))throw Error('Invalid board');
 const list=[];
 for(const [t,l,u,date,min,mode,kind,skills] of rows||[]){
 if(typeof t!=='string'||typeof l!=='string'||!Number.isFinite(date))throw Error('Invalid job');
 if(!safe(u))continue;
 let loc=normalize(l.replace(/, IN$/,', India')+' '+mode);
 if(/\b(bengaluru|pune|mumbai|chennai|hyderabad|gurugram|delhi|noida|kolkata|ind)\b/.test(loc))loc+=' india';
 const area=field(t);
 const score=(loc.includes('india')?100:0)+(area?15:0)+(min!=null?5:0)+Math.max(0,35-(data.updated-date)/86400);
 list.push({n,t,l,u,date,min,mode,kind,skills,field:area,score,key:normalize(t+' '+n),loc});
 }
 nextBoards.push({n,url,size:list.length,failed:!rows});
 list.sort((a,b)=>b.score-a.score);groups.push(list)
 }
 for(let i=0;groups.some(g=>g[i]);i++)nextJobs.push(...groups.map(g=>g[i]).filter(Boolean).sort((a,b)=>b.score-a.score));
 if(!nextJobs.length)throw Error('Empty catalogue');
 nextBoards.sort((a,b)=>a.n.localeCompare(b.n));
 const refresh=updated>0;
 const previous=refresh&&tab==='jobs'?new Set(all.map(j=>j.u)):null;
 const focus=$('grid').contains(document.activeElement)?document.activeElement:null;
 const action=focus&&['save','open'].find(key=>focus.dataset[key]!=null);
 const focusedURL=action&&matches[focus.dataset[action]]?.u;
 all=nextJobs;boards=nextBoards;updated=data.updated;fallback=backup;
 updateAge();
 $('updated').title=new Date(updated*1000).toLocaleString();
 $('sub').textContent=fmt(all.length)+' openings across '+boards.filter(b=>b.size).length+' companies. Apply directly.';
 matching?.refresh();
 render({refresh});
 if(focusedURL){
  const index=matches.findIndex(j=>j.u===focusedURL);
  $('grid').querySelector('[data-'+action+'="'+index+'"]')?.focus({preventScroll:true});
 }
 if(previous){
  const count=matches.filter(j=>!previous.has(j.u)).length;
  if(count)toast(fmt(count)+(count===1?' new job':' new jobs')+' in your results');
 }
}
async function load(){
 if(checking)return;
 checking=true;
 try{
  // Only fetch a full snapshot when the tiny version file changes.
  // Share a cache key across visitors each minute, even through the Pages CDN.
  let version;
  try{
   const meta=await getJSON(feed+'version.json?m='+Math.floor(Date.now()/checkInterval),4000);
   if(Number.isSafeInteger(meta?.updated)&&meta.updated>0)version=meta.updated;
  }catch{}
  if(version && (version<updated || (version===updated&&!fallback)))return;
  if(!version && updated)return;
  const data=await getJSON(feed+'jobs.json'+(version?'?v='+version:''));
  if(version && data.updated<version)throw Error('Waiting for new catalogue');
  applySnapshot(data);
 }catch{
  if(updated)return;
  try{applySnapshot(await getJSON('jobs.json'),true)}
  catch{
   $('updated').textContent='Refresh unavailable';
   $('grid').innerHTML='<div class="empty">Could not load jobs.<button id="retry">Try again</button></div>';
   $('retry').onclick=load;
   matching?.unavailable();
  }
 }finally{checking=false}
}
function checkForUpdates(){
 if(document.hidden)return;
 updateAge();
 if(navigator.onLine!==false)load();
}
setInterval(checkForUpdates,checkInterval);
document.addEventListener('visibilitychange',checkForUpdates);
window.addEventListener('online',checkForUpdates);
window.addEventListener('pageshow',event=>{if(event.persisted)checkForUpdates()});
[role.value,place.value,years.value]=read('query',['','','']);
matching=window.initMatches?.();
switchTab();load();
