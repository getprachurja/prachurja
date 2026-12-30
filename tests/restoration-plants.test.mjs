import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const read = path => readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
const plants = JSON.parse(read('data/restoration-plants.json'));

test('original 150 planting entries are restored without changing their names or layers',()=>{
  const migration=read('supabase/migrations/20260825143000_categorize_full_plant_catalogue.sql');
  const expected=[...migration.matchAll(/\(\d, '([^']+)', '(\[.*?\])'::jsonb\)/g)]
    .flatMap(match=>JSON.parse(match[2]).map(botanicalName=>({botanicalName,layer:match[1]})));
  assert.equal(plants.length,150);
  assert.equal(new Set(plants.map(p=>p.id)).size,150);
  assert.deepEqual(plants.map(({botanicalName,layer})=>({botanicalName,layer})),expected);
  assert.deepEqual(Object.fromEntries(['Shrub Layer','Sub-Tree Layer','Tree Layer','Canopy Tree Layer'].map(layer=>[layer,plants.filter(p=>p.layer===layer).length])),{'Shrub Layer':40,'Sub-Tree Layer':50,'Tree Layer':43,'Canopy Tree Layer':17});
});

test('the 55 balcony plants, all combo data and their existing photo assignments are unchanged',()=>{
  for(const path of ['data/plant-catalogue.json','data/plant-catalogue-private.json','data/balcony-guide.json','data/plant-photo-sources.json']) {
    assert.deepEqual(JSON.parse(read(path)),JSON.parse(execFileSync('git',['show',`8cbfbe8:${path}`],{encoding:'utf8',maxBuffer:5_000_000})));
  }
});

test('all restoration entries have licensed, fixed botanical photo references',()=>{
  const photos=JSON.parse(read('data/restoration-photo-sources.json'));
  assert.equal(photos.length,150);
  for(const plant of plants){
    const photo=photos.find(p=>p.sku===plant.sku);
    assert.equal(photo.botanicalName,plant.botanicalName);
    assert.equal(photo.imageUrl,plant.imageUrl);
    assert.match(photo.sourceUrl,/^https:\/\/commons.wikimedia.org\/wiki\/File:/);
    assert.match(photo.license,/CC BY|CC0|Public domain/);
    assert.ok(readFileSync(new URL(`../public${plant.imageUrl}`,import.meta.url)).length>5000);
    assert.ok(!/illustration|herbarium|SaatPilot/i.test(photo.title));
    if(photo.identifiedAs)assert.ok(photo.taxonomySource);
  }
});

test('collection, admin controls and enquiry pricing are isolated from balcony catalogue',()=>{
  assert.match(read('app/api/restoration-catalog/route.ts'),/restoration_plants/);
  assert.match(read('app/api/admin/content/route.ts'),/restoration: "restoration_plants"/);
  assert.match(read('components/admin-content-manager.tsx'),/Trees & Restoration Plants/);
  assert.match(read('app/api/assessments/route.ts'),/Quotation required/);
  assert.match(read('components/platform-app.tsx'),/Load 12 more plants/);
  assert.match(read('lib/cart.ts'),/isQuotedItem/);
});

test('restoration profiles are keyed to the original SKUs and separate visiting from pollination',()=>{
  const profiles=JSON.parse(read('data/restoration-profiles.json'));
  assert.deepEqual(Object.keys(profiles),plants.map(p=>p.sku));
  for(const profile of Object.values(profiles)) assert.ok(profile.family && Number.isInteger(profile.gbif));
  assert.equal(profiles['PRC-REST-001'].accepted,'Justicia adhatoda');
  assert.match(read('components/plant-growing-profile.tsx'),/Flower visitor/);
  assert.match(read('components/plant-growing-profile.tsx'),/Recorded pollinator/);
});

test('all 205 listings have taxonomic references keyed by their exact catalogue name',()=>{
  const refs=JSON.parse(read('data/plant-growing-references.json')).plants;
  const balcony=JSON.parse(read('data/plant-catalogue.json'));
  const notes=JSON.parse(read('data/restoration-soil-notes.json'));
  assert.ok(plants.every(p=>refs[p.sku].soil || notes[p.sku]?.source));
  assert.ok(balcony.every(p=>p.careNotes || notes[p.sku]?.source));
  assert.equal(Object.keys(refs).length,205);
  for(const p of [...plants,...balcony]){
    const ref=refs[p.sku];
    assert.equal(ref.catalogueName,p.botanicalName);
    assert.ok(ref.scientific && ref.family);
    if(ref.rank==='species'||ref.rank==='cultivar')assert.ok(Number.isInteger(ref.gbif));
    for(const records of Object.values(ref.wildlife??{}))for(const [taxon,role,target] of records){
      assert.ok(taxon && target);
      assert.ok(['pollinates','visitsFlowersOf','hasHost','eats','visits'].includes(role));
    }
  }
  assert.equal(refs['PRC-FOL-029'].rank,'genus');
  assert.equal(refs['PRC-VAS-051'].rank,'hybrid');
  assert.match(read('components/plant-growing-profile.tsx'),/not proof of native range, statewide suitability/);
  assert.match(read('components/platform-app.tsx'),/<PlantGrowingProfile .* balcony/);
  assert.match(read('components/restoration-plants-page.tsx'),/<PlantGrowingProfile sku=\{selected\.sku\}/);
});
