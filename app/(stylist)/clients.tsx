import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getBookings } from '@/lib/storage';
import { Ionicons } from '@expo/vector-icons';

export default function StylistClients() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', 'stylist'],
    queryFn: () => getBookings({ salonId: 'salon-1' }),
  });

  const myBookings = bookings.filter(b => b.stylistName === user?.name);

  const clientStats = useMemo(() => {
    const stats = new Map<string, {
      name: string;
      totalVisits: number;
      totalSpent: number;
      services: Map<string, number>;
      lastVisit: string;
      avgFrequency: number;
    }>();

    myBookings.forEach(booking => {
      const existing = stats.get(booking.clientId);
      if (existing) {
        existing.totalVisits++;
        existing.totalSpent += booking.price;
        const serviceCount = existing.services.get(booking.serviceName) || 0;
        existing.services.set(booking.serviceName, serviceCount + 1);
        if (new Date(booking.date) > new Date(existing.lastVisit)) {
          existing.lastVisit = booking.date;
        }
      } else {
        const services = new Map<string, number>();
        services.set(booking.serviceName, 1);
        stats.set(booking.clientId, {
          name: booking.clientName,
          totalVisits: 1,
          totalSpent: booking.price,
          services,
          lastVisit: booking.date,
          avgFrequency: 0,
        });
      }
    });

    // Calculate average frequency (days between visits)
    stats.forEach((stat, clientId) => {
      const clientBookings = myBookings
        .filter(b => b.clientId === clientId)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      if (clientBookings.length > 1) {
        let totalDays = 0;
        for (let i = 1; i < clientBookings.length; i++) {
          const days = Math.floor(
            (new Date(clientBookings[i].date).getTime() - new Date(clientBookings[i - 1].date).getTime()) 
            / (1000 * 60 * 60 * 24)
          );
          totalDays += days;
        }
        stat.avgFrequency = Math.round(totalDays / (clientBookings.length - 1));
      }
    });

    return Array.from(stats.values()).sort((a, b) => b.totalVisits - a.totalVisits);
  }, [myBookings, user]);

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
    >
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Text style={[styles.title, { color: colors.text }]}>My Clients</Text>
        <View style={[styles.badge, { backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5' }]}>
          <Text style={[styles.badgeText, { color: Colors.primary }]}>{clientStats.length}</Text>
        </View>
      </View>

      {clientStats.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No clients yet
          </Text>
        </View>
      ) : (
        <View style={styles.content}>
          {clientStats.map((client, idx) => (
            <View key={idx} style={[styles.clientCard, { backgroundColor: colors.card }]}>
              <View style={styles.clientHeader}>
                <View style={[styles.clientAvatar, {
                  backgroundColor: isDark ? 'rgba(255,107,157,0.2)' : '#FFF0F5',
                }]}>
                  <Text style={styles.clientInitial}>{client.name.charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.clientName, { color: colors.text }]}>{client.name}</Text>
                  <Text style={[styles.clientLastVisit, { color: colors.textSecondary }]}>
                    Last visit: {new Date(client.lastVisit).toLocaleDateString('en-US', { 
                      month: 'short', day: 'numeric', year: 'numeric' 
                    })}
                  </Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={[styles.statBox, { backgroundColor: isDark ? '#1A1A2E' : '#F9FAFB' }]}>
                  <Ionicons name="calendar" size={16} color={Colors.secondary} />
                  <Text style={[styles.statValue, { color: colors.text }]}>{client.totalVisits}</Text>
                  <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Visits</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: isDark ? '#1A1A2E' : '#F9FAFB' }]}>
                  <Ionicons name="cash" size={16} color={Colors.primary} />
                  <Text style={[styles.statValue, { color: colors.text }]}>${client.totalSpent}</Text>
                  <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Spent</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: isDark ? '#1A1A2E' : '#F9FAFB' }]}>
                  <Ionicons name="time" size={16} color="#F59E0B" />
                  <Text style={[styles.statValue, { color: colors.text }]}>
                    {client.avgFrequency > 0 ? `${client.avgFrequency}d` : 'N/A'}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Frequency</Text>
                </View>
              </View>

              <View style={styles.servicesSection}>
                <Text style={[styles.servicesTitle, { color: colors.text }]}>Favorite Services</Text>
                <View style={styles.servicesGrid}>
                  {Array.from(client.services.entries())
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3)
                    .map(([service, count], i) => (
                      <View key={i} style={[styles.serviceChip, {
                        backgroundColor: isDark ? 'rgba(78,205,196,0.15)' : '#F0FDFB',
                      }]}>
                        <Text style={[styles.serviceText, { color: Colors.secondary }]}>
                          {service}
                        </Text>
                        <View style={[styles.countBadge, {
                          backgroundColor: isDark ? 'rgba(78,205,196,0.3)' : 'rgba(78,205,196,0.2)',
                        }]}>
                          <Text style={[styles.countText, { color: Colors.secondary }]}>
                            {count}x
                          </Text>
                        </View>
                      </View>
                    ))}
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 12,
  },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 24 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  content: { padding: 20 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100, gap: 12 },
  emptyText: { fontFamily: 'Poppins_500Medium', fontSize: 16 },
  clientCard: {
    borderRadius: 20, padding: 18, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  clientHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  clientAvatar: {
    width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center',
  },
  clientInitial: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: Colors.primary },
  clientName: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  clientLastVisit: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statBox: {
    flex: 1, borderRadius: 12, padding: 12, alignItems: 'center', gap: 4,
  },
  statValue: { fontFamily: 'Poppins_700Bold', fontSize: 16 },
  statLabel: { fontFamily: 'Poppins_400Regular', fontSize: 10 },
  servicesSection: {},
  servicesTitle: { fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 10 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  serviceChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
  },
  serviceText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  countBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  countText: { fontFamily: 'Poppins_600SemiBold', fontSize: 10 },
});
