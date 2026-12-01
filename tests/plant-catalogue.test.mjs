import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const catalogue = JSON.parse(read("data/plant-catalogue.json"));

test("the supplied balcony catalogue contains only the 45 workbook plants", () => {
  assert.equal(catalogue.length, 45);
  assert.equal(new Set(catalogue.map((plant) => plant.id)).size, 45);
  assert.equal(new Set(catalogue.map((plant) => plant.sku)).size, 45);
  assert.equal(catalogue.filter((plant) => plant.layer === "Core Low-Light Balcony Foliage").length, 30);
  assert.equal(catalogue.filter((plant) => plant.layer === "Native Flowering & Ayurvedic Species").length, 15);
  assert.equal(catalogue[0].commonName, "Spider Plant");
  assert.equal(catalogue[0].botanicalName, "Chlorophytum comosum");
  assert.equal(catalogue[0].sku, "PRC-FOL-001");
  assert.equal(catalogue.at(-1).commonName, "Jivanti (Cork Swallow-Wort)");
  assert.equal(catalogue.at(-1).sku, "PRC-AYU-045");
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
