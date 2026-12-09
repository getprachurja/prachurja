"""Import every visual catalogue sheet and embedded image without altering the source."""
import json
import re
import sys
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

w = load_workbook(sys.argv[1], data_only=False)
master = w.worksheets[0]
old = {p['sku']: p for p in json.loads(Path('data/plant-catalogue.json').read_text(encoding='utf-8'))}
images = Path('public/images/balcony'); images.mkdir(parents=True, exist_ok=True)
plants = []
for row in master.iter_rows(min_row=5, max_row=59, values_only=True):
    n = row[0]
    sku = row[12]
    p = dict(old.get(sku, {}))
    p.update(dict(zip(['commonName','botanicalName','localName','region','installation','sunlight','rootingPotSize','finalPotSize','careNotes','recommendedNurseries','sku','wholesaleCost','retailBundlePrice','vastuCompliance','vastuDirection','vastuBenefit'], row[2:18])))
    p['id'] = p.get('id') or re.sub('[^a-z0-9]+','-',p['commonName'].lower()).strip('-')
    p['layer'] = 'Core Low-Light Balcony Foliage' if n <= 30 else 'Native Flowering & Ayurvedic Species' if n <= 45 else 'Dedicated Vastu Indoor & Balcony Species'
    p.setdefault('ayurvedicPartUsed',''); p.setdefault('householdPreparation','')
    p['imageUrl'] = f'/images/balcony/{sku.lower()}.png'
    photo_manifest=Path('data/plant-photo-sources.json')
    if photo_manifest.exists():
        photo=next((item for item in json.loads(photo_manifest.read_text(encoding='utf8')) if item['sku']==sku),None)
        if photo:p['imageUrl']=photo['imageUrl']
    plants.append(p)
for image in master._images:
    plant = plants[image.anchor._from.row - 4]
    (images / f"{plant['sku'].lower()}.png").write_bytes(image._data())
for row in w['Native & Ayurvedic Species'].iter_rows(min_row=5,max_row=19,values_only=True):
    p = next(p for p in plants if p['botanicalName'] == row[3])
    p.update(flowerProperties=row[5], ayurvedicPartUsed=row[12], householdPreparation=row[13])

combos=[]
seo={r[0]:r for r in w['Website SEO & Care Cards'].iter_rows(min_row=5,max_row=12,values_only=True)}
for rownum in range(5,13):
    row=[c.value for c in w['Vastu Combo Packages'][rownum]]
    refs=re.findall(r'!O(\d+)',row[7])
    included=[plants[int(r)-5] for r in refs]
    retail=sum(p['retailBundlePrice'] for p in included)
    cost=sum(p['wholesaleCost'] for p in included)
    price=int((Decimal(retail)*Decimal('0.9')).quantize(Decimal('1E1'),rounding=ROUND_HALF_UP))-1
    copy=seo[row[0]]
    listed=re.findall(r'PRC-(?:FOL|AYU|VAS)-\d+',row[3])
    combo={'sku':row[0],'name':row[1],'zone':row[2],'includedText':row[3],'hardware':row[4],'light':row[5],'wholesaleCost':cost,'individualRetailTotal':retail,'price':price,'grossMargin':price-cost,'grossMarginPercent':(price-cost)/price,'plantSkus':[p['sku'] for p in included],'needsConfirmation':listed!=[p['sku'] for p in included],'slug':copy[1],'seoTitle':copy[2],'metaDescription':copy[3],'keywords':copy[4],'description':copy[5],'highlights':copy[6],'care':copy[7],'placementNote':copy[8],'image':included[0]['imageUrl']}
    combos.append(combo)

def cell_value(cell):
    value=cell.value
    if cell.data_type!='f': return value
    return {'formula':value}

sheets=[]
for sheet in w:
    sheets.append({'name':sheet.title,'rows':[[cell_value(c) for c in row] for row in sheet]})
legacy = load_workbook(sys.argv[2], data_only=False) if len(sys.argv)>2 else None
workbooks = [{'name':Path(sys.argv[1]).name, 'sheets':sheets}]
legacy_tips=[]
if legacy:
    legacy_sheets=[{'name':s.title,'rows':[[cell_value(c) for c in row] for row in s]} for s in legacy]
    workbooks.insert(0,{'name':Path(sys.argv[2]).name,'sheets':legacy_sheets})
    current_tips={r[2] for r in list(w['Summary & Pot Guide'].values)[4:10]}
    legacy_tips=[{'potSize':r[0],'usage':r[2]} for r in list(legacy['Summary & Pot Guide'].values)[4:10] if r[2] not in current_tips]
data={'plants':len(plants),'combos':combos,'sheets':sheets,'addOns':[{'id':'brass-macrame-hooks','name':'Brass/macrame ceiling hooks','price':149},{'id':'organic-booster-pack','name':'Neem-cake + seaweed organic booster pack','price':199},{'id':'reservoir-inserts','name':'Self-watering reservoir inserts','price':299}]}
data['workbooks']=workbooks
data['legacyPotGuide']=legacy_tips
Path('data/plant-catalogue-private.json').write_text(json.dumps(plants,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
Path('data/plant-catalogue.json').write_text(json.dumps([{k:v for k,v in p.items() if k!='wholesaleCost'} for p in plants],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
Path('data/balcony-workbook-source.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
data.pop('workbooks')
for combo in data['combos']:
    for key in ['wholesaleCost','grossMargin','grossMarginPercent']: combo.pop(key)
data['sheets'] = [dict(s,rows=[r for r in s['rows']]) for s in sheets if s['name'] not in ['Prachurja Balcony Catalogue','Website SEO & Care Cards']]
data['sheets'] = [dict(s,rows=[r[:6]+[None]*5 if s['name']=='Vastu Combo Packages' and 4<=i<=12 else r[:1]+[None]+r[2:] if s['name']=='Summary & Pot Guide' and i>=26 else r for i,r in enumerate(s['rows'])]) for s in data['sheets']]
Path('data/balcony-guide.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'Imported {len(plants)} plants, {len(combos)} combos, {len(sheets)} sheets, {len(list(images.glob("*.png")))} photos')
