import { selectRows } from "@/lib/supabase-data";
import { restorationPlants, type RestorationPlant } from "@/lib/restoration-plants";

export async function GET() {
  try {
    const plants = await selectRows<RestorationPlant>("restoration_plants", {
      filters: { active: true }, order: { column: "sort_order", ascending: true },
    });
    return Response.json({ plants }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch {
    return Response.json({ plants: restorationPlants, source: "catalogue-backup" }, { headers: { "Cache-Control": "no-store" } });
  }
}
