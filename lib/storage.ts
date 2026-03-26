import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { supabase } from './supabase';
import {
  resolveSalonId,
  getSalonFromDb,
  updateSalonInDb,
  getServicesFromDb,
  addServiceToDb,
  updateServiceInDb,
  deleteServiceFromDb,
  getBookingsFromDb,
  createBookingInDb,
  updateBookingInDb,
  getTimeSlotsFromDb,
  toggleTimeSlotInDb,
  setTimeSlotAvailableInDb,
  getNotificationsFromDb,
  insertNotificationInDb,
  updateNotificationInDb,
  getCampaignsFromDb,
  createCampaignInDb,
} from './supabase-db';

/**
 * All persistent app data is stored in Supabase.
 * AsyncStorage is used ONLY to cache the current user session locally
 * (standard practice — avoids a round-trip on every app launch).
 */

const USER_CACHE_KEY = '@lumi:user';

export type UserRole = 'client' | 'owner' | 'stylist';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roles: UserRole[];
  userType?: UserRole;
  phone?: string;
  avatarUrl?: string;
  salonId?: string;
  loyaltyPoints: number;
  skills?: string[];
  rating?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface Salon {
  id: string;
  name: string;
  ownerId: string;
  address: string;
  phone: string;
}

export interface ServiceAddOn {
  name: string;
  price: number;
}

export interface Service {
  id: string;
  salonId: string;
  name: string;
  durationMinutes: number;
  price: number;
  description: string;
  rating: number;
  category: string;
  icon: string;
  addOns?: ServiceAddOn[];
  imageUrls?: string[];
}

export interface Booking {
  id: string;
  clientId: string;
  clientName: string;
  salonId: string;
  serviceId: string;
  serviceName: string;
  stylistName: string;
  date: string;
  time: string;
  duration: number;
  price: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  rating: number | null;
  createdAt: string;
}

export interface TimeSlot {
  id: string;
  salonId: string;
  date: string;
  time: string;
  isAvailable: boolean;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Campaign {
  id: string;
  salonId: string;
  title: string;
  message: string;
  targetType: 'all' | 'selected' | 'inactive';
  selectedUserIds: string[];
  status: 'scheduled' | 'sent';
  createdBy: string;
  createdAt: string;
}

// ---- Row mappers: DB snake_case <-> app camelCase ----

function toProfile(r: Record<string, unknown>): UserProfile {
  const role = (r.role as UserRole) || 'client';
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    email: String(r.email ?? ''),
    role,
    roles: (r.roles as string[]) || [role],
    userType: (r.user_type as UserRole) ?? role,
    phone: r.phone != null ? String(r.phone) : undefined,
    avatarUrl: r.avatar_url != null ? String(r.avatar_url) : undefined,
    salonId: r.salon_id != null ? String(r.salon_id) : undefined,
    loyaltyPoints: Number(r.loyalty_points ?? 0),
    skills: r.skills as string[] | undefined,
    rating: r.rating != null ? Number(r.rating) : undefined,
    createdAt: String(r.created_at ?? new Date().toISOString()),
    updatedAt: r.updated_at != null ? String(r.updated_at) : undefined,
  };
}

function fromProfile(p: UserProfile): Record<string, unknown> {
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    role: p.role,
    roles: p.roles,
    user_type: p.userType ?? p.role,
    phone: p.phone ?? null,
    avatar_url: p.avatarUrl ?? null,
    salon_id: p.salonId ?? null,
    loyalty_points: p.loyaltyPoints,
    skills: p.skills ?? null,
    rating: p.rating ?? null,
    updated_at: new Date().toISOString(),
  };
}

function toSalon(r: Record<string, unknown>): Salon {
  return {
    id: String(r.id),
    name: String(r.name),
    ownerId: String(r.owner_id),
    address: String(r.address ?? ''),
    phone: String(r.phone ?? ''),
  };
}

