# Trees & Restoration Plants

This collection restores all 150 entries from the original supplied planting-layer list, preserved in `20260825143000_categorize_full_plant_catalogue.sql`.

- Shrub Layer: 40
- Sub-Tree Layer: 50
- Tree Layer: 43
- Canopy Tree Layer: 17

The 55 balcony plants, their pricing, eight combos and existing photo assignments are not changed. The original list contains both Ocimum tenuiflorum and its synonym Ocimum sanctum; both entries are retained rather than silently deduplicated. Historical names and original layer assignments are preserved and are not universal ecological recommendations.

## Public and admin access

- Collection: `/trees-restoration-plants`
- Individual entry: `/restoration-plants/<id>`
- Public catalogue: `/api/restoration-catalog`
- Admin: `/admin` → content library → **Trees & Restoration Plants**
- Admin content API resource: `restoration`
- Supabase table: `public.restoration_plants`

The table uses the existing server application-secret RLS policy. Anonymous website visitors cannot manage it. The existing administrator role check protects every content operation. Public catalogue responses include active entries only. Admins can add, edit, hide and delete entries independently of the balcony catalogue.

Restoration entries have no invented price or stock guarantee. Enquiry cart lines use `null` prices in saved CRM records, with `pricingStatus: "Quotation required"`. They are excluded from priced subtotals. Only the server catalogue determines accepted IDs and names.

## Photographs

All 150 entries have fixed local WebP botanical references. Attribution and identification metadata are in `data/restoration-photo-sources.json`, displayed on detail pages and `/plant-photo-credits`. Original photographs are openly licensed Wikimedia Commons references, not photographs of exact nursery inventory or delivery sizes. Synonym references link to Kew or the Indian Institute of Science where applicable.

Photo research scripts cache source data and review sheets under ignored `qa/restoration-sourcing`. Sources were reviewed to reject illustrations, wildlife-focused files, misleading matches and generic nursery imagery. Images are resized without enlargement and converted to WebP; authors, source links and licences remain visible.

## Checks

`node --test tests/*.test.mjs` includes original list/name/layer preservation, existing catalogue preservation, photo asset/source checks and route isolation. Browser verification scripts cover all 150 card/image mappings and decoding, layer filtering, search, pagination, enquiry cart attachment, representative details, attribution, mobile/desktop overflow and protected admin endpoints. Existing 55-plant and combo browser checks remain in place.

Separate pre-existing account advisory: Supabase reports disabled leaked-password protection. This collection does not change authentication settings. See [Supabase password-security guidance](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
