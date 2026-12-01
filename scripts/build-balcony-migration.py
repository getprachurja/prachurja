"""Build the Supabase migration that replaces the plant catalogue from JSON."""

from __future__ import annotations

import json
import sys
from pathlib import Path


def sql(value: object) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Expected catalogue JSON and migration output paths.")
    plants = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    columns = [
        "id", "common_name", "botanical_name", "local_name", "layer", "region",
        "installation", "sunlight", "rooting_pot_size", "final_pot_size", "care_notes",
        "recommended_nurseries", "sku", "wholesale_cost", "retail_bundle_price",
        "ayurvedic_part_used", "household_preparation", "ecological_role",
        "water_requirement", "plant_size", "price", "stock_status", "image_url",
        "description", "featured", "active", "sort_order",
    ]
    rows = []
    for index, plant in enumerate(plants, start=1):
        values = [
            plant["id"], plant["commonName"], plant["botanicalName"], plant["localName"],
            plant["layer"], plant["region"], plant["installation"], plant["sunlight"],
            plant["rootingPotSize"], plant["finalPotSize"], plant["careNotes"],
            plant["recommendedNurseries"], plant["sku"], plant["wholesaleCost"],
            plant["retailBundlePrice"], plant["ayurvedicPartUsed"],
            plant["householdPreparation"], None, None, plant["finalPotSize"],
            plant["retailBundlePrice"], None, "", plant["careNotes"], False, True, index,
        ]
        rows.append("  (" + ", ".join(sql(value) for value in values) + ")")

    migration = f"""-- Replace the legacy restoration-tree catalogue with the supplied Mumbai balcony catalogue.
alter table public.catalog_plants
  drop constraint if exists catalog_plants_layer_check,
  drop constraint if exists catalog_plants_water_requirement_check,
  drop constraint if exists catalog_plants_stock_status_check;

alter table public.catalog_plants
  alter column layer drop default,
  alter column ecological_role drop not null,
  alter column water_requirement drop not null,
  alter column stock_status drop not null,
  add column if not exists local_name text,
  add column if not exists installation text,
  add column if not exists sunlight text,
  add column if not exists rooting_pot_size text,
  add column if not exists final_pot_size text,
  add column if not exists care_notes text,
  add column if not exists recommended_nurseries text,
  add column if not exists sku text,
  add column if not exists wholesale_cost numeric,
  add column if not exists retail_bundle_price numeric,
  add column if not exists ayurvedic_part_used text,
  add column if not exists household_preparation text;

alter table public.catalog_plants
  add constraint catalog_plants_layer_check check (layer in ('Core Low-Light Balcony Foliage', 'Native Flowering & Ayurvedic Species')),
  add constraint catalog_plants_wholesale_cost_check check (wholesale_cost >= 0),
  add constraint catalog_plants_retail_bundle_price_check check (retail_bundle_price >= 0);

delete from public.catalog_plants;

insert into public.catalog_plants ({", ".join(columns)}) values
{",\n".join(rows)};

alter table public.catalog_plants
  alter column local_name set not null,
  alter column installation set not null,
  alter column sunlight set not null,
  alter column rooting_pot_size set not null,
  alter column final_pot_size set not null,
  alter column care_notes set not null,
  alter column recommended_nurseries set not null,
  alter column sku set not null,
  alter column wholesale_cost set not null,
  alter column retail_bundle_price set not null,
  alter column ayurvedic_part_used set default '',
  alter column household_preparation set default '';

create unique index if not exists catalog_plants_sku_key on public.catalog_plants (sku);
"""
    Path(sys.argv[2]).write_text(migration, encoding="utf-8")
    print(f"Wrote migration for {len(plants)} plants")


if __name__ == "__main__":
    main()
