"""Collect openly licensed, botanically labelled photographs for visual review."""
import concurrent.futures, html, json, re, time, urllib.parse, urllib.request
from pathlib import Path

plants=json.loads(Path('data/restoration-plants.json').read_text(encoding='utf-8'))
folder=Path('qa/restoration-sourcing');folder.mkdir(parents=True,exist_ok=True)
overrides={2:'Justicia beddomei',27:'Ocimum tenuiflorum',51:'Senna siamea',123:'Shorea tumbugaia',140:'Ficus drupacea'}

def get(url):
    req=urllib.request.Request(url,headers={'User-Agent':'PrachurjaPhotoResearch/1.0 (https://prachurja.in)'})
    with urllib.request.urlopen(req,timeout=30) as r:return r.read()

def plain(value):return html.unescape(re.sub('<[^>]+>','',value or '')).strip()

def source(p):
    index=int(p['sku'].split('-')[-1]); query=overrides.get(index,p['botanicalName'])

    params={'action':'query','generator':'search','gsrsearch':f'"{query}" filetype:bitmap -filetype:svg','gsrnamespace':6,'gsrlimit':10,'prop':'imageinfo','iiprop':'url|size|extmetadata','iiurlwidth':960,'format':'json'}
    cache=folder/(p['sku']+'.json')
    try:
        if cache.exists():
            cached=json.loads(cache.read_text(encoding='utf8'))
            if cached.get('candidates') and cached.get('query')==query:return cached
        category={'action':'query','generator':'categorymembers','gcmtitle':'Category:'+query,'gcmtype':'file','gcmlimit':30,'prop':'imageinfo','iiprop':'url|size|extmetadata','iiurlwidth':960,'format':'json'}
        raw=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(category)))
        if not raw.get('query',{}).get('pages'):
            for attempt in range(4):
                raw=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params)))
                if 'error' not in raw:break
                time.sleep(2+attempt*2)
        if 'error' in raw:raise ValueError(raw['error']['code'])
        candidates=[]
        for page in raw.get('query',{}).get('pages',{}).values():
            info=(page.get('imageinfo') or [{}])[0]; meta=info.get('extmetadata',{})
            v=lambda k:plain(meta.get(k,{}).get('value',''))
            if not info.get('thumburl') or not v('LicenseShortName'):continue
            item={'title':page['title'],'sourceUrl':info.get('descriptionurl'),'downloadUrl':info['thumburl'],'width':info.get('width'),'height':info.get('height'),'description':v('ImageDescription'),'categories':v('Categories'),'author':v('Artist'),'license':v('LicenseShortName'),'licenseUrl':v('LicenseUrl')}
            text=(item['title']+' '+item['description']+' '+item['categories']).lower()
            score=20 if query.lower() in text else 0
            if query.lower() in item['title'].lower():score+=40
            score-=sum(25 for word in ['blanco','bhl','herbarium','illustration','plate','drawing','pollen','book','stamp','seed','bark'] if word in item['title'].lower())
            score+=5 if 'habit' in item['description'].lower() else 0
            score-=sum(12 for word in ['herbarium','illustration','distribution','seedling','pollen','dried','map','plate','drawing','flickr','seeds'] if word in text)
            score+=3 if info['width']>800 and info['height']>600 else -5
            item['score']=score;candidates.append(item)
        candidates.sort(key=lambda c:c['score'],reverse=True)
        result={'sku':p['sku'],'commonName':p['commonName'],'botanicalName':p['botanicalName'],'query':query,'candidates':candidates}
        cache.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
        print(p['sku'],len(candidates),candidates[0]['title'] if candidates else 'NONE',flush=True)
        return result
    except Exception as e:
        print(p['sku'],'ERROR',str(e),flush=True);return {'sku':p['sku'],'query':query,'error':str(e),'candidates':[]}

with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:results=list(pool.map(source,plants))
(folder/'candidates.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
print('TOTAL',len(results),'WITH CANDIDATES',sum(bool(r['candidates']) for r in results))


