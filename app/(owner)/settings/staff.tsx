import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  Platform, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import { getBookings } from '@/lib/storage';
import Colors from '@/constants/colors';

const AVATAR_COLORS = ['#FF6B9D', '#4ECDC4', '#8B5CF6', '#F59E0B', '#10B981', '#EC4899'];

export default function StaffManagementScreen() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? '';

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', 'salon', salonId],
    queryFn: () => getBookings({ salonId }),
    enabled: !!salonId,
  });

  // Derive staff from bookings
  const staff = useMemo(() => {
    const map = new Map<string, { name: string; bookings: number; revenue: number; lastActive: string }>();
    for (const b of bookings) {
      if (b.status === 'cancelled') continue;
      const existing = map.get(b.stylistName);
      if (!existing) {
        map.set(b.stylistName, { name: b.stylistName, bookings: 1, revenue: b.price, lastActive: b.date });
      } else {
        existing.bookings++;
        existing.revenue += b.price;
        if (b.date > existing.lastActive) existing.lastActive = b.date;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.bookings - a.bookings);
  }, [bookings]);

  const formatDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12, borderBottomColor: colors.border, backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Staff Management</Text>
        <Pressable
          style={[styles.addBtn, { backgroundColor: primary }]}
          onPress={() => Alert.alert('Coming Soon', 'Inviting staff members will be available soon.')}
        >
          <Ionicons name="add" size={22} color="#FFF" />
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Summary */}
          <View style={[styles.summaryRow, { backgroundColor: colors.card }]}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: primary }]}>{staff.length}</Text>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Active Staff</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: colors.text }]}>
                {bookings.filter(b => b.status !== 'cancelled').length}
              </Text>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Bookings</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: Colors.secondary }]}>
                ₹{staff.reduce((s, m) => s + m.revenue, 0)}
              </Text>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Revenue</Text>
            </View>
          </View>

          {staff.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={48} color={colors.textTertiary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No staff data yet</Text>
              <Text style={[styles.emptyHint, { color: colors.textTertiary }]}>Staff will appear here once bookings are made</Text>
            </View>
          ) : (
            <>
              <Text style={[styles.listTitle, { color: colors.text }]}>Team Members</Text>
              {staff.map((member, idx) => (
                <View key={member.name} style={[styles.staffCard, { backgroundColor: colors.card }]}>
                  <View style={[styles.avatar, { backgroundColor: `${AVATAR_COLORS[idx % AVATAR_COLORS.length]}20` }]}>
                    <Text style={[styles.avatarText, { color: AVATAR_COLORS[idx % AVATAR_COLORS.length] }]}>
                      {member.name.charAt(0)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.staffName, { color: colors.text }]}>{member.name}</Text>
                    <Text style={[styles.staffMeta, { color: colors.textSecondary }]}>
                      Last active: {formatDate(member.lastActive)}
                    </Text>
                  </View>
                  <View style={styles.staffStats}>
                    <View style={[styles.statPill, { backgroundColor: isDark ? 'rgba(78,205,196,0.15)' : '#F0FDFB' }]}>
                      <Text style={[styles.statPillText, { color: Colors.secondary }]}>{member.bookings} bookings</Text>
                    </View>
                    <Text style={[styles.staffRevenue, { color: primary }]}>₹{member.revenue}</Text>
                  </View>
                </View>
              ))}
            </>
          )}

          <View style={[styles.inviteCard, { backgroundColor: isDark ? 'rgba(255,107,157,0.08)' : '#FFF0F5', borderColor: `${primary}30` }]}>
            <Ionicons name="person-add-outline" size={24} color={primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.inviteTitle, { color: colors.text }]}>Invite Staff Member</Text>
              <Text style={[styles.inviteHint, { color: colors.textSecondary }]}>
                Send an invite link to add stylists to your salon
              </Text>
            </View>
            <Pressable
              style={[styles.inviteBtn, { backgroundColor: primary }]}
              onPress={() => Alert.alert('Coming Soon', 'Staff invitations will be available soon.')}
            >
              <Text style={styles.inviteBtnText}>Invite</Text>
            </Pressable>
          </View>
        </ScrollView>
      )}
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
  addBtn: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 20, paddingBottom: 60 },
  summaryRow: {
    flexDirection: 'row', borderRadius: 18, padding: 18, marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryValue: { fontFamily: 'Poppins_700Bold', fontSize: 20 },
  summaryLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 2 },
  summaryDivider: { width: 1, height: 32, alignSelf: 'center' },
  listTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, marginBottom: 12 },
  staffCard: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16,
    marginBottom: 10, gap: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  avatar: { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontFamily: 'Poppins_700Bold', fontSize: 18 },
  staffName: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  staffMeta: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  staffStats: { alignItems: 'flex-end', gap: 4 },
  statPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statPillText: { fontFamily: 'Poppins_500Medium', fontSize: 11 },
  staffRevenue: { fontFamily: 'Poppins_700Bold', fontSize: 14 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyText: { fontFamily: 'Poppins_500Medium', fontSize: 16 },
  emptyHint: { fontFamily: 'Poppins_400Regular', fontSize: 13, textAlign: 'center', paddingHorizontal: 32 },
  inviteCard: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16,
    marginTop: 8, gap: 14, borderWidth: 1,
  },
  inviteTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  inviteHint: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  inviteBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  inviteBtnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#FFF' },
});
