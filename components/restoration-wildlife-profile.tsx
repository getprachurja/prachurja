import profiles from "@/data/restoration-profiles.json";
import type { RestorationPlant } from "@/lib/restoration-plants";

const groups = ["Birds", "Butterflies", "Bees", "Other insects"] as const;
type Profile = {
  names: Record<string, string>;
  wildlife: Partial<Record<typeof groups[number], string[][]>>;
  family?: string;
  accepted?: string;
  gbif?: number;
  recordsUrl?: string;
};
const profileBySku: Record<string, Profile> = profiles;
const roles: Record<string, string> = {
  interactsWith: "Interaction recorded; role unspecified",
  eats: "Feeding recorded; plant part not specified",
  visitsFlowersOf: "Flower visitor",
  visits: "Visitor; purpose not specified",
  pollinates: "Recorded pollinator",
  hasHost: "Host association; life stage not specified",
  pathogenOf: "Pathogen record",
  parasiteOf: "Parasitic association",
  vectorOf: "Vector record",
  coOccursWith: "Recorded together; interaction not established",
  eatenBy: "Feeding recorded in reverse direction",
  preysOn: "Predation record; check source context",
};
const starterNames = {
  Sanskrit: "Vasa / Vasaka", Hindi: "Adusa / Adulsa", Marathi: "Adusa / Adulsa",
  Tamil: "Adathodai", Telugu: "Addasaramu", Malayalam: "Atalotakam", Bengali: "Basak",
};
// A catalogue browsing label, not a claim about which animal uses the fruit.
const fruitHighlights = new Set([
  "Annona squamosa", "Carissa carandas", "Aegle marmelos", "Averrhoa carambola",
  "Dillenia indica", "Limonia acidissima", "Morus alba", "Phyllanthus acidus",
  "Phyllanthus emblica", "Psidium guajava", "Spondias pinnata", "Ziziphus mauritiana",
  "Mangifera indica", "Tamarindus indica", "Artocarpus heterophyllus",
  "Artocarpus lacucha", "Syzygium cumini",
]);

export default function RestorationWildlifeProfile({ plant }: { plant: RestorationPlant }) {
  const profile = profileBySku[plant.sku];
  const isStarter = plant.sku === "PRC-REST-001";
  const names = Object.entries({ ...profile?.names, ...(isStarter ? starterNames : {}) })
    .filter(([language]) => language !== "English");
  const feature = profile?.family === "Poaceae" ? "Grass" : fruitHighlights.has(plant.botanicalName) ? "Flower & fruit" : "Flower";

  return <section className="section sand" aria-labelledby="wildlife-title"><div className="shell">
    <p className="eyebrow">Field reference · {plant.sku}</p>
    <h2 id="wildlife-title">Plant names & wildlife</h2>
    <p>These records describe reported associations, not a promise of what will visit your site. Feeding, flower visits and pollination are listed separately.</p>
    <div className="wildlife-grid">
      <div className="wildlife-panel">
        <h3>Botanical & regional names</h3>
        <dl className="wildlife-names">
          <div><dt>Catalogue name</dt><dd><i>{plant.botanicalName}</i></dd></div>
          {profile?.accepted && profile.accepted !== plant.botanicalName && <div><dt>Accepted name (GBIF)</dt><dd><i>{profile.accepted}</i></dd></div>}
          {profile?.family && <div><dt>Family</dt><dd>{profile.family}</dd></div>}
          <div><dt>Catalogue focus</dt><dd>{feature}</dd></div>
          {profile?.names.English && <div><dt>Common name</dt><dd>{profile.names.English}</dd></div>}
          {names.map(([language, name]) => <div key={language}><dt>{language}</dt><dd>{name}</dd></div>)}
        </dl>
        {!names.length && <p>Regional names have not been confirmed for this entry.</p>}
      </div>
      <div className="wildlife-panel">
        <h3>Recorded wildlife associations</h3>
        <div className="wildlife-groups">{groups.map(group => {
          const records = profile?.wildlife[group]?.filter(([, role]) => !["eatenBy", "preysOn", "vectorOf", "pathogenOf"].includes(role));
          return <div key={group}><h4>{group === "Other insects" ? "Other insects (secondary)" : group}</h4>
            {records?.length ? <ul>{records.map(([taxon, role]) => <li key={`${taxon}-${role}`}><i>{taxon}</i> · {roles[role] ?? "Interaction recorded; role unspecified"}</li>)}</ul> : <p>No record in this catalogue snapshot.</p>}
          </div>;
        })}</div>
        {isStarter && <p className="wildlife-note"><b>Supplied field-reference example:</b> Sunbirds, brush-footed butterflies (including Common Indian Crow), honey bees, carpenter bees, bumblebees, wasps, hoverflies and small beetles. These example names are shown separately from the sourced records above; their roles need local verification.</p>}
      </div>
    </div>
    <p className="wildlife-note">Sources: {profile?.gbif ? <a href={`https://www.gbif.org/species/${profile.gbif}`}>GBIF taxonomy & names</a> : "GBIF"}{profile?.recordsUrl && <> · <a href={profile.recordsUrl}>GloBI interaction records</a></>}. Records may come from outside your region. Lack of a record does not mean an animal never uses the plant.</p>
  </div></section>;
}
