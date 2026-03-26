import React, { useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import { getSalon } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

export default function OwnerProfile() {
  const { user, logout } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? 'salon-1';
  const isLoggingOut = useRef(false);

  const { data: salon } = useQuery({
    queryKey: ['salon', salonId],
    queryFn: () => getSalon(salonId),
  });

  const handleLogout = async () => {
    if (isLoggingOut.current) return; // Prevent double logout
    
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            isLoggingOut.current = true;
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            // Clear user state and storage
            await logout();
            // Small delay to ensure state is cleared
            await new Promise(resolve => setTimeout(resolve, 100));
            // Navigate to login
            router.replace('/');
            isLoggingOut.current = false;
          },
        },
      ],
      { cancelable: true }
    );
  };

  const menuItems = [
    {
      icon: 'business-outline' as const,
      label: 'Salon Settings',
      sub: 'Name, address, business hours',
      onPress: () => router.push('/(owner)/settings/salon'),
    },
    {

      icon: 'stats-chart-outline' as const,
      label: 'Analytics',
      sub: 'Revenue, trends, top services',
      onPress: () => router.push('/(owner)/settings/analytics'),
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
      </View>

      <View style={[styles.profileCard, { backgroundColor: colors.card }]}>
        <View style={[styles.avatar, { backgroundColor: isDark ? 'rgba(255,107,157,0.2)' : '#FFF0F5' }]}>
          <Text style={[styles.avatarText, { color: primary }]}>
            {user?.name?.charAt(0)?.toUpperCase() || 'O'}
          </Text>
        </View>
        <Text style={[styles.profileName, { color: colors.text }]}>{user?.name}</Text>
        <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{user?.email}</Text>
        <View style={[styles.rolePill, { backgroundColor: isDark ? 'rgba(139,92,246,0.15)' : '#F5F3FF' }]}>
          <Text style={[styles.roleText, { color: '#8B5CF6' }]}>Salon Owner</Text>
        </View>
      </View>

      {/* Salon info from Supabase */}
      <View style={[styles.salonCard, { backgroundColor: colors.card }]}>
        <View style={styles.salonHeader}>
          <Ionicons name="business" size={20} color={primary} />
          <Text style={[styles.salonTitle, { color: colors.text }]}>
            {salon?.name ?? 'My Salon'}
          </Text>
        </View>
        {salon?.address ? (
          <View style={styles.salonDetailRow}>
            <Ionicons name="location-outline" size={14} color={colors.textTertiary} />
            <Text style={[styles.salonDetail, { color: colors.textSecondary }]}>{salon.address}</Text>
          </View>
        ) : null}
        {salon?.phone ? (
          <View style={styles.salonDetailRow}>
            <Ionicons name="call-outline" size={14} color={colors.textTertiary} />
            <Text style={[styles.salonDetail, { color: colors.textSecondary }]}>{salon.phone}</Text>
          </View>
        ) : null}
        {!salon?.address && !salon?.phone && (
          <Text style={[styles.salonDetail, { color: colors.textTertiary }]}>
            Address and phone can be set in Salon Settings
          </Text>
        )}
      </View>

      <View style={[styles.menuSection, { backgroundColor: colors.card }]}>
        {menuItems.map((item, idx) => (
          <Pressable
            key={idx}
            style={({ pressed }) => [
              styles.menuItem,
              idx < menuItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={item.onPress}
          >
            <View style={[styles.menuIconWrap, { backgroundColor: colors.borderSecondary }]}>
              <Ionicons name={item.icon} size={20} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.menuLabel, { color: colors.text }]}>{item.label}</Text>
              {'sub' in item && (
                <Text style={[styles.menuSub, { color: colors.textTertiary }]}>{item.sub}</Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </Pressable>
        ))}
      </View>

      <View style={styles.signOutSection}>
        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            {
              backgroundColor: isDark ? 'rgba(239,68,68,0.15)' : '#FEF2F2',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(239,68,68,0.3)' : '#FEE2E2',
              opacity: pressed ? 0.7 : 1,
            },
          ]}
          onPress={handleLogout}
        >
          <View style={[styles.logoutIconWrap, { backgroundColor: isDark ? 'rgba(239,68,68,0.2)' : '#FEE2E2' }]}>
            <Ionicons name="log-out-outline" size={20} color={colors.error} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.logoutText, { color: colors.error }]}>Sign Out</Text>
            <Text style={[styles.logoutSubtext, { color: isDark ? 'rgba(239,68,68,0.7)' : '#DC2626' }]}>
              Log out of your account
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.error} />
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 24 },
  profileCard: {
    marginHorizontal: 20, borderRadius: 20, padding: 24, alignItems: 'center',
    marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36, justifyContent: 'center',
    alignItems: 'center', marginBottom: 12,
  },
  avatarText: { fontFamily: 'Poppins_700Bold', fontSize: 28 },
  profileName: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  profileEmail: { fontFamily: 'Poppins_400Regular', fontSize: 13, marginTop: 2 },
  rolePill: { marginTop: 10, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 10 },
  roleText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  salonCard: {
    marginHorizontal: 20, borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  salonHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  salonTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  salonDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  salonDetail: { fontFamily: 'Poppins_400Regular', fontSize: 13 },
  menuSection: {
    marginHorizontal: 20, borderRadius: 20, overflow: 'hidden', marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  menuIconWrap: {
    width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  menuLabel: { fontFamily: 'Poppins_500Medium', fontSize: 14, flex: 1 },
  menuSub: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 1 },
  signOutSection: { marginHorizontal: 20, marginTop: 8 },
  logoutButton: {
    borderRadius: 20, padding: 18, flexDirection: 'row',
    alignItems: 'center', gap: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  logoutIconWrap: {
    width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  logoutText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15 },
  logoutSubtext: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
});
