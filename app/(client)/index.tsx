import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Platform, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getServices, getBookings, getNotifications } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

export default function ClientDashboard() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data: services = [], isLoading: loadingServices } = useQuery({
    queryKey: ['services'],
    queryFn: () => getServices('salon-1'),
  });

  const { data: bookings = [], isLoading: loadingBookings } = useQuery({
    queryKey: ['bookings', 'client'],
    queryFn: () => getBookings({ clientId: user?.id }),
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => getNotifications(user?.id || ''),
    enabled: !!user?.id,
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  const upcomingBooking = bookings.find(b =>
    (b.status === 'confirmed' || b.status === 'pending') &&
    new Date(`${b.date}T${b.time}`) > new Date()
  );

  const completedCount = bookings.filter(b => b.status === 'completed').length;
  const loyaltyProgress = Math.min((user?.loyaltyPoints || 0) / 500, 1);

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['services'] });
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }, [queryClient]);

  const handleServicePress = (serviceId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: '/booking/[serviceId]', params: { serviceId } });
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatTime = (time: string) => {
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    return `${hour > 12 ? hour - 12 : hour}:${m} ${ampm}`;
  };

  const serviceIcons: Record<string, string> = {
    'cut-outline': 'cut-outline',
    'sparkles-outline': 'sparkles-outline',
    'color-palette-outline': 'color-palette-outline',
    'brush-outline': 'brush-outline',
    'eye-outline': 'eye-outline',
    'leaf-outline': 'leaf-outline',
    'ellipse-outline': 'ellipse-outline',
    'flash-outline': 'flash-outline',
  };

  if (loadingServices || loadingBookings) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      <LinearGradient
        colors={isDark ? ['#2D1B3D', '#1A1A2E'] : [Colors.primaryLight, Colors.primary]}
        style={[styles.heroSection, { paddingTop: insets.top + webTopInset + 20 }]}
      >
        <View style={styles.heroHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.name || 'Guest'}</Text>
          </View>
          <Pressable style={styles.notifButton}>
            <Ionicons name="notifications-outline" size={24} color="#FFF" />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </LinearGradient>

      <View style={[styles.contentArea, { marginTop: -24 }]}>
        {upcomingBooking && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.cardHeader}>
              <View style={[styles.statusDot, { backgroundColor: Colors.secondary }]} />
              <Text style={[styles.cardLabel, { color: Colors.secondary }]}>
                Upcoming Appointment
              </Text>
            </View>
            <View style={styles.appointmentRow}>
              <View style={[styles.appointmentIcon, { backgroundColor: isDark ? '#2D2D44' : '#FFF0F5' }]}>
                <Ionicons name="calendar" size={22} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.appointmentService, { color: colors.text }]}>
                  {upcomingBooking.serviceName}
                </Text>
                <Text style={[styles.appointmentDetail, { color: colors.textSecondary }]}>
                  {formatDate(upcomingBooking.date)} at {formatTime(upcomingBooking.time)}
                </Text>
                <Text style={[styles.appointmentStylist, { color: colors.textTertiary }]}>
                  with {upcomingBooking.stylistName}
                </Text>
              </View>
              <View style={[styles.priceTag, { backgroundColor: isDark ? '#2D2D44' : '#FFF0F5' }]}>
                <Text style={[styles.priceText, { color: Colors.primary }]}>
                  ${upcomingBooking.price}
                </Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Services</Text>
          <Pressable onPress={() => router.push('/(client)/bookings')}>
            <Text style={[styles.seeAll, { color: Colors.primary }]}>See All</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.servicesScroll}
        >
          {services.slice(0, 6).map((svc) => (
            <Pressable
              key={svc.id}
              style={({ pressed }) => [
                styles.serviceCard,
                { backgroundColor: colors.card, transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
              onPress={() => handleServicePress(svc.id)}
            >
              <View style={[styles.serviceIconWrap, {
                backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5',
              }]}>
                <Ionicons
                  name={(serviceIcons[svc.icon] || 'sparkles-outline') as any}
                  size={24}
                  color={Colors.primary}
                />
              </View>
              <Text style={[styles.serviceName, { color: colors.text }]} numberOfLines={1}>
                {svc.name}
              </Text>
              <Text style={[styles.serviceDuration, { color: colors.textTertiary }]}>
                {svc.durationMinutes}min
              </Text>
              <Text style={[styles.servicePrice, { color: Colors.primary }]}>
                ${svc.price}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="heart" size={18} color={Colors.primary} />
            <Text style={[styles.cardLabel, { color: colors.text, marginLeft: 8 }]}>
              Loyalty Rewards
            </Text>
          </View>
          <View style={styles.loyaltyContent}>
            <View style={styles.loyaltyInfo}>
              <Text style={[styles.loyaltyPoints, { color: colors.text }]}>
                {user?.loyaltyPoints || 0}
              </Text>
              <Text style={[styles.loyaltyLabel, { color: colors.textSecondary }]}>
                / 500 points
              </Text>
            </View>
            <View style={[styles.progressBar, { backgroundColor: isDark ? '#2D2D44' : '#F3F4F6' }]}>
              <LinearGradient
                colors={[Colors.secondary, Colors.secondaryLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressFill, { width: `${loyaltyProgress * 100}%` as any }]}
              />
            </View>
            <Text style={[styles.loyaltyHint, { color: colors.textTertiary }]}>
              {500 - (user?.loyaltyPoints || 0)} points until your next free service
            </Text>
          </View>
        </View>

        <View style={[styles.statsRow]}>
          <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(78,205,196,0.12)' : '#F0FDFB' }]}>
            <Ionicons name="checkmark-circle" size={28} color={Colors.secondary} />
            <Text style={[styles.statNumber, { color: colors.text }]}>{completedCount}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Completed</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(255,107,157,0.12)' : '#FFF0F5' }]}>
            <Ionicons name="star" size={28} color={Colors.primary} />
            <Text style={[styles.statNumber, { color: colors.text }]}>4.8</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg Rating</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(251,191,36,0.12)' : '#FFFBEB' }]}>
            <Ionicons name="time" size={28} color="#F59E0B" />
            <Text style={[styles.statNumber, { color: colors.text }]}>
              {bookings.filter(b => b.status === 'confirmed' || b.status === 'pending').length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Upcoming</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1 },
  heroSection: {
    paddingBottom: 48, paddingHorizontal: 20,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
  },
  heroHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  greeting: {
    fontFamily: 'Poppins_400Regular', fontSize: 14, color: 'rgba(255,255,255,0.8)',
  },
  userName: {
    fontFamily: 'Poppins_700Bold', fontSize: 22, color: '#FFF',
  },
  notifButton: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  badge: {
    position: 'absolute', top: -2, right: -2, backgroundColor: '#EF4444',
    width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center',
  },
  badgeText: {
    fontFamily: 'Poppins_600SemiBold', fontSize: 10, color: '#FFF',
  },
  contentArea: { paddingHorizontal: 20 },
  card: {
    borderRadius: 20, padding: 20, marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  cardLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  appointmentRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  appointmentIcon: {
    width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center',
  },
  appointmentService: { fontFamily: 'Poppins_600SemiBold', fontSize: 15 },
  appointmentDetail: { fontFamily: 'Poppins_400Regular', fontSize: 13, marginTop: 2 },
  appointmentStylist: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 1 },
  priceTag: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12 },
  priceText: { fontFamily: 'Poppins_700Bold', fontSize: 16 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 14, marginTop: 4,
  },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  seeAll: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
  servicesScroll: { paddingBottom: 20, gap: 12 },
  serviceCard: {
    width: 130, borderRadius: 20, padding: 16, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  serviceIconWrap: {
    width: 52, height: 52, borderRadius: 18, justifyContent: 'center', alignItems: 'center',
    marginBottom: 10,
  },
  serviceName: { fontFamily: 'Poppins_500Medium', fontSize: 13, textAlign: 'center' },
  serviceDuration: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 2 },
  servicePrice: { fontFamily: 'Poppins_700Bold', fontSize: 15, marginTop: 6 },
  loyaltyContent: {},
  loyaltyInfo: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 },
  loyaltyPoints: { fontFamily: 'Poppins_700Bold', fontSize: 28 },
  loyaltyLabel: { fontFamily: 'Poppins_400Regular', fontSize: 14, marginLeft: 4 },
  progressBar: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 4 },
  loyaltyHint: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: {
    flex: 1, borderRadius: 18, padding: 16, alignItems: 'center', gap: 6,
  },
  statNumber: { fontFamily: 'Poppins_700Bold', fontSize: 20 },
  statLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
});
