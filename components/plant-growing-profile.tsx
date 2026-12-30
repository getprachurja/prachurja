import snapshot from "@/data/plant-growing-references.json";
import regionalProfiles from "@/data/restoration-profiles.json";
import supplementarySoil from "@/data/restoration-soil-notes.json";
import fieldNotes from "@/data/plant-field-notes.json";

const groups = ["Birds", "Butterflies", "Bees", "Other insects"] as const;
type Rank = "species" | "cultivar" | "hybrid" | "genus";
type Reference = {
  catalogueName: string;
  scientific: string;
  family: string;
  rank: Rank;
  gbif?: number;
  specimens?: string[];
  observations?: string[];
  soil?: { texture?: string; drainage?: string; depth?: string; fertility?: string; ph?: string[]; reference: string; code: string };
  wildlife?: Partial<Record<typeof groups[number], string[][]>>;
};
type Supplement = { note: string; source: string; label: string; habitat?: boolean };
const references = snapshot.plants as Record<string, Reference>;
const regional = regionalProfiles as Record<string, { names: Record<string, string> }>;
const soilNotes = supplementarySoil as Record<string, Supplement>;
const localNotes = fieldNotes as Record<string, { taxonomy?: Supplement; region?: Supplement; wildlife?: Supplement[] }>;
const roles: Record<string, string> = {
  pollinates: "Recorded pollinator",
  visitsFlowersOf: "Flower visitor",
  hasHost: "Host association; life stage not specified",
  eats: "Feeding recorded; plant part not specified",
  visits: "Visitor; purpose not specified",
};
const starterNames = {
  Sanskrit: "Vasa / Vasaka", Hindi: "Adusa / Adulsa", Marathi: "Adusa / Adulsa",
  Tamil: "Adathodai", Telugu: "Addasaramu", Malayalam: "Atalotakam", Bengali: "Basak",
};
const ferns = new Set(["Aspleniaceae", "Nephrolepidaceae", "Pteridaceae", "Polypodiaceae", "Davalliaceae"]);
const fruitHighlights = new Set([
  "Annona squamosa", "Carissa carandas", "Aegle marmelos", "Averrhoa carambola",
  "Dillenia indica", "Limonia acidissima", "Morus alba", "Phyllanthus acidus",
  "Phyllanthus emblica", "Psidium guajava", "Spondias pinnata", "Ziziphus mauritiana",
  "Mangifera indica", "Tamarindus indica", "Artocarpus heterophyllus",
  "Artocarpus lacucha", "Syzygium cumini",
]);

function interactionUrl(name: string) {
  return `https://api.globalbioticinteractions.org/interaction?${new URLSearchParams({ targetTaxon: name, limit: "700", fields: "source_taxon_name,interaction_type,target_taxon_name,study_title" })}`;
}

function occurrenceUrl(gbif: number, specimens: boolean) {
  return `https://www.gbif.org/occurrence/search?country=IN&species_key=${gbif}&occurrence_status=PRESENT&basis_of_record=${specimens ? "PRESERVED_SPECIMEN" : "HUMAN_OBSERVATION"}`;
}

function pottingSummary(sku: string, notes?: string) {
  if (!notes) return "";
  if (sku === "PRC-FOL-026") return notes.split("; ").at(-1)?.split(". ")[0] ?? "";
  if (sku === "PRC-FOL-028") return "Use gritty, sandy soil that drains quickly.";
  if (sku === "PRC-AYU-042") return "Sandy potting mix with compost.";
  if (sku === "PRC-AYU-043") return "Keep the container soil moist.";
  if (sku === "PRC-AYU-044") return "Use a substrate rich in leaf mould.";
  return notes.split(/[.;]\s/)[0].replace(/\.$/, "") + ".";
}

function Note({ note, source, label }: Supplement) {
  return <p>{note} <a className="wildlife-source" href={source}>{label}</a></p>;
}

