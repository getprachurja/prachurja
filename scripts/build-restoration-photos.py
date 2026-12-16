"""Build the restoration reference-photo manifest from reviewed Commons candidates."""
import concurrent.futures, json, time, urllib.request
from pathlib import Path

plants=json.loads(Path('data/restoration-plants.json').read_text(encoding='utf8'))
research=json.loads(Path('qa/restoration-sourcing/candidates.json').read_text(encoding='utf8'))
# Explicit choices avoid illustrations, wildlife-focused shots, damaged specimens and AI uploads.
choices={11:1,18:1,29:1,42:1,47:2,65:2,66:1,69:1,70:0,71:2,76:11,78:8,79:3,89:1,92:2,98:5,110:2,111:2,112:1,120:1,122:11,130:1,138:1,139:4,143:1,145:3,150:2}
choices.update({9:24,14:6,16:1,20:6,24:5,28:6,43:3,55:9,57:3,63:4,65:3,91:3,96:6,103:3,106:9,113:6,116:4,126:5,129:1,135:5,142:4,143:2,146:1})
choices.update({14:4,15:6,88:2,95:2,103:4,110:4,123:4})
aliases={1:('Justicia adhatoda','https://powo.science.kew.org/results?q=Adhatoda%20vasica'),2:('Justicia beddomei','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:44990-1'),27:('Ocimum tenuiflorum','https://powo.science.kew.org/taxon/30252269-2'),30:('Premna serratifolia','https://powo.science.kew.org/results?q=Premna%20integrifolia'),51:('Senna siamea','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:485222-1'),87:('Woodfordia fruticosa','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:554289-1'),111:('Madhuca longifolia var. latifolia','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:787489-1'),140:('Ficus drupacea','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:853262-1')}
aliases.update({91:('Senegalia catechu','https://powo.science.kew.org/taxon/77089268-1'),123:('Shorea tumbugaia','https://indiaflora-ces.iisc.ac.in/FloraPeninsular/herbsheet.php?cat=7&id=3492'),146:('Mammea suriga (Buch.-Ham. ex Roxb.) Kosterm.','https://mpns.science.kew.org/mpns-portal/plantDetail?dbs=wcsCmp&plantId=2372383')})
downloads=Path('qa/restoration-sourcing/downloads');downloads.mkdir(exist_ok=True)
previous={entry['sku']:entry for entry in json.loads(Path('data/restoration-photo-sources.json').read_text(encoding='utf8'))}
manifest=[]
for plant,row in zip(plants,research):
    n=int(plant['sku'][-3:])
    if not row['candidates']:print('MISSING',plant['sku'],plant['botanicalName']);continue
    chosen=dict(row['candidates'][choices.get(n,0)])
    alias=aliases.get(n)
    chosen.update(sku=plant['sku'],botanicalName=plant['botanicalName'],commonName=plant['commonName'],imageUrl='/images/restoration-plants/'+plant['sku'].lower()+'.webp',matchLevel='Botanical species reference',caption=f"Botanical reference for {plant['botanicalName']}; not the exact nursery specimen or delivery size.")
    if alias:chosen.update(identifiedAs=alias[0],taxonomySource=alias[1],caption=f"Botanical reference labelled {alias[0]}; the original catalogue name {plant['botanicalName']} is retained. See the botanical name reference below. Not the exact nursery specimen.")
    plant['imageUrl']=chosen['imageUrl'];manifest.append(chosen)

def download(entry):
    target=downloads/(entry['sku'].lower()+'.jpg')
    if target.exists() and previous.get(entry['sku'],{}).get('title')==entry['title']:return
    for attempt in range(5):
        try:
            request=urllib.request.Request(entry['downloadUrl'],headers={'User-Agent':'PrachurjaPhotoResearch/1.0 (https://prachurja.in)'})
            with urllib.request.urlopen(request,timeout=50) as response:target.write_bytes(response.read())
            return
        except Exception as error:
            if attempt==4:raise
            time.sleep(2+attempt*3)
    print('downloaded',entry['sku'],flush=True)

with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(download,manifest))
Path('data/restoration-plants.json').write_text(json.dumps(plants,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
Path('data/restoration-photo-sources.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Downloaded',len(manifest),'review candidates')
