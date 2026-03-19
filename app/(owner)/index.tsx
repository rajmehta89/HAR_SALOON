import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform, RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getBookings, getSalon } from '@/lib/storage';

export default function OwnerDashboard() {
  const { user } = useAuth();
  const { colors, isDark, primary, primaryDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? 'salon-1';

  const { data: salon, isLoading: salonLoading } = useQuery({
    queryKey: ['salon', salonId],
    queryFn: () => getSalon(salonId),
  });

  const { data: bookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ['bookings', 'salon', salonId],
    queryFn: () => getBookings({ salonId }),
  });

  const isLoading = salonLoading || bookingsLoading;

  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const todayBookings = bookings.filter(b => b.date === today && b.status !== 'cancelled');
  const tomorrowBookings = bookings.filter(b => b.date === tomorrow && b.status !== 'cancelled');

  const thisWeekStart = new Date();
  thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay());
  const weeklyRevenue = bookings
    .filter(b => new Date(b.date) >= thisWeekStart && b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.price, 0);

  const totalClients = new Set(bookings.map(b => b.clientId)).size;

  const thisMonthStart = new Date();
  thisMonthStart.setDate(1);
  const monthlyRevenue = bookings
    .filter(b => new Date(b.date) >= thisMonthStart && b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.price, 0);

  const avgBookingValue = bookings.length > 0
    ? Math.round(bookings.reduce((sum, b) => sum + b.price, 0) / bookings.length)
    : 0;

  const serviceStats = bookings.reduce((acc, b) => {
    acc[b.serviceName] = (acc[b.serviceName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topServices = Object.entries(serviceStats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const stylistStats = bookings.reduce((acc, b) => {
    if (!acc[b.stylistName]) acc[b.stylistName] = { bookings: 0, revenue: 0 };
    acc[b.stylistName].bookings++;
    acc[b.stylistName].revenue += b.price;
    return acc;
  }, {} as Record<string, { bookings: number; revenue: number }>);

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    queryClient.invalidateQueries({ queryKey: ['salon'] });
  }, [queryClient]);

  const quickActions = [
    { icon: 'add-circle-outline' as const, label: 'Add Service', color: primary, onPress: () => router.push('/service/edit') },
    { icon: 'calendar-outline' as const, label: 'Bookings', color: Colors.secondary, onPress: () => router.push('/(owner)/bookings') },
    { icon: 'people-outline' as const, label: 'Clients', color: '#8B5CF6', onPress: () => router.push('/(owner)/clients') },
    { icon: 'cut-outline' as const, label: 'Services', color: '#F59E0B', onPress: () => router.push('/(owner)/services') },
  ];

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={primary} />
      </View>
    );
  }

  const salonName = salon?.name ?? user?.name ?? 'My Salon';
  const ownerInitial = (user?.name?.charAt(0) ?? 'O').toUpperCase();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={primary} />}
    >
      <LinearGradient
        colors={[primary, primaryDark]}
        style={[styles.hero, { paddingTop: insets.top + webTopInset + 20 }]}
      >
        <View style={styles.heroHeader}>
          <View>
            <Text style={styles.heroGreeting}>Welcome back</Text>
            <Text style={styles.heroSalonName}>{salonName}</Text>
          </View>
          <View style={styles.heroAvatar}>
            <Text style={styles.heroAvatarText}>{ownerInitial}</Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{todayBookings.length}</Text>
            <Text style={styles.metricLabel}>Today</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{tomorrowBookings.length}</Text>
            <Text style={styles.metricLabel}>Tomorrow</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>₹{weeklyRevenue}</Text>
            <Text style={styles.metricLabel}>This Week</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.contentArea}>
        {/* Quick actions — 2x2 grid */}
        <View style={styles.quickActionsGrid}>
          {quickActions.map((action, idx) => (
            <Pressable
              key={idx}
              style={({ pressed }) => [
                styles.quickAction,
                { backgroundColor: colors.card, transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
              onPress={action.onPress}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: `${action.color}18` }]}>
                <Ionicons name={action.icon} size={24} color={action.color} />
              </View>
              <Text style={[styles.quickActionLabel, { color: colors.text }]}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Analytics */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Analytics</Text>
          </View>
          <View style={styles.analyticsGrid}>
            <View style={[styles.analyticsItem, { backgroundColor: colors.borderSecondary }]}>
              <Ionicons name="trending-up" size={20} color={colors.success} />
              <Text style={[styles.analyticsValue, { color: colors.text }]}>₹{monthlyRevenue}</Text>
              <Text style={[styles.analyticsLabel, { color: colors.textSecondary }]}>Monthly Revenue</Text>
            </View>
            <View style={[styles.analyticsItem, { backgroundColor: colors.borderSecondary }]}>
              <Ionicons name="cash-outline" size={20} color={primary} />
              <Text style={[styles.analyticsValue, { color: colors.text }]}>₹{avgBookingValue}</Text>
              <Text style={[styles.analyticsLabel, { color: colors.textSecondary }]}>Avg Booking</Text>
            </View>
          </View>
        </View>

        {/* Top Services */}
        {topServices.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Top Services</Text>
            </View>
            {topServices.map(([service, count], idx) => (
              <View key={idx} style={[styles.serviceRow, { borderBottomColor: colors.border }]}>
                <View style={[styles.serviceRank, {
                  backgroundColor: idx === 0 ? '#F59E0B' : idx === 1 ? '#9CA3AF' : '#CD7F32',
                }]}>
                  <Text style={styles.serviceRankText}>{idx + 1}</Text>
                </View>
                <Text style={[styles.serviceRowName, { color: colors.text }]}>{service}</Text>
                <Text style={[styles.serviceRowCount, { color: colors.textSecondary }]}>
                  {count} bookings
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Stylist Performance */}
        {Object.keys(stylistStats).length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Stylist Performance</Text>
            </View>
            {Object.entries(stylistStats)
              .sort((a, b) => b[1].revenue - a[1].revenue)
              .map(([name, stats], idx) => (
                <View key={idx} style={[styles.stylistRow, { borderBottomColor: colors.border }]}>
                  <View style={[styles.stylistAvatar, {
                    backgroundColor: isDark ? 'rgba(78,205,196,0.2)' : '#F0FDFB',
                  }]}>
                    <Text style={[styles.stylistInitial, { color: Colors.secondary }]}>
                      {name.charAt(0)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stylistName, { color: colors.text }]}>{name}</Text>
                    <Text style={[styles.stylistStats, { color: colors.textSecondary }]}>
                      {stats.bookings} bookings
                    </Text>
                  </View>
                  <Text style={[styles.stylistRevenue, { color: primary }]}>₹{stats.revenue}</Text>
                </View>
              ))}
          </View>
        )}

        {/* Overview */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Overview</Text>
          </View>
          <View style={styles.overviewGrid}>
            <View style={[styles.overviewItem, { backgroundColor: isDark ? 'rgba(255,107,157,0.1)' : '#FFF0F5' }]}>
              <Ionicons name="people" size={24} color={primary} />
              <Text style={[styles.overviewValue, { color: colors.text }]}>{totalClients}</Text>
              <Text style={[styles.overviewLabel, { color: colors.textSecondary }]}>Total Clients</Text>
            </View>
            <View style={[styles.overviewItem, { backgroundColor: isDark ? 'rgba(78,205,196,0.1)' : '#F0FDFB' }]}>
              <Ionicons name="checkmark-done" size={24} color={Colors.secondary} />
              <Text style={[styles.overviewValue, { color: colors.text }]}>
                {bookings.filter(b => b.status === 'completed').length}
              </Text>
              <Text style={[styles.overviewLabel, { color: colors.textSecondary }]}>Completed</Text>
            </View>
          </View>
        </View>

        {/* Today's Schedule */}
        {todayBookings.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Today's Schedule</Text>
              <View style={[styles.countBadge, { backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5' }]}>
                <Text style={[styles.countBadgeText, { color: primary }]}>{todayBookings.length}</Text>
              </View>
            </View>
            {todayBookings.slice(0, 4).map(b => (
              <View key={b.id} style={[styles.scheduleItem, { borderBottomColor: colors.border }]}>
                <View style={styles.scheduleTime}>
                  <Text style={[styles.scheduleTimeText, { color: primary }]}>
                    {(() => {
                      const [h, m] = b.time.split(':');
                      const hour = parseInt(h);
                      return `${hour > 12 ? hour - 12 : hour}:${m}`;
                    })()}
                  </Text>
                  <Text style={[styles.scheduleAmPm, { color: colors.textTertiary }]}>
                    {parseInt(b.time.split(':')[0]) >= 12 ? 'PM' : 'AM'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.scheduleService, { color: colors.text }]}>{b.serviceName}</Text>
                  <Text style={[styles.scheduleClient, { color: colors.textSecondary }]}>
                    {b.clientName} · {b.stylistName}
                  </Text>
                </View>
                <Text style={[styles.schedulePrice, { color: colors.text }]}>₹{b.price}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { paddingBottom: 24, paddingHorizontal: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24,
  },
  heroGreeting: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  heroSalonName: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: '#FFF' },
  heroAvatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  heroAvatarText: { fontFamily: 'Poppins_700Bold', fontSize: 18, color: '#FFF' },
  metricsRow: {
    flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20, padding: 18, alignItems: 'center',
  },
  metricCard: { flex: 1, alignItems: 'center' },
  metricValue: { fontFamily: 'Poppins_700Bold', fontSize: 22, color: '#FFF' },
  metricLabel: { fontFamily: 'Poppins_400Regular', fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  metricDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.2)' },
  contentArea: { padding: 20, marginTop: -8 },
  quickActionsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20,
  },
  quickAction: {
    width: '47%' as any, borderRadius: 18, padding: 18, alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  quickActionIcon: {
    width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center',
  },
  quickActionLabel: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
  card: {
    borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16,
  },
  cardTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  countBadgeText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  overviewGrid: { flexDirection: 'row', gap: 12 },
  overviewItem: {
    flex: 1, borderRadius: 16, padding: 16, alignItems: 'center', gap: 6,
  },
  overviewValue: { fontFamily: 'Poppins_700Bold', fontSize: 22 },
  overviewLabel: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  scheduleItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 1, gap: 14,
  },
  scheduleTime: { alignItems: 'center', width: 48 },
  scheduleTimeText: { fontFamily: 'Poppins_700Bold', fontSize: 15 },
  scheduleAmPm: { fontFamily: 'Poppins_400Regular', fontSize: 10 },
  scheduleService: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  scheduleClient: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  schedulePrice: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  analyticsGrid: { flexDirection: 'row', gap: 12 },
  analyticsItem: {
    flex: 1, borderRadius: 14, padding: 14, alignItems: 'center', gap: 6,
  },
  analyticsValue: { fontFamily: 'Poppins_700Bold', fontSize: 18 },
  analyticsLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11, textAlign: 'center' },
  serviceRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 1, gap: 12,
  },
  serviceRank: {
    width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center',
  },
  serviceRankText: { fontFamily: 'Poppins_700Bold', fontSize: 12, color: '#FFF' },
  serviceRowName: { fontFamily: 'Poppins_500Medium', fontSize: 14, flex: 1 },
  serviceRowCount: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  stylistRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 1, gap: 12,
  },
  stylistAvatar: {
    width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center',
  },
  stylistInitial: { fontFamily: 'Poppins_700Bold', fontSize: 16 },
  stylistName: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  stylistStats: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 2 },
  stylistRevenue: { fontFamily: 'Poppins_700Bold', fontSize: 15 },
});
