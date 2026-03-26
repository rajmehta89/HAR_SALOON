import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput,
  Platform, Alert, ActivityIndicator, Modal, TouchableOpacity, Switch,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import { getSalon, updateSalon } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

// ─── Types ────────────────────────────────────────────────────────────────────

interface DayHours {
  open: boolean;
  start: string;
  end: string;
}

const DEFAULT_HOURS: DayHours[] = [
  { open: false, start: '09:00', end: '18:00' }, // Sun
  { open: true,  start: '09:00', end: '19:00' }, // Mon
  { open: true,  start: '09:00', end: '19:00' }, // Tue
  { open: true,  start: '09:00', end: '19:00' }, // Wed
  { open: true,  start: '09:00', end: '19:00' }, // Thu
  { open: true,  start: '09:00', end: '19:00' }, // Fri
  { open: true,  start: '09:00', end: '17:00' }, // Sat
];

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const TIME_OPTIONS: string[] = [];
for (let h = 6; h <= 23; h++) {
  TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:00`);
  TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:30`);
}

function fmt12(t: string) {
  if (!t) return '—';
  const [h, m] = t.split(':').map(Number);
  return `${h > 12 ? h - 12 : h === 0 ? 12 : h}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

// ─── Time Picker ──────────────────────────────────────────────────────────────

function TimePicker({
  visible, title, value, onSelect, onClose, colors, primary,
}: {
  visible: boolean; title: string; value: string;
  onSelect: (t: string) => void; onClose: () => void;
  colors: ReturnType<typeof import('@/lib/theme').useTheme>['colors'];
  primary: string;
}) {
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={[styles.pickerSheet, { backgroundColor: colors.card }]}>
          <View style={[styles.pickerHandle, { backgroundColor: colors.border }]} />
          <Text style={[styles.pickerTitle, { color: colors.text }]}>{title}</Text>
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 320 }}>
            {TIME_OPTIONS.map(t => (
              <Pressable
                key={t}
                style={[
                  styles.pickerOption,
                  { borderBottomColor: colors.border },
                  t === value && { backgroundColor: `${primary}12` },
                ]}
                onPress={() => { onSelect(t); onClose(); }}
              >
                <Text style={[styles.pickerOptionText, { color: t === value ? primary : colors.text }]}>
                  {fmt12(t)}
                </Text>
                {t === value && <Ionicons name="checkmark" size={18} color={primary} />}
              </Pressable>
            ))}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function SalonSettingsScreen() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? '';

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [hours, setHours] = useState<DayHours[]>(DEFAULT_HOURS);
  const [picker, setPicker] = useState<{ dayIdx: number; field: 'start' | 'end' } | null>(null);

  const { data: salon, isLoading } = useQuery({
    queryKey: ['salon', salonId],
    queryFn: () => getSalon(salonId),
    enabled: !!salonId,
  });

  useEffect(() => {
    if (salon) {
      setName(salon.name ?? '');
      setAddress(salon.address ?? '');
      setPhone(salon.phone ?? '');
    }
  }, [salon]);

  const updateHour = useCallback((idx: number, patch: Partial<DayHours>) => {
    setHours(prev => prev.map((h, i) => i === idx ? { ...h, ...patch } : h));
  }, []);

  const saveMutation = useMutation({
    mutationFn: () => updateSalon(salonId, {
      name: name.trim(),
      address: address.trim(),
      phone: phone.trim(),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salon'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Saved', 'Salon details updated.');
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not save changes.');
    },
  });

  const canSave = name.trim().length > 0;

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={primary} />
      </View>
    );
  }

  const pickerDay = picker != null ? hours[picker.dayIdx] : null;
  const pickerValue = pickerDay && picker ? pickerDay[picker.field] : '';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, {
        paddingTop: insets.top + webTopInset + 12,
        borderBottomColor: colors.border,
        backgroundColor: colors.card,
      }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Salon Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Basic Info ── */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="business-outline" size={18} color={primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Basic Info</Text>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Salon Name *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Glow & Style Studio"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Address</Text>
            <TextInput
              style={[styles.input, styles.multiline, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              value={address}
              onChangeText={setAddress}
              placeholder="123 Beauty Avenue, Suite 200"
              placeholderTextColor={colors.textTertiary}
              multiline
              textAlignVertical="top"
            />
          </View>

          <View style={[styles.field, { marginBottom: 0 }]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Phone Number</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              placeholderTextColor={colors.textTertiary}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        {/* ── Business Hours ── */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="time-outline" size={18} color={primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Business Hours</Text>
          </View>

          {hours.map((day, idx) => (
            <View
              key={idx}
              style={[
                styles.dayRow,
                idx < 6 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
              ]}
            >
              {/* Day name + open toggle */}
              <View style={styles.dayLeft}>
                <Text style={[styles.dayShort, { color: colors.text }]}>{DAY_SHORT[idx]}</Text>
                <Text style={[styles.dayFull, { color: colors.textSecondary }]}>{DAY_NAMES[idx]}</Text>
              </View>

              {day.open ? (
                <View style={styles.dayRight}>
                  {/* Start time */}
                  <Pressable
                    style={[styles.timeChip, { backgroundColor: isDark ? `${primary}18` : '#FFF0F5', borderColor: `${primary}30` }]}
                    onPress={() => setPicker({ dayIdx: idx, field: 'start' })}
                  >
                    <Text style={[styles.timeChipText, { color: primary }]}>{fmt12(day.start)}</Text>
                  </Pressable>

                  <Text style={[styles.timeSep, { color: colors.textTertiary }]}>–</Text>

                  {/* End time */}
                  <Pressable
                    style={[styles.timeChip, { backgroundColor: isDark ? `${primary}18` : '#FFF0F5', borderColor: `${primary}30` }]}
                    onPress={() => setPicker({ dayIdx: idx, field: 'end' })}
                  >
                    <Text style={[styles.timeChipText, { color: primary }]}>{fmt12(day.end)}</Text>
                  </Pressable>

                  {/* Close toggle */}
                  <Pressable
                    style={[styles.closedBtn, { backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : '#FEF2F2' }]}
                    onPress={() => updateHour(idx, { open: false })}
                  >
                    <Ionicons name="close" size={14} color={colors.error} />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.dayRight}>
                  <View style={[styles.closedPill, { backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : '#FEF2F2' }]}>
                    <Text style={[styles.closedPillText, { color: colors.error }]}>Closed</Text>
                  </View>
                  <Pressable
                    style={[styles.openBtn, { backgroundColor: `${primary}15`, borderColor: `${primary}30` }]}
                    onPress={() => updateHour(idx, { open: true })}
                  >
                    <Ionicons name="add" size={14} color={primary} />
                    <Text style={[styles.openBtnText, { color: primary }]}>Open</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* ── Save Button — inside scroll, always visible ── */}
        <Pressable
          style={[styles.saveBtn, { backgroundColor: primary, opacity: canSave ? 1 : 0.45 }]}
          onPress={() => saveMutation.mutate()}
          disabled={!canSave || saveMutation.isPending}
        >
          {saveMutation.isPending
            ? <ActivityIndicator color="#FFF" size="small" />
            : <>
                <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" />
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </>
          }
        </Pressable>
      </ScrollView>

      {/* Time picker sheet */}
      {picker && (
        <TimePicker
          visible
          title={picker.field === 'start' ? `${DAY_NAMES[picker.dayIdx]} — Opening Time` : `${DAY_NAMES[picker.dayIdx]} — Closing Time`}
          value={pickerValue}
          onSelect={t => { if (picker) updateHour(picker.dayIdx, { [picker.field]: t }); }}
          onClose={() => setPicker(null)}
          colors={colors}
          primary={primary}
        />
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

  content: { padding: 16 },

  card: {
    borderRadius: 20, padding: 18, marginBottom: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15 },

  field: { marginBottom: 14 },
  label: { fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 6 },
  input: {
    fontFamily: 'Poppins_400Regular', fontSize: 14, paddingHorizontal: 14,
    paddingVertical: 12, borderRadius: 12, borderWidth: 1,
  },
  multiline: { height: 76, paddingTop: 12 },

  // Day row
  dayRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, gap: 10,
  },
  dayLeft: { width: 52 },
  dayShort: { fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  dayFull: { fontFamily: 'Poppins_400Regular', fontSize: 10, marginTop: 1 },
  dayRight: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-end' },

  timeChip: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9, borderWidth: 1,
  },
  timeChipText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  timeSep: { fontFamily: 'Poppins_400Regular', fontSize: 14 },

  closedBtn: {
    width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center',
  },
  closedPill: {
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 9,
  },
  closedPillText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  openBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9, borderWidth: 1,
  },
  openBtnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },

  // Save button — inside scroll
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, borderRadius: 16, paddingVertical: 16, marginTop: 4,
  },
  saveBtnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },

  // Time picker
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  pickerSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12, paddingBottom: 36 },
  pickerHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  pickerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, paddingHorizontal: 20, marginBottom: 8 },
  pickerOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerOptionText: { fontFamily: 'Poppins_500Medium', fontSize: 15 },
});
