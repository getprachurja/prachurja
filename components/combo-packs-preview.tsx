/* eslint-disable @next/next/no-img-element */
import guide from "@/data/balcony-guide.json";
import plants from "@/data/plant-catalogue.json";

export function ComboPlantVisuals({ skus, name }: { skus: string[]; name: string }) {
  const included=skus.map(sku=>plants.find(plant=>plant.sku===sku)).filter(plant=>plant!==undefined);
  return <div className="combo-plant-visuals" role="group" aria-label={`${name}: ${included.length} included plants`}>{included.map(plant=><figure key={plant.sku}><img src={plant.imageUrl} alt={plant.commonName} loading="lazy"/><figcaption>{plant.commonName}</figcaption></figure>)}</div>;
}

export default function ComboPacksPreview() {
  return <section className="section combo-preview-section"><div className="shell"><div className="section-heading"><div><p className="eyebrow">Ready-to-sell balcony kits</p><h2>Vastu Combo Packages</h2><p>All eight curated packs, with plants, pots, soil mix and care guidance.</p></div><a href="/combo-packs" className="button button-earth">Explore all 8 combo packs</a></div><div className="combo-preview-grid">{guide.combos.map(combo=><article className="combo-preview-card" key={combo.sku}><ComboPlantVisuals skus={combo.plantSkus} name={combo.name}/><div className="card-body"><span className="eyebrow">{combo.sku} · {combo.plantSkus.length} plants</span><h3><a href={`/products/${combo.slug}`}>{combo.name}</a></h3><p>{combo.zone}</p><p className="catalogue-price">₹{combo.price.toLocaleString("en-IN")} <small>Combo offer · plant + pot + soil mix</small></p><a className="button button-secondary" href={`/products/${combo.slug}`}>View pack & included plants</a></div></article>)}</div></div></section>;
}
