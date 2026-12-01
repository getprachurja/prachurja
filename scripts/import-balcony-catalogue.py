"""Convert the supplied Prachurja balcony workbook into the website catalogue JSON.

Usage: python scripts/import-balcony-catalogue.py <workbook> <output-json>
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook


def text(value: object) -> str:
    return "" if value is None else str(value).strip()


def slugify(value: str) -> str:
    value = value.lower().replace("&", " and ")
    value = re.sub(r"[^a-z0-9]+", "-", value).strip("-")
    return value


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Expected workbook and output JSON paths.")

    workbook_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2])
    workbook = load_workbook(workbook_path, data_only=False, read_only=True)
    catalogue_sheet = workbook["Prachurja Balcony Catalogue"]
    ayurvedic_sheet = workbook["Native & Ayurvedic Species"]

    ayurvedic_details: dict[str, tuple[str, str]] = {}
    for row in ayurvedic_sheet.iter_rows(min_row=5, max_row=19, values_only=True):
        botanical = text(row[2])
        ayurvedic_details[botanical] = (text(row[11]), text(row[12]))

    items: list[dict[str, object]] = []
    for row_number, row in enumerate(
        catalogue_sheet.iter_rows(min_row=5, max_row=49, values_only=True), start=5
    ):
        botanical = text(row[2])
        part_used, preparation = ayurvedic_details.get(botanical, ("", ""))
        common_name = text(row[1])
        items.append(
            {
                "id": slugify(common_name),
                "commonName": common_name,
                "botanicalName": botanical,
                "localName": text(row[3]),
                "layer": "Core Low-Light Balcony Foliage"
                if row_number <= 34
                else "Native Flowering & Ayurvedic Species",
                "region": text(row[4]),
                "installation": text(row[5]),
                "sunlight": text(row[6]),
                "rootingPotSize": text(row[7]),
                "finalPotSize": text(row[8]),
                "careNotes": text(row[9]),
                "recommendedNurseries": text(row[10]),
                "sku": text(row[11]),
                "wholesaleCost": float(row[12]) if row[12] is not None else None,
                "retailBundlePrice": float(row[13]) if row[13] is not None else None,
                "ayurvedicPartUsed": part_used,
                "householdPreparation": preparation,
            }
        )

    if len(items) != 45:
        raise RuntimeError(f"Expected 45 catalogue plants, found {len(items)}")
    if len({item["id"] for item in items}) != len(items):
        raise RuntimeError("Generated URL slugs are not unique")
    if len({item["sku"] for item in items}) != len(items):
        raise RuntimeError("Workbook SKUs are not unique")

    output_path.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(items)} plants to {output_path}")


if __name__ == "__main__":
    main()
