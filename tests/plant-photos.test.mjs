import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=path=>readFileSync(new URL(`../${path}`,import.meta.url));
const plants=JSON.parse(read('data/plant-catalogue.json'));
const sources=JSON.parse(read('data/plant-photo-sources.json'));
const guide=JSON.parse(read('data/balcony-guide.json'));

test('all 55 plants use unique, licensed and taxonomically labelled local photo assets',()=>{
 assert.equal(sources.length,55);
 assert.equal(new Set(sources.map(s=>s.sku)).size,55);
 const hashes=[];
 for(const plant of plants){
  const source=sources.find(s=>s.sku===plant.sku);
  assert.ok(source,plant.sku);
  assert.equal(source.botanicalName,plant.botanicalName);
  assert.equal(source.imageUrl,plant.imageUrl);
  assert.match(source.imageUrl,/^\/images\/plant-photos\/prc-(fol|ayu|vas)-\d{3}\.webp$/);
  assert.match(source.sourceUrl,/^https:\/\/commons.wikimedia.org\/wiki\/File:/);
  assert.match(source.license,/CC BY|CC0|Public domain/);
  const bytes=read(`public${source.imageUrl}`);
  assert.ok(bytes.length>5000,plant.sku);
  hashes.push(createHash('sha256').update(bytes).digest('hex'));
 }
 assert.equal(new Set(hashes).size,55);
});
test('cultivar and genus limitations are explicit and combo images reuse the same assignments',()=>{
 assert.equal(sources.find(s=>s.sku==='PRC-FOL-029').matchLevel,'genus');
 assert.equal(sources.find(s=>s.sku==='PRC-VAS-047').matchLevel,'species-reference');
 for(const sku of ['PRC-FOL-013','PRC-VAS-049','PRC-VAS-051','PRC-VAS-055'])assert.equal(sources.find(s=>s.sku===sku).matchLevel,'named-cultivar');
 for(const combo of guide.combos)assert.equal(combo.image,sources.find(s=>s.sku===combo.plantSkus[0]).imageUrl);
});
test('image endpoint uses pinned records and never performs a live guess or forest fallback',()=>{
 const api=read('app/api/plant-image/route.ts').toString();
 assert.match(api,/plant-photo-sources/);
 assert.doesNotMatch(api,/fetch\(|hero-restoration|generator.*search/);
 assert.match(api,/plant-photo-unavailable/);
 const platform=read('components/platform-app.tsx').toString();
 assert.match(platform,/PlantPhotoNote sku=\{plant.sku\}/);
 assert.match(platform,/Plant photographs, sources & licences/);
});
