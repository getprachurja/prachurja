"""Synchronize the reviewed SKU/photo assignments without changing catalogue facts."""
import json,sys
from pathlib import Path
photos=json.loads(Path('data/plant-photo-sources.json').read_text(encoding='utf8'))
by_sku={p['sku']:p for p in photos}
for filename in ['data/plant-catalogue.json','data/plant-catalogue-private.json']:
    path=Path(filename);rows=json.loads(path.read_text(encoding='utf8'))
    for row in rows:row['imageUrl']=by_sku[row['sku']]['imageUrl']
    path.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
for filename in ['data/balcony-guide.json','data/balcony-workbook-source.json']:
    path=Path(filename);data=json.loads(path.read_text(encoding='utf8'))
    for combo in data['combos']:combo['image']=by_sku[combo['plantSkus'][0]]['imageUrl']
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
if len(sys.argv)>1:
    statements=["-- Pin each catalogue SKU to its reviewed botanical reference photo."]
    for p in photos:
        q=lambda s:"'"+s.replace("'","''")+"'"
        statements.append(f"update public.catalog_plants set image_url={q(p['imageUrl'])}, updated_at=now() where sku={q(p['sku'])};")
    Path(sys.argv[1]).write_text('\n'.join(statements)+'\n',encoding='utf8')
print('Applied',len(photos),'reviewed photo assignments')
