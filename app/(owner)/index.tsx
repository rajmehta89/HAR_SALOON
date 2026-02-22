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
import { getBookings } from '@/lib/storage';

export default function OwnerDashboard() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', 'salon'],
    queryFn: () => getBookings({ salonId: 'salon-1' }),
  });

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

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  }, [queryClient]);

  const quickActions = [
    { icon: 'add-circle-outline' as const, label: 'Add Service', color: Colors.primary, onPress: () => router.push('/service/edit') },
    { icon: 'calendar-outline' as const, label: 'View Calendar', color: Colors.secondary, onPress: () => router.push('/(owner)/calendar') },
    { icon: 'people-outline' as const, label: 'Client List', color: '#8B5CF6', onPress: () => router.push('/(owner)/clients') },
    { icon: 'megaphone-outline' as const, label: 'Campaign', color: '#F59E0B', onPress: () => router.push('/(owner)/campaigns') },
  ];

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      <LinearGradient
        colors={isDark ? ['#1A2744', '#0F0F1A'] : ['#1A2744', '#2D4A7A']}
        style={[styles.hero, { paddingTop: insets.top + webTopInset + 20 }]}
      >
        <View style={styles.heroHeader}>
          <View>
            <Text style={styles.heroGreeting}>Salon Dashboard</Text>
            <Text style={styles.heroSalonName}>Glow & Style Studio</Text>
          </View>
          <View style={styles.heroAvatar}>
            <Text style={styles.heroAvatarText}>{user?.name?.charAt(0) || 'O'}</Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{todayBookings.length}</Text>
            <Text style={styles.metricLabel}>Today</Text>
          </View>
          <View style={[styles.metricDivider]} />
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{tomorrowBookings.length}</Text>
            <Text style={styles.metricLabel}>Tomorrow</Text>
          </View>
          <View style={[styles.metricDivider]} />
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>${weeklyRevenue}</Text>
            <Text style={styles.metricLabel}>This Week</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.contentArea}>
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

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Overview</Text>
          </View>
          <View style={styles.overviewGrid}>
            <View style={[styles.overviewItem, { backgroundColor: isDark ? 'rgba(255,107,157,0.1)' : '#FFF0F5' }]}>
              <Ionicons name="people" size={24} color={Colors.primary} />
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

        {todayBookings.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Today's Schedule</Text>
              <View style={[styles.countBadge, { backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5' }]}>
                <Text style={[styles.countBadgeText, { color: Colors.primary }]}>{todayBookings.length}</Text>
              </View>
            </View>
            {todayBookings.slice(0, 4).map(b => (
              <View key={b.id} style={[styles.scheduleItem, { borderBottomColor: colors.border }]}>
                <View style={styles.scheduleTime}>
                  <Text style={[styles.scheduleTimeText, { color: Colors.primary }]}>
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
                    {b.clientName} - {b.stylistName}
                  </Text>
                </View>
                <Text style={[styles.schedulePrice, { color: colors.text }]}>${b.price}</Text>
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
    flexGrow: 1,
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
});
