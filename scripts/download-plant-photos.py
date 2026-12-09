import concurrent.futures, hashlib, json, urllib.request
from pathlib import Path

candidates=json.loads(Path('qa/photo-sourcing/candidates.json').read_text(encoding='utf8'))
choices=json.loads(Path('data/plant-photo-selections.json').read_text())
folder=Path('qa/photo-sourcing/downloads');folder.mkdir(parents=True,exist_ok=True)

def download(row):
    n=int(row['sku'].split('-')[-1]);c=dict(row['candidates'][choices[str(n)]])
    file=folder/(row['sku'].lower()+'.jpg')
    if True:
        req=urllib.request.Request(c['downloadUrl'],headers={'User-Agent':'PrachurjaPhotoResearch/1.0 (https://prachurja.in)'})
        with urllib.request.urlopen(req,timeout=45) as response:file.write_bytes(response.read())
    c.update(sku=row['sku'],botanicalName=row['botanicalName'],commonName=row['commonName'],imageUrl=f"/images/plant-photos/{row['sku'].lower()}.webp",matchLevel='genus' if n==29 else 'species-reference' if n==47 else 'named-cultivar' if n in [13,49,51,55] else 'species',caption='Phalaenopsis cultivar reference; exact species/cultivar not specified in catalogue.' if n==29 else 'Saraca asoca species reference; dwarf nursery form is not verified by this photo.' if n==47 else 'Botanically labelled reference photograph; supplied plant size, pot and growth may vary.')
    c.pop('score',None)
    print(row['sku'],len(file.read_bytes()),c['title'],flush=True)
    return c

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:photos=list(pool.map(download,candidates))
Path('data/plant-photo-sources.json').write_text(json.dumps(photos,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
