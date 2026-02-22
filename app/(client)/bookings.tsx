import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Alert, Platform, RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getBookings, updateBooking, type Booking } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

export default function MyBookings() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', 'client'],
    queryFn: () => getBookings({ clientId: user?.id }),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => updateBooking(id, { status: 'cancelled' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
  });

  const rateMutation = useMutation({
    mutationFn: ({ id, rating }: { id: string; rating: number }) =>
      updateBooking(id, { rating }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
  });

  const now = new Date();
  const upcoming = bookings.filter(b =>
    (b.status === 'confirmed' || b.status === 'pending') &&
    new Date(`${b.date}T${b.time}`) > now
  );
  const past = bookings.filter(b =>
    b.status === 'completed' || b.status === 'cancelled' ||
    new Date(`${b.date}T${b.time}`) <= now
  );

  const displayed = tab === 'upcoming' ? upcoming : past;

  const handleCancel = (booking: Booking) => {
    const bookingTime = new Date(`${booking.date}T${booking.time}`);
    const hoursUntil = (bookingTime.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (hoursUntil < 24) {
      Alert.alert('Cannot Cancel', 'Bookings can only be cancelled at least 24 hours in advance.');
      return;
    }
    Alert.alert('Cancel Booking', `Cancel your ${booking.serviceName} appointment?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Booking', style: 'destructive',
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          cancelMutation.mutate(booking.id);
        },
      },
    ]);
  };

  const handleRate = (booking: Booking, rating: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    rateMutation.mutate({ id: booking.id, rating });
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatTime = (time: string) => {
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  }, [queryClient]);

  const renderBooking = ({ item }: { item: Booking }) => {
    const isUpcoming = tab === 'upcoming';
    const statusColors: Record<string, string> = {
      pending: '#F59E0B',
      confirmed: Colors.secondary,
      completed: '#10B981',
      cancelled: '#EF4444',
    };

    return (
      <View style={[styles.bookingCard, { backgroundColor: colors.card }]}>
        <View style={styles.bookingHeader}>
          <View style={[styles.statusPill, { backgroundColor: `${statusColors[item.status]}20` }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColors[item.status] }]} />
            <Text style={[styles.statusText, { color: statusColors[item.status] }]}>
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </Text>
          </View>
          <Text style={[styles.bookingPrice, { color: colors.text }]}>${item.price}</Text>
        </View>

        <Text style={[styles.bookingService, { color: colors.text }]}>{item.serviceName}</Text>

        <View style={styles.bookingDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              {formatDate(item.date)}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              {formatTime(item.time)}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              {item.stylistName}
            </Text>
          </View>
        </View>

        {isUpcoming && item.status !== 'cancelled' && (
          <Pressable
            style={({ pressed }) => [
              styles.cancelButton,
              { borderColor: colors.error, opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={() => handleCancel(item)}
          >
            <Text style={[styles.cancelText, { color: colors.error }]}>Cancel</Text>
          </Pressable>
        )}

        {!isUpcoming && item.status === 'completed' && (
          <View style={styles.ratingSection}>
            <Text style={[styles.rateLabel, { color: colors.textSecondary }]}>
              {item.rating ? 'Your Rating' : 'Rate this service'}
            </Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map(star => (
                <Pressable
                  key={star}
                  onPress={() => !item.rating && handleRate(item, star)}
                >
                  <Ionicons
                    name={star <= (item.rating || 0) ? 'star' : 'star-outline'}
                    size={22}
                    color={star <= (item.rating || 0) ? '#F59E0B' : colors.textTertiary}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Text style={[styles.title, { color: colors.text }]}>My Bookings</Text>
      </View>

      <View style={[styles.tabs, { backgroundColor: isDark ? colors.card : '#F3F4F6' }]}>
        <Pressable
          style={[styles.tabButton, tab === 'upcoming' && { backgroundColor: colors.backgroundSecondary }]}
          onPress={() => setTab('upcoming')}
        >
          <Text style={[
            styles.tabText,
            { color: tab === 'upcoming' ? Colors.primary : colors.textSecondary },
          ]}>
            Upcoming ({upcoming.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabButton, tab === 'past' && { backgroundColor: colors.backgroundSecondary }]}
          onPress={() => setTab('past')}
        >
          <Text style={[
            styles.tabText,
            { color: tab === 'past' ? Colors.primary : colors.textSecondary },
          ]}>
            Past ({past.length})
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : displayed.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="calendar-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {tab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}
          </Text>
          <Text style={[styles.emptyHint, { color: colors.textTertiary }]}>
            {tab === 'upcoming' ? 'Book a service from the home screen' : 'Your completed bookings will appear here'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={displayed}
          renderItem={renderBooking}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!displayed.length}
          refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={Colors.primary} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 24 },
  tabs: {
    flexDirection: 'row', marginHorizontal: 20, borderRadius: 14, padding: 4,
    marginBottom: 8,
  },
  tabButton: {
    flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12,
  },
  tabText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyText: { fontFamily: 'Poppins_500Medium', fontSize: 16 },
  emptyHint: { fontFamily: 'Poppins_400Regular', fontSize: 13 },
  bookingCard: {
    borderRadius: 20, padding: 18, marginBottom: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  bookingHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 10,
  },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10,
    paddingVertical: 4, borderRadius: 10, gap: 6,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  bookingPrice: { fontFamily: 'Poppins_700Bold', fontSize: 18 },
  bookingService: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, marginBottom: 10 },
  bookingDetails: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailText: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  cancelButton: {
    marginTop: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5,
    alignItems: 'center',
  },
  cancelText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  ratingSection: { marginTop: 14, alignItems: 'center', gap: 6 },
  rateLabel: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  stars: { flexDirection: 'row', gap: 6 },
});
