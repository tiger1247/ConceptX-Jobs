'use strict';
(function(root){
const indianCities='bengaluru|hyderabad|mumbai|pune|chennai|new delhi|delhi|noida|gurugram|kolkata|ahmedabad|jaipur|kochi|coimbatore|mysore|mysuru|trivandrum|thiruvananthapuram|indore|chandigarh|bhubaneswar|nagpur|surat|lucknow|navi mumbai|vadodara|visakhapatnam|patna|thane';
const india=new RegExp('\\b(?:india|ind|'+indianCities+')\\b','i');
const cities=new RegExp('\\b('+indianCities+'|bangalore|gurgaon|india|london|new york|san francisco|san jose|boston|seattle|austin|chicago|berlin|dublin|dubai|paris|amsterdam|toronto|vancouver|singapore|melbourne|sydney|tokyo)\\b','i');
const clean=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/\bbangalore\b/g,'bengaluru').replace(/\bgurgaon\b/g,'gurugram').replace(/\bu\.?s\.?a?\b/g,'united states').replace(/\buk\b/g,'united kingdom').replace(/[-.,/|()\s]+/g,' ').trim();
const words=s=>s.toLowerCase().match(/\.net\b|[a-z0-9]+(?:\.[a-z0-9]+)*(?:\+\+|#)?/g)||[];
const includes=(text,phrase)=>!!phrase&&(' '+text+' ').includes(' '+phrase+' ');
const yearsOf=p=>p.years===''||p.years==null||!Number.isFinite(+p.years)?null:+p.years;
function geography(location){
 const s=clean(location);
 return s+(india.test(s)||/,\s*IN\s*$/.test(location)?' india':'');
}
function vocabulary(dictionary){
 const index=new Map();
 for(const [name,aliases] of Object.entries(dictionary)){
  for(const term of [name,...aliases]){
   const parts=words(term);
   if(!index.has(parts[0]))index.set(parts[0],[]);
   index.get(parts[0]).push({parts,name});
  }
 }
 for(const entries of index.values())entries.sort((a,b)=>b.parts.length-a.parts.length);
 return text=>{
  const tokens=words(text), skills=new Set();
  for(let i=0;i<tokens.length;i++){
   const hit=index.get(tokens[i])?.find(e=>e.parts.every((w,n)=>tokens[i+n]===w));
   if(hit){skills.add(hit.name);i+=hit.parts.length-1}
  }
  return [...skills];
 };
}
const roleWord=/\b(engineer|developer|programmer|architect|designer|researcher|analyst|consultant|scientist|specialist|accountant|officer|administrator|coordinator|teacher|writer|executive|associate|manager|lead|director|recruiter|intern|marketer|strategist|nurse|editor|technician|counsel|planner|auditor|trainer|representative|product owner|devops|sde|swe|sre)\b/i;
const senior=/\b(senior|sr|iii|iv)\b/;
const advanced=/\b(principal|staff|lead|leader|head|director|vp|vice president|chief|distinguished)\b/;
const entry=/\b(entry level|new grad|graduate|fresher|junior|jr|apprentice|intern|internship)\b/;
const category=[
 ['data',/\b(data analyst|analytics analyst|business intelligence|bi analyst|bi developer|power bi|tableau developer|reporting analyst|data insights|decision science|product analyst|analytics specialist|insights analyst|business analytics|data analytics)\b/],
 ['business',/\bbusiness (?:systems? )?analyst\b/],
 ['data engineering',/\b(data engineer|data platform|data warehouse|big data|etl|analytics engineer|data infrastructure|data architect)\b/],
 ['ml',/\b(data scien\w*|machine learning|ml|ai|genai|deep learning|nlp|computer vision|applied scientist)\b/],
 ['testing',/\b(qa|quality assurance|quality engineer|sdet|test engineer|software test|test automation|tester)\b/],
 ['security',/\b(cybersecurity|security|soc analyst)\b/],
 ['ops',/\b(devops|sre|site reliability|infrastructure engineer|platform engineer|cloud engineer|systems engineer)\b/],
 ['design',/\b(product design\w*|ux|ui designer|user experience|interaction design\w*|user interface design\w*)\b/],
 ['product',/\bproduct (?:manager|management|owner|lead|strategy)\b/],
 ['project',/\b(project|program|delivery) (?:manager|management|lead)\b/],
 ['marketing',/\b(marketing|marketer|seo|social media|brand manager|growth manager|paid media)\b/],
 ['sales',/\b(sales|account executive|account manager|business development|salesperson)\b/],
 ['support',/\b(customer (?:success|service|support)|technical support|support engineer)\b/],
 ['finance',/\b(accountant|financial analyst|finance|accounting|fp&a|audit|auditor|tax)\b/],
 ['people',/\b(recruit\w*|talent acquisition|hr|human resources)\b/],
 ['writing',/\b(content writer|copywriter|content strategist|technical writer|editor)\b/],
 ['mobile',/\b(mobile|ios|android|flutter|react native)\b/],
 ['front',/\b(front ?end|react|vue|angular|ui developer|ui engineer)\b/],
 ['full',/\bfull ?stack\b/],
 ['back',/\b(back ?end|server side|java developer|python developer|node js developer|golang developer)\b/],
 ['software',/\b(software|sde|swe|application developer|web developer|programmer|developer)\b/]
];
function role(text){
 const normalized=clean(text).replace(/\bsr\b/g,'senior').replace(/\bjr\b/g,'junior');
 const family=category.find(([,re])=>re.test(normalized))?.[0];
 const terms=normalized.split(' ').filter(t=>t.length>1&&!/^(?:of|for|and|in|the|to|senior|junior|intern|internship|ii|iii|iv|lead|staff|principal|associate|remote|graduate|new|level|entry|fresher|india)$/.test(t));
 return {normalized,family,terms};
}
// Count only explicit experience or non-overlapping month ranges in a work section.
function experience(lines,now){
 const stated=lines.slice(0,28).join('\n').match(/\b(\d{1,2}(?:\.\d)?)\+?\s*(?:years?|yrs?)\b(?:\s+of)?(?:\s+[\w-]+){0,5}\s+exp(?:erience)?\b/i)||
  lines.join('\n').match(/^(?:total |professional |work )?experience\s*[:–-]\s*(\d{1,2}(?:\.\d)?)\+?\s*(?:years?|yrs?)/im);
 if(stated&&+stated[1]<=60)return {years:+stated[1],basis:'stated'};
 const months='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
 const fmt='(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[., /-]+((?:19|20)\\d\\d)';
 const re=new RegExp(fmt+'\\s*(?:to|[-–—])\\s*(?:(present|current|now)|'+fmt+')','gi');
 let on=false;
 const worked=new Set(),current=now.getFullYear()*12+now.getMonth();
 for(const line of lines){
  if(/^(?:(?:relevant|professional|employment|work|career|industry|job) )?(?:experience|employment|history|employment history|work history)[: ]*$/i.test(line))on=true;
  else if(/^(?:education|academic(?: background| history)?|projects?|certifications?|volunteer(?: experience)?|skills?|training|awards?|internships|languages|hobbies|publications)\s*[:]?$/i.test(line))on=false;
  if(!on)continue;
  for(const m of line.toLowerCase().matchAll(re)){
   const from=+m[2]*12+months.indexOf(m[1]);
   const until=m[3]?current:+m[5]*12+months.indexOf(m[4]);
   if(until>current||until<from||until-from>480)continue;
   for(let n=from;n<=until;n++)worked.add(n);
  }
 }
 if(worked.size)return {years:Math.floor(worked.size/12*10)/10,basis:'dates'};
 if(/\b(?:fresher|no (?:prior |work )?experience|recent graduate)\b/i.test(lines.slice(0,10).join(' ')))return {years:0,basis:'entry'};
 return {years:'',basis:''};
}
function profile(text,scan,now=new Date()){
 const lines=text.normalize('NFKC').split(/\r?\n/).map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean);
 const head=lines.slice(0,12).join('\n');
 const location=head.match(/^(?:location|city|based in|address)\s*[:\-]\s*([^\n|•@]{2,70})/im)?.[1]?.split(',')[0].trim()||head.match(cities)?.[1]||'';
 let title=head.match(/^(?:target role|desired role|current (?:role|position|title)|role|job title|designation)\s*[:\-]\s*([^|\n•@]{2,70})/im)?.[1]||'';
 if(!title){
  for(const line of lines.slice(0,26)){
   const pieces=line.split(/[|•·\t]|\s[–—-]\s|\s+at\s+|\s+@\s+|\s+with\s+|\s*,\s+/i);
   const hit=pieces.map(s=>s.trim()).find(s=>roleWord.test(s)&&s.split(' ').length<=7&&!/[:@\d]|https|experience|\b(?:seeking|worked|managed|team of|looking|as a|collaborated|years|passionate|graduated)\b/i.test(s));
   if(hit){title=hit;break}
  }
 }
 const sanitized=lines.join('\n').replace(/https?:\/\/\S+|\S+@\S+/gi,' ').replace(/\bGo(?=\s*(?:[,;|/]|$))/gm,'Golang');
 const skills=scan(sanitized).slice(0,36);
 return {title:title.trim(),location,skills,...experience(lines,now)};
}
const developer=['front','back','full','mobile','software'];
const generic=/^(?:engineer|developer|analyst|manager|director|consultant|specialist|associate|designer|executive|officer|assistant|data|business|support|software|technology|technical|product|scientist)$/;
function relation(a,b){
 if(!a.normalized)return '';
 // Explicit job families take precedence over generic words like "engineer" or "manager".
 if(a.family&&b.family&&a.family!==b.family){
  if([a.family,b.family].every(f=>['data','business'].includes(f)))return 'related';
  if([a.family,b.family].every(f=>developer.includes(f))&&[a.family,b.family].some(f=>f==='software'||f==='full'))return 'related';
  return '';
 }
 if(a.terms.length&&a.terms.every(t=>b.terms.includes(t)))return 'direct';
 if(a.family&&a.family===b.family)return 'similar';
 const core=a.terms.filter(t=>!generic.test(t));
 if(core.length&&core.every(t=>b.terms.includes(t)))return 'similar';
 return '';
}
function index(jobs,scan,supplement={}){
 const seen=new Set(),data=[];
 for(const j of jobs){
  const id=j.u.split('#')[0].replace(/[?&](utm_\w+|gh_src|source|ref)=[^&]*/gi,'');
  if(seen.has(id))continue;
  seen.add(id);
  const tags=Array.isArray(j.skills)?j.skills:supplement[j.u];
  data.push({j,role:role(j.t),loc:geography(j.l),skills:new Set([...scan(j.t),...(Array.isArray(tags)?tags.filter(v=>typeof v==='string'):[])])});
 }
 return data;
}
function rank(data,p,{days=30,region='all',mode='',sort='fit',now=Date.now()/1000,strict=false}={}){
 const desired=role(p.title),years=yearsOf(p),city=clean(p.location?.split(',')[0]);
 const skills=[...new Set(p.skills||[])].filter(w=>w.length>1&&w.length<=55);
 const capable=advanced.test(desired.normalized)||senior.test(desired.normalized);
 const rows=[];
 for(const item of data){
  const {j,loc,role:target}=item;
  const age=j.date?(now-j.date)/86400:Infinity;
  if(age< -1||days>0&&age>days)continue;
  if(mode&&j.mode!==mode)continue;
  const nearby=includes(loc,city);
  if(region==='city'&&!nearby||region==='india'&&!includes(loc,'india'))continue;
  const text=target.normalized;
  if(years!=null&&j.min!=null&&j.min>years)continue;
  if(strict&&j.min==null)continue;
  if(years!=null&&((years<5&&advanced.test(text))||(years<4&&senior.test(text)&&!capable&&j.min==null)))continue;
  if(entry.test(desired.normalized)&&(advanced.test(text)||senior.test(text)))continue;
  if(years!=null&&years>=3&&entry.test(text)&&!entry.test(desired.normalized))continue;
  if(/\b(?:manager|head|director|vp|chief)\b/.test(text)&&desired.normalized&&!/\b(manager|head|director|vp|chief|lead|management|executive)\b/.test(desired.normalized))continue;
  const type=relation(desired,target);
  const hits=skills.filter(k=>item.skills.has(k)||(!/[+.#]/.test(k)&&includes(text,clean(k))));
  if(!type){
   // A location, seniority level or shared generic word cannot create a match.
   if(desired.normalized&&desired.family&&target.family)continue;
   if(desired.normalized&&hits.length<3)continue;
   if(hits.length<2&&!hits.some(k=>item.skills.has(k)&&includes(text,clean(k))))continue;
  }
  if(type==='related'&&!hits.length&&desired.family!=='software')continue;
  if(type==='related'&&desired.family!=='software'&&target.family==='software'&&!hits.some(k=>!['Git','Agile','Jira','SQL','Excel','Linux'].includes(k)))continue;
  const levelFit=years!=null&&j.min!=null;
  // Prefer recent postings within a title/skill match. Age alone never qualifies a role.
  const fresh=age<=1?25:age<=7?22:age<=14?15:age<=21?8:age<=30?3:age<=90?1:0;
  const base={direct:45,similar:34,related:23,'':9}[type];
  const strong=(type==='direct'&&hits.length>=1||type==='similar'&&hits.length>=2);
  const score=base+Math.min(hits.length,5)*5+(nearby?9:0)+(levelFit?5:0)+fresh+(strong?7:0)+
   (years!=null&&years<2&&entry.test(text)?8:0)-
   (years!=null&&years>=6&&j.min!=null&&years-j.min>4?5:0);
  rows.push({j,type,hits,nearby,score,levelFit,strong});
 }
 rows.sort((a,b)=>sort==='date'?b.j.date-a.j.date||b.score-a.score:b.score-a.score||b.j.date-a.j.date);
 return rows;
}
const api={vocabulary,profile,index,rank,geography,clean,role};
if(typeof module==='object')module.exports=api;
else root.ResumeMatch=api;
})(globalThis);
