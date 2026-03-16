# Supabase migrations

Run these in **Supabase Dashboard → SQL Editor** in order. This gives you full CRUD for services, bookings, and the rest of the app.

## Order

| File | Purpose |
|------|--------|
| **001_users.sql** | Legacy users table (optional if you use Supabase Auth only). |
| **002_app_tables.sql** | Main app schema: `profiles`, `salons`, **`services`**, `bookings`, `time_slots`, `notifications`, `campaigns`. Enables RLS and policies so the app can **Create, Read, Update, Delete** on these tables. |
| **003_auth_profiles.sql** | Links Supabase Auth to `profiles` (trigger on signup, etc.). |
| **004_services_addons_media.sql** | Adds to `services`: `add_ons` (jsonb), `image_urls` (text[]) for add-ons and media gallery. |
| **005_services_bookings_indexes.sql** | Indexes on `services` and `bookings` for faster list/dashboard queries. |

## Services CRUD and DB operations

- **Create**: `INSERT` into `services` (all columns including `add_ons`, `image_urls` after 004).
- **Read**: `SELECT` from `services` (e.g. by `salon_id`, or all); used for dashboard, list, categories.
- **Update**: `UPDATE` on `services` (name, price, duration, category, icon, add_ons, image_urls, etc.).
- **Delete**: `DELETE` from `services` (with optional cascade if you add FK from bookings later).

All of this is allowed by the RLS policies in **002_app_tables.sql** (`"Allow all for anon"` on `services`). After running 002 and 004 (and 005 for performance), the app’s service CRUD and dashboard work against the database.
