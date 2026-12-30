"""Collect limited public vacancy metadata. No personal profiles or application forms."""
from concurrent.futures import ThreadPoolExecutor
import datetime as dt, html, json, re, time, urllib.request, urllib.parse
from pathlib import Path
from threading import Lock

pace = Lock()
last = 0

root = Path(__file__).parent
boards = json.loads((root/'boards.json').read_text())
now = int(time.time())
skills = json.loads((root/'site/skills.json').read_text(encoding='utf8'))
def tokens(text):
    # Preserve C++, C#, .NET, Node.js and similar terms as distinct tokens.
    return re.findall(r'\.net\b|[a-z0-9]+(?:\.[a-z0-9]+)*(?:\+\+|#)?',text.lower())

terms = {}
for label,aliases in skills.items():
    for alias in [label]+aliases:
        parts=tokens(alias)
        terms.setdefault(parts[0],[]).append((parts,label))
for group in terms.values():
    group.sort(key=lambda entry:-len(entry[0]))

def skill_tags(text):
    words=tokens(text[:30000])
    result={}
    i=0
    while i<len(words):
        for parts,label in terms.get(words[i],()):
            if words[i:i+len(parts)]==parts:
                result[label]=None
                i+=len(parts)
                break
        else:i+=1
    return list(result)[:36]
def get(url, body=None, raw=False):
    global last
    if '.myworkdayjobs.com/' in url:
        with pace:
            time.sleep(max(0,last+8-time.monotonic()))
            last=time.monotonic()
    req = urllib.request.Request(url, json.dumps(body).encode() if body else None,
        {'User-Agent':'ConceptXJobs/1.0 (+https://github.com/tiger1247/ConceptX-Jobs)', 'Content-Type':'application/json','Accept':'*/*'})
    with urllib.request.urlopen(req, timeout=22) as res:
        payload = res.read(64000000).decode()
    return payload if raw else json.loads(payload)

def clean(s):
    return ' '.join(re.sub('<[^>]+>', ' ', html.unescape(str(s or ''))).split())
def date(v):
    if isinstance(v,(float,int)): return int(v/1000 if v>1e11 else v)
    for f in (dt.datetime.fromisoformat,lambda x:dt.datetime.strptime(x,'%B %d, %Y')):
        try:
            parsed=f(' '.join(v.split()))
            if parsed.tzinfo is None: parsed=parsed.replace(tzinfo=dt.timezone.utc)
            return int(parsed.timestamp())
        except (ValueError,TypeError,AttributeError): pass
    return 0