function toService(r: Record<string, unknown>): Service {
  const addOnsRaw = r.add_ons;
  const addOns: ServiceAddOn[] = Array.isArray(addOnsRaw)
    ? (addOnsRaw as { name?: string; price?: number }[]).map((a) => ({
        name: String(a?.name ?? ''),
        price: Number(a?.price ?? 0),
      }))
    : [];
  const imageUrls = Array.isArray(r.image_urls) ? (r.image_urls as string[]) : [];
  return {
    id: String(r.id),
    salonId: String(r.salon_id),
    name: String(r.name),
    durationMinutes: Number(r.duration_minutes),
    price: Number(r.price),
    description: String(r.description ?? ''),
    rating: Number(r.rating ?? 0),
    category: String(r.category ?? ''),
    icon: String(r.icon ?? ''),
    addOns: addOns.length ? addOns : undefined,
    imageUrls: imageUrls.length ? imageUrls : undefined,
  };
}

function fromService(s: Omit<Service, 'id'>): Record<string, unknown> {
  return {
    salon_id: s.salonId,
    name: s.name,
    duration_minutes: s.durationMinutes,
    price: s.price,
    description: s.description,
    rating: s.rating,
    category: s.category,
    icon: s.icon,
    add_ons: s.addOns?.length ? s.addOns : [],
    image_urls: s.imageUrls?.length ? s.imageUrls : [],
  };
}

function toBooking(r: Record<string, unknown>): Booking {
  return {
    id: String(r.id),
    clientId: String(r.client_id),
    clientName: String(r.client_name),
    salonId: String(r.salon_id),
    serviceId: String(r.service_id),
    serviceName: String(r.service_name),
    stylistName: String(r.stylist_name),
    date: String(r.date),
    time: String(r.time),
    duration: Number(r.duration),
    price: Number(r.price),
    status: r.status as Booking['status'],
    rating: r.rating != null ? Number(r.rating) : null,
    createdAt: String(r.created_at),
  };
}

function fromBooking(b: Omit<Booking, 'id' | 'createdAt'>): Record<string, unknown> {
  return {
    client_id: b.clientId,
    client_name: b.clientName,
    salon_id: b.salonId,
    service_id: b.serviceId,
    service_name: b.serviceName,
    stylist_name: b.stylistName,
    date: b.date,
    time: b.time,
    duration: b.duration,
    price: b.price,
    status: b.status,
    rating: b.rating,
  };
}

function toTimeSlot(r: Record<string, unknown>): TimeSlot {
  return {
    id: String(r.id),
    salonId: String(r.salon_id),
    date: String(r.date),
    time: String(r.time),
    isAvailable: Boolean(r.is_available),
  };
}

function toNotification(r: Record<string, unknown>): UserNotification {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    title: String(r.title),
    message: String(r.message),
    read: Boolean(r.read),
    createdAt: String(r.created_at),
  };
}

function toCampaign(r: Record<string, unknown>): Campaign {
  return {
    id: String(r.id),
    salonId: String(r.salon_id),
    title: String(r.title),
    message: String(r.message),
    targetType: r.target_type as Campaign['targetType'],
    selectedUserIds: (r.selected_user_ids as string[]) || [],
    status: r.status as Campaign['status'],
    createdBy: String(r.created_by),
    createdAt: String(r.created_at),
  };
}

function fromCampaign(c: Omit<Campaign, 'id' | 'createdAt'>): Record<string, unknown> {
  return {
    salon_id: c.salonId,
    title: c.title,
    message: c.message,
    target_type: c.targetType,
    selected_user_ids: c.selectedUserIds,
    status: c.status,
    created_by: c.createdBy,
  };
}

// ---- Seed: only runs once, only when Supabase has no salons yet ----

