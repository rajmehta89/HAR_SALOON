import React, { useMemo, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  Platform, Alert, ActivityIndicator, Modal,
  TouchableOpacity, Switch,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import { getBookings, getStaffSchedules, upsertStaffSchedule, type StaffDaySchedule } from '@/lib/storage';
import Colors from '@/constants/colors';

// ─── Constants ───────────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#FF6B9D', '#4ECDC4', '#8B5CF6', '#F59E0B', '#10B981', '#EC4899'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TIME_OPTIONS: string[] = [];
for (let h = 6; h <= 22; h++) {
  TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:00`);
  TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:30`);
}

function fmt12(t: string) {
  if (!t) return '—';
  const [h, m] = t.split(':').map(Number);
  return `${h > 12 ? h - 12 : h === 0 ? 12 : h}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function defaultSchedules(salonId: string, stylistName: string): StaffDaySchedule[] {
  return DAYS.map((_, i) => ({
    salonId,
    stylistName,
    dayOfWeek: i,
    isOff: i === 0, // Sun off by default
    startTime: '09:00',
    endTime: '18:00',
    breakStart: '13:00',
    breakEnd: '14:00',
  }));
}

// ─── Time Picker Modal ────────────────────────────────────────────────────────
function TimePicker({
  visible,
  title,
  value,
  onSelect,
  onClose,
  colors,
  primary,
}: {
  visible: boolean;
  title: string;
  value: string;
  onSelect: (t: string) => void;
  onClose: () => void;
  colors: ReturnType<typeof import('@/lib/theme').useTheme>['colors'];
  primary: string;
}) {
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <TouchableOpacity style={styles.pickerOverlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={[styles.pickerSheet, { backgroundColor: colors.card }]}>
          <View style={[styles.pickerHandle, { backgroundColor: colors.border }]} />
          <Text style={[styles.pickerTitle, { color: colors.text }]}>{title}</Text>
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 300 }}>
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

// ─── Shift Editor Modal ───────────────────────────────────────────────────────
function ShiftEditor({
  visible,
  staffName,
  salonId,
  avatarColor,
  onClose,
  colors,
  primary,
  isDark,
}: {
  visible: boolean;
  staffName: string;
  salonId: string;
  avatarColor: string;
  onClose: () => void;
  colors: ReturnType<typeof import('@/lib/theme').useTheme>['colors'];
  primary: string;
  isDark: boolean;
}) {
  const queryClient = useQueryClient();

  const { data: savedSchedules = [], isLoading } = useQuery({
    queryKey: ['staff-schedules', salonId, staffName],
    queryFn: () => getStaffSchedules(salonId, staffName),
    enabled: visible && !!salonId && !!staffName,
  });

  // Local editable copy — seeded from DB or defaults
  const [schedules, setSchedules] = useState<StaffDaySchedule[]>([]);
  const [picker, setPicker] = useState<{
    dayIdx: number;
    field: 'startTime' | 'endTime' | 'breakStart' | 'breakEnd';
  } | null>(null);

  // Sync when data loads
  React.useEffect(() => {
    if (!visible) return;
    if (savedSchedules.length === 7) {
      setSchedules(savedSchedules);
    } else {
      // Merge saved rows with defaults for missing days
      const defaults = defaultSchedules(salonId, staffName);
      const merged = defaults.map(def => {
        const saved = savedSchedules.find(s => s.dayOfWeek === def.dayOfWeek);
        return saved ?? def;
      });
      setSchedules(merged);
    }
  }, [savedSchedules, visible, salonId, staffName]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      for (const s of schedules) {
        await upsertStaffSchedule(s);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-schedules', salonId, staffName] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not save schedule.');
    },
  });

  const update = useCallback((dayIdx: number, patch: Partial<StaffDaySchedule>) => {
    setSchedules(prev => prev.map((s, i) => i === dayIdx ? { ...s, ...patch } : s));
  }, []);

  const pickerDay = picker != null ? schedules[picker.dayIdx] : null;
  const pickerValue = pickerDay && picker ? (pickerDay[picker.field] as string) || '' : '';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.editorContainer, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.editorHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} style={styles.editorBack}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
          <View style={styles.editorTitleRow}>
            <View style={[styles.editorAvatar, { backgroundColor: `${avatarColor}20` }]}>
              <Text style={[styles.editorAvatarText, { color: avatarColor }]}>
                {staffName.charAt(0)}
              </Text>
            </View>
            <View>
              <Text style={[styles.editorTitle, { color: colors.text }]}>{staffName}</Text>
              <Text style={[styles.editorSubtitle, { color: colors.textSecondary }]}>Weekly Schedule</Text>
            </View>
          </View>
          <Pressable
            style={[styles.editorSaveBtn, { backgroundColor: primary }]}
            onPress={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending
              ? <ActivityIndicator size="small" color="#FFF" />
              : <Text style={styles.editorSaveBtnText}>Save</Text>
            }
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.editorContent} showsVerticalScrollIndicator={false}>
            {/* Legend */}
            <View style={styles.legendRow}>
              {[
                { color: primary, label: 'Working' },
                { color: '#F59E0B', label: 'Break' },
                { color: colors.error, label: 'Day Off' },
              ].map(l => (
                <View key={l.label} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                  <Text style={[styles.legendText, { color: colors.textSecondary }]}>{l.label}</Text>
                </View>
              ))}
            </View>

            {schedules.map((day, idx) => (
              <View
                key={idx}
                style={[
                  styles.dayCard,
                  {
                    backgroundColor: colors.card,
                    borderLeftColor: day.isOff ? colors.error : primary,
                  },
                ]}
              >
                {/* Day header row */}
                <View style={styles.dayHeaderRow}>
                  <View style={styles.dayLabelWrap}>
                    <Text style={[styles.dayName, { color: colors.text }]}>{FULL_DAYS[idx]}</Text>
                    {!day.isOff && (
                      <Text style={[styles.dayHoursSummary, { color: colors.textSecondary }]}>
                        {fmt12(day.startTime)} – {fmt12(day.endTime)}
                        {day.breakStart ? ` · Break ${fmt12(day.breakStart)}` : ''}
                      </Text>
                    )}
                    {day.isOff && (
                      <Text style={[styles.dayOffLabel, { color: colors.error }]}>Day Off</Text>
                    )}
                  </View>
                  <Switch
                    value={!day.isOff}
                    onValueChange={v => update(idx, { isOff: !v })}
                    trackColor={{ false: `${colors.error}50`, true: `${primary}60` }}
                    thumbColor={!day.isOff ? primary : colors.error}
                  />
                </View>

                {/* Time pickers — only when working */}
                {!day.isOff && (
                  <>
                    <View style={[styles.timesRow, { borderTopColor: colors.border }]}>
                      {/* Start */}
                      <Pressable
                        style={[styles.timeBtn, { backgroundColor: isDark ? `${primary}15` : '#FFF0F5' }]}
                        onPress={() => setPicker({ dayIdx: idx, field: 'startTime' })}
                      >
                        <Ionicons name="play-outline" size={13} color={primary} />
                        <Text style={[styles.timeBtnLabel, { color: colors.textSecondary }]}>Start</Text>
                        <Text style={[styles.timeBtnValue, { color: primary }]}>{fmt12(day.startTime)}</Text>
                      </Pressable>

                      <View style={[styles.timeDash, { backgroundColor: colors.border }]} />

                      {/* End */}
                      <Pressable
                        style={[styles.timeBtn, { backgroundColor: isDark ? `${primary}15` : '#FFF0F5' }]}
                        onPress={() => setPicker({ dayIdx: idx, field: 'endTime' })}
                      >
                        <Ionicons name="stop-outline" size={13} color={primary} />
                        <Text style={[styles.timeBtnLabel, { color: colors.textSecondary }]}>End</Text>
                        <Text style={[styles.timeBtnValue, { color: primary }]}>{fmt12(day.endTime)}</Text>
                      </Pressable>
                    </View>

                    {/* Break row */}
                    <View style={[styles.breakRow, { borderTopColor: colors.border }]}>
                      <View style={styles.breakLabelRow}>
                        <Ionicons name="cafe-outline" size={14} color="#F59E0B" />
                        <Text style={[styles.breakLabel, { color: colors.textSecondary }]}>Break</Text>
                      </View>
                      <View style={styles.breakTimes}>
                        <Pressable
                          style={[
                            styles.breakTimeBtn,
                            { borderColor: colors.border, backgroundColor: colors.background },
                          ]}
                          onPress={() => setPicker({ dayIdx: idx, field: 'breakStart' })}
                        >
                          <Text style={[styles.breakTimeBtnText, { color: day.breakStart ? '#F59E0B' : colors.textTertiary }]}>
                            {day.breakStart ? fmt12(day.breakStart) : 'None'}
                          </Text>
                        </Pressable>
                        {!!day.breakStart && (
                          <>
                            <Text style={[styles.breakDash, { color: colors.textTertiary }]}>–</Text>
                            <Pressable
                              style={[
                                styles.breakTimeBtn,
                                { borderColor: colors.border, backgroundColor: colors.background },
                              ]}
                              onPress={() => setPicker({ dayIdx: idx, field: 'breakEnd' })}
                            >
                              <Text style={[styles.breakTimeBtnText, { color: '#F59E0B' }]}>
                                {day.breakEnd ? fmt12(day.breakEnd) : 'Set end'}
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() => update(idx, { breakStart: '', breakEnd: '' })}
                              style={styles.breakClear}
                            >
                              <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
                            </Pressable>
                          </>
                        )}
                      </View>
                    </View>
                  </>
                )}
              </View>
            ))}

            {/* Weekly summary */}
            <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.summaryTitle, { color: colors.text }]}>Weekly Summary</Text>
              <View style={styles.summaryChips}>
                {(() => {
                  const workDays = schedules.filter(s => !s.isOff).length;
                  const offDays = 7 - workDays;
                  const breakDays = schedules.filter(s => !s.isOff && !!s.breakStart).length;
                  return (
                    <>
                      <View style={[styles.summaryChip, { backgroundColor: `${primary}15` }]}>
                        <Text style={[styles.summaryChipText, { color: primary }]}>{workDays} work days</Text>
                      </View>
                      <View style={[styles.summaryChip, { backgroundColor: `${colors.error}15` }]}>
                        <Text style={[styles.summaryChipText, { color: colors.error }]}>{offDays} off days</Text>
                      </View>
                      <View style={[styles.summaryChip, { backgroundColor: 'rgba(245,158,11,0.15)' }]}>
                        <Text style={[styles.summaryChipText, { color: '#F59E0B' }]}>{breakDays} breaks</Text>
                      </View>
                    </>
                  );
                })()}
              </View>
            </View>
          </ScrollView>
        )}
      </View>

      {/* Time picker sheet */}
      {picker && (
        <TimePicker
          visible
          title={
            picker.field === 'startTime' ? 'Shift Start'
            : picker.field === 'endTime' ? 'Shift End'
            : picker.field === 'breakStart' ? 'Break Start'
            : 'Break End'
          }
          value={pickerValue}
          onSelect={t => {
            if (picker) update(picker.dayIdx, { [picker.field]: t });
          }}
          onClose={() => setPicker(null)}
          colors={colors}
          primary={primary}
        />
      )}
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function StaffManagementScreen() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? '';

  const [editingStaff, setEditingStaff] = useState<{ name: string; color: string } | null>(null);

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', 'salon', salonId],
    queryFn: () => getBookings({ salonId }),
    enabled: !!salonId,
  });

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

  const formatDate = (d: string) =>
    new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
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
              <Text style={[styles.emptyHint, { color: colors.textTertiary }]}>
                Staff will appear here once bookings are made
              </Text>
            </View>
          ) : (
            <>
              <Text style={[styles.listTitle, { color: colors.text }]}>Team Members</Text>
              {staff.map((member, idx) => {
                const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                return (
                  <View key={member.name} style={[styles.staffCard, { backgroundColor: colors.card }]}>
                    {/* Avatar + info */}
                    <View style={[styles.avatar, { backgroundColor: `${color}20` }]}>
                      <Text style={[styles.avatarText, { color }]}>{member.name.charAt(0)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.staffName, { color: colors.text }]}>{member.name}</Text>
                      <Text style={[styles.staffMeta, { color: colors.textSecondary }]}>
                        Last active: {formatDate(member.lastActive)}
                      </Text>
                    </View>

                    {/* Stats + schedule button */}
                    <View style={styles.staffRight}>
                      <View style={styles.staffStats}>
                        <View style={[styles.statPill, { backgroundColor: isDark ? 'rgba(78,205,196,0.15)' : '#F0FDFB' }]}>
                          <Text style={[styles.statPillText, { color: Colors.secondary }]}>
                            {member.bookings} bookings
                          </Text>
                        </View>
                        <Text style={[styles.staffRevenue, { color: primary }]}>₹{member.revenue}</Text>
                      </View>
                      <Pressable
                        style={[styles.scheduleBtn, { backgroundColor: `${primary}15`, borderColor: `${primary}30` }]}
                        onPress={() => setEditingStaff({ name: member.name, color })}
                      >
                        <Ionicons name="time-outline" size={14} color={primary} />
                        <Text style={[styles.scheduleBtnText, { color: primary }]}>Schedule</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </>
          )}

          {/* Invite card */}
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

      {/* Shift editor */}
      {editingStaff && (
        <ShiftEditor
          visible
          staffName={editingStaff.name}
          salonId={salonId}
          avatarColor={editingStaff.color}
          onClose={() => setEditingStaff(null)}
          colors={colors}
          primary={primary}
          isDark={isDark}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingBottom: 14, borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, flex: 1, textAlign: 'center' },
  addBtn: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },

  // List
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
  staffRight: { alignItems: 'flex-end', gap: 8 },
  staffStats: { alignItems: 'flex-end', gap: 4 },
  statPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statPillText: { fontFamily: 'Poppins_500Medium', fontSize: 11 },
  staffRevenue: { fontFamily: 'Poppins_700Bold', fontSize: 14 },
  scheduleBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1,
  },
  scheduleBtnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 11 },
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

  // Shift editor modal
  editorContainer: { flex: 1 },
  editorHeader: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 20, paddingBottom: 14, borderBottomWidth: 1, gap: 12,
  },
  editorBack: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  editorTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  editorAvatar: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  editorAvatarText: { fontFamily: 'Poppins_700Bold', fontSize: 16 },
  editorTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  editorSubtitle: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  editorSaveBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 10 },
  editorSaveBtnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#FFF' },
  editorContent: { padding: 16, paddingBottom: 60 },

  // Legend
  legendRow: { flexDirection: 'row', gap: 16, marginBottom: 16, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: 'Poppins_400Regular', fontSize: 12 },

  // Day card
  dayCard: {
    borderRadius: 16, marginBottom: 10, overflow: 'hidden',
    borderLeftWidth: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  dayHeaderRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  dayLabelWrap: { flex: 1, gap: 2 },
  dayName: { fontFamily: 'Poppins_600SemiBold', fontSize: 15 },
  dayHoursSummary: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  dayOffLabel: { fontFamily: 'Poppins_500Medium', fontSize: 12 },

  // Time row
  timesRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 8,
  },
  timeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
  },
  timeBtnLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  timeBtnValue: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, flex: 1, textAlign: 'right' },
  timeDash: { width: 12, height: 1 },

  // Break row
  breakRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 12,
  },
  breakLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5, width: 64 },
  breakLabel: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  breakTimes: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  breakTimeBtn: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1,
  },
  breakTimeBtnText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  breakDash: { fontFamily: 'Poppins_400Regular', fontSize: 14 },
  breakClear: { padding: 2 },

  // Summary card
  summaryCard: {
    borderRadius: 16, padding: 16, marginTop: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  summaryTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, marginBottom: 10 },
  summaryChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summaryChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10 },
  summaryChipText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },

  // Time picker sheet
  pickerOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingTop: 12, paddingBottom: 32,
  },
  pickerHandle: {
    width: 40, height: 4, borderRadius: 2,
    alignSelf: 'center', marginBottom: 12,
  },
  pickerTitle: {
    fontFamily: 'Poppins_600SemiBold', fontSize: 16,
    paddingHorizontal: 20, marginBottom: 8,
  },
  pickerOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerOptionText: { fontFamily: 'Poppins_500Medium', fontSize: 15 },
});
