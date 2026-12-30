"""Supplement the existing public feed locally until the enriched collector is published."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json, sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from collect import boards, collect, root

if __name__=='__main__':
    enabled=[n for n,url in boards.items() if not any(x in url for x in ('myworkdayjobs.com','smartrecruiters.com'))]
    tags={}
    with ThreadPoolExecutor(5) as pool:
        for _, _, rows in pool.map(collect,enabled):
            for row in rows or []:
                if len(row)>7 and row[7]:
                    tags[row[2]]=row[7]
    print(len(tags),'public postings with recognized skills',flush=True)
    if not tags: raise SystemExit(1)
    temp=root/'site/skill-index.json.tmp'
    temp.write_text(json.dumps(tags,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    temp.replace(root/'site/skill-index.json')
