import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { supabase } from './supabase';

const KEYS = {
  USER: '@lumi:user',
  SALONS: '@lumi:salons',
  SERVICES: '@lumi:services',
  BOOKINGS: '@lumi:bookings',
  TIME_SLOTS: '@lumi:timeSlots',
  NOTIFICATIONS: '@lumi:notifications',
  CAMPAIGNS: '@lumi:campaigns',
  SEEDED: '@lumi:seeded',
};

export type UserRole = 'client' | 'owner' | 'stylist';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roles: UserRole[];
  userType?: UserRole;  // same as role, for forms/display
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

// ---- Supabase row mappers (DB snake_case <-> app camelCase) ----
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
    updated_at: p.updatedAt ?? new Date().toISOString(),
  };
}
function toSalon(r: Record<string, unknown>): Salon {
  return {
    id: String(r.id),
    name: String(r.name),
    ownerId: String(r.owner_id),
    address: String(r.address),
    phone: String(r.phone),
  };
}
function fromSalon(s: Salon): Record<string, unknown> {
  return { id: s.id, name: s.name, owner_id: s.ownerId, address: s.address, phone: s.phone };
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
    add_ons: (s.addOns && s.addOns.length > 0) ? s.addOns : [],
    image_urls: (s.imageUrls && s.imageUrls.length > 0) ? s.imageUrls : [],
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
function fromTimeSlot(t: TimeSlot): Record<string, unknown> {
  return {
    id: t.id,
    salon_id: t.salonId,
    date: t.date,
    time: t.time,
    is_available: t.isAvailable,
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

// ---- Default / seed data (for AsyncStorage fallback) ----
const DEFAULT_SALON: Salon = {
  id: 'salon-1',
  name: 'Glow & Style Studio',
  ownerId: 'owner-1',
  address: '123 Beauty Avenue, Suite 200',
  phone: '(555) 123-4567',
};

const DEFAULT_SERVICES: Service[] = [
  { id: 'svc-1', salonId: 'salon-1', name: 'Haircut & Style', durationMinutes: 45, price: 65, description: 'Professional haircut with wash and style', rating: 4.8, category: 'Hair', icon: 'cut-outline' },
  { id: 'svc-2', salonId: 'salon-1', name: 'Luxury Facial', durationMinutes: 60, price: 95, description: 'Deep cleansing facial with premium products', rating: 4.9, category: 'Skin', icon: 'sparkles-outline' },
  { id: 'svc-3', salonId: 'salon-1', name: 'Gel Manicure', durationMinutes: 30, price: 45, description: 'Long-lasting gel polish manicure', rating: 4.7, category: 'Nails', icon: 'color-palette-outline' },
  { id: 'svc-4', salonId: 'salon-1', name: 'Hair Coloring', durationMinutes: 120, price: 150, description: 'Full color treatment with premium dyes', rating: 4.6, category: 'Hair', icon: 'brush-outline' },
  { id: 'svc-5', salonId: 'salon-1', name: 'Lash Extensions', durationMinutes: 90, price: 120, description: 'Natural-looking lash extensions', rating: 4.8, category: 'Beauty', icon: 'eye-outline' },
  { id: 'svc-6', salonId: 'salon-1', name: 'Swedish Massage', durationMinutes: 60, price: 85, description: 'Full body relaxation massage', rating: 4.9, category: 'Wellness', icon: 'leaf-outline' },
  { id: 'svc-7', salonId: 'salon-1', name: 'Brow Shaping', durationMinutes: 20, price: 25, description: 'Expert eyebrow threading and shaping', rating: 4.5, category: 'Beauty', icon: 'ellipse-outline' },
  { id: 'svc-8', salonId: 'salon-1', name: 'Blowout', durationMinutes: 30, price: 40, description: 'Professional blowout styling', rating: 4.7, category: 'Hair', icon: 'flash-outline' },
];

const STYLISTS = ['Emma S.', 'Olivia M.', 'Sophia L.', 'Ava R.'];

function generateTimeSlots(salonId: string): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const today = new Date();
  for (let d = 0; d < 14; d++) {
    const date = new Date(today);
    date.setDate(today.getDate() + d);
    const dateStr = date.toISOString().split('T')[0];
    const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'];
    for (const time of times) {
      slots.push({ id: `ts-${dateStr}-${time}`, salonId, date: dateStr, time, isAvailable: Math.random() > 0.3 });
    }
  }
  return slots;
}

function generateSampleBookings(): Booking[] {
  const today = new Date();
  const bookings: Booking[] = [];
  const pastDate = new Date(today);
  pastDate.setDate(today.getDate() - 5);
  bookings.push({
    id: 'bk-1', clientId: 'client-1', clientName: 'You', salonId: 'salon-1', serviceId: 'svc-1', serviceName: 'Haircut & Style',
    stylistName: 'Emma S.', date: pastDate.toISOString().split('T')[0], time: '10:00', duration: 45, price: 65, status: 'completed',
    rating: 5, createdAt: pastDate.toISOString(),
  });
  const futureDate = new Date(today);
  futureDate.setDate(today.getDate() + 2);
  bookings.push({
    id: 'bk-2', clientId: 'client-1', clientName: 'You', salonId: 'salon-1', serviceId: 'svc-2', serviceName: 'Luxury Facial',
    stylistName: 'Olivia M.', date: futureDate.toISOString().split('T')[0], time: '14:00', duration: 60, price: 95, status: 'confirmed',
    rating: null, createdAt: new Date().toISOString(),
  });
  const names = ['Sarah J.', 'Maya P.', 'Lisa C.', 'Anna K.', 'Rachel T.'];
  for (let i = 0; i < 8; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - Math.floor(Math.random() * 30));
    const svc = DEFAULT_SERVICES[Math.floor(Math.random() * DEFAULT_SERVICES.length)];
    bookings.push({
      id: `bk-other-${i}`, clientId: `client-other-${i}`, clientName: names[i % names.length],
      salonId: 'salon-1', serviceId: svc.id, serviceName: svc.name,
      stylistName: STYLISTS[Math.floor(Math.random() * STYLISTS.length)],
      date: d.toISOString().split('T')[0],
      time: `${9 + Math.floor(Math.random() * 9)}:${Math.random() > 0.5 ? '00' : '30'}`,
      duration: svc.durationMinutes, price: svc.price,
      status: d < today ? 'completed' : 'confirmed',
      rating: d < today ? Math.floor(Math.random() * 2) + 4 : null,
      createdAt: d.toISOString(),
    });
  }
  return bookings;
}

// ---- Seed: Supabase or AsyncStorage ----
export async function seedData() {
  if (supabase) {
    const { data: existing } = await supabase.from('salons').select('id').limit(1);
    if (existing && existing.length > 0) return;
    const { data: salon, error: salonErr } = await supabase
      .from('salons')
      .insert({ name: DEFAULT_SALON.name, owner_id: DEFAULT_SALON.ownerId, address: DEFAULT_SALON.address, phone: DEFAULT_SALON.phone })
      .select('id')
      .single();
    if (salonErr || !salon?.id) return;
    const salonId = String(salon.id);
    const serviceIds: string[] = [];
    for (const s of DEFAULT_SERVICES) {
      const { data: inserted } = await supabase.from('services').insert(fromService({ ...s, salonId }) as Record<string, never>).select('id').single();
      if (inserted?.id) serviceIds.push(String(inserted.id));
    }
    const slots = generateTimeSlots(salonId);
    for (const t of slots) {
      await supabase.from('time_slots').insert({ salon_id: t.salonId, date: t.date, time: t.time, is_available: t.isAvailable });
    }
    const sampleBookings = generateSampleBookings();
    for (const b of sampleBookings) {
      const serviceId = serviceIds[0] ?? b.serviceId;
      await supabase.from('bookings').insert(fromBooking({
        ...b,
        salonId,
        serviceId,
        serviceName: b.serviceName,
      }) as Record<string, never>);
    }
    return;
  }
  const seeded = await AsyncStorage.getItem(KEYS.SEEDED);
  if (seeded) return;
  await AsyncStorage.setItem(KEYS.SALONS, JSON.stringify([DEFAULT_SALON]));
  await AsyncStorage.setItem(KEYS.SERVICES, JSON.stringify(DEFAULT_SERVICES));
  await AsyncStorage.setItem(KEYS.TIME_SLOTS, JSON.stringify(generateTimeSlots('salon-1')));
  await AsyncStorage.setItem(KEYS.BOOKINGS, JSON.stringify(generateSampleBookings()));
  await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify([]));
  await AsyncStorage.setItem(KEYS.CAMPAIGNS, JSON.stringify([]));
  await AsyncStorage.setItem(KEYS.SEEDED, 'true');
}

