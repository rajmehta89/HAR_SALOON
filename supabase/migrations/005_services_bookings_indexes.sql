-- Indexes for services and bookings (CRUD and dashboard queries)
-- Run after 002 and 004. Safe to run multiple times (CREATE INDEX IF NOT EXISTS where supported).

create index if not exists idx_services_salon_id on public.services(salon_id);
create index if not exists idx_services_category on public.services(category);
create index if not exists idx_bookings_salon_id on public.bookings(salon_id);
create index if not exists idx_bookings_service_id on public.bookings(service_id);
create index if not exists idx_bookings_date on public.bookings(date);
create index if not exists idx_bookings_created_at on public.bookings(created_at desc);
