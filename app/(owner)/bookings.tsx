import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import { getBookings, type Booking } from '@/lib/storage';

const todayStr = () => new Date().toISOString().split('T')[0];

function formatTime(time: string) {
  const [h, m] = time.split(':');
  const hour = parseInt(h, 10);
  return `${hour > 12 ? hour - 12 : hour === 0 ? 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  const today = todayStr();
  if (dateStr === today) return 'Today';
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  if (dateStr === tomorrow) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function statusColor(status: Booking['status'], colors: { success: string; warning: string; error: string; textSecondary: string }) {
  switch (status) {
    case 'completed': return colors.success;
    case 'confirmed': return colors.success;
    case 'pending': return colors.warning;
    case 'cancelled': return colors.error;
    default: return colors.textSecondary;
  }
}

export default function OwnerBookings() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? 'salon-1';

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', 'salon', salonId],
    queryFn: () => getBookings({ salonId }),
  });

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  }, [queryClient]);

  const { today, upcoming, past } = useMemo(() => {
    const today = todayStr();
    const filtered = bookings.filter(b => b.status !== 'cancelled');
    const todayList = filtered.filter(b => b.date === today);
    const upcomingList = filtered.filter(b => b.date > today);
    const pastList = filtered.filter(b => b.date < today);
    return {
      today: todayList.sort((a, b) => a.time.localeCompare(b.time)),
      upcoming: upcomingList.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)).slice(0, 20),
      past: pastList.sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)).slice(0, 15),
    };
  }, [bookings]);

  const renderBooking = (b: Booking, showDate?: boolean) => (
    <View key={b.id} style={[styles.bookingCard, { backgroundColor: colors.card }]}>
      <View style={[styles.timeBadge, { backgroundColor: isDark ? `${primary}20` : '#FFF0F5' }]}>
        <Text style={[styles.timeText, { color: primary }]}>{formatTime(b.time)}</Text>
        {showDate && (
          <Text style={[styles.dateText, { color: colors.textTertiary }]} numberOfLines={1}>
            {formatDate(b.date)}
          </Text>
        )}
      </View>
      <View style={styles.bookingBody}>
        <Text style={[styles.serviceName, { color: colors.text }]}>{b.serviceName}</Text>
        <Text style={[styles.clientLine, { color: colors.textSecondary }]}>
          {b.clientName} · {b.stylistName}
        </Text>
        <View style={[styles.statusChip, { backgroundColor: `${statusColor(b.status, colors)}20` }]}>
          <Text style={[styles.statusText, { color: statusColor(b.status, colors) }]}>
            {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
          </Text>
        </View>
      </View>
      <Text style={[styles.price, { color: colors.text }]}>₹{b.price}</Text>
    </View>
  );

  const Section = ({
    title,
    data,
    emptyMessage,
    icon,
  }: {
    title: string;
    data: Booking[];
    emptyMessage: string;
    icon: keyof typeof Ionicons.glyphMap;
  }) => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={18} color={primary} />
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
        <View style={[styles.countPill, { backgroundColor: `${primary}18` }]}>
          <Text style={[styles.countPillText, { color: primary }]}>{data.length}</Text>
        </View>
      </View>
      {data.length === 0 ? (
        <View style={[styles.emptyBlock, { backgroundColor: colors.borderSecondary }]}>
          <Text style={[styles.emptyBlockText, { color: colors.textTertiary }]}>{emptyMessage}</Text>
        </View>
      ) : (
        data.map((b) => renderBooking(b, title !== 'Today'))
      )}
    </View>
  );

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120, paddingTop: insets.top + webTopInset + 12 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={primary} />
      }
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Bookings</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Today, upcoming, and past appointments
        </Text>
      </View>

      <Section
        title="Today"
        data={today}
        emptyMessage="No bookings today"
        icon="today-outline"
      />
      <Section
        title="Upcoming"
        data={upcoming}
        emptyMessage="No upcoming bookings"
        icon="calendar-outline"
      />
      <Section
        title="Past"
        data={past}
        emptyMessage="No past bookings"
        icon="time-outline"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 24 },
  subtitle: { fontFamily: 'Poppins_400Regular', fontSize: 13, marginTop: 4 },
  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, flex: 1 },
  countPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  countPillText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  emptyBlock: {
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
  },
  emptyBlockText: { fontFamily: 'Poppins_400Regular', fontSize: 13 },
  bookingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  timeBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, minWidth: 72, alignItems: 'center' },
  timeText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  dateText: { fontFamily: 'Poppins_400Regular', fontSize: 10, marginTop: 2 },
  bookingBody: { flex: 1 },
  serviceName: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  clientLine: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  statusChip: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusText: { fontFamily: 'Poppins_500Medium', fontSize: 10 },
  price: { fontFamily: 'Poppins_700Bold', fontSize: 15 },
});
