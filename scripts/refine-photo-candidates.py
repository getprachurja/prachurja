import html,json,re,urllib.parse,urllib.request
from pathlib import Path
folder=Path('qa/photo-sourcing')
rows=json.loads((folder/'candidates.json').read_text(encoding='utf8'))
row=rows[12]
title='File:Maranta leuconeura var. erythroneura f10.jpg'
params={'action':'query','titles':title,'prop':'imageinfo','iiprop':'url|size|extmetadata','iiurlwidth':960,'format':'json'}
req=urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params),headers={'User-Agent':'PrachurjaPhotoResearch/1.0 (https://prachurja.in)'})
raw=json.loads(urllib.request.urlopen(req,timeout=30).read());page=next(iter(raw['query']['pages'].values()));i=page['imageinfo'][0];m=i['extmetadata']
plain=lambda k:html.unescape(re.sub('<[^>]+>','',m.get(k,{}).get('value',''))).strip()
c={'title':title,'sourceUrl':i['descriptionurl'],'downloadUrl':i['thumburl'],'width':i['width'],'height':i['height'],'description':plain('ImageDescription'),'categories':plain('Categories'),'author':plain('Artist'),'license':plain('LicenseShortName'),'licenseUrl':plain('LicenseUrl'),'score':100}
row['candidates']=[x for x in row['candidates'] if x['title']!=title]+[c]
(folder/'candidates.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf8')
choices=json.loads(Path('data/plant-photo-selections.json').read_text());choices['13']=len(row['candidates'])-1;choices['6']=7
Path('data/plant-photo-selections.json').write_text(json.dumps(choices)+'\n')