export async function seedData(): Promise<void> {
  if (!supabase) return;
  const { data: existing } = await supabase.from('salons').select('id').limit(1);
  if (existing && existing.length > 0) return;

  const { data: salon, error: salonErr } = await supabase
    .from('salons')
    .insert({ name: 'Glow & Style Studio', owner_id: 'owner-1', address: '123 Beauty Avenue, Suite 200', phone: '(555) 123-4567' })
    .select('id')
    .single();
  if (salonErr || !salon?.id) return;

  const salonId = String(salon.id);
  const defaultServices = [
    { name: 'Haircut & Style', duration_minutes: 45, price: 65, description: 'Professional haircut with wash and style', rating: 4.8, category: 'Hair', icon: 'cut-outline' },
    { name: 'Luxury Facial', duration_minutes: 60, price: 95, description: 'Deep cleansing facial with premium products', rating: 4.9, category: 'Skin', icon: 'sparkles-outline' },
    { name: 'Gel Manicure', duration_minutes: 30, price: 45, description: 'Long-lasting gel polish manicure', rating: 4.7, category: 'Nails', icon: 'color-palette-outline' },
    { name: 'Hair Coloring', duration_minutes: 120, price: 150, description: 'Full color treatment with premium dyes', rating: 4.6, category: 'Hair', icon: 'brush-outline' },
    { name: 'Lash Extensions', duration_minutes: 90, price: 120, description: 'Natural-looking lash extensions', rating: 4.8, category: 'Beauty', icon: 'eye-outline' },
    { name: 'Swedish Massage', duration_minutes: 60, price: 85, description: 'Full body relaxation massage', rating: 4.9, category: 'Wellness', icon: 'leaf-outline' },
    { name: 'Brow Shaping', duration_minutes: 20, price: 25, description: 'Expert eyebrow threading and shaping', rating: 4.5, category: 'Beauty', icon: 'ellipse-outline' },
    { name: 'Blowout', duration_minutes: 30, price: 40, description: 'Professional blowout styling', rating: 4.7, category: 'Hair', icon: 'flash-outline' },
  ];

  const serviceIds: string[] = [];
  for (const s of defaultServices) {
    const { data: inserted } = await supabase
      .from('services')
      .insert({ ...s, salon_id: salonId, add_ons: [], image_urls: [] })
      .select('id')
      .single();
    if (inserted?.id) serviceIds.push(String(inserted.id));
  }

  // Seed time slots for next 14 days
  const times = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30'];
  const today = new Date();
  for (let d = 0; d < 14; d++) {
    const date = new Date(today);
    date.setDate(today.getDate() + d);
    const dateStr = date.toISOString().split('T')[0];
    for (const time of times) {
      await supabase.from('time_slots').insert({ salon_id: salonId, date: dateStr, time, is_available: Math.random() > 0.3 });
    }
  }
}

// ---- Auth ----

export type AuthError = { message: string };

export async function signUp(
  name: string,
  email: string,
  password: string,
  role: UserRole,
  roles: UserRole[] = [role],
): Promise<{ user: UserProfile } | { error: AuthError } | { needsEmailVerification: true }> {
  if (!supabase) return { error: { message: 'Supabase is not configured' } };

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { full_name: name.trim(), name: name.trim(), role, roles: roles.length ? roles : [role] } },
  });
  if (authError) return { error: { message: authError.message } };
  if (!authData.user) return { error: { message: 'Sign up failed' } };

  const id = authData.user.id;
  if (!authData.session) {
    // Email confirmation required
    const user: UserProfile = { id, name: name.trim(), email: email.trim(), role, roles, userType: role, loyaltyPoints: 0, createdAt: new Date().toISOString() };
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    return { user };
  }

  const { data: profileRow } = await supabase.from('profiles').select('*').eq('id', id).single();
  const user: UserProfile = profileRow
    ? toProfile(profileRow as Record<string, unknown>)
    : { id, name: name.trim(), email: email.trim(), role, roles, userType: role, loyaltyPoints: 0, createdAt: new Date().toISOString() };
  await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
  return { user };
}

