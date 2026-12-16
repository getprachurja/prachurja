/* eslint-disable @next/next/no-img-element */
import sources from "@/data/plant-photo-sources.json";
import restorationSources from "@/data/restoration-photo-sources.json";
const allSources = [...sources, ...restorationSources];

export function PlantPhotoNote({sku,imageUrl}:{sku:string;imageUrl?:string}) {
  const photo=allSources.find(row=>row.sku===sku);
  if(!photo || (imageUrl && imageUrl !== photo.imageUrl))return null;
  return <div className="plant-photo-note"><p>{photo.caption}</p>{"taxonomySource" in photo && <p><a href={String(photo.taxonomySource)} target="_blank" rel="noreferrer">Botanical name / synonym reference</a></p>}<p>Photo: {photo.author || "Wikimedia Commons contributor"} · <a href={photo.sourceUrl} target="_blank" rel="noreferrer">Source & identification</a> · <a href={photo.licenseUrl || photo.sourceUrl} target="_blank" rel="noreferrer">{photo.license}</a>. Resized and converted to WebP.</p></div>;
}

export default function PlantPhotoCredits() {
  return <main><section className="page-hero"><div className="shell"><p className="eyebrow">Photographic references</p><h1>Plant photographs & credits</h1><p>Every catalogue SKU has a fixed, botanically labelled reference photograph. These show the named species or cultivar, not the exact nursery specimen, supplied pot or delivery size. The restoration collection retains 150 original entries, including historical synonyms and two Tulsi entries under synonymous names. The Moth Orchid is a genus-level reference; Ashoka shows the species rather than verified dwarf nursery stock.</p></div></section><section className="section"><div className="shell photo-credits-grid">{allSources.map(photo=><article key={photo.sku}><img src={photo.imageUrl} alt={`${photo.commonName} — ${photo.botanicalName}`} loading="lazy"/><h2>{photo.commonName}</h2><i>{photo.botanicalName}</i><p>{photo.sku} · {photo.matchLevel}</p><PlantPhotoNote sku={photo.sku}/></article>)}</div></section></main>;
}
