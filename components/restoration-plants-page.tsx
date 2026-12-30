"use client";
/* eslint-disable @next/next/no-img-element */

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag } from "lucide-react";
import { restorationPlants, type RestorationPlant } from "@/lib/restoration-plants";
import type { CartItem } from "@/lib/cart";
import { PlantPhotoNote } from "@/components/plant-photo-credits";

const PlantGrowingProfile = dynamic(() => import("@/components/plant-growing-profile"));
type AddPlant = (item: CartItem, quantity?: number) => void;
const fallbackImage = "/images/plant-photo-unavailable.svg";

export function useRestorationPlants() {
  const [plants, setPlants] = useState<RestorationPlant[]>(restorationPlants);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/restoration-catalog", { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => { if (Array.isArray(data.plants)) setPlants(data.plants); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return plants;
}

function cartItem(plant: RestorationPlant): CartItem {
  return { id: `restoration-${plant.id}`, name: plant.commonName, subtitle: plant.botanicalName,
    category: "Trees & Restoration Plants", unitPrice: 0, quantity: 1,
    image: plant.imageUrl, href: `/restoration-plants/${plant.id}` };
}

export function RestorationPlantCard({ plant, list, onAdd }: { plant: RestorationPlant; list?: boolean; onAdd: AddPlant }) {
  const href = `/restoration-plants/${plant.id}`;
  return <article className={`plant-card nursery-restoration-card ${list ? "plant-card-list" : ""}`}>
    <a href={href} tabIndex={-1} aria-hidden="true"><img src={plant.imageUrl} alt="" width={600} height={450} loading="lazy" onError={event => { if (!event.currentTarget.src.endsWith(fallbackImage)) event.currentTarget.src = fallbackImage; }} /></a>
    <div className="card-body"><div className="card-top"><span className="badge badge-sage">{plant.layer}</span><small>{plant.sku}</small></div>
      <h3>{plant.commonName}</h3><i>{plant.botanicalName}</i>
      <p>Price confirmed on enquiry</p>
      <div className="card-actions"><button type="button" className="button button-primary" onClick={() => onAdd(cartItem(plant))}>Add to cart <Plus size={15}/></button><a href={href}>View details <ArrowRight size={14}/></a></div>
    </div>
  </article>;
}

export default function RestorationPlantsPage({ slug, onAdd }: { slug: string; onAdd: AddPlant }) {
  const plants = useRestorationPlants();
  const [quantity, setQuantity] = useState(1);
  const selected = plants.find(plant => plant.id === slug);
  if (!selected) return <main><section className="section"><div className="shell"><h1>Plant not available</h1><p>This entry is not currently listed.</p><a className="button button-primary" href="/nursery">Browse trees & restoration plants</a></div></section></main>;
  return <main className="restoration-collection"><section className="detail-hero"><div className="shell breadcrumb"><a href="/nursery"><ArrowLeft size={16}/> Trees & Restoration Plants</a><span>/</span><span>{selected.layer}</span></div><div className="shell detail-grid"><div className="gallery"><img className="restoration-detail-image" src={selected.imageUrl} alt={`${selected.botanicalName} botanical reference`} onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackImage; }}/><PlantPhotoNote sku={selected.sku} imageUrl={selected.imageUrl}/></div><div className="detail-copy"><span className="badge badge-sage">{selected.layer}</span><p className="eyebrow">{selected.sku}</p><h1>{selected.commonName}</h1><i>{selected.botanicalName}</i>{selected.description && <p>{selected.description}</p>}<p className="restoration-quote">Price & availability confirmed on enquiry</p><div className="qty"><button type="button" onClick={() => setQuantity(value => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus/></button><output>{quantity}</output><button type="button" onClick={() => setQuantity(value => Math.min(999, value + 1))} aria-label="Increase quantity"><Plus/></button><button className="button button-primary" onClick={() => onAdd(cartItem(selected), quantity)}>Add to enquiry cart <ShoppingBag size={16}/></button></div><p>Names and planting layers follow the original supplied list. Species selection, local suitability, provenance and nursery stock must be confirmed for your site.</p><a href="/assessment" className="button button-secondary">Ask about site suitability <ArrowRight size={16}/></a></div></div></section><PlantGrowingProfile sku={selected.sku} botanicalName={selected.botanicalName} /><section className="section"><div className="shell"><h2>Plan for the right place</h2><p>This collection is a planting reference, not a recommendation to plant every species at every site. Some entries need substantial space or specialist handling. Discuss the local ecosystem, intended use and safety requirements with the Prachurja™ team before ordering.</p><a href="/miyawaki" className="text-button">Explore Miyawaki forest planning <ArrowRight size={16}/></a></div></section></main>;
}
