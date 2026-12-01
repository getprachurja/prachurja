"""Fail if either source workbook or its plant fields have been lost in the website import."""
import json
from pathlib import Path
from openpyxl import load_workbook

paths=[Path(r'E:\Prachurja_Mumbai_Balcony_Catalogue_Complete.xlsx'),Path(r'E:\Prachurja_Mumbai_Balcony_Visual_Catalogue_With_Photos.xlsx')]
archive=json.loads(Path('data/balcony-workbook-source.json').read_text(encoding='utf-8'))
plants={p['sku']:p for p in json.loads(Path('data/plant-catalogue-private.json').read_text(encoding='utf-8'))}
fields=['commonName','botanicalName','localName','region','installation','sunlight','rootingPotSize','finalPotSize','careNotes','recommendedNurseries','sku','wholesaleCost','retailBundlePrice']
checks=[]
for path in paths:
    book=load_workbook(path,data_only=False)
    saved=next(b for b in archive['workbooks'] if b['name']==path.name)
    assert len(saved['sheets'])==len(book.worksheets)
    count=0
    for sheet in book:
        saved_sheet=next(s for s in saved['sheets'] if s['name']==sheet.title)
        for ri,row in enumerate(sheet):
            for ci,cell in enumerate(row):
                value={'formula':cell.value} if cell.data_type=='f' else cell.value
                assert saved_sheet['rows'][ri][ci]==value,(path.name,sheet.title,cell.coordinate)
                if value is not None:count+=1
    visual='Visual' in path.name
    master=book.worksheets[0]
    for row in master.iter_rows(min_row=5,max_row=59 if visual else 49,values_only=True):
        offset=2 if visual else 1
        p=plants[row[12 if visual else 11]]
        for i,key in enumerate(fields):
            assert p[key]==row[i+offset],(path.name,p['sku'],key)
    checks.append({'workbook':path.name,'sheets':len(book.worksheets),'preservedNonemptyCells':count,'plantRowsVerified':55 if visual else 45})
assert len(archive['combos'])==8
print(json.dumps({'status':'PASS','sources':checks,'comboPackages':8,'legacyPotTips':len(archive['legacyPotGuide'])},indent=2))
