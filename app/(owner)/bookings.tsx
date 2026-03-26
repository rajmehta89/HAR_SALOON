import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform,
  RefreshControl, ActivityIndicator, Modal, TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import { getBookings, type Booking } from '@/lib/storage';

const { width: SCREEN_W } = Dimensions.get('window');
const HOUR_HEIGHT = 64;
const TIME_COL_W = 52;
const HOURS = Array.from({ length: 13 }, (_, i) => i + 8); // 8am–8pm

const todayStr = () => new Date().toISOString().split('T')[0];

function addDays(base: Date, n: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

function dateKey(d: Date) {
  return d.toISOString().split('T')[0];
}

function fmt12(time: string) {
  const [h, m] = time.split(':');
  const hour = parseInt(h, 10);
  return `${hour > 12 ? hour - 12 : hour === 0 ? 12 : hour}:${m}${hour >= 12 ? 'pm' : 'am'}`;
}

function shortDay(d: Date) {
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

function shortDate(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function bookingTop(time: string) {
  const [h, m] = time.split(':').map(Number);
  return (h - 8 + m / 60) * HOUR_HEIGHT;
}

function bookingHeight(duration: number) {
  return Math.max((duration / 60) * HOUR_HEIGHT, 28);
}

const STATUS_COLORS: Record<string, string> = {
  confirmed: '#10B981',
  completed: '#10B981',
  pending: '#F59E0B',
  cancelled: '#EF4444',
};

// ─── Booking Detail Modal ────────────────────────────────────────────────────
function BookingModal({
  booking,
  onClose,
  colors,
  primary,
}: {
  booking: Booking;
  onClose: () => void;
  colors: ReturnType<typeof import('@/lib/theme').useTheme>['colors'];
  primary: string;
}) {
  const sc = STATUS_COLORS[booking.status] ?? '#9CA3AF';
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={[styles.modal, { backgroundColor: colors.card }]}>
          {/* Status bar */}
          <View style={[styles.modalStatusBar, { backgroundColor: sc }]} />

          <View style={styles.modalBody}>
            <Text style={[styles.modalService, { color: colors.text }]}>{booking.serviceName}</Text>
            <View style={[styles.modalChip, { backgroundColor: `${sc}20` }]}>
              <Text style={[styles.modalChipText, { color: sc }]}>
                {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
              </Text>
            </View>

            <View style={styles.modalRows}>
              <ModalRow icon="person-outline" label="Client" value={booking.clientName} colors={colors} />
              <ModalRow icon="cut-outline" label="Stylist" value={booking.stylistName} colors={colors} />
              <ModalRow icon="calendar-outline" label="Date" value={new Date(booking.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} colors={colors} />
              <ModalRow icon="time-outline" label="Time" value={`${fmt12(booking.time)} · ${booking.duration} min`} colors={colors} />
              <ModalRow icon="cash-outline" label="Price" value={`₹${booking.price}`} colors={colors} primary={primary} />
            </View>
          </View>

          <Pressable style={[styles.modalClose, { backgroundColor: primary }]} onPress={onClose}>
            <Text style={styles.modalCloseText}>Close</Text>
          </Pressable>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

function ModalRow({
  icon, label, value, colors, primary,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  colors: ReturnType<typeof import('@/lib/theme').useTheme>['colors'];
  primary?: string;
}) {
  return (
    <View style={styles.modalRow}>
      <Ionicons name={icon} size={16} color={colors.textTertiary} />
      <Text style={[styles.modalRowLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.modalRowValue, { color: primary ?? colors.text }]}>{value}</Text>
    </View>
  );
}

// ─── Day View ────────────────────────────────────────────────────────────────
function DayView({
  date,
  bookings,
  colors,
  primary,
  onPress,
}: {
  date: string;
  bookings: Booking[];
  colors: ReturnType<typeof import('@/lib/theme').useTheme>['colors'];
  primary: string;
  onPress: (b: Booking) => void;
}) {
  const dayBookings = bookings.filter(b => b.date === date && b.status !== 'cancelled');
  const gridW = SCREEN_W - TIME_COL_W - 32;

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.grid}>
        {/* Hour rows */}
        {HOURS.map(h => (
          <View key={h} style={[styles.hourRow, { height: HOUR_HEIGHT, borderTopColor: colors.border }]}>
            <Text style={[styles.hourLabel, { color: colors.textTertiary }]}>
              {h === 12 ? '12pm' : h > 12 ? `${h - 12}pm` : `${h}am`}
            </Text>
          </View>
        ))}

        {/* Booking blocks */}
        <View style={[styles.blocksLayer, { width: gridW }]}>
          {dayBookings.map(b => {
            const top = bookingTop(b.time);
            const height = bookingHeight(b.duration);
            const sc = STATUS_COLORS[b.status] ?? primary;
            if (top < 0 || top > HOURS.length * HOUR_HEIGHT) return null;
            return (
              <Pressable
                key={b.id}
                onPress={() => onPress(b)}
                style={({ pressed }) => [
                  styles.block,
                  {
                    top,
                    height,
                    backgroundColor: `${sc}18`,
                    borderLeftColor: sc,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[styles.blockTime, { color: sc }]} numberOfLines={1}>{fmt12(b.time)}</Text>
                <Text style={[styles.blockService, { color: colors.text }]} numberOfLines={1}>{b.serviceName}</Text>
                {height > 44 && (
                  <Text style={[styles.blockClient, { color: colors.textSecondary }]} numberOfLines={1}>
                    {b.clientName}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

// ─── Week View ───────────────────────────────────────────────────────────────
function WeekView({
  weekDates,
  bookings,
  colors,
  primary,
  onPress,
}: {
  weekDates: Date[];
  bookings: Booking[];
  colors: ReturnType<typeof import('@/lib/theme').useTheme>['colors'];
  primary: string;
  onPress: (b: Booking) => void;
}) {
  const colW = Math.floor((SCREEN_W - TIME_COL_W - 24) / 7);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Day headers */}
      <View style={[styles.weekHeader, { marginLeft: TIME_COL_W }]}>
        {weekDates.map(d => {
          const isToday = dateKey(d) === todayStr();
          return (
            <View key={dateKey(d)} style={[styles.weekDayHeader, { width: colW }]}>
              <Text style={[styles.weekDayName, { color: isToday ? primary : colors.textSecondary }]}>
                {shortDay(d)}
              </Text>
              <View style={[styles.weekDayNum, isToday && { backgroundColor: primary }]}>
                <Text style={[styles.weekDayNumText, { color: isToday ? '#FFF' : colors.text }]}>
                  {d.getDate()}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Grid */}
      <View style={styles.grid}>
        {HOURS.map(h => (
          <View key={h} style={[styles.hourRow, { height: HOUR_HEIGHT, borderTopColor: colors.border }]}>
            <Text style={[styles.hourLabel, { color: colors.textTertiary }]}>
              {h === 12 ? '12pm' : h > 12 ? `${h - 12}pm` : `${h}am`}
            </Text>
          </View>
        ))}

        {/* Columns + blocks */}
        <View style={[styles.blocksLayer, { width: SCREEN_W - TIME_COL_W - 24, flexDirection: 'row' }]}>
          {weekDates.map(d => {
            const key = dateKey(d);
            const dayBookings = bookings.filter(b => b.date === key && b.status !== 'cancelled');
            return (
              <View key={key} style={{ width: colW, position: 'relative' }}>
                {dayBookings.map(b => {
                  const top = bookingTop(b.time);
                  const height = bookingHeight(b.duration);
                  const sc = STATUS_COLORS[b.status] ?? primary;
                  if (top < 0 || top > HOURS.length * HOUR_HEIGHT) return null;
                  return (
                    <Pressable
                      key={b.id}
                      onPress={() => onPress(b)}
                      style={({ pressed }) => [
                        styles.weekBlock,
                        {
                          top,
                          height,
                          backgroundColor: `${sc}20`,
                          borderLeftColor: sc,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.weekBlockText, { color: sc }]} numberOfLines={1}>
                        {fmt12(b.time)}
                      </Text>
                      {height > 36 && (
                        <Text style={[styles.weekBlockService, { color: colors.text }]} numberOfLines={1}>
                          {b.serviceName}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function OwnerBookings() {
  const { user } = useAuth();
  const { colors, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? 'salon-1';

  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selected, setSelected] = useState<Booking | null>(null);

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', 'salon', salonId],
    queryFn: () => getBookings({ salonId }),
  });

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  }, [queryClient]);

  // Week: Mon–Sun of selectedDate's week
  const weekDates = useMemo(() => {
    const d = new Date(selectedDate);
    const day = d.getDay(); // 0=Sun
    const monday = addDays(d, -((day + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  }, [selectedDate]);

  // Mini strip: 7 days around today for day-view navigation
  const stripDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 3)), []);

  const todayBookings = bookings.filter(b => b.date === dateKey(selectedDate) && b.status !== 'cancelled');

  const navigate = (dir: -1 | 1) => {
    setSelectedDate(prev => addDays(prev, viewMode === 'day' ? dir : dir * 7));
  };

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Calendar</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {viewMode === 'day'
                ? selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
                : `${shortDate(weekDates[0])} – ${shortDate(weekDates[6])}`}
            </Text>
          </View>

          {/* Day / Week toggle */}
          <View style={[styles.toggle, { backgroundColor: colors.borderSecondary }]}>
            {(['day', 'week'] as const).map(m => (
              <Pressable
                key={m}
                style={[styles.toggleBtn, viewMode === m && { backgroundColor: primary }]}
                onPress={() => setViewMode(m)}
              >
                <Text style={[styles.toggleText, { color: viewMode === m ? '#FFF' : colors.textSecondary }]}>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Navigation row */}
        <View style={styles.navRow}>
          <Pressable onPress={() => navigate(-1)} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>

          {viewMode === 'day' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripScroll}>
              {stripDates.map(d => {
                const key = dateKey(d);
                const isActive = key === dateKey(selectedDate);
                const isToday = key === todayStr();
                const count = bookings.filter(b => b.date === key && b.status !== 'cancelled').length;
                return (
                  <Pressable key={key} onPress={() => setSelectedDate(d)} style={styles.stripItem}>
                    <Text style={[styles.stripDay, { color: isActive ? primary : colors.textSecondary }]}>
                      {shortDay(d)}
                    </Text>
                    <View style={[styles.stripNum, isActive && { backgroundColor: primary }]}>
                      <Text style={[styles.stripNumText, { color: isActive ? '#FFF' : isToday ? primary : colors.text }]}>
                        {d.getDate()}
                      </Text>
                    </View>
                    {count > 0 && (
                      <View style={[styles.stripDot, { backgroundColor: isActive ? '#FFF' : primary }]} />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {viewMode === 'week' && (
            <Text style={[styles.weekRangeLabel, { color: colors.text }]}>
              {weekDates[0].toLocaleDateString('en-US', { month: 'short' })} {weekDates[0].getFullYear()}
            </Text>
          )}

          <Pressable onPress={() => navigate(1)} style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={colors.text} />
          </Pressable>
        </View>

        {/* Today count pill */}
        {viewMode === 'day' && (
          <View style={styles.countRow}>
            <View style={[styles.countPill, { backgroundColor: `${primary}15` }]}>
              <Ionicons name="calendar-outline" size={13} color={primary} />
              <Text style={[styles.countText, { color: primary }]}>
                {todayBookings.length} appointment{todayBookings.length !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* ── Calendar Grid ── */}
      <View style={{ flex: 1 }}>
        {viewMode === 'day' ? (
          <DayView
            date={dateKey(selectedDate)}
            bookings={bookings}
            colors={colors}
            primary={primary}
            onPress={setSelected}
          />
        ) : (
          <WeekView
            weekDates={weekDates}
            bookings={bookings}
            colors={colors}
            primary={primary}
            onPress={setSelected}
          />
        )}
      </View>

      {/* ── Booking Detail Modal ── */}
      {selected && (
        <BookingModal
          booking={selected}
          onClose={() => setSelected(null)}
          colors={colors}
          primary={primary}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Header
  header: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 22 },
  subtitle: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },

  // Toggle
  toggle: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  toggleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toggleText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },

  // Nav row
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  navBtn: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weekRangeLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 14,
  },

  // Day strip
  stripScroll: { paddingHorizontal: 4, gap: 4, flexDirection: 'row', alignItems: 'center' },
  stripItem: { alignItems: 'center', paddingHorizontal: 6, gap: 4 },
  stripDay: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  stripNum: { width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  stripNumText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  stripDot: { width: 5, height: 5, borderRadius: 3 },

  // Count pill
  countRow: { paddingBottom: 4 },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  countText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },

  // Grid
  grid: {
    marginHorizontal: 12,
    marginTop: 8,
    position: 'relative',
  },
  hourRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 4,
  },
  hourLabel: {
    width: TIME_COL_W,
    fontFamily: 'Poppins_400Regular',
    fontSize: 11,
    paddingLeft: 4,
  },
  blocksLayer: {
    position: 'absolute',
    top: 0,
    left: TIME_COL_W,
    bottom: 0,
  },

  // Day view block
  block: {
    position: 'absolute',
    left: 4,
    right: 4,
    borderLeftWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  blockTime: { fontFamily: 'Poppins_600SemiBold', fontSize: 10 },
  blockService: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, marginTop: 1 },
  blockClient: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 1 },

  // Week view
  weekHeader: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginBottom: 4,
  },
  weekDayHeader: { alignItems: 'center', gap: 4 },
  weekDayName: { fontFamily: 'Poppins_400Regular', fontSize: 10 },
  weekDayNum: { width: 26, height: 26, borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  weekDayNumText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  weekBlock: {
    position: 'absolute',
    left: 1,
    right: 1,
    borderLeftWidth: 2,
    borderRadius: 5,
    paddingHorizontal: 3,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  weekBlockText: { fontFamily: 'Poppins_600SemiBold', fontSize: 9 },
  weekBlockService: { fontFamily: 'Poppins_400Regular', fontSize: 9, marginTop: 1 },

  // Modal
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modal: {
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  modalStatusBar: { height: 5 },
  modalBody: { padding: 24 },
  modalService: { fontFamily: 'Poppins_700Bold', fontSize: 20, marginBottom: 8 },
  modalChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 20,
  },
  modalChipText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  modalRows: { gap: 14 },
  modalRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  modalRowLabel: { fontFamily: 'Poppins_400Regular', fontSize: 13, width: 52 },
  modalRowValue: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, flex: 1 },
  modalClose: {
    margin: 16,
    marginTop: 0,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCloseText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },
});