export async function signIn(email: string, password: string): Promise<{ user: UserProfile } | { error: AuthError }> {
  if (!supabase) return { error: { message: 'Supabase is not configured' } };

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (authError) return { error: { message: authError.message } };
  if (!authData.user) return { error: { message: 'Sign in failed' } };

  const id = authData.user.id;
  const { data: profileRow } = await supabase.from('profiles').select('*').eq('id', id).single();
  if (!profileRow) {
    const name = (authData.user.user_metadata?.full_name ?? authData.user.user_metadata?.name ?? email.split('@')[0]) as string;
    const role = (authData.user.user_metadata?.role ?? 'client') as UserRole;
    const user: UserProfile = {
      id, name, email: authData.user.email ?? email, role,
      roles: (authData.user.user_metadata?.roles as UserRole[]) ?? [role],
      userType: role, loyaltyPoints: 0, createdAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    return { user };
  }
  const user = toProfile(profileRow as Record<string, unknown>);
  await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
  return { user };
}

export async function signOut(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
  await AsyncStorage.removeItem(USER_CACHE_KEY);
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (!supabase) return null;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    await AsyncStorage.removeItem(USER_CACHE_KEY);
    return null;
  }

  // Return cached profile if it matches the current session user
  const cached = await AsyncStorage.getItem(USER_CACHE_KEY);
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as UserProfile;
      if (parsed.id === session.user.id) return parsed;
    } catch {}
  }

  // Fetch fresh from Supabase profiles table
  const { data: profileRow } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
  if (profileRow) {
    const user = toProfile(profileRow as Record<string, unknown>);
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    return user;
  }

  // Profile row not yet created — build from auth metadata
  const name = (session.user.user_metadata?.full_name ?? session.user.user_metadata?.name ?? session.user.email?.split('@')[0] ?? 'User') as string;
  const role = (session.user.user_metadata?.role ?? 'client') as UserRole;
  const user: UserProfile = {
    id: session.user.id, name, email: session.user.email ?? '', role,
    roles: (session.user.user_metadata?.roles as UserRole[]) ?? [role],
    userType: role, loyaltyPoints: 0, createdAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
  return user;
}

export async function setCurrentUser(user: UserProfile | null): Promise<void> {
  if (!supabase) return;
  if (user) {
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    await supabase.from('profiles').update(fromProfile(user) as Record<string, never>).eq('id', user.id);
  } else {
    await AsyncStorage.removeItem(USER_CACHE_KEY);
  }
}

