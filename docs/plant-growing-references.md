# Plant growing references

- All original catalogue entries retain their existing names, SKUs, images and pricing. The published profile is joined by SKU **and** exact catalogue name, so an admin rename cannot silently inherit another plant's growing advice.
- Taxonomy is the GBIF backbone snapshot. Cultivar records are explicitly for the reference species, while hybrids and genus-only stock do not inherit a species' records.
- State-level distribution is evidence from GBIF preserved specimens, with human observations shown as a fallback for entries with no named specimen states. Raw state labels are normalized against India's state and union-territory names. Cultivated occurrences are possible and are not recommendations to plant anywhere in the state. India Flora Online adds selected local records. The balcony workbook is guidance for Mumbai containers, not ecological suitability.
- Field-soil ranges are FAO EcoCrop optimum values, supplemented by linked species-specific horticultural or forestry notes. Every restoration entry has a soil or habitat reference; habitat-only entries explicitly say no species-specific soil range was verified. Container conditions use the supplied balcony workbook or a linked horticultural reference.
- GloBI records are matched to the exact catalogue or resolved species and sorted with pollination and flower visits first. They are a source-linked sample, not local predictions. Selected field studies add detail without promoting flower visitation to pollination.

Run `python scripts/import-growing-conditions.py` (Python with requests) to rebuild the versioned snapshot. Review any changed taxonomy or occurrence records before publishing. Supplementary source notes are maintained independently under `data/`.
