import json,re,subprocess
from pathlib import Path
sql=Path('supabase/migrations/20260825143000_categorize_full_plant_catalogue.sql').read_text(encoding='utf8')
layers=re.findall(r"\(\d, '([^']+)', '(\[.*?\])'::jsonb\)",sql)
rows=[]
for layer,names in layers:
    for botanical in json.loads(names):
        rows.append({'id':re.sub('[^a-z0-9]+','-',botanical.lower()).strip('-'),'sku':f'PRC-REST-{len(rows)+1:03d}','botanicalName':botanical,'commonName':botanical,'layer':layer,'imageUrl':'/images/plant-photo-unavailable.svg','description':'','active':True,'sortOrder':len(rows)+1})
assert len(rows)==150 and len({r['id'] for r in rows})==150
Path('data/restoration-plants.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print({layer:sum(r['layer']==layer for r in rows) for layer,_ in layers})
