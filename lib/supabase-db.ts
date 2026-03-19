/**
 * Direct Supabase database calls. All data is stored in Supabase tables.
 * Use these when Supabase is configured; storage.ts delegates to this module.
 */
import { supabase } from './supabase';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Resolve a salon id to a real UUID. If already a UUID, returns as-is. Otherwise finds the first salon in the DB. */
export async function resolveSalonId(salonId: string): Promise<string> {
  if (!supabase) return salonId;
  if (UUID_REGEX.test(salonId)) return salonId;
  // Non-UUID string (e.g. 'salon-1') — find the first real salon
  const { data: existing } = await supabase.from('salons').select('id').limit(1).maybeSingle();
  if (existing?.id) return String(existing.id);
  return salonId;
}

// ---- Salons (direct DB) ----

export async function getSalonFromDb(salonId: string): Promise<Record<string, unknown> | null> {
  if (!supabase) return null;
  const resolved = await resolveSalonId(salonId);
  const { data, error } = await supabase.from('salons').select('*').eq('id', resolved).maybeSingle();
  if (error) throw error;
  return data as Record<string, unknown> | null;
}

export async function updateSalonInDb(salonId: string, payload: Record<string, unknown>): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const resolved = await resolveSalonId(salonId);
  const { error } = await supabase.from('salons').update(payload).eq('id', resolved);
  if (error) throw error;
}

// ---- Services (direct DB) ----

export async function getServicesFromDb(salonId?: string): Promise<Record<string, unknown>[]> {
  if (!supabase) return [];
  let q = supabase.from('services').select('*');
  if (salonId) {
    const resolved = await resolveSalonId(salonId);
    q = q.eq('salon_id', resolved);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Record<string, unknown>[];
}

export async function addServiceToDb(row: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('services').insert(row).select().single();
  if (error) throw error;
  return data as Record<string, unknown>;
}

export async function updateServiceInDb(id: string, payload: Record<string, unknown>): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('services').update(payload).eq('id', id);
  if (error) throw error;
}

export async function deleteServiceFromDb(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('services').delete().eq('id', id);
  if (error) throw error;
}

// ---- Bookings (direct DB) ----

export async function getBookingsFromDb(filters?: { clientId?: string; salonId?: string }): Promise<Record<string, unknown>[]> {
  if (!supabase) return [];
  let q = supabase.from('bookings').select('*').order('created_at', { ascending: false });
  if (filters?.clientId) q = q.eq('client_id', filters.clientId);
  if (filters?.salonId) {
    const resolved = await resolveSalonId(filters.salonId);
    q = q.eq('salon_id', resolved);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Record<string, unknown>[];
}

export async function createBookingInDb(row: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!supabase) throw new Error('Supabase is not configured');
  const salonId = row.salon_id as string;
  if (salonId && !UUID_REGEX.test(salonId)) {
    row = { ...row, salon_id: await resolveSalonId(salonId) };
  }
  const { data, error } = await supabase.from('bookings').insert(row).select().single();
  if (error) throw error;
  return data as Record<string, unknown>;
}

export async function updateBookingInDb(id: string, payload: Record<string, unknown>): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('bookings').update(payload).eq('id', id);
  if (error) throw error;
}

// ---- Time slots (direct DB) ----

export async function getTimeSlotsFromDb(): Promise<Record<string, unknown>[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('time_slots').select('*');
  if (error) throw error;
  return (data ?? []) as Record<string, unknown>[];
}

export async function toggleTimeSlotInDb(salonId: string, date: string, time: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const resolved = await resolveSalonId(salonId);
  const { data } = await supabase.from('time_slots').select('id, is_available').eq('salon_id', resolved).eq('date', date).eq('time', time).maybeSingle();
  const row = data as Record<string, unknown> | null;
  if (row?.id != null) {
    const { error } = await supabase.from('time_slots').update({ is_available: !row.is_available }).eq('id', row.id);
    if (error) throw error;
  }
}

/** Set a time slot's availability (e.g. mark as taken when creating a booking). */
export async function setTimeSlotAvailableInDb(salonId: string, date: string, time: string, isAvailable: boolean): Promise<void> {
  if (!supabase) return;
  const resolved = await resolveSalonId(salonId);
  const { error } = await supabase.from('time_slots').update({ is_available: isAvailable }).eq('salon_id', resolved).eq('date', date).eq('time', time);
  if (error) throw error;
}

// ---- Notifications (direct DB) ----

export async function getNotificationsFromDb(userId: string): Promise<Record<string, unknown>[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Record<string, unknown>[];
}

export async function insertNotificationInDb(row: Record<string, unknown>): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('notifications').insert(row);
  if (error) throw error;
}

export async function updateNotificationInDb(id: string, payload: Record<string, unknown>): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('notifications').update(payload).eq('id', id);
  if (error) throw error;
}

// ---- Campaigns (direct DB) ----

export async function getCampaignsFromDb(salonId: string): Promise<Record<string, unknown>[]> {
  if (!supabase) return [];
  const resolved = await resolveSalonId(salonId);
  const { data, error } = await supabase.from('campaigns').select('*').eq('salon_id', resolved).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Record<string, unknown>[];
}

export async function createCampaignInDb(row: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!supabase) throw new Error('Supabase is not configured');
  const salonId = row.salon_id as string;
  if (salonId && !UUID_REGEX.test(salonId)) {
    row = { ...row, salon_id: await resolveSalonId(salonId) };
  }
  const { data, error } = await supabase.from('campaigns').insert(row).select().single();
  if (error) throw error;
  return data as Record<string, unknown>;
}
