import catalogue from "@/data/restoration-plants.json";

export const restorationLayers = ["Shrub Layer", "Sub-Tree Layer", "Tree Layer", "Canopy Tree Layer"] as const;
export type RestorationPlant = typeof catalogue[number];
export const restorationPlants: RestorationPlant[] = catalogue;
