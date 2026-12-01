import json,re,sys
from pathlib import Path

def sql(v):
    if v is None: return 'null'
    if isinstance(v,(int,float)): return str(v)
    return "'"+str(v).replace("'","''")+"'"

plants=json.loads(Path('data/plant-catalogue-private.json').read_text(encoding='utf-8'))
text="""alter table public.catalog_plants add column if not exists details jsonb not null default '{}'::jsonb;
alter table public.catalog_plants drop constraint if exists catalog_plants_layer_check;
alter table public.catalog_plants add constraint catalog_plants_layer_check check (layer in ('Core Low-Light Balcony Foliage','Native Flowering & Ayurvedic Species','Dedicated Vastu Indoor & Balcony Species'));
"""
fields=['id','commonName','botanicalName','localName','layer','region','installation','sunlight','rootingPotSize','finalPotSize','careNotes','recommendedNurseries','sku','wholesaleCost','retailBundlePrice','ayurvedicPartUsed','householdPreparation','imageUrl']
cols=[re.sub(r'[A-Z]',lambda m:'_'+m[0].lower(),k) for k in fields]+['plant_size','price','sort_order','details']
for i,p in enumerate(plants):
    details={k:p.get(k,'') for k in ['vastuCompliance','vastuDirection','vastuBenefit','flowerProperties']}
    vals=[p.get(k,'') for k in fields]+[p['finalPotSize'],p['retailBundlePrice'],i+1,json.dumps(details,ensure_ascii=False)]
    updates=', '.join(f'{c}=excluded.{c}' for c in cols if c!='id')
    text+='insert into public.catalog_plants ('+', '.join(cols)+') values ('+', '.join(sql(v) for v in vals)+') on conflict (id) do update set '+updates+', updated_at=now();\n'
Path(sys.argv[1]).write_text(text,encoding='utf-8')
