import catalogue from "@/data/plant-catalogue.json";

export const plantLayers = [
  "Core Low-Light Balcony Foliage",
  "Native Flowering & Ayurvedic Species",
  "Dedicated Vastu Indoor & Balcony Species",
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
  retailBundlePrice: number;
  ayurvedicPartUsed: string;
  householdPreparation: string;
  imageUrl: string;
  vastuCompliance: string;
  vastuDirection: string;
  vastuBenefit: string;
  flowerProperties?: string;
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
  retailBundlePrice: plant.retailBundlePrice,
  ayurvedicPartUsed: plant.ayurvedicPartUsed,
  householdPreparation: plant.householdPreparation,
  vastuCompliance: plant.vastuCompliance,
  vastuDirection: plant.vastuDirection,
  vastuBenefit: plant.vastuBenefit,
  flowerProperties: plant.flowerProperties ?? "",
  image: plant.imageUrl,
}));

export const plantLayerCounts = Object.fromEntries(
  plantLayers.map((layer) => [layer, suppliedCatalogue.filter((plant) => plant.layer === layer).length]),
) as Record<PlantLayer, number>;