// ---- User / auth: Supabase Auth (email+password, hashed by Supabase) + profiles ----
export type AuthError = { message: string };

/** Sign up with email + password. Password is hashed by Supabase. When email confirmation is required, returns needsEmailVerification. */
export async function signUp(
  name: string,
  email: string,
  password: string,
  role: UserRole,
  roles: UserRole[] = [role],
): Promise<{ user: UserProfile } | { error: AuthError } | { needsEmailVerification: true }> {
  if (!supabase) {
    return { error: { message: 'Supabase is not configured' } };
  }
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: name.trim(),
        name: name.trim(),
        role,
        roles: roles.length ? roles : [role],
      },
    },
  });
  if (authError) return { error: { message: authError.message } };
  if (!authData.user) return { error: { message: 'Sign up failed' } };

  // No email confirmation for now: use session if present, otherwise build profile from user metadata
  const id = authData.user.id;
  if (!authData.session) {
    const user: UserProfile = {
      id,
      name: name.trim(),
      email: email.trim(),
      role,
      roles,
      userType: role,
      loyaltyPoints: 0,
      createdAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
    return { user };
  }

  const { data: profileRow } = await supabase.from('profiles').select('*').eq('id', id).single();
  const user: UserProfile = profileRow
    ? toProfile(profileRow as Record<string, unknown>)
    : {
        id,
        name: name.trim(),
        email: email.trim(),
        role,
        roles,
        userType: role,
        loyaltyPoints: role === 'client' ? 0 : 0,
        createdAt: new Date().toISOString(),
      };
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  return { user };
}

