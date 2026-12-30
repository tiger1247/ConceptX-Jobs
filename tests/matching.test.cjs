const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../site/matcher');
const scan=M.vocabulary(require('../site/skills.json'));
const now=1800000000;
const profile=M.profile('Ananya Sen\nData Analyst\nBengaluru, India\n3+ years of experience\nSQL, Python, Excel',scan);
const make=(t,id,days=2,min=null,skills=[],l='Bangalore, India',mode='')=>({t,n:'Example',l,u:'https://example.org/'+id,date:now-days*86400,min,skills,mode});
const run=(jobs,p=profile,options={})=>M.rank(M.index(jobs,scan),p,{now,...options});

test('extracts only matching signals and respects token boundaries and aliases',()=>{
 assert.deepEqual(profile,{title:'Data Analyst',location:'Bengaluru',skills:['SQL','Python','Excel'],years:3,basis:'stated'});
 assert.deepEqual(scan('NoSQL, PostgreSQL, C#, C++, JavaScript, ReactJS, K8s, Spark'),['NoSQL','PostgreSQL','C#','C++','JavaScript','React','Kubernetes','Spark']);
 assert.deepEqual(scan('excellent, Oracle, Javac, agilely, PowerBI, JS, .NET'),['Oracle','Power BI','JavaScript','.NET']);
 const p=M.profile('Jordan Doe | Senior Front-End Developer\njordan@example.invalid\nSan Francisco CA\n4 years of software development experience\nCSS, HTML, TypeScript',scan);
 assert.equal(p.title,'Senior Front-End Developer');assert.equal(p.location,'San Francisco');assert.equal(p.years,4);
 assert.doesNotMatch(JSON.stringify(p),/Jordan|@example/);
});

test('estimates experience without overlapping jobs or counting academic years',()=>{
 const sample='Work experience\nProduct Designer\nJan 2020 - Dec 2021\nJune 2021 - Dec 2022\nEducation\nJan 2014 - May 2018';
 assert.equal(M.profile(sample,scan).years,3);
 assert.equal(M.profile('Experience\nJun 2023 – Present',scan,new Date(2024,4,1)).years,1);
 assert.equal(M.profile('Education\nJan 2017 - Sep 2020',scan).years,'');
 assert.equal(M.profile('Fresher\nSoftware Developer\nJavaScript',scan).years,0);
});

test('requires actual role or skill evidence, excludes senior or over-minimum roles',()=>{
 const results=run([make('Hardware Engineer',1),make('Senior Data Analyst',2),make('Data Analyst',3,1,4),make('Operations Manager',4),make('Data Scientist',5,1,2,['SQL','Excel','Python']),make('Data Analyst',6,1,2,['SQL','Python'])]);
 assert.equal(results.length,1);
 const [hit]=results;assert.deepEqual(hit.hits,['SQL','Python']);assert.ok(hit.strong&&hit.nearby&&hit.levelFit);
 assert.equal(run([make('Data Analyst',2)],{...profile,title:'',skills:[]}).length,0);
 assert.equal(run([make('JavaScript Developer',3)],{...profile,title:'',skills:['Java']}).length,0);
});

test('deduplicates, respects date filters, location, mode and known minimum',()=>{
 const first=make('Data Analyst',1,2,2,['SQL'],'Bangalore, IN','Hybrid');
 const jobs=[first,{...first,u:first.u+'?utm_source=test'},make('Data Analyst',2,29,null,[],'Pune'),make('Data Analyst',3,33),make('Data Analyst',4,1,null,[],'London'),{...make('Data Analyst',5),date:0}];
 assert.equal(run(jobs).length,3);
 assert.equal(run(jobs,profile,{region:'city'}).length,1);
 assert.equal(run(jobs,profile,{region:'india'}).length,2);
 assert.equal(run(jobs,profile,{days:7}).length,2);
 assert.equal(run(jobs,profile,{mode:'Hybrid'}).length,1);
 assert.equal(run(jobs,profile,{strict:true}).length,1);
 assert.equal(run(jobs,profile,{days:0}).length,5);
});
test('prefers recent comparable openings and supports chronological ordering',()=>{
 const jobs=[make('Data Analyst',1,26,3,['SQL','Excel']),make('Data Analyst',2,3,3,['SQL','Excel']),make('Business Analyst',3,1,1,['SQL'])];
 assert.equal(run(jobs)[0].j.u,jobs[1].u);
 assert.equal(run(jobs,profile,{sort:'date'})[0].j.u,jobs[2].u);
 assert.deepEqual(run(jobs,profile,{days:1}).map(x=>x.j.u),[jobs[2].u]);
});
test('old snapshots can use a local description index, and new tags take precedence',()=>{
 const j=make('Data Analyst',1);delete j.skills;
 const external={[j.u]:['Python']};
 const data=M.index([j],scan,external);
 assert.deepEqual(M.rank(data,profile,{now})[0].hits,['Python']);
 const newer=M.index([{...j,skills:['Excel']}],scan,external);
 assert.deepEqual(M.rank(newer,profile,{now})[0].hits,['Excel']);
});
test('a front-end engineer can find related listings without pulling in unrelated engineers',()=>{
 const p=M.profile('Frontend Developer\nLocation: Pune\nReact, JavaScript, CSS',scan);
 const jobs=[make('Frontend Engineer',1),make('Full Stack Developer',2,2,1,['React']),make('Mechanical Engineer',3),make('Backend Engineer',4,1,1,['JavaScript'])];
 assert.deepEqual(run(jobs,p).map(x=>x.j.u),[jobs[0].u,jobs[1].u]);
});