/** Legacy no-password login — only used when Supabase is not configured. */
export async function loginUser(name: string, email: string, role: UserRole, roles: UserRole[]): Promise<UserProfile> {
  const user: UserProfile = {
    id: role === 'client' ? 'client-1' : role === 'owner' ? 'owner-1' : 'stylist-1',
    name, email, role, roles, userType: role, salonId: 'salon-1',
    loyaltyPoints: role === 'client' ? 340 : 0,
    skills: role === 'stylist' ? ['Haircut', 'Coloring', 'Styling'] : undefined,
    rating: role === 'stylist' ? 4.8 : undefined,
    createdAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
  return user;
}

export async function switchUserRole(role: UserRole): Promise<UserProfile | null> {
  const currentUser = await getCurrentUser();
  if (!currentUser || !currentUser.roles.includes(role)) return null;
  const updatedUser = { ...currentUser, role };
  await setCurrentUser(updatedUser);
  return updatedUser;
}

// ---- Salons ----

export async function getSalon(salonId: string): Promise<Salon | null> {
  if (!supabase) return null;
  const row = await getSalonFromDb(salonId);
  return row ? toSalon(row) : null;
}

export async function updateSalon(salonId: string, updates: Partial<Omit<Salon, 'id' | 'ownerId'>>): Promise<void> {
  if (!supabase) return;
  const payload: Record<string, unknown> = {};
  if (updates.name != null) payload.name = updates.name;
  if (updates.address != null) payload.address = updates.address;
  if (updates.phone != null) payload.phone = updates.phone;
  await updateSalonInDb(salonId, payload);
}

// ---- Services ----

export async function getServices(salonId?: string): Promise<Service[]> {
  if (!supabase) return [];
  const rows = await getServicesFromDb(salonId);
  return rows.map(r => toService(r));
}

export async function addService(service: Omit<Service, 'id'>): Promise<Service> {
  if (!supabase) throw new Error('Supabase is not configured');
  const id = Crypto.randomUUID();
  const resolvedSalonId = await resolveSalonId(service.salonId);
  const { add_ons, image_urls, ...base } = fromService(service);
  const row = { ...base, id, salon_id: resolvedSalonId };
  const data = await addServiceToDb(row);
  const created = toService(data);
  if ((service.addOns?.length ?? 0) > 0 || (service.imageUrls?.length ?? 0) > 0) {
    try {
      await updateServiceInDb(created.id, { add_ons: service.addOns ?? [], image_urls: service.imageUrls ?? [] });
      return toService({ ...data, add_ons: service.addOns ?? [], image_urls: service.imageUrls ?? [] });
    } catch {
      // columns may not exist yet — service was still created
    }
  }
  return created;
}

export async function updateService(id: string, updates: Partial<Service>): Promise<void> {
  if (!supabase) return;
  const payload: Record<string, unknown> = {};
  if (updates.name != null) payload.name = updates.name;
  if (updates.durationMinutes != null) payload.duration_minutes = updates.durationMinutes;
  if (updates.price != null) payload.price = updates.price;
  if (updates.description != null) payload.description = updates.description;
  if (updates.rating != null) payload.rating = updates.rating;
  if (updates.category != null) payload.category = updates.category;
  if (updates.icon != null) payload.icon = updates.icon;
  if (updates.addOns != null) payload.add_ons = updates.addOns;
  if (updates.imageUrls != null) payload.image_urls = updates.imageUrls;
  await updateServiceInDb(id, payload);
}

export async function deleteService(id: string): Promise<void> {
  if (!supabase) return;
  await deleteServiceFromDb(id);
}

// ---- Bookings ----

export async function getBookings(filters?: { clientId?: string; salonId?: string }): Promise<Booking[]> {
  if (!supabase) return [];
  const rows = await getBookingsFromDb(filters);
  return rows.map(r => toBooking(r));
}

export async function createBooking(booking: Omit<Booking, 'id' | 'createdAt'>): Promise<Booking> {
  if (!supabase) throw new Error('Supabase is not configured');
  const id = Crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const row = { ...fromBooking(booking), id, created_at: createdAt };
  const data = await createBookingInDb(row as Record<string, unknown>);
  const newBooking = toBooking(data);
  await setTimeSlotAvailableInDb(booking.salonId, booking.date, booking.time, false);
  return newBooking;
}

export async function updateBooking(id: string, updates: Partial<Booking>): Promise<void> {
  if (!supabase) return;
  const payload: Record<string, unknown> = {};
  if (updates.status != null) payload.status = updates.status;
  if (updates.rating != null) payload.rating = updates.rating;
  await updateBookingInDb(id, payload);
}

// ---- Time Slots ----

export async function getTimeSlots(salonId: string, date: string): Promise<TimeSlot[]> {
  if (!supabase) return [];
  const rows = await getTimeSlotsFromDb();
  return rows.map(r => toTimeSlot(r)).filter(s => s.salonId === salonId && s.date === date);
}

export async function toggleTimeSlot(salonId: string, date: string, time: string): Promise<void> {
  if (!supabase) return;
  await toggleTimeSlotInDb(salonId, date, time);
}

// ---- Notifications ----

export async function getNotifications(userId: string): Promise<UserNotification[]> {
  if (!supabase) return [];
  const rows = await getNotificationsFromDb(userId);
  return rows.map(r => toNotification(r));
}

export async function addNotification(notif: Omit<UserNotification, 'id' | 'createdAt'>): Promise<void> {
  if (!supabase) return;
  const id = Crypto.randomUUID();
  const createdAt = new Date().toISOString();
  await insertNotificationInDb({ id, user_id: notif.userId, title: notif.title, message: notif.message, read: notif.read, created_at: createdAt });
}

export async function markNotificationRead(id: string): Promise<void> {
  if (!supabase) return;
  await updateNotificationInDb(id, { read: true });
}

// ---- Campaigns ----

export async function getCampaigns(salonId: string): Promise<Campaign[]> {
  if (!supabase) return [];
  const rows = await getCampaignsFromDb(salonId);
  return rows.map(r => toCampaign(r));
}

export async function createCampaign(campaign: Omit<Campaign, 'id' | 'createdAt'>): Promise<Campaign> {
  if (!supabase) throw new Error('Supabase is not configured');
  const id = Crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const row = { ...fromCampaign(campaign), id, created_at: createdAt };
  const data = await createCampaignInDb(row as Record<string, unknown>);
  return toCampaign(data);
}

// ---- Clients (derived from bookings) ----

export async function getUniqueClients(salonId: string): Promise<{
  id: string; name: string; totalVisits: number; lastService: string; lastVisit: string;
}[]> {
  const bookings = await getBookings({ salonId });
  const clientMap = new Map<string, { id: string; name: string; totalVisits: number; lastService: string; lastVisit: string }>();
  for (const b of bookings) {
    if (b.status === 'cancelled') continue;
    const existing = clientMap.get(b.clientId);
    if (!existing || b.date > existing.lastVisit) {
      clientMap.set(b.clientId, {
        id: b.clientId,
        name: b.clientName,
        totalVisits: (existing?.totalVisits ?? 0) + 1,
        lastService: b.serviceName,
        lastVisit: b.date,
      });
    } else {
      existing.totalVisits++;
    }
  }
  return Array.from(clientMap.values()).sort((a, b) => b.lastVisit.localeCompare(a.lastVisit));
}

// ---- Staff Schedules ----

export interface StaffDaySchedule {
  id?: string;
  salonId: string;
  stylistName: string;
  dayOfWeek: number;   // 0=Sun … 6=Sat
  isOff: boolean;
  startTime: string;   // '09:00'
  endTime: string;     // '18:00'
  breakStart: string;  // '13:00' or ''
  breakEnd: string;    // '14:00' or ''
}

function toStaffSchedule(r: Record<string, unknown>): StaffDaySchedule {
  return {
    id: String(r.id),
    salonId: String(r.salon_id),
    stylistName: String(r.stylist_name),
    dayOfWeek: Number(r.day_of_week),
    isOff: Boolean(r.is_off),
    startTime: String(r.start_time ?? '09:00'),
    endTime: String(r.end_time ?? '18:00'),
    breakStart: String(r.break_start ?? ''),
    breakEnd: String(r.break_end ?? ''),
  };
}

export async function getStaffSchedules(salonId: string, stylistName: string): Promise<StaffDaySchedule[]> {
  if (!supabase) return [];
  const resolved = await resolveSalonId(salonId);
  const { data, error } = await supabase
    .from('staff_schedules')
    .select('*')
    .eq('salon_id', resolved)
    .eq('stylist_name', stylistName)
    .order('day_of_week');
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map(toStaffSchedule);
}

export async function upsertStaffSchedule(schedule: StaffDaySchedule): Promise<void> {
  if (!supabase) return;
  const resolved = await resolveSalonId(schedule.salonId);
  const payload = {
    salon_id: resolved,
    stylist_name: schedule.stylistName,
    day_of_week: schedule.dayOfWeek,
    is_off: schedule.isOff,
    start_time: schedule.isOff ? null : schedule.startTime,
    end_time: schedule.isOff ? null : schedule.endTime,
    break_start: schedule.isOff || !schedule.breakStart ? null : schedule.breakStart,
    break_end: schedule.isOff || !schedule.breakEnd ? null : schedule.breakEnd,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase
    .from('staff_schedules')
    .upsert(payload, { onConflict: 'salon_id,stylist_name,day_of_week' });
  if (error) throw error;
}
