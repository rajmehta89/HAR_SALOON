import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, Platform, RefreshControl, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getUniqueClients } from '@/lib/storage';

type ClientInfo = {
  id: string; name: string; totalVisits: number; lastService: string; lastVisit: string;
};

export default function ClientList() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const salonId = user?.salonId ?? 'salon-1';
  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients', salonId],
    queryFn: () => getUniqueClients(salonId),
  });

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['clients'] });
  }, [queryClient]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const renderClient = ({ item, index }: { item: ClientInfo; index: number }) => (
    <View style={[styles.clientCard, { backgroundColor: colors.card }]}>
      <View style={[styles.avatar, {
        backgroundColor: isDark
          ? `rgba(${(index * 50) % 255}, ${(index * 80 + 100) % 255}, ${(index * 30 + 150) % 255}, 0.2)`
          : `hsl(${(index * 60) % 360}, 70%, 95%)`,
      }]}>
        <Text style={[styles.avatarText, {
          color: isDark ? primary : `hsl(${(index * 60) % 360}, 60%, 45%)`,
        }]}>
          {item.name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.clientName, { color: colors.text }]}>{item.name}</Text>
        <Text style={[styles.clientMeta, { color: colors.textSecondary }]}>
          Last: {item.lastService}
        </Text>
      </View>
      <View style={styles.clientStats}>
        <View style={[styles.visitBadge, { backgroundColor: isDark ? 'rgba(78,205,196,0.15)' : '#F0FDFB' }]}>
          <Text style={[styles.visitCount, { color: Colors.secondary }]}>{item.totalVisits}</Text>
          <Text style={[styles.visitLabel, { color: Colors.secondary }]}>visits</Text>
        </View>
        <Text style={[styles.lastDate, { color: colors.textTertiary }]}>{formatDate(item.lastVisit)}</Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Clients</Text>
        <View style={[styles.countPill, { backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5' }]}>
          <Text style={[styles.countText, { color: primary }]}>{clients.length}</Text>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={primary} />
        </View>
      ) : clients.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="people-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No clients yet</Text>
          <Text style={[styles.emptyHint, { color: colors.textTertiary }]}>
            Clients will appear here after their first booking
          </Text>
        </View>
      ) : (
        <FlatList
          data={clients}
          renderItem={renderClient}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!clients.length}
          refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={primary} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20,
    paddingBottom: 12, gap: 10,
  },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 24 },
  countPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  countText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyText: { fontFamily: 'Poppins_500Medium', fontSize: 16 },
  emptyHint: { fontFamily: 'Poppins_400Regular', fontSize: 13, textAlign: 'center', paddingHorizontal: 40 },
  clientCard: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 18, padding: 16,
    marginBottom: 10, gap: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  avatar: {
    width: 46, height: 46, borderRadius: 16, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontFamily: 'Poppins_700Bold', fontSize: 18 },
  clientName: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  clientMeta: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  clientStats: { alignItems: 'flex-end', gap: 4 },
  visitBadge: {
    flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 8,
    paddingVertical: 3, borderRadius: 8, gap: 3,
  },
  visitCount: { fontFamily: 'Poppins_700Bold', fontSize: 14 },
  visitLabel: { fontFamily: 'Poppins_400Regular', fontSize: 10 },
  lastDate: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
});
