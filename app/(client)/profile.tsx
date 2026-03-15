import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import * as Haptics from 'expo-haptics';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await logout();
          // Use href to force a complete navigation reset
          router.replace('/');
        },
      },
    ]);
  };

  const menuItems = [
    { icon: 'person-outline' as const, label: 'Personal Information', onPress: () => {} },
    { icon: 'card-outline' as const, label: 'Payment Methods', onPress: () => {} },
    { icon: 'notifications-outline' as const, label: 'Notifications', onPress: () => {} },
    { icon: 'heart-outline' as const, label: 'Favorites', onPress: () => {} },
    { icon: 'help-circle-outline' as const, label: 'Help & Support', onPress: () => {} },
    { icon: 'shield-outline' as const, label: 'Privacy Policy', onPress: () => {} },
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
          <Text style={styles.avatarText}>
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </Text>
        </View>
        <Text style={[styles.profileName, { color: colors.text }]}>{user?.name}</Text>
        <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{user?.email}</Text>
        <View style={[styles.rolePill, { backgroundColor: isDark ? 'rgba(78,205,196,0.15)' : '#F0FDFB' }]}>
          <Text style={[styles.roleText, { color: Colors.secondary }]}>Client</Text>
        </View>
      </View>

      <View style={[styles.loyaltyCard, { backgroundColor: colors.card }]}>
        <View style={styles.loyaltyHeader}>
          <Ionicons name="diamond" size={20} color={Colors.primary} />
          <Text style={[styles.loyaltyTitle, { color: colors.text }]}>Loyalty Points</Text>
        </View>
        <Text style={[styles.pointsValue, { color: Colors.primary }]}>
          {user?.loyaltyPoints || 0}
        </Text>
        <Text style={[styles.pointsLabel, { color: colors.textSecondary }]}>
          Earn 10 points per booking
        </Text>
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
            <View style={[styles.menuIconWrap, { backgroundColor: isDark ? '#2D2D44' : '#F9FAFB' }]}>
              <Ionicons name={item.icon} size={20} color={colors.textSecondary} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.text }]}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </Pressable>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.logoutButton,
          { backgroundColor: isDark ? 'rgba(239,68,68,0.1)' : '#FEF2F2', opacity: pressed ? 0.7 : 1 },
        ]}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={20} color="#EF4444" />
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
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
  avatarText: {
    fontFamily: 'Poppins_700Bold', fontSize: 28, color: Colors.primary,
  },
  profileName: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  profileEmail: { fontFamily: 'Poppins_400Regular', fontSize: 13, marginTop: 2 },
  rolePill: {
    marginTop: 10, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 10,
  },
  roleText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  loyaltyCard: {
    marginHorizontal: 20, borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  loyaltyHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  loyaltyTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15 },
  pointsValue: { fontFamily: 'Poppins_700Bold', fontSize: 32 },
  pointsLabel: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  menuSection: {
    marginHorizontal: 20, borderRadius: 20, overflow: 'hidden', marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12,
  },
  menuIconWrap: {
    width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  menuLabel: { fontFamily: 'Poppins_500Medium', fontSize: 14, flex: 1 },
  logoutButton: {
    marginHorizontal: 20, borderRadius: 16, padding: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  logoutText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#EF4444' },
});
