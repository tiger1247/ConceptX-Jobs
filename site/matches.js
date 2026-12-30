'use strict';
window.initMatches=function(){
 const M=window.ResumeMatch,root=$('workspace');
 let profile=null,source='',scan=null,terms=null,extra={},indexed=null,rows=[],latest=[],pageSize=10,offline=false,busy=false;
 let previous=0;
 const demo=`Data Analyst
Bengaluru, India
3 years of experience
Skills: SQL, Python, Tableau, Power BI, Excel, Data visualization`;
 const inputs={region:'all',days:30,mode:'',sort:'fit',strict:false};
 const status=`<div class="status"><em></em><span class="match-status">Checking job boards…</span></div>`;
 const choices=(pairs)=>pairs.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('');
 root.innerHTML=`
 <input id="resumeFile" type="file" accept=".pdf,.docx,.txt" hidden>
 <div id="matchStart">
  <div class="match-hero">
   <div class="wrap match-intro">
    <div class="pitch">
     ${status}
     <h1>Find jobs that<br><span>fit your résumé.</span></h1>
     <p>See recent openings that match your skills and experience. You choose where to apply.</p>
     <div class="try-options">
      <button id="tryDemo">${icon('sparkles')} Try a sample résumé</button><span></span><button id="manual">Enter details ${icon('arrow-right')}</button>
     </div>
    </div>
    <div class="upload-box">
     <button type="button" id="dropResume">
      <span class="file-art" aria-hidden="true"><i></i><b><s></s><s></s><s></s></b><span>${icon('cloud-upload')}</span></span>
      <strong>Drop your résumé here</strong>
      <small>PDF, DOCX or TXT · Up to 5 MB</small>
      <span class="primary">Choose file ${icon('arrow-right')}</span>
     </button>
     <p class="private">${icon('lock-keyhole')} Your résumé stays in this browser.</p>
     <p role="status" class="file-message" hidden></p>
    </div>
   </div>
  </div>
  <div class="wrap recent-area">
   <div class="line"><h2>Latest openings</h2><button id="viewAll">Browse all jobs ${icon('arrow-right')}</button></div>
   <div class="grid" id="recentJobs"></div>
  </div>
 </div>
 <div class="wrap" hidden id="matchResults">
  <div class="match-heading">
   <div><h1>Your <span>matches.</span></h1>${status}</div>
   <div class="file-pill">${icon('file-check-2')}<span id="fileLabel"></span><button id="changeFile">Replace</button><button id="clearResume" title="Clear profile" aria-label="Clear profile">${icon('x')}</button></div>
  </div>
  <p role="status" class="file-message" hidden></p>
  <div class="match-layout">
   <aside>
    <section class="profile-panel">
     <div class="panel-title"><h2>Match profile</h2><button id="editMatch">${icon('pencil')} Edit</button></div>
     <div id="profileDetails"></div>
     <div id="profileSkills"></div>
     <p class="match-tip" id="profileHint"></p>
    </section>
    <section class="pref-panel">
     <button id="prefToggle" aria-expanded="false">${icon('sliders-horizontal')} Preferences <span id="prefSummary"></span>${icon('chevron-down')}</button>
     <div class="panel-title"><h2>Preferences</h2><button id="resetPrefs">Reset</button></div>
     <label class="pref">Location<select id="region"></select>${icon('chevron-down')}</label>
     <label class="pref">Work mode<select id="matchMode">${choices([['','Any work mode'],['Remote','Remote'],['Hybrid','Hybrid'],['On-site','On-site']])}</select>${icon('chevron-down')}</label>
     <label class="strict-years"><input type="checkbox" id="exactYears">Only show jobs with a stated minimum experience</label>
    </section>
   </aside>
   <div class="match-list">
    <div class="match-bar">
     <div class="result-label"><h2>Matching jobs</h2><span class="num" id="matchTotal" role="status"></span></div>
     <label class="match-sort">${icon('list-filter')}<select id="matchSort" aria-label="Sort matches"><option value="fit">Best match</option><option value="date">Newest first</option></select>${icon('chevron-down')}</label>
    </div>
    <div class="period" aria-label="Date posted">${[[1,'24 hours'],[7,'7 days'],[30,'30 days'],[0,'All dates']].map(([n,t])=>`<button data-period="${n}">${t}</button>`).join('')}</div>
    <div id="matchedList"></div>
    <button id="moreMatches" hidden>Show more jobs ${icon('chevron-down')}</button>
    <p class="match-tip">Matches use job titles and available listing text. Check the full requirements and apply on the employer’s website.</p>
   </div>
  </div>
 </div>
 <dialog id="profileEditor" aria-labelledby="editorTitle">
  <button class="close" aria-label="Close editor">${icon('x')}</button>
  <h2 id="editorTitle">Edit match profile</h2>
  <p>Change what you want to match. Your résumé stays as it is.</p>
  <form id="profileForm" autocomplete="off">
   <label>Target job title<input name="targetTitle" placeholder="e.g. Data Analyst" maxlength="90"></label>
   <div class="pair">
    <label>Preferred location<input name="city" placeholder="e.g. Bengaluru" maxlength="70" list="places"></label>
    <label>Years of experience<input type="number" name="experience" min="0" max="60" step="0.1" placeholder="e.g. 3"></label>
   </div>
   <label>Skills, separated by commas<textarea name="skills" rows="3" maxlength="1200" placeholder="e.g. SQL, Excel, Tableau"></textarea></label>
   <p id="formWarning" role="status"></p>
   <button class="primary">Show matches ${icon('arrow-right')}</button>
  </form>
 </dialog>`;
 const file=$('resumeFile'),editor=$('profileEditor'),fields=$('profileForm').elements;
 const issue=(msg='')=>root.querySelectorAll('.file-message').forEach(el=>{el.hidden=!msg;el.textContent=msg});
 function statusText(){
  root.querySelectorAll('.match-status').forEach(el=>el.textContent=updated?fmt(all.length)+' jobs · '+(fallback?'Backup updated ':'Updated ')+age(updated):offline?'Catalogue unavailable':'Checking job boards…');
 }
 function prepare(){
  if(!terms){
   // Older local snapshots have a sidecar with public job skills. New feeds carry them directly.
   const local=['localhost','127.0.0.1'].includes(location.hostname);
   terms=Promise.all([getJSON('skills.json'),local?getJSON('skill-index.json').catch(()=>({})):{}]).then(([v,s])=>{
    scan=M.vocabulary(v);extra=s;
   }).catch(e=>{terms=null;throw e});
  }
  return terms;
 }
 function startOver(){
  profile=null;source='';rows=[];pageSize=10;file.value='';
  $('profileForm').reset();$('fileLabel').textContent='';$('profileDetails').replaceChildren();
  $('profileSkills').replaceChildren();$('matchedList').replaceChildren();$('region').replaceChildren();
  $('profileHint').textContent='';issue();draw();window.scrollTo(0,0);
 }
 function prefs(reset=false){
  const city=profile.location.split(',')[0].trim();
  const indian=/\bindia\b/.test(M.geography(city));
  const areas=[];
  if(city&&M.clean(city)!=='india')areas.push(['city',city]);
  if(indian)areas.push(['india','India']);
  areas.push(['all','Worldwide']);
  $('region').innerHTML=choices(areas);
  if(reset){
   inputs.region=indian?'india':city?'city':'all';
   inputs.days=30;inputs.mode='';inputs.sort='fit';inputs.strict=false;
  }
  if(!areas.some(([v])=>v===inputs.region))inputs.region=areas[0][0];
  $('region').value=inputs.region;$('matchMode').value=inputs.mode;
  $('matchSort').value=inputs.sort;$('exactYears').checked=inputs.strict;
 }
 function setProfile(p,label,reset=true){
  const changed=profile?.location!==p.location;
  profile=p;source=label;pageSize=10;issue();
  if(changed&&!reset)inputs.region=/\bindia\b/.test(M.geography(p.location))?'india':p.location?'city':'all';
  prefs(reset);
  draw();window.scrollTo(0,0);
 }
 function profileView(){
  const {title,location:place,years,skills,basis}=profile;
  $('fileLabel').textContent=source;
  $('changeFile').textContent=source==='Manual profile'?'Upload résumé':'Replace';
  const bits=[['briefcase-business',title||'Skills only'],['map-pin',place||'Anywhere'],
    ['clock-3',years===''?'Experience not set':+years===0?'Entry level':(basis==='dates'?'~':'')+years+(+years===1?' year':' years')+' of experience']];
  $('profileDetails').innerHTML=bits.map(([k,v])=>`<div>${icon(k)}<span>${esc(v)}</span></div>`).join('');
  $('profileSkills').innerHTML=skills.map((s,i)=>`<button data-skill="${i}" title="Remove ${esc(s)}" aria-label="Remove skill ${esc(s)}">${esc(s)} ${icon('x')}</button>`).join('')+`<button id="addSkill">${icon('plus')} Add skill</button>`;
  $('profileHint').textContent=source==='Sample résumé'?'Sample profile. Upload your own résumé to personalize these results.':
   basis==='dates'?'Experience is estimated from dated roles. Check it before using the results.':'Edit the details above to fine-tune your matches.';
 }
 function recent(){
  if(previous===updated&&updated){
   $('recentJobs').innerHTML=latest.map(card).join('')||loading();
   return;
  }
  previous=updated;
  const seen=new Set();
  latest=[];
  for(const j of all.filter(j=>j.date>0&&j.date<=Date.now()/1000+3600).sort((a,b)=>b.date-a.date)){
   if(seen.has(j.n))continue;
   latest.push(j);seen.add(j.n);if(latest.length>=6)break;
  }
  $('recentJobs').innerHTML=latest.map(card).join('')||loading();
 }
 function loading(){
  return offline?'<div class="empty">Could not load the job catalogue.<button data-retry>Try again</button></div>':'<div class="empty">Loading recent openings…</div>';
 }
 function resultRow(r,i){
  const {j,nearby,levelFit,type,hits,strong}=r;
  const facts=[type==='direct'?'Your target role appears in the title.':type==='similar'?'The title is in the same job family as your target role.':type==='related'?'This role is related to your target and may have a different focus.':'The job was matched by skills. Check whether the role suits you.'];
  if(hits.length)facts.push('Skills mentioned in the listing that match your profile: '+hits.join(', ')+'.');
  if(nearby)facts.push('The listed location includes '+profile.location.split(',')[0]+'.');
  facts.push(levelFit?'Your experience meets the detected minimum of '+j.min+' years.':j.min==null?'No minimum experience was detected.':'The listing mentions a minimum of '+j.min+' years.');
  const label=strong?'Strong match':type==='direct'?'Role match':type==='similar'?'Similar role':type==='related'?'Related role':'Skills match';
  const meta=[j.n,j.l,j.mode&&!j.l.toLowerCase().includes(j.mode.toLowerCase())?j.mode:'',j.min!=null?j.min+'+ yrs':''].filter(Boolean);
  return `<article class="match-card">
   <div class="match-info">
    ${logo(j.n)}
    <div class="job-summary">
     <div class="match-kicker"><span class="reason ${strong?'strong':''}">${icon(strong?'sparkles':'check')}${label}</span>
     <small>${age(j.date)}</small></div>
     <h3>${link(j.u,esc(j.t))}</h3>
     <div class="meta">${meta.map(esc).join(' · ')}</div>
    </div>
    ${saveButton(j,i)}
   </div>
   <div class="match-foot">
    <div class="evidence">${hits.slice(0,4).map(k=>`<span>${esc(k)}</span>`).join('')}${hits.length>4?`<small>+${hits.length-4}</small>`:''}
    <button data-explain="${i}" aria-expanded="false" aria-controls="reason-${i}">Why this job? ${icon('chevron-down')}</button></div>
    ${link(j.u,'Apply','primary')}
   </div>
   <div class="more-info" id="reason-${i}" hidden>${facts.map(f=>`<p>${esc(f)}</p>`).join('')}</div>
  </article>`;
 }
 function list(){
  $('matchedList').innerHTML=rows.slice(0,pageSize).map(resultRow).join('');
  $('moreMatches').hidden=pageSize>=rows.length;
  if(!rows.length){
   const empty=!profile.title&&!profile.skills.length;
   const broader=inputs.region!=='all'||inputs.days||inputs.strict||inputs.mode;
   $('matchedList').innerHTML=!updated?loading():`<div class="empty">
    ${icon('search')}<h3>${empty?'Add a role or skills':'No matches with these filters'}</h3>
    <p>${empty?'We couldn’t identify a clear target. Enter your job title or a few skills.':broader?'Try more locations and dates while keeping your experience limit.':'Try a broader job title or edit your skills.'}</p>
    <button id="broaden">${empty||!broader?'Edit profile':'Search worldwide · All dates'}</button>
    </div>`;
   if($('broaden'))$('broaden').onclick=()=>{
    if(empty||!broader)return edit();
    Object.assign(inputs,{region:'all',days:0,mode:'',strict:false});
    prefs();rescore();
   };
  }
 }
 function rescore(reset=true){
  if(!profile)return;
  if(reset)pageSize=10;
  $('prefSummary').textContent=[$('region').selectedOptions[0]?.textContent,inputs.mode||'Any work mode',inputs.strict?'Min. stated':''].filter(Boolean).join(' · ');
  for(const button of root.querySelectorAll('[data-period]'))button.setAttribute('aria-pressed',Number(button.dataset.period)===inputs.days);
  if(!indexed&&all.length)indexed=M.index(all,scan,extra);
  rows=M.rank(indexed||[],profile,inputs);
  $('matchTotal').textContent=fmt(rows.length);
  list();
 }
 function draw(){
  statusText();
  $('matchStart').hidden=!!profile;$('matchResults').hidden=!profile;
  if(!profile){recent();return}
  profileView();rescore(false);
 }
 async function read(f,sample=false){
  if(busy||(!f&&!sample))return;
  busy=true;
  issue(sample?'Finding matches…':'Reading the résumé in this browser…');
  root.setAttribute('aria-busy','true');
  for(const id of ['tryDemo','manual','dropResume','changeFile','clearResume','editMatch'])$(id).disabled=true;
  try{
   const [text]=await Promise.all([sample?demo:window.readResume(f),prepare()]);
   const p=M.profile(text,scan);
   setProfile(p,sample?'Sample résumé':f.name);
   if(!p.title&&!p.skills.length)edit();
  }catch(e){
   issue(/^(Choose |This document|Please choose|No readable|Save the text)/.test(e.message)?e.message:'We couldn’t read this file. Try an unlocked text PDF, DOCX or TXT, or enter your details.');
  }finally{
   file.value='';busy=false;root.removeAttribute('aria-busy');
   for(const id of ['tryDemo','manual','dropResume','changeFile','clearResume','editMatch'])$(id).disabled=false;
  }
 }
 function edit(){
  fields.targetTitle.value=profile?.title||'';
  fields.city.value=profile?.location||'';
  fields.experience.value=profile?.years??'';
  fields.skills.value=profile?.skills.join(', ')||'';
  $('formWarning').textContent='';
  $('editorTitle').textContent=profile?'Edit match profile':'What are you looking for?';
  editor.showModal();fields.targetTitle.focus();
 }
 $('profileForm').onsubmit=async e=>{
  e.preventDefault();
  const title=fields.targetTitle.value.trim(),location=fields.city.value.trim(),years=fields.experience.value;
  const raw=fields.skills.value.split(/[,;\n]/).map(v=>v.trim()).filter(Boolean);
  if(!title&&!raw.length){$('formWarning').textContent='Enter a job title or skill.';return}
  try{await prepare()}catch{$('formWarning').textContent='The skills list did not load. Try again.';return}
  if(!editor.open)return;
  const skills=[...new Set(raw.map(v=>{
   const tags=scan(v);return tags.length===1?tags[0]:v.slice(0,55);
  }))].slice(0,40);
  editor.close();
  setProfile({title,location,years,skills},source||'Manual profile',!profile);
 };
 editor.querySelector('.close').onclick=()=>editor.close();
 $('manual').onclick=$('editMatch').onclick=edit;
 $('tryDemo').onclick=()=>read(null,true);
 $('clearResume').onclick=startOver;
 $('dropResume').onclick=$('changeFile').onclick=()=>file.click();
 file.onchange=()=>read(file.files[0]);
 for(const evt of ['dragover','dragleave','drop'])$('dropResume').addEventListener(evt,e=>{
  e.preventDefault();
  $('dropResume').classList.toggle('dragging',evt==='dragover');
  if(evt==='drop')read(e.dataTransfer.files[0]);
 });
 $('profileSkills').onclick=e=>{
  if(busy)return;
  if(e.target.closest('#addSkill')){edit();fields.skills.focus();return}
  const b=e.target.closest('[data-skill]');if(!b)return;
  profile.skills.splice(+b.dataset.skill,1);profileView();rescore();
 };
 $('viewAll').onclick=()=>location.hash='jobs';
 $('resetPrefs').onclick=()=>{prefs(true);rescore()};
 $('prefToggle').onclick=()=>{const b=$('prefToggle');b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true')};
 for(const [id,k] of [['matchMode','mode'],['matchSort','sort'],['region','region'],['exactYears','strict']]){
  $(id).onchange=e=>{inputs[k]=k==='strict'?e.target.checked:e.target.value;rescore()};
 }
 root.querySelector('.period').onclick=e=>{
  const b=e.target.closest('[data-period]');if(!b)return;
  inputs.days=Number(b.dataset.period);rescore();
 };
 $('moreMatches').onclick=()=>{pageSize+=10;list()};
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const {save,open,explain,retry}=b.dataset;
  if(retry!=null){offline=false;draw();load();return}
  if(explain!=null){
   const reason=$('reason-'+explain);
   reason.hidden=!reason.hidden;b.setAttribute('aria-expanded',!reason.hidden);
  }
  if(save!=null){
   const j=profile?rows[save]?.j:latest[save];if(!j)return;
   toggleBookmark(j);b.outerHTML=saveButton(j,save);
  }
  if(open!=null){
   const j=latest[open];
   show(row(j)+'<h2>'+esc(j.t)+'</h2><p>'+esc(j.l)+'</p>'+tags(j)+link(j.u,'View listing & apply','primary'));
  }
 };
 return {draw,age:statusText,refresh(){indexed=null;offline=false},unavailable(){offline=true;if(tab==='matches')draw()}};
};
