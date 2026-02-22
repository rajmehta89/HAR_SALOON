import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const KEYS = {
  USER: '@salonbook:user',
  SALONS: '@salonbook:salons',
  SERVICES: '@salonbook:services',
  BOOKINGS: '@salonbook:bookings',
  TIME_SLOTS: '@salonbook:timeSlots',
  NOTIFICATIONS: '@salonbook:notifications',
  CAMPAIGNS: '@salonbook:campaigns',
  SEEDED: '@salonbook:seeded',
};

export type UserRole = 'client' | 'owner';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  salonId?: string;
  loyaltyPoints: number;
  createdAt: string;
}

export interface Salon {
  id: string;
  name: string;
  ownerId: string;
  address: string;
  phone: string;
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

const DEFAULT_SALON: Salon = {
  id: 'salon-1',
  name: 'Glow & Style Studio',
  ownerId: 'owner-1',
  address: '123 Beauty Avenue, Suite 200',
  phone: '(555) 123-4567',
};

const DEFAULT_SERVICES: Service[] = [
  {
    id: 'svc-1', salonId: 'salon-1', name: 'Haircut & Style',
    durationMinutes: 45, price: 65, description: 'Professional haircut with wash and style',
    rating: 4.8, category: 'Hair', icon: 'cut-outline',
  },
  {
    id: 'svc-2', salonId: 'salon-1', name: 'Luxury Facial',
    durationMinutes: 60, price: 95, description: 'Deep cleansing facial with premium products',
    rating: 4.9, category: 'Skin', icon: 'sparkles-outline',
  },
  {
    id: 'svc-3', salonId: 'salon-1', name: 'Gel Manicure',
    durationMinutes: 30, price: 45, description: 'Long-lasting gel polish manicure',
    rating: 4.7, category: 'Nails', icon: 'color-palette-outline',
  },
  {
    id: 'svc-4', salonId: 'salon-1', name: 'Hair Coloring',
    durationMinutes: 120, price: 150, description: 'Full color treatment with premium dyes',
    rating: 4.6, category: 'Hair', icon: 'brush-outline',
  },
  {
    id: 'svc-5', salonId: 'salon-1', name: 'Lash Extensions',
    durationMinutes: 90, price: 120, description: 'Natural-looking lash extensions',
    rating: 4.8, category: 'Beauty', icon: 'eye-outline',
  },
  {
    id: 'svc-6', salonId: 'salon-1', name: 'Swedish Massage',
    durationMinutes: 60, price: 85, description: 'Full body relaxation massage',
    rating: 4.9, category: 'Wellness', icon: 'leaf-outline',
  },
  {
    id: 'svc-7', salonId: 'salon-1', name: 'Brow Shaping',
    durationMinutes: 20, price: 25, description: 'Expert eyebrow threading and shaping',
    rating: 4.5, category: 'Beauty', icon: 'ellipse-outline',
  },
  {
    id: 'svc-8', salonId: 'salon-1', name: 'Blowout',
    durationMinutes: 30, price: 40, description: 'Professional blowout styling',
    rating: 4.7, category: 'Hair', icon: 'flash-outline',
  },
];

const STYLISTS = ['Emma S.', 'Olivia M.', 'Sophia L.', 'Ava R.'];

function generateTimeSlots(salonId: string): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const today = new Date();
  for (let d = 0; d < 14; d++) {
    const date = new Date(today);
    date.setDate(today.getDate() + d);
    const dateStr = date.toISOString().split('T')[0];
    const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
      '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
      '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'];
    for (const time of times) {
      slots.push({
        id: `ts-${dateStr}-${time}`,
        salonId,
        date: dateStr,
        time,
        isAvailable: Math.random() > 0.3,
      });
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
    id: 'bk-1', clientId: 'client-1', clientName: 'You',
    salonId: 'salon-1', serviceId: 'svc-1', serviceName: 'Haircut & Style',
    stylistName: 'Emma S.', date: pastDate.toISOString().split('T')[0],
    time: '10:00', duration: 45, price: 65, status: 'completed',
    rating: 5, createdAt: pastDate.toISOString(),
  });

  const futureDate = new Date(today);
  futureDate.setDate(today.getDate() + 2);
  bookings.push({
    id: 'bk-2', clientId: 'client-1', clientName: 'You',
    salonId: 'salon-1', serviceId: 'svc-2', serviceName: 'Luxury Facial',
    stylistName: 'Olivia M.', date: futureDate.toISOString().split('T')[0],
    time: '14:00', duration: 60, price: 95, status: 'confirmed',
    rating: null, createdAt: new Date().toISOString(),
  });

  const names = ['Sarah J.', 'Maya P.', 'Lisa C.', 'Anna K.', 'Rachel T.'];
  for (let i = 0; i < 8; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - Math.floor(Math.random() * 30));
    const svcIdx = Math.floor(Math.random() * DEFAULT_SERVICES.length);
    const svc = DEFAULT_SERVICES[svcIdx];
    bookings.push({
      id: `bk-other-${i}`, clientId: `client-other-${i}`,
      clientName: names[i % names.length],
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

export async function seedData() {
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

export async function getCurrentUser(): Promise<UserProfile | null> {
  const data = await AsyncStorage.getItem(KEYS.USER);
  return data ? JSON.parse(data) : null;
}

export async function setCurrentUser(user: UserProfile | null): Promise<void> {
  if (user) {
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  } else {
    await AsyncStorage.removeItem(KEYS.USER);
  }
}

export async function loginUser(name: string, email: string, role: UserRole): Promise<UserProfile> {
  const user: UserProfile = {
    id: role === 'client' ? 'client-1' : 'owner-1',
    name, email, role,
    salonId: 'salon-1',
    loyaltyPoints: role === 'client' ? 340 : 0,
    createdAt: new Date().toISOString(),
  };
  await setCurrentUser(user);
  return user;
}

export async function getServices(salonId?: string): Promise<Service[]> {
  const data = await AsyncStorage.getItem(KEYS.SERVICES);
  const services: Service[] = data ? JSON.parse(data) : [];
  return salonId ? services.filter(s => s.salonId === salonId) : services;
}

export async function addService(service: Omit<Service, 'id'>): Promise<Service> {
  const services = await getServices();
  const newService: Service = { ...service, id: Crypto.randomUUID() };
  services.push(newService);
  await AsyncStorage.setItem(KEYS.SERVICES, JSON.stringify(services));
  return newService;
}

export async function updateService(id: string, updates: Partial<Service>): Promise<void> {
  const services = await getServices();
  const idx = services.findIndex(s => s.id === id);
  if (idx !== -1) {
    services[idx] = { ...services[idx], ...updates };
    await AsyncStorage.setItem(KEYS.SERVICES, JSON.stringify(services));
  }
}

export async function deleteService(id: string): Promise<void> {
  const services = await getServices();
  await AsyncStorage.setItem(KEYS.SERVICES, JSON.stringify(services.filter(s => s.id !== id)));
}

export async function getBookings(filters?: { clientId?: string; salonId?: string }): Promise<Booking[]> {
  const data = await AsyncStorage.getItem(KEYS.BOOKINGS);
  let bookings: Booking[] = data ? JSON.parse(data) : [];
  if (filters?.clientId) bookings = bookings.filter(b => b.clientId === filters.clientId);
  if (filters?.salonId) bookings = bookings.filter(b => b.salonId === filters.salonId);
  return bookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createBooking(booking: Omit<Booking, 'id' | 'createdAt'>): Promise<Booking> {
  const bookings = await getBookings();
  const newBooking: Booking = {
    ...booking,
    id: Crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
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
  const data = await AsyncStorage.getItem(KEYS.BOOKINGS);
  const bookings: Booking[] = data ? JSON.parse(data) : [];
  const idx = bookings.findIndex(b => b.id === id);
  if (idx !== -1) {
    bookings[idx] = { ...bookings[idx], ...updates };
    await AsyncStorage.setItem(KEYS.BOOKINGS, JSON.stringify(bookings));
  }
}

async function getAllTimeSlots(): Promise<TimeSlot[]> {
  const data = await AsyncStorage.getItem(KEYS.TIME_SLOTS);
  return data ? JSON.parse(data) : [];
}

export async function getTimeSlots(salonId: string, date: string): Promise<TimeSlot[]> {
  const slots = await getAllTimeSlots();
  return slots.filter(s => s.salonId === salonId && s.date === date);
}

export async function toggleTimeSlot(salonId: string, date: string, time: string): Promise<void> {
  const allSlots = await getAllTimeSlots();
  const idx = allSlots.findIndex(s => s.salonId === salonId && s.date === date && s.time === time);
  if (idx !== -1) {
    allSlots[idx].isAvailable = !allSlots[idx].isAvailable;
    await AsyncStorage.setItem(KEYS.TIME_SLOTS, JSON.stringify(allSlots));
  }
}

export async function getNotifications(userId: string): Promise<UserNotification[]> {
  const data = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
  const notifs: UserNotification[] = data ? JSON.parse(data) : [];
  return notifs.filter(n => n.userId === userId).sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function addNotification(notif: Omit<UserNotification, 'id' | 'createdAt'>): Promise<void> {
  const data = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
  const notifs: UserNotification[] = data ? JSON.parse(data) : [];
  notifs.push({ ...notif, id: Crypto.randomUUID(), createdAt: new Date().toISOString() });
  await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(notifs));
}

export async function markNotificationRead(id: string): Promise<void> {
  const data = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
  const notifs: UserNotification[] = data ? JSON.parse(data) : [];
  const idx = notifs.findIndex(n => n.id === id);
  if (idx !== -1) {
    notifs[idx].read = true;
    await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(notifs));
  }
}

export async function getCampaigns(salonId: string): Promise<Campaign[]> {
  const data = await AsyncStorage.getItem(KEYS.CAMPAIGNS);
  const campaigns: Campaign[] = data ? JSON.parse(data) : [];
  return campaigns.filter(c => c.salonId === salonId).sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createCampaign(campaign: Omit<Campaign, 'id' | 'createdAt'>): Promise<Campaign> {
  const data = await AsyncStorage.getItem(KEYS.CAMPAIGNS);
  const campaigns: Campaign[] = data ? JSON.parse(data) : [];
  const newCampaign: Campaign = { ...campaign, id: Crypto.randomUUID(), createdAt: new Date().toISOString() };
  campaigns.push(newCampaign);
  await AsyncStorage.setItem(KEYS.CAMPAIGNS, JSON.stringify(campaigns));
  return newCampaign;
}

export function getStylists(): string[] {
  return STYLISTS;
}

export async function getUniqueClients(salonId: string): Promise<{
  id: string; name: string; totalVisits: number; lastService: string; lastVisit: string;
}[]> {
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
    } else if (existing) {
      existing.totalVisits++;
    }
  }
  return Array.from(clientMap.values()).sort((a, b) => b.totalVisits - a.totalVisits);
}
