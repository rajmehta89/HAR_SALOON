import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  Platform, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import { getBookings, getServices } from '@/lib/storage';
import Colors from '@/constants/colors';

export default function AnalyticsScreen() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? '';

  const { data: bookings = [], isLoading: bLoading } = useQuery({
    queryKey: ['bookings', 'salon', salonId],
    queryFn: () => getBookings({ salonId }),
    enabled: !!salonId,
  });

  const { data: services = [], isLoading: sLoading } = useQuery({
    queryKey: ['services', salonId],
    queryFn: () => getServices(salonId),
    enabled: !!salonId,
  });

  const stats = useMemo(() => {
    const active = bookings.filter(b => b.status !== 'cancelled');
    const completed = bookings.filter(b => b.status === 'completed');
    const totalRevenue = active.reduce((s, b) => s + b.price, 0);
    const avgValue = active.length ? Math.round(totalRevenue / active.length) : 0;
    const uniqueClients = new Set(active.map(b => b.clientId)).size;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const thisMonth = active.filter(b => new Date(b.date) >= monthStart);
    const lastMonth = active.filter(b => new Date(b.date) >= lastMonthStart && new Date(b.date) < monthStart);

    const thisMonthRevenue = thisMonth.reduce((s, b) => s + b.price, 0);
    const lastMonthRevenue = lastMonth.reduce((s, b) => s + b.price, 0);
    const revenueGrowth = lastMonthRevenue > 0
      ? Math.round(((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100)
      : 0;

    // Top services by revenue
    const byService = active.reduce((acc, b) => {
      acc[b.serviceName] = (acc[b.serviceName] || 0) + b.price;
      return acc;
    }, {} as Record<string, number>);
    const topServices = Object.entries(byService).sort((a, b) => b[1] - a[1]).slice(0, 5);

    // Bookings by day of week
    const byDay = Array(7).fill(0);
    active.forEach(b => { byDay[new Date(b.date + 'T00:00:00').getDay()]++; });
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const maxDay = Math.max(...byDay, 1);

    return { totalRevenue, avgValue, uniqueClients, completed: completed.length, total: active.length, thisMonthRevenue, revenueGrowth, topServices, byDay, days, maxDay };
  }, [bookings]);

  if (bLoading || sLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12, borderBottomColor: colors.border, backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Analytics</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* KPI grid */}
        <View style={styles.kpiGrid}>
          {[
            { label: 'Total Revenue', value: `₹${stats.totalRevenue}`, icon: 'trending-up' as const, color: Colors.secondary },
            { label: 'This Month', value: `₹${stats.thisMonthRevenue}`, icon: 'calendar-outline' as const, color: primary },
            { label: 'Avg Booking', value: `₹${stats.avgValue}`, icon: 'cash-outline' as const, color: '#F59E0B' },
            { label: 'Total Clients', value: String(stats.uniqueClients), icon: 'people-outline' as const, color: '#8B5CF6' },
            { label: 'Completed', value: String(stats.completed), icon: 'checkmark-done-outline' as const, color: '#10B981' },
            { label: 'Services', value: String(services.length), icon: 'cut-outline' as const, color: '#EC4899' },
          ].map((kpi, i) => (
            <View key={i} style={[styles.kpiCard, { backgroundColor: colors.card }]}>
              <View style={[styles.kpiIcon, { backgroundColor: `${kpi.color}18` }]}>
                <Ionicons name={kpi.icon} size={20} color={kpi.color} />
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>{kpi.value}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>{kpi.label}</Text>
            </View>
          ))}
        </View>

        {/* Revenue growth */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Month-over-Month</Text>
          <View style={styles.growthRow}>
            <Ionicons
              name={stats.revenueGrowth >= 0 ? 'trending-up' : 'trending-down'}
              size={28}
              color={stats.revenueGrowth >= 0 ? '#10B981' : colors.error}
            />
            <Text style={[styles.growthValue, { color: stats.revenueGrowth >= 0 ? '#10B981' : colors.error }]}>
              {stats.revenueGrowth >= 0 ? '+' : ''}{stats.revenueGrowth}%
            </Text>
            <Text style={[styles.growthLabel, { color: colors.textSecondary }]}>vs last month</Text>
          </View>
        </View>

        {/* Bookings by day */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Bookings by Day</Text>
          <View style={styles.barChart}>
            {stats.byDay.map((count, i) => (
              <View key={i} style={styles.barCol}>
                <View style={styles.barWrap}>
                  <View style={[styles.bar, {
                    height: Math.max(4, (count / stats.maxDay) * 80),
                    backgroundColor: count === Math.max(...stats.byDay) ? primary : `${primary}40`,
                  }]} />
                </View>
                <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{stats.days[i]}</Text>
                <Text style={[styles.barCount, { color: colors.textTertiary }]}>{count}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Top services */}
        {stats.topServices.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Top Services by Revenue</Text>
            {stats.topServices.map(([name, rev], i) => {
              const pct = Math.round((rev / stats.totalRevenue) * 100);
              return (
                <View key={name} style={styles.serviceRow}>
                  <View style={[styles.rankDot, { backgroundColor: i === 0 ? '#F59E0B' : i === 1 ? '#9CA3AF' : '#CD7F32' }]}>
                    <Text style={styles.rankText}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.serviceNameRow}>
                      <Text style={[styles.serviceName, { color: colors.text }]} numberOfLines={1}>{name}</Text>
                      <Text style={[styles.serviceRev, { color: primary }]}>₹{rev}</Text>
                    </View>
                    <View style={[styles.progressBg, { backgroundColor: colors.borderSecondary }]}>
                      <View style={[styles.progressFill, { width: `${pct}%` as any, backgroundColor: primary }]} />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingBottom: 14, borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, flex: 1, textAlign: 'center' },
  content: { padding: 20, paddingBottom: 60 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  kpiCard: {
    width: '47%' as any, borderRadius: 16, padding: 16, alignItems: 'center', gap: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    flexGrow: 1,
  },
  kpiIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  kpiValue: { fontFamily: 'Poppins_700Bold', fontSize: 18 },
  kpiLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11, textAlign: 'center' },
  card: {
    borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, marginBottom: 16 },
  growthRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  growthValue: { fontFamily: 'Poppins_700Bold', fontSize: 28 },
  growthLabel: { fontFamily: 'Poppins_400Regular', fontSize: 14 },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barWrap: { height: 80, justifyContent: 'flex-end', width: '100%', alignItems: 'center' },
  bar: { width: '70%' as any, borderRadius: 4 },
  barLabel: { fontFamily: 'Poppins_400Regular', fontSize: 10 },
  barCount: { fontFamily: 'Poppins_400Regular', fontSize: 9 },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  rankDot: { width: 26, height: 26, borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  rankText: { fontFamily: 'Poppins_700Bold', fontSize: 11, color: '#FFF' },
  serviceNameRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  serviceName: { fontFamily: 'Poppins_500Medium', fontSize: 13, flex: 1 },
  serviceRev: { fontFamily: 'Poppins_700Bold', fontSize: 13 },
  progressBg: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
});