def collect(name):
    url = boards[name].rstrip('/')
    host = urllib.parse.urlparse(url).netloc
    slug = url.split('/')[-1]
    jobs = {}
    def add(t,l,u,d=None,desc='',mode='',kind=''):
        if not u or not t or not u.startswith('https://'): return
        t,l=clean(t),clean(l)
        content=clean(desc)
        nums=[int(n) for n in re.findall(r'\b(\d{1,2})(?:\s*[-–to]+\s*\d{1,2})?\+?\s*(?:years?|yrs?)\b(?:\s+of)?\s+(?:\w+\s+){0,4}experience',t+' '+content,re.I) if int(n)<=30]
        work=re.search(r'\b(hybrid|remote|on[- ]?site)\b',str(mode or '')+' '+t+' '+l,re.I)
        ty=re.search(r'\b(intern(?:ship)?|contract(?:or)?|part[- ]?time|full[- ]?time)\b',t+' '+str(kind or ''),re.I)
        jobs[u]=[t,l or 'Location unspecified',u,date(d),min(nums) if nums else None,
            {'hybrid':'Hybrid','remote':'Remote'}.get(work[0].lower(),'On-site') if work else '',
            ('Internship' if ty[0].lower().startswith('intern') else 'Contract' if ty[0].lower().startswith('contract') else 'Part-time' if ty[0].lower().startswith('part') else 'Full-time') if ty else '']
        if content:
            jobs[u].append(skill_tags(content))
    try:
        if 'greenhouse' in host:
            for a in get(f'https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true')['jobs']:
                add(a['title'],(a.get('location') or {}).get('name'),a['absolute_url'],a.get('first_published'),a.get('content'))
        elif 'ashby' in host:
            for a in get('https://api.ashbyhq.com/posting-api/job-board/'+slug)['jobs']:
                if a.get('isListed',True):
                    add(a['title'],a.get('location'),a['jobUrl'],a.get('publishedAt'),a.get('descriptionPlain'),a.get('workplaceType'),a.get('employmentType'))
        elif 'lever' in host:
            for a in get(f'https://api.lever.co/v0/postings/{slug}?mode=json'):
                c=a.get('categories',{})
                add(a['text'],c.get('location'),a['hostedUrl'],a.get('createdAt'),a.get('descriptionPlain','')+str(a.get('lists','')),a.get('workplaceType'),c.get('commitment'))
        elif 'smartrecruiters' in host:
            for query in ['country=in&','']:
                for a in get(f'https://api.smartrecruiters.com/v1/companies/{slug}/postings?{query}limit=100')['content']:
                    l=a.get('location',{})
                    add(a['name'],', '.join(filter(None,[l.get('city'),l.get('region'),(l.get('country') or '').upper()])),f"https://jobs.smartrecruiters.com/{slug}/{a['id']}",a.get('releasedDate'),mode='Remote' if l.get('remote') else '',kind=a.get('typeOfEmployment'))
        elif 'myworkdayjobs' in host:
            for term in ['India','']:
                for a in get(f"https://{host}/wday/cxs/{host.split('.')[0]}/{slug}/jobs",dict(appliedFacets={},limit=20,offset=0,searchText=term))['jobPostings']:
                    s=a.get('postedOn','')
                    days=0 if 'Today' in s else 1 if 'Yesterday' in s else int(re.search(r'\d+',s)[0]) if re.search(r'\d+',s) and '+' not in s else None
                    add(a['title'],a.get('locationsText'),url+a['externalPath'],now-days*86400 if days!=None else None)
        elif name=='Amazon':
            for query in ['country=IND&','']:
                for a in get('https://www.amazon.jobs/en/search.json?'+query+'sort=recent&result_limit=100&offset=0')['jobs']:
                    add(a['title'],a.get('normalized_location') or a.get('location'),url+a['job_path'],a.get('posted_date'),a.get('basic_qualifications'))
        elif name=='Google':
            for query in ['&location=India','']:
                page=get(url+'/jobs/results?sort_by=date&page=1'+query,raw=True)
                data=re.search(r"AF_initDataCallback\(\{key: 'ds:1'.*?data:(.*?), sideChannel:",page,re.S)
                for a in json.loads(data[1])[0]:
                    add(a[1],', '.join(x[0] for x in a[9] if x and x[0]),url+'/jobs/results/'+str(a[0]),(a[13] or a[12] or [None])[0],str(a[4]))
        else:
            location = 'locationId=300000000289360,locationLevel=country,' if name=='JPMorgan Chase' else ''
            for a in get(f'https://{host}/hcmRestApi/resources/latest/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations&finder=findReqs;siteNumber={slug},{location}sortBy=POSTING_DATES_DESC,limit=100,offset=0')['items'][0]['requisitionList']:
                add(a['Title'],a.get('PrimaryLocation'),url+'/job/'+str(a['Id']),a.get('PostedDate'),a.get('ExternalQualificationsStr'))
    except Exception as e:
        print(name,type(e).__name__,str(e)[:75],flush=True)
        if not jobs:return [name,url,None]
    return [name,url,list(jobs.values())]

if __name__=='__main__':
    with ThreadPoolExecutor(6) as pool:
        results=list(pool.map(collect,boards))
    live=sum(bool(x[2]) for x in results)
    print(live,'boards with jobs',sum(len(x[2] or []) for x in results),'jobs')
    if live<75: raise SystemExit('Keeping previous deployment due to low coverage')
    (root/'site/jobs.json').write_text(json.dumps(dict(updated=now,boards=results),ensure_ascii=False,separators=(',',':')),encoding='utf8')