export default function PlantGrowingProfile({ sku, botanicalName, pottingNotes, balcony }: {
  sku: string; botanicalName: string; pottingNotes?: string; balcony?: boolean;
}) {
  const candidate = references[sku];
  const ref = candidate?.catalogueName === botanicalName ? candidate : undefined;
  const field = ref ? localNotes[sku] : undefined;
  const ecology = field?.taxonomy ? undefined : ref;
  const starter = Boolean(ref && sku === "PRC-REST-001");
  const vernacular = ecology && regional[sku]?.names;
  const names = Object.entries({ ...vernacular, ...(starter ? starterNames : {}) }).filter(([language]) => language !== "English");
  const isFern = ref ? ferns.has(ref.family) : false;
  const feature = isFern ? "Fern · spores, not flowers" : ref?.family === "Poaceae" ? "Grass" :
    fruitHighlights.has(botanicalName) ? "Flower & fruit" : "Flower";
  const reportType = ecology?.specimens?.length ? "Specimen records" : "Observation records";
  const states = ecology?.specimens?.length ? ecology.specimens : ecology?.observations ?? [];
  const soil = ecology?.soil;
  const supplement = ref ? soilNotes[sku] : undefined;
  const baseSpecies = ref?.rank === "cultivar";

  return <section className="section sand" aria-labelledby="plant-growing-title"><div className="shell">
    <p className="eyebrow">Field reference · {sku}</p>
    <h2 id="plant-growing-title">Growing conditions & wildlife</h2>
    <div className="wildlife-grid">
      <div className="wildlife-panel">
        <h3>Scientific name & family</h3>
        <dl className="wildlife-names">
          <div><dt>Scientific name</dt><dd><i>{ecology && ecology.rank === "species" ? ecology.scientific : botanicalName}</i></dd></div>
          {ecology?.rank === "species" && ecology.scientific !== botanicalName && <div><dt>Catalogue name</dt><dd><i>{botanicalName}</i></dd></div>}
          {baseSpecies && <div><dt>Reference species</dt><dd><i>{ref.scientific}</i></dd></div>}
          {ref?.rank === "hybrid" && <div><dt>Parent species</dt><dd><i>{ref.scientific}</i></dd></div>}
          <div><dt>Family</dt><dd>{ref?.family ?? "Not verified for this listing"}</dd></div>
          {ref && <div><dt>Plant feature</dt><dd>{feature}</dd></div>}
          {vernacular && vernacular.English && <div><dt>Common name</dt><dd>{vernacular.English}</dd></div>}
          {names.map(([language, name]) => <div key={language}><dt>{language}</dt><dd>{name}</dd></div>)}
        </dl>
        {field?.taxonomy && <Note {...field.taxonomy} />}
      </div>
      <div className="wildlife-panel">
        <h3>{balcony ? "Container soil conditions" : "Field soil conditions"}</h3>
        {balcony && (supplement ? <Note {...supplement} /> : pottingNotes ? <><p>{pottingSummary(sku, pottingNotes)}</p><p className="wildlife-note">Source: Prachurja Mumbai balcony catalogue. Container advice, not a field-soil specification.</p></> : <p>No potting mix is documented for this listing.</p>)}
        {!balcony && <>
          {soil && <><dl className="wildlife-names">
            {soil.texture && <div><dt>Texture</dt><dd>{soil.texture}</dd></div>}
            {soil.drainage && <div><dt>Drainage</dt><dd>{soil.drainage}</dd></div>}
            {soil.depth && <div><dt>Soil depth</dt><dd>{soil.depth}</dd></div>}
            {soil.fertility && <div><dt>Fertility</dt><dd>{soil.fertility}</dd></div>}
            {soil.ph && <div><dt>Preferred pH</dt><dd>{soil.ph.join("–")}</dd></div>}
          </dl><p className="wildlife-note">Source: <a href={`https://ecocrop.apps.fao.org/ecocrop/srv/en/dataSheet?id=${soil.code}`}>FAO EcoCrop · {soil.reference}</a>. Reference ranges are not site approval.</p></>}
          {supplement && <>{supplement.habitat && <p className="wildlife-note"><b>Habitat reference:</b> No species-specific soil range verified. Compare local soils and drainage to the documented habitat.</p>}<Note {...supplement} /></>}
          {!soil && !supplement && <p>No species-specific soil range verified. Check local reference sites and test soil texture, drainage, depth and pH before selecting this plant.</p>}
        </>}

        <h3>Indian states & site suitability</h3>
        {balcony && <p><b>Maharashtra (Mumbai):</b> Container-care reference. For other locations, match the plant’s light and moisture needs to the balcony, and account for heat, cold, wind and monsoon exposure.</p>}
        {field?.region && <Note {...field.region} />}
        {states.length ? <><p><b>{reportType}{baseSpecies ? " for the reference species" : ""}:</b> {states.join(", ")}.</p><p className="wildlife-note">These records can include cultivated plants. They are not proof of native range, statewide suitability or a planting recommendation.</p></> : !field?.region && <p>No state-level occurrence verified for this listing.</p>}
        {!balcony && <p className="wildlife-note">Before planting, confirm local native status, seed provenance and a match to the site’s soil, drainage, climate and reference habitat.</p>}
        {ecology?.gbif && <p className="wildlife-note"><a href={occurrenceUrl(ecology.gbif, Boolean(ecology.specimens?.length))}>GBIF India occurrence records</a></p>}
      </div>
    </div>
    <div className="wildlife-panel plant-wildlife-records">
      <h3>Recorded wildlife associations</h3>
      <p>{isFern ? "Ferns do not produce flowers and do not need pollinators. Other animal associations may still occur." : "Feeding and flower visits are listed separately from pollination. Records may come from outside India and do not predict which wildlife will visit your site."}</p>
      {baseSpecies && <p className="wildlife-note">The records below are for the reference species, not this cultivar.</p>}
      {field?.wildlife?.map(note => <Note key={note.source} {...note} />)}
      <div className="wildlife-groups">{groups.map(group => {
        const records = ecology?.wildlife?.[group];
        return <div key={group}><h4>{group === "Other insects" ? "Other insects (secondary)" : group}</h4>
          {records?.length ? <ul>{records.map(([taxon, role, target]) => <li key={`${taxon}-${role}-${target}`}><i>{taxon}</i> · {roles[role]}</li>)}</ul> : <p>No species-level record in this snapshot.</p>}
        </div>;
      })}</div>
      {starter && <p className="wildlife-note"><b>Supplied field-reference example:</b> Sunbirds, brush-footed butterflies (including Common Indian Crow), honey bees, carpenter bees, bumblebees, wasps, hoverflies and small beetles. Their roles need local verification.</p>}
      {ecology?.gbif && <p className="wildlife-note">Sources: <a href={`https://www.gbif.org/species/${ecology.gbif}`}>GBIF taxonomy</a> · {Array.from(new Set([ecology.scientific, ...Object.values(ecology.wildlife ?? {}).flat().map(([, , target]) => target)])).map(name => <span key={name}><a href={interactionUrl(name)}>GloBI · {name}</a>{" "}</span>)}</p>}
    </div>
  </div></section>;
}
