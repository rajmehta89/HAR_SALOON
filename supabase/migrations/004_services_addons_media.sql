-- Add-ons (e.g. +$20 for highlights) and media URLs for services
alter table public.services
  add column if not exists add_ons jsonb not null default '[]',
  add column if not exists image_urls text[] not null default '{}';

comment on column public.services.add_ons is 'Array of { name: string, price: number }';
comment on column public.services.image_urls is 'URLs of uploaded images for gallery';
