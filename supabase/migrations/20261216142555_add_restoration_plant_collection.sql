-- Separate from the 55 balcony plants; no catalogue rows or combo data are replaced.
create table public.restoration_plants (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sku text not null unique,
  common_name text not null,
  botanical_name text not null,
  layer text not null check (layer in ('Shrub Layer','Sub-Tree Layer','Tree Layer','Canopy Tree Layer')),
  image_url text not null default '',
  description text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index restoration_plants_active_order on public.restoration_plants(active,sort_order);
alter table public.restoration_plants enable row level security;
create policy prachurja_server_access on public.restoration_plants
  for all to anon using ((select private.has_valid_app_secret()))
  with check ((select private.has_valid_app_secret()));
grant select,insert,update,delete on public.restoration_plants to anon;
revoke all on public.restoration_plants from authenticated;