/** Sign in with email + password. */
export async function signIn(email: string, password: string): Promise<{ user: UserProfile } | { error: AuthError }> {
  if (!supabase) {
    return { error: { message: 'Supabase is not configured' } };
  }
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (authError) return { error: { message: authError.message } };
  if (!authData.user) return { error: { message: 'Sign in failed' } };
  const id = authData.user.id;
  const { data: profileRow } = await supabase.from('profiles').select('*').eq('id', id).single();
  if (!profileRow) {
    const name = (authData.user.user_metadata?.full_name ?? authData.user.user_metadata?.name ?? email.split('@')[0]) as string;
    const role = (authData.user.user_metadata?.role ?? 'client') as UserRole;
    const user: UserProfile = {
      id,
      name,
      email: authData.user.email ?? email,
      role,
      roles: (authData.user.user_metadata?.roles as UserRole[]) ?? [role],
      userType: role,
      loyaltyPoints: 0,
      createdAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
    return { user };
  }
  const user = toProfile(profileRow as Record<string, unknown>);
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  return { user };
}

/** Sign out and clear local user. */
export async function signOut(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
  await AsyncStorage.removeItem(KEYS.USER);
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (supabase) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      await AsyncStorage.removeItem(KEYS.USER);
      return null;
    }
    const cached = await AsyncStorage.getItem(KEYS.USER);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as UserProfile;
        if (parsed.id === session.user.id) return parsed;
      } catch {}
    }
    const { data: profileRow } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    if (profileRow) {
      const user = toProfile(profileRow as Record<string, unknown>);
      await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
      return user;
    }
    const name = (session.user.user_metadata?.full_name ?? session.user.user_metadata?.name ?? session.user.email?.split('@')[0]) as string;
    const role = (session.user.user_metadata?.role ?? 'client') as UserRole;
    const user: UserProfile = {
      id: session.user.id,
      name: name ?? 'User',
      email: session.user.email ?? '',
      role,
      roles: (session.user.user_metadata?.roles as UserRole[]) ?? [role],
      userType: role,
      loyaltyPoints: 0,
      createdAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
    return user;
  }
  const data = await AsyncStorage.getItem(KEYS.USER);
  return data ? JSON.parse(data) : null;
}

