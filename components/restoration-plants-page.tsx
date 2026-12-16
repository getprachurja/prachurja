"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, Search, ShoppingBag } from "lucide-react";
import { restorationLayers, restorationPlants, type RestorationPlant } from "@/lib/restoration-plants";
import type { CartItem } from "@/lib/cart";
import { PlantPhotoNote } from "@/components/plant-photo-credits";

type Props = { slug?: string; onAdd: (item: CartItem, quantity?: number) => void };
const fallbackImage = "/images/plant-photo-unavailable.svg";

export default function RestorationPlantsPage({ slug, onAdd }: Props) {
  const [plants, setPlants] = useState<RestorationPlant[]>(restorationPlants);
  const [query, setQuery] = useState("");
  const [layer, setLayer] = useState("All");
  const [shown, setShown] = useState(12);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/restoration-catalog", { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => { if (Array.isArray(data.plants)) setPlants(data.plants); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  function add(plant: RestorationPlant, count = 1) {
    onAdd({ id: `restoration-${plant.id}`, name: plant.commonName, subtitle: plant.botanicalName,
      category: "Trees & Restoration Plants", unitPrice: 0, quantity: 1,
      image: plant.imageUrl, href: `/restoration-plants/${plant.id}` }, count);
  }

  const selected = slug ? plants.find(plant => plant.id === slug) : undefined;
  if (slug && !selected) return <main><section className="section"><div className="shell"><h1>Plant not available</h1><p>This entry is not currently listed.</p><a className="button button-primary" href="/trees-restoration-plants">Browse trees & restoration plants</a></div></section></main>;
  if (selected) return <main className="restoration-collection"><section className="detail-hero"><div className="shell breadcrumb"><a href="/trees-restoration-plants"><ArrowLeft size={16}/> Trees & Restoration Plants</a><span>/</span><span>{selected.layer}</span></div><div className="shell detail-grid"><div className="gallery"><img className="restoration-detail-image" src={selected.imageUrl} alt={`${selected.botanicalName} botanical reference`} onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = fallbackImage; }}/><PlantPhotoNote sku={selected.sku} imageUrl={selected.imageUrl}/></div><div className="detail-copy"><span className="badge badge-sage">{selected.layer}</span><p className="eyebrow">{selected.sku}</p><h1>{selected.commonName}</h1><i>{selected.botanicalName}</i>{selected.description && <p>{selected.description}</p>}<p className="restoration-quote">Price & availability confirmed on enquiry</p><div className="qty"><button type="button" onClick={() => setQuantity(value => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus/></button><output>{quantity}</output><button type="button" onClick={() => setQuantity(value => Math.min(999, value + 1))} aria-label="Increase quantity"><Plus/></button><button className="button button-primary" onClick={() => add(selected, quantity)}>Add to enquiry cart <ShoppingBag size={16}/></button></div><p>Names and planting layers follow the original supplied list. Species selection, local suitability, provenance and nursery stock must be confirmed for your site.</p><a href="/assessment" className="button button-secondary">Ask about site suitability <ArrowRight size={16}/></a></div></div></section><section className="section"><div className="shell"><h2>Plan for the right place</h2><p>This collection is a planting reference, not a recommendation to plant every species at every site. Some entries need substantial space or specialist handling. Discuss the local ecosystem, intended use and safety requirements with the Prachurja™ team before ordering.</p><a href="/miyawaki" className="text-button">Explore Miyawaki forest planning <ArrowRight size={16}/></a></div></section></main>;

  const needle = query.trim().toLowerCase();
  const filtered = plants.filter(plant => (layer === "All" || plant.layer === layer) && `${plant.commonName} ${plant.botanicalName} ${plant.sku} ${plant.layer}`.toLowerCase().includes(needle));
  return <main className="restoration-collection"><section className="page-hero"><div className="shell"><p className="eyebrow">The original planting collection</p><h1>Trees & Restoration Plants</h1><p>Explore {plants.length} entries across shrub, sub-tree, tree and canopy layers. A separate collection for landscape and restoration enquiries.</p><div className="button-row"><a className="button button-secondary" href="/nursery">Browse the 55 balcony plants</a><a className="button button-secondary" href="/combo-packs">Shop balcony combos</a></div></div></section><section className="section catalogue-section"><div className="shell"><div className="restoration-layer-overview">{restorationLayers.map((item, index) => <button type="button" aria-pressed={layer === item} onClick={() => {setLayer(item);setShown(12);}} key={item}><span>0{index + 1}</span><b>{item}</b><small>{plants.filter(plant => plant.layer === item).length} entries</small></button>)}</div><div className="category-tabs restoration-tabs" aria-label="Filter restoration planting layers">{["All", ...restorationLayers].map(item => <button type="button" key={item} className={layer === item ? "active" : ""} aria-pressed={layer === item} onClick={() => {setLayer(item);setShown(12);}}>{item === "All" ? "All layers" : item}</button>)}</div><div className="catalogue-toolbar"><label className="search-box"><Search/><span className="sr-only">Search trees and restoration plants</span><input value={query} onChange={event => {setQuery(event.target.value);setShown(12);}} placeholder="Search botanical name or SKU"/></label><p role="status">{filtered.length} matching entries</p></div><div className="restoration-cards">{filtered.slice(0, shown).map(plant => <article className="restoration-card" key={plant.id}><a href={`/restoration-plants/${plant.id}`} tabIndex={-1} aria-hidden="true"><img src={plant.imageUrl} alt="" width={600} height={450} loading="lazy" onError={event => {event.currentTarget.onerror = null;event.currentTarget.src = fallbackImage;}}/></a><div className="restoration-card-copy"><span className="badge badge-sage">{plant.layer}</span><small>{plant.sku}</small><a href={`/restoration-plants/${plant.id}`}><h2>{plant.commonName}</h2></a><i>{plant.botanicalName}</i><p>Price confirmed on enquiry</p><div className="button-row"><button type="button" className="button button-primary" onClick={() => add(plant)}>Add to cart <Plus size={16}/></button><a className="text-button" href={`/restoration-plants/${plant.id}`}>Details <ArrowRight size={16}/></a></div></div></article>)}</div>{!filtered.length && <div className="portal-empty"><p>No plants match your search.</p><button type="button" className="button button-secondary" onClick={() => {setQuery("");setLayer("All");}}>Clear filters</button></div>}<div className="admin-load-more"><small>Showing {Math.min(shown, filtered.length)} of {filtered.length}</small>{shown < filtered.length && <button type="button" className="button button-secondary" onClick={() => setShown(value => value + 12)}>Load 12 more plants</button>}</div><p className="restoration-reference-note">Photographs show botanical references, not exact nursery stock. Original list names and layers are retained, including historical synonyms. <a href="/plant-photo-credits">View photograph sources and identification notes.</a></p></div></section></main>;
}
