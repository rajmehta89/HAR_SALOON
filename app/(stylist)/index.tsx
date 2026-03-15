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
import { getBookings } from '@/lib/storage';

export default function StylistDashboard() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', 'stylist'],
    queryFn: () => getBookings({ salonId: 'salon-1' }),
  });

  const myBookings = bookings.filter(b => b.stylistName === user?.name);
  const today = new Date().toISOString().split('T')[0];
  const todayBookings = myBookings.filter(b => b.date === today && b.status !== 'cancelled');
  
  const thisWeekStart = new Date();
  thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay());
  const weeklyEarnings = myBookings
    .filter(b => new Date(b.date) >= thisWeekStart && b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.price, 0);

  const completedCount = myBookings.filter(b => b.status === 'completed').length;
  const avgRating = user?.rating || 4.8;

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  }, [queryClient]);

  const formatTime = (time: string) => {
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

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
            <Text style={styles.heroGreeting}>Welcome back,</Text>
            <Text style={styles.heroName}>{user?.name || 'Stylist'}</Text>
          </View>
          <View style={styles.heroAvatar}>
            <Text style={styles.heroAvatarText}>{user?.name?.charAt(0) || 'S'}</Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{todayBookings.length}</Text>
            <Text style={styles.metricLabel}>Today</Text>
          </View>
          <View style={[styles.metricDivider]} />
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>${weeklyEarnings}</Text>
            <Text style={styles.metricLabel}>This Week</Text>
          </View>
          <View style={[styles.metricDivider]} />
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{avgRating}</Text>
            <Text style={styles.metricLabel}>Rating</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.contentArea}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Skills</Text>
          </View>
          <View style={styles.skillsGrid}>
            {(user?.skills || ['Haircut', 'Coloring', 'Styling']).map((skill, idx) => (
              <View key={idx} style={[styles.skillChip, {
                backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5',
              }]}>
                <Text style={[styles.skillText, { color: Colors.primary }]}>{skill}</Text>
              </View>
            ))}
          </View>
        </View>

        {todayBookings.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Today's Appointments</Text>
              <View style={[styles.countBadge, { backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5' }]}>
                <Text style={[styles.countBadgeText, { color: Colors.primary }]}>{todayBookings.length}</Text>
              </View>
            </View>
            {todayBookings.slice(0, 5).map(b => (
              <View key={b.id} style={[styles.appointmentItem, { borderBottomColor: colors.border }]}>
                <View style={styles.appointmentTime}>
                  <Text style={[styles.appointmentTimeText, { color: Colors.primary }]}>
                    {formatTime(b.time)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.appointmentService, { color: colors.text }]}>{b.serviceName}</Text>
                  <Text style={[styles.appointmentClient, { color: colors.textSecondary }]}>
                    {b.clientName}
                  </Text>
                </View>
                <Text style={[styles.appointmentPrice, { color: colors.text }]}>${b.price}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Performance</Text>
          </View>
          <View style={styles.statsGrid}>
            <View style={[styles.statItem, { backgroundColor: isDark ? 'rgba(78,205,196,0.1)' : '#F0FDFB' }]}>
              <Ionicons name="checkmark-done" size={24} color={Colors.secondary} />
              <Text style={[styles.statValue, { color: colors.text }]}>{completedCount}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Completed</Text>
            </View>
            <View style={[styles.statItem, { backgroundColor: isDark ? 'rgba(255,107,157,0.1)' : '#FFF0F5' }]}>
              <Ionicons name="star" size={24} color={Colors.primary} />
              <Text style={[styles.statValue, { color: colors.text }]}>{avgRating}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg Rating</Text>
            </View>
          </View>
        </View>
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
  heroName: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: '#FFF' },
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
  skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  skillText: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
  appointmentItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 1, gap: 14,
  },
  appointmentTime: { alignItems: 'center', width: 60 },
  appointmentTimeText: { fontFamily: 'Poppins_700Bold', fontSize: 14 },
  appointmentService: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  appointmentClient: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  appointmentPrice: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  statsGrid: { flexDirection: 'row', gap: 12 },
  statItem: {
    flex: 1, borderRadius: 16, padding: 16, alignItems: 'center', gap: 6,
  },
  statValue: { fontFamily: 'Poppins_700Bold', fontSize: 22 },
  statLabel: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
});