export async function setCurrentUser(user: UserProfile | null): Promise<void> {
  if (user) {
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
    if (supabase) {
      await supabase.from('profiles').update(fromProfile(user) as Record<string, never>).eq('id', user.id);
    }
  } else {
    await AsyncStorage.removeItem(KEYS.USER);
  }
}

/** Legacy: login without password (when Supabase not configured). */
export async function loginUser(name: string, email: string, role: UserRole, roles: UserRole[]): Promise<UserProfile> {
  const userId = role === 'client' ? 'client-1' : role === 'owner' ? 'owner-1' : 'stylist-1';
  const user: UserProfile = {
    id: userId,
    name,
    email,
    role,
    roles,
    userType: role,
    salonId: 'salon-1',
    loyaltyPoints: role === 'client' ? 340 : 0,
    skills: role === 'stylist' ? ['Haircut', 'Coloring', 'Styling'] : undefined,
    rating: role === 'stylist' ? 4.8 : undefined,
    createdAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  return user;
}

export async function switchUserRole(role: UserRole): Promise<UserProfile | null> {
  const currentUser = await getCurrentUser();
  if (!currentUser || !currentUser.roles.includes(role)) return null;
  const updatedUser = { ...currentUser, role };
  await setCurrentUser(updatedUser);
  return updatedUser;
}

// ---- Services ----
export async function getServices(salonId?: string): Promise<Service[]> {
  if (supabase) {
    let q = supabase.from('services').select('*');
    if (salonId) q = q.eq('salon_id', salonId);
    const { data } = await q;
    return (data || []).map(r => toService(r as Record<string, unknown>));
  }
  const data = await AsyncStorage.getItem(KEYS.SERVICES);
  const services: Service[] = data ? JSON.parse(data) : [];
  return salonId ? services.filter(s => s.salonId === salonId) : services;
}

export async function addService(service: Omit<Service, 'id'>): Promise<Service> {
  const id = Crypto.randomUUID();
  const row = { ...fromService(service), id };
  if (supabase) {
    const { data, error } = await supabase.from('services').insert(row as Record<string, never>).select().single();
    if (error) throw error;
    return toService(data as Record<string, unknown>);
  }
  const services = await getServices();
  const newService: Service = { ...service, id };
  services.push(newService);
  await AsyncStorage.setItem(KEYS.SERVICES, JSON.stringify(services));
  return newService;
}

export async function updateService(id: string, updates: Partial<Service>): Promise<void> {
  if (supabase) {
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
    await supabase.from('services').update(payload).eq('id', id);
    return;
  }
  const services = await getServices();
  const idx = services.findIndex(s => s.id === id);
  if (idx !== -1) {
    services[idx] = { ...services[idx], ...updates };
    await AsyncStorage.setItem(KEYS.SERVICES, JSON.stringify(services));
  }
}

export async function deleteService(id: string): Promise<void> {
  if (supabase) {
    await supabase.from('services').delete().eq('id', id);
    return;
  }
  const services = await getServices();
  await AsyncStorage.setItem(KEYS.SERVICES, JSON.stringify(services.filter(s => s.id !== id)));
}

// ---- Bookings ----
export async function getBookings(filters?: { clientId?: string; salonId?: string }): Promise<Booking[]> {
  if (supabase) {
    let q = supabase.from('bookings').select('*').order('created_at', { ascending: false });
    if (filters?.clientId) q = q.eq('client_id', filters.clientId);
    if (filters?.salonId) q = q.eq('salon_id', filters.salonId);
    const { data } = await q;
    return (data || []).map(r => toBooking(r as Record<string, unknown>));
  }
  const data = await AsyncStorage.getItem(KEYS.BOOKINGS);
  let bookings: Booking[] = data ? JSON.parse(data) : [];
  if (filters?.clientId) bookings = bookings.filter(b => b.clientId === filters.clientId);
  if (filters?.salonId) bookings = bookings.filter(b => b.salonId === filters.salonId);
  return bookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createBooking(booking: Omit<Booking, 'id' | 'createdAt'>): Promise<Booking> {
  const id = Crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const row = { ...fromBooking(booking), id, created_at: createdAt };
  if (supabase) {
    const { data, error } = await supabase.from('bookings').insert(row as Record<string, never>).select().single();
    if (error) throw error;
    const newBooking = toBooking(data as Record<string, unknown>);
    await supabase.from('time_slots').update({ is_available: false }).eq('salon_id', booking.salonId).eq('date', booking.date).eq('time', booking.time);
    return newBooking;
  }
  const bookings = await getBookings();
  const newBooking = { ...booking, id, createdAt };
  bookings.push(newBooking);
  await AsyncStorage.setItem(KEYS.BOOKINGS, JSON.stringify(bookings));
  const slots = await getTimeSlots(booking.salonId, booking.date);
  const slotIdx = slots.findIndex(s => s.date === booking.date && s.time === booking.time);
  if (slotIdx !== -1) {
    slots[slotIdx].isAvailable = false;
    const allSlots = await getAllTimeSlots();
    const otherSlots = allSlots.filter(s => !(s.date === booking.date && s.time === booking.time && s.salonId === booking.salonId));
    otherSlots.push(slots[slotIdx]);
    await AsyncStorage.setItem(KEYS.TIME_SLOTS, JSON.stringify(otherSlots));
  }
  return newBooking;
}

export async function updateBooking(id: string, updates: Partial<Booking>): Promise<void> {
  if (supabase) {
    const payload: Record<string, unknown> = {};
    if (updates.status != null) payload.status = updates.status;
    if (updates.rating != null) payload.rating = updates.rating;
    await supabase.from('bookings').update(payload).eq('id', id);
    return;
  }
  const data = await AsyncStorage.getItem(KEYS.BOOKINGS);
  const bookings: Booking[] = data ? JSON.parse(data) : [];
  const idx = bookings.findIndex(b => b.id === id);
  if (idx !== -1) {
    bookings[idx] = { ...bookings[idx], ...updates };
    await AsyncStorage.setItem(KEYS.BOOKINGS, JSON.stringify(bookings));
  }
}

async function getAllTimeSlots(): Promise<TimeSlot[]> {
  if (supabase) {
    const { data } = await supabase.from('time_slots').select('*');
    return (data || []).map(r => toTimeSlot(r as Record<string, unknown>));
  }
  const data = await AsyncStorage.getItem(KEYS.TIME_SLOTS);
  return data ? JSON.parse(data) : [];
}

export async function getTimeSlots(salonId: string, date: string): Promise<TimeSlot[]> {
  const slots = await getAllTimeSlots();
  return slots.filter(s => s.salonId === salonId && s.date === date);
}

export async function toggleTimeSlot(salonId: string, date: string, time: string): Promise<void> {
  if (supabase) {
    const { data } = await supabase.from('time_slots').select('id, is_available').eq('salon_id', salonId).eq('date', date).eq('time', time).single();
    const row = data as Record<string, unknown> | null;
    if (row?.id != null) await supabase.from('time_slots').update({ is_available: !row.is_available }).eq('id', row.id);
    return;
  }
  const allSlots = await getAllTimeSlots();
  const idx = allSlots.findIndex(s => s.salonId === salonId && s.date === date && s.time === time);
  if (idx !== -1) {
    allSlots[idx].isAvailable = !allSlots[idx].isAvailable;
    await AsyncStorage.setItem(KEYS.TIME_SLOTS, JSON.stringify(allSlots));
  }
}

// ---- Notifications ----
export async function getNotifications(userId: string): Promise<UserNotification[]> {
  if (supabase) {
    const { data } = await supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    return (data || []).map(r => toNotification(r as Record<string, unknown>));
  }
  const data = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
  const notifs: UserNotification[] = data ? JSON.parse(data) : [];
  return notifs.filter(n => n.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function addNotification(notif: Omit<UserNotification, 'id' | 'createdAt'>): Promise<void> {
  const id = Crypto.randomUUID();
  const createdAt = new Date().toISOString();
  if (supabase) {
    await supabase.from('notifications').insert({ id, user_id: notif.userId, title: notif.title, message: notif.message, read: notif.read, created_at: createdAt } as Record<string, never>);
    return;
  }
  const data = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
  const notifs: UserNotification[] = data ? JSON.parse(data) : [];
  notifs.push({ ...notif, id, createdAt });
  await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(notifs));
}

export async function markNotificationRead(id: string): Promise<void> {
  if (supabase) {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    return;
  }
  const data = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
  const notifs: UserNotification[] = data ? JSON.parse(data) : [];
  const idx = notifs.findIndex(n => n.id === id);
  if (idx !== -1) {
    notifs[idx].read = true;
    await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(notifs));
  }
}

// ---- Campaigns ----
export async function getCampaigns(salonId: string): Promise<Campaign[]> {
  if (supabase) {
    const { data } = await supabase.from('campaigns').select('*').eq('salon_id', salonId).order('created_at', { ascending: false });
    return (data || []).map(r => toCampaign(r as Record<string, unknown>));
  }
  const data = await AsyncStorage.getItem(KEYS.CAMPAIGNS);
  const campaigns: Campaign[] = data ? JSON.parse(data) : [];
  return campaigns.filter(c => c.salonId === salonId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createCampaign(campaign: Omit<Campaign, 'id' | 'createdAt'>): Promise<Campaign> {
  const id = Crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const row = { ...fromCampaign(campaign), id, created_at: createdAt };
  if (supabase) {
    const { data, error } = await supabase.from('campaigns').insert(row as Record<string, never>).select().single();
    if (error) throw error;
    return toCampaign(data as Record<string, unknown>);
  }
  const data = await AsyncStorage.getItem(KEYS.CAMPAIGNS);
  const campaigns: Campaign[] = data ? JSON.parse(data) : [];
  const newCampaign: Campaign = { ...campaign, id, createdAt };
  campaigns.push(newCampaign);
  await AsyncStorage.setItem(KEYS.CAMPAIGNS, JSON.stringify(campaigns));
  return newCampaign;
}

export function getStylists(): string[] {
  return STYLISTS;
}

export async function getUniqueClients(salonId: string): Promise<{ id: string; name: string; totalVisits: number; lastService: string; lastVisit: string }[]> {
  const bookings = await getBookings({ salonId });
  const clientMap = new Map<string, { id: string; name: string; totalVisits: number; lastService: string; lastVisit: string }>();
  for (const b of bookings) {
    const existing = clientMap.get(b.clientId);
    if (!existing || new Date(b.date) > new Date(existing.lastVisit)) {
      clientMap.set(b.clientId, {
        id: b.clientId,
        name: b.clientName,
        totalVisits: (existing?.totalVisits || 0) + 1,
        lastService: b.serviceName,
        lastVisit: b.date,
      });
    } else if (existing) existing.totalVisits++;
  }
  return Array.from(clientMap.values()).sort((a, b) => b.totalVisits - a.totalVisits);
}
