import catalogue from "@/data/plant-catalogue.json";

export const plantLayers = [
  "Core Low-Light Balcony Foliage",
  "Native Flowering & Ayurvedic Species",
] as const;
export type PlantLayer = (typeof plantLayers)[number];

export type BalconyPlant = {
  id: string;
  commonName: string;
  botanicalName: string;
  localName: string;
  layer: PlantLayer;
  region: string;
  installation: string;
  sunlight: string;
  rootingPotSize: string;
  finalPotSize: string;
  careNotes: string;
  recommendedNurseries: string;
  sku: string;
  wholesaleCost: number;
  retailBundlePrice: number;
  ayurvedicPartUsed: string;
  householdPreparation: string;
};

const suppliedCatalogue = catalogue as BalconyPlant[];

export const fullPlantCatalogue = suppliedCatalogue.map((plant) => ({
  id: plant.id,
  common: plant.commonName,
  botanical: plant.botanicalName,
  localName: plant.localName,
  region: plant.region,
  layer: plant.layer,
  installation: plant.installation,
  sunlight: plant.sunlight,
  rootingPotSize: plant.rootingPotSize,
  finalPotSize: plant.finalPotSize,
  careNotes: plant.careNotes,
  recommendedNurseries: plant.recommendedNurseries,
  sku: plant.sku,
  wholesaleCost: plant.wholesaleCost,
  retailBundlePrice: plant.retailBundlePrice,
  ayurvedicPartUsed: plant.ayurvedicPartUsed,
  householdPreparation: plant.householdPreparation,
  image: `/api/plant-image?name=${encodeURIComponent(plant.botanicalName)}&layer=${encodeURIComponent(plant.layer)}`,
}));

export const plantLayerCounts = Object.fromEntries(
  plantLayers.map((layer) => [layer, suppliedCatalogue.filter((plant) => plant.layer === layer).length]),
) as Record<PlantLayer, number>;
