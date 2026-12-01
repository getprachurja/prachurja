"""Build a corrective migration for the two Ayurvedic detail columns."""

from __future__ import annotations

import json
import sys
from pathlib import Path


def sql(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


if len(sys.argv) != 3:
    raise SystemExit("Expected catalogue JSON and migration output paths.")

plants = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
statements = [
    "update public.catalog_plants set ayurvedic_part_used = {part}, household_preparation = {use}, updated_at = now() where id = {id};".format(
        part=sql(plant["ayurvedicPartUsed"]), use=sql(plant["householdPreparation"]), id=sql(plant["id"])
    )
    for plant in plants
    if plant["ayurvedicPartUsed"] or plant["householdPreparation"]
]
Path(sys.argv[2]).write_text(
    "-- Correct the column mapping for exact Ayurvedic details from the supplied workbook.\n"
    + "\n".join(statements)
    + "\n",
    encoding="utf-8",
)
print(f"Wrote {len(statements)} Ayurvedic corrections")
