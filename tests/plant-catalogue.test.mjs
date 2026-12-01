import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const catalogue = JSON.parse(read("data/plant-catalogue.json"));

test("the supplied visual catalogue contains all 55 workbook plants", () => {
  assert.equal(catalogue.length, 55);
  assert.equal(new Set(catalogue.map((plant) => plant.id)).size, 55);
  assert.equal(new Set(catalogue.map((plant) => plant.sku)).size, 55);
  assert.equal(catalogue.filter((plant) => plant.layer === "Core Low-Light Balcony Foliage").length, 30);
  assert.equal(catalogue.filter((plant) => plant.layer === "Native Flowering & Ayurvedic Species").length, 15);
  assert.equal(catalogue[0].commonName, "Spider Plant");
  assert.equal(catalogue[0].botanicalName, "Chlorophytum comosum");
  assert.equal(catalogue[0].sku, "PRC-FOL-001");
  assert.equal(catalogue[44].commonName, "Jivanti (Cork Swallow-Wort)");
  assert.equal(catalogue[44].sku, "PRC-AYU-045");
  assert.equal(catalogue.filter(p=>p.layer==="Dedicated Vastu Indoor & Balcony Species").length,10);
  for(const plant of catalogue) {
    assert.ok(plant.retailBundlePrice>0);
    assert.ok(readFileSync(new URL(`public${plant.imageUrl}`,root)).length>100);
    assert.equal(plant.wholesaleCost,undefined);
  }
});

test("all seven source sheets, eight priced combos and care-card copy are retained", () => {
  const source=JSON.parse(read("data/balcony-workbook-source.json"));
  const guide=JSON.parse(read("data/balcony-guide.json"));
  assert.equal(source.sheets.length,7);
  assert.deepEqual(source.workbooks.map(book=>book.sheets.length),[4,7]);
  assert.equal(guide.legacyPotGuide.length,4);
  assert.equal(guide.combos.length,8);
  for(const combo of guide.combos){
    assert.ok(combo.price>0);
    assert.ok(combo.care && combo.description && combo.metaDescription);
    assert.equal(combo.wholesaleCost,undefined);
    assert.equal(combo.grossMargin,undefined);
  }
  assert.ok(guide.combos.some(c=>c.needsConfirmation));
});

test("workbook combo packs are discoverable from main navigation, homepage and old packages route",()=>{
  const platform=read('components/platform-app.tsx');
  assert.match(platform,/\["Combo Packs", "\/combo-packs"\]/);
  assert.match(platform,/<ComboPacksPreview \/>/);
  assert.match(platform,/path==="\/combo-packs" \|\| path==="\/packages"/);
  assert.match(read('components/balcony-gardens-page.tsx'),/<ComboPacksPreview \/>/);
  const preview=read('components/combo-packs-preview.tsx');
  assert.match(preview,/guide\.combos\.map/);
  assert.match(preview,/ComboPlantVisuals/);
});

test("all supplied fields flow through public details, admin editing and the API", () => {
  const platform = read("components/platform-app.tsx");
  const admin = read("components/admin-content-manager.tsx");
  const schema = read("app/api/admin/content/route.ts");
  const catalogApi = read("app/api/catalog/route.ts");

  for (const field of ["installation", "sunlight", "rootingPotSize", "finalPotSize", "careNotes", "recommendedNurseries", "sku", "ayurvedicPartUsed", "householdPreparation"]) {
    assert.match(platform, new RegExp(`plant\\.${field}`));
    assert.match(admin, new RegExp(field));
    assert.match(schema, new RegExp(field));
    assert.match(catalogApi, new RegExp(field));
  }
  assert.match(platform, /Complete supplied catalogue/);
  assert.match(platform, /Public pricing|Price confirmed on enquiry/);
});
