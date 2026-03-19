import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  Platform, Switch,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/theme';

type NotifSetting = { id: string; label: string; desc: string; icon: keyof typeof Ionicons.glyphMap };

const BOOKING_NOTIFS: NotifSetting[] = [
  { id: 'new_booking', label: 'New Booking', desc: 'When a client books an appointment', icon: 'calendar-outline' },
  { id: 'booking_cancelled', label: 'Booking Cancelled', desc: 'When a client cancels', icon: 'close-circle-outline' },
  { id: 'booking_reminder', label: 'Booking Reminder', desc: '1 hour before each appointment', icon: 'alarm-outline' },
];

const BUSINESS_NOTIFS: NotifSetting[] = [
  { id: 'daily_summary', label: 'Daily Summary', desc: 'End-of-day bookings & revenue recap', icon: 'bar-chart-outline' },
  { id: 'weekly_report', label: 'Weekly Report', desc: 'Every Monday morning', icon: 'stats-chart-outline' },
  { id: 'low_availability', label: 'Low Availability', desc: 'When fewer than 3 slots remain today', icon: 'warning-outline' },
];

export default function NotificationsSettingsScreen() {
  const { colors, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [settings, setSettings] = useState<Record<string, boolean>>({
    new_booking: true,
    booking_cancelled: true,
    booking_reminder: true,
    daily_summary: true,
    weekly_report: false,
    low_availability: false,
  });
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(false);

  const toggle = (id: string) => setSettings(prev => ({ ...prev, [id]: !prev[id] }));

  const renderGroup = (title: string, items: NotifSetting[]) => (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      {items.map((item, idx) => (
        <View
          key={item.id}
          style={[styles.row, idx < items.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
        >
          <View style={[styles.iconWrap, { backgroundColor: settings[item.id] ? `${primary}15` : colors.borderSecondary }]}>
            <Ionicons name={item.icon} size={18} color={settings[item.id] ? primary : colors.textTertiary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>{item.label}</Text>
            <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>{item.desc}</Text>
          </View>
          <Switch
            value={settings[item.id]}
            onValueChange={() => toggle(item.id)}
            trackColor={{ false: colors.border, true: `${primary}60` }}
            thumbColor={settings[item.id] ? primary : colors.textTertiary}
          />
        </View>
      ))}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12, borderBottomColor: colors.border, backgroundColor: colors.card }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Notifications</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Channels */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Channels</Text>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <View style={[styles.iconWrap, { backgroundColor: pushEnabled ? `${primary}15` : colors.borderSecondary }]}>
              <Ionicons name="phone-portrait-outline" size={18} color={pushEnabled ? primary : colors.textTertiary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>Push Notifications</Text>
              <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>Alerts on your device</Text>
            </View>
            <Switch
              value={pushEnabled}
              onValueChange={setPushEnabled}
              trackColor={{ false: colors.border, true: `${primary}60` }}
              thumbColor={pushEnabled ? primary : colors.textTertiary}
            />
          </View>
          <View style={styles.row}>
            <View style={[styles.iconWrap, { backgroundColor: emailEnabled ? `${primary}15` : colors.borderSecondary }]}>
              <Ionicons name="mail-outline" size={18} color={emailEnabled ? primary : colors.textTertiary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>Email Notifications</Text>
              <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>Summaries sent to your email</Text>
            </View>
            <Switch
              value={emailEnabled}
              onValueChange={setEmailEnabled}
              trackColor={{ false: colors.border, true: `${primary}60` }}
              thumbColor={emailEnabled ? primary : colors.textTertiary}
            />
          </View>
        </View>

        {renderGroup('Booking Alerts', BOOKING_NOTIFS)}
        {renderGroup('Business Insights', BUSINESS_NOTIFS)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingBottom: 14, borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, flex: 1, textAlign: 'center' },
  content: { padding: 20, paddingBottom: 60 },
  card: {
    borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 14 },
  iconWrap: { width: 38, height: 38, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  rowLabel: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  rowDesc: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
});
