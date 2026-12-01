import catalogue from "@/data/plant-catalogue.json";
import type { BalconyPlant } from "@/lib/plant-catalogue";

export type NurseryPlant = {
  id: string;
  commonName: string;
  botanicalName: string;
  region: string;
  ecologicalRole: string;
  waterRequirement: "Low" | "Moderate" | "High";
  plantSize: string;
  price: number;
  stockStatus: "Available" | "Low stock" | "Contract grow";
  imageUrl: string;
  description: string;
  featured: boolean;
  active: boolean;
  sortOrder: number;
};

export type NurseryCartItem = {
  id: string;
  commonName: string;
  botanicalName: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
};

export const fallbackPlants: NurseryPlant[] = (catalogue as BalconyPlant[]).map((plant, index) => ({
  id: plant.id,
  commonName: plant.commonName,
  botanicalName: plant.botanicalName,
  region: plant.region,
  ecologicalRole: plant.layer,
  waterRequirement: "Moderate",
  plantSize: plant.finalPotSize,
  price: plant.retailBundlePrice,
  stockStatus: "Available",
  imageUrl: `/api/plant-image?name=${encodeURIComponent(plant.botanicalName)}&layer=${encodeURIComponent(plant.layer)}`,
  description: `${plant.installation}. ${plant.sunlight}. ${plant.careNotes}`,
  featured: index < 4,
  active: true,
  sortOrder: index + 1,
}));
