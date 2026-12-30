"""Build source-linked plant growing references; never infer suitability from occurrences."""
import csv
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
from pathlib import Path
import re
import time
from threading import Lock

import requests

ROOT = Path(__file__).resolve().parents[1] / "data"
GBIF = "https://api.gbif.org/v1"
GLOBI = "https://api.globalbioticinteractions.org/interaction"
ECOCROP = "https://raw.githubusercontent.com/OpenCLIM/ecocrop/main/EcoCrop_DB.csv"
STATES = """Andaman and Nicobar Islands|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chandigarh|Chhattisgarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu and Kashmir|Jharkhand|Karnataka|Kerala|Ladakh|Lakshadweep|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Puducherry|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal""".split("|")
STATE_NAMES = {s.casefold(): s for s in STATES} | {
    "orissa": "Odisha", "uttaranchal": "Uttarakhand", "pondicherry": "Puducherry",
    "nct of delhi": "Delhi", "new delhi": "Delhi", "jammu & kashmir": "Jammu and Kashmir",
    "andaman & nicobar islands": "Andaman and Nicobar Islands",
}
ROLE_RANK = {"pollinates": 0, "visitsFlowersOf": 1, "hasHost": 2, "eats": 3, "visits": 4}
GBIF_LOCK = Lock()
GBIF_NEXT = 0.0


def read(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def get(url, **params):
    global GBIF_NEXT
    for attempt in range(6):
        try:
            if url.startswith(GBIF):
                with GBIF_LOCK:
                    time.sleep(max(0, GBIF_NEXT - time.monotonic()))
                    GBIF_NEXT = time.monotonic() + .5
            response = requests.get(url, params=params, timeout=15)
            if response.status_code == 429 and attempt < 5:
                delay = max(5 * (attempt + 1), int(response.headers.get("Retry-After", 0) or 0))
                if url.startswith(GBIF):
                    with GBIF_LOCK:
                        GBIF_NEXT = max(GBIF_NEXT, time.monotonic() + delay)
                time.sleep(delay)
                continue
            response.raise_for_status()
            return response
        except requests.RequestException:
            if attempt == 5:
                raise


def soil_rows():
    rows = list(csv.DictReader(get(ECOCROP).content.decode("latin-1").splitlines()))
    names = {x["ScientificName"].casefold().strip(): x for x in rows}
    # Only use a synonym if it is the exact binomial at the beginning of a synonym entry.
    aliases = defaultdict(list)
    for row in rows:
        for synonym in re.split("[;,]", row["SYNO"] or ""):
            name = re.match(r"\s*([A-Z][a-z-]+ [a-z-]+)\b(?!\s+(?:subsp\.|var\.))", synonym)
            if name:
                aliases[name[1].casefold()].append(row)
    return names | {k: v[0] for k, v in aliases.items() if len(v) == 1 and k not in names}


def occurrence_states(key, evidence):
    params = dict(speciesKey=key, country="IN", occurrenceStatus="PRESENT",
                  basisOfRecord=evidence, facet="stateProvince", facetLimit=150, limit=0)
    data = get(f"{GBIF}/occurrence/search", **params).json()
    states = set()
    for facet in data["facets"]:
        for row in facet["counts"]:
            name = row["name"].strip().casefold().removesuffix(" state")
            if name in STATE_NAMES:
                states.add(STATE_NAMES[name])
    return sorted(states)


def interactions(*names):
    found = defaultdict(set)
    for plant in dict.fromkeys(names):
        data = get(GLOBI, targetTaxon=plant, limit=700,
                   fields="source_taxon_name,source_taxon_path,interaction_type,target_taxon_name").json()
        for animal, path, role, target in data["data"] or []:
            if role not in ROLE_RANK or not animal or not path or target != plant:
                continue
            taxa = set(path.split(" | "))
            group = ("Birds" if "Aves" in taxa else
                     "Butterflies" if taxa & {"Papilionoidea","Papilionidae","Nymphalidae","Pieridae","Lycaenidae","Hesperiidae","Riodinidae"} else
                     "Bees" if taxa & {"Apidae","Andrenidae","Colletidae","Halictidae","Megachilidae","Melittidae"} else
                     "Other insects" if "Insecta" in taxa else None)
            if group:
                found[group].add((animal, role, target))
    return {group: sorted(rows, key=lambda r: (ROLE_RANK[r[1]], r[0], r[2]))[:5] for group, rows in found.items()}


def profile(plant, catalogue, rows, old):
    sku = plant["sku"]
    original = plant.get("botanicalName", "")
    name = " ".join(original.split()[:2])
    if sku == "PRC-VAS-051":
        return sku, {"catalogueName": original, "scientific": "Peperomia deppeana × Peperomia quadrifolia", "family": "Piperaceae", "rank": "hybrid"}
    if name == "Phalaenopsis spp.":
        return sku, {"catalogueName": original, "scientific": name, "family": "Orchidaceae", "rank": "genus"}
    if catalogue == "restoration":
        entry = old[sku]
        key, scientific, family = entry["gbif"], entry["accepted"], entry["family"]
    else:
        match = get(f"{GBIF}/species/match", name=name, kingdom="Plantae", strict="true").json()
        if match["matchType"] != "EXACT" or match.get("rank") != "SPECIES":
            raise ValueError(f"Unresolved botanical name: {sku} {name}")
        key, scientific, family = match.get("acceptedUsageKey", match["usageKey"]), match["species"], match["family"]
    rank = "cultivar" if "'" in original or "Dwarf Container Stock" in original else "species"
    specimen = occurrence_states(key, "PRESERVED_SPECIMEN")
    result = {"catalogueName": original, "scientific": scientific, "family": family, "rank": rank, "gbif": key, "specimens": specimen}
    if not specimen:
        result["observations"] = occurrence_states(key, "HUMAN_OBSERVATION")
    if catalogue == "restoration":
        row = rows.get(name.casefold()) or rows.get(scientific.casefold())
        if row:
            soil = {k: row[f].strip() for k, f in (("texture", "TEXT"), ("drainage", "DRA"), ("depth", "DEP"), ("fertility", "FER")) if row[f] and row[f].strip() not in {"NA", "N/A"}}
            if row["PHOPMN"] not in {"NA", ""} and row["PHOPMX"] not in {"NA", ""}:
                soil["ph"] = [row["PHOPMN"], row["PHOPMX"]]
            if soil:
                result["soil"] = dict(soil, reference=row["ScientificName"], code=row["EcoPortCode"])
    result["wildlife"] = interactions(scientific, name)
    return sku, result


if __name__ == "__main__":
    rows, old = soil_rows(), read("restoration-profiles.json")
    plants = [(p, "restoration") for p in read("restoration-plants.json")] + [(p, "balcony") for p in read("plant-catalogue.json")]
    with ThreadPoolExecutor(9) as pool:
        data = dict(pool.map(lambda pair: profile(*pair, rows, old), plants))
    assert len(data) == 205
    snapshot = {"date": date.today().isoformat(), "plants": data}
    (ROOT / "plant-growing-references.json").write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
