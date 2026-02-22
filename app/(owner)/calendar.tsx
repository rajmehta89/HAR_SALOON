import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getBookings, getTimeSlots, toggleTimeSlot, type Booking } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

export default function OwnerCalendar() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings', 'salon'],
    queryFn: () => getBookings({ salonId: 'salon-1' }),
  });

  const { data: timeSlots = [], isLoading: loadingSlots } = useQuery({
    queryKey: ['timeSlots', selectedDate],
    queryFn: () => getTimeSlots('salon-1', selectedDate),
    enabled: !!selectedDate,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ date, time }: { date: string; time: string }) =>
      toggleTimeSlot('salon-1', date, time),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['timeSlots'] }),
  });

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: { date: string; day: number; isCurrentMonth: boolean; bookingCount: number }[] = [];

    for (let i = 0; i < firstDay; i++) {
      days.push({ date: '', day: 0, isCurrentMonth: false, bookingCount: 0 });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const count = bookings.filter(b => b.date === dateStr && b.status !== 'cancelled').length;
      days.push({ date: dateStr, day: d, isCurrentMonth: true, bookingCount: count });
    }

    return days;
  }, [currentMonth, bookings]);

  const selectedBookings = bookings.filter(b => b.date === selectedDate && b.status !== 'cancelled');

  const changeMonth = (dir: number) => {
    const d = new Date(currentMonth);
    d.setMonth(d.getMonth() + dir);
    setCurrentMonth(d);
  };

  const formatTime = (time: string) => {
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Calendar</Text>
      </View>

      <View style={[styles.calendarCard, { backgroundColor: colors.card }]}>
        <View style={styles.monthNav}>
          <Pressable onPress={() => changeMonth(-1)}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={[styles.monthLabel, { color: colors.text }]}>
            {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Text>
          <Pressable onPress={() => changeMonth(1)}>
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {weekDays.map((d, i) => (
            <Text key={i} style={[styles.weekDay, { color: colors.textTertiary }]}>{d}</Text>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {calendarDays.map((d, i) => (
            <Pressable
              key={i}
              style={[
                styles.dayCell,
                d.date === selectedDate && { backgroundColor: Colors.primary },
              ]}
              onPress={() => {
                if (d.isCurrentMonth) {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedDate(d.date);
                }
              }}
              disabled={!d.isCurrentMonth}
            >
              {d.isCurrentMonth && (
                <>
                  <Text style={[
                    styles.dayText,
                    { color: d.date === selectedDate ? '#FFF' : colors.text },
                    d.date === new Date().toISOString().split('T')[0] && d.date !== selectedDate && { color: Colors.primary },
                  ]}>
                    {d.day}
                  </Text>
                  {d.bookingCount > 0 && (
                    <View style={[
                      styles.bookingDot,
                      { backgroundColor: d.date === selectedDate ? '#FFF' : Colors.primary },
                    ]} />
                  )}
                </>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {selectedDate === new Date().toISOString().split('T')[0] ? 'Today' : 
            new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
          }
        </Text>

        {selectedBookings.length === 0 ? (
          <View style={[styles.emptyDay, { backgroundColor: colors.card }]}>
            <Ionicons name="calendar-outline" size={32} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No bookings on this day</Text>
          </View>
        ) : (
          selectedBookings.map(b => (
            <View key={b.id} style={[styles.bookingItem, { backgroundColor: colors.card }]}>
              <View style={[styles.timeBadge, { backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5' }]}>
                <Text style={[styles.timeBadgeText, { color: Colors.primary }]}>{formatTime(b.time)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.bookingService, { color: colors.text }]}>{b.serviceName}</Text>
                <Text style={[styles.bookingClient, { color: colors.textSecondary }]}>
                  {b.clientName} - {b.stylistName}
                </Text>
              </View>
              <Text style={[styles.bookingPrice, { color: colors.text }]}>${b.price}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Time Slots</Text>
          <Text style={[styles.sectionHint, { color: colors.textTertiary }]}>Tap to block/unblock</Text>
        </View>
        {loadingSlots ? (
          <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
        ) : (
          <View style={styles.slotGrid}>
            {timeSlots.map(slot => (
              <Pressable
                key={slot.id}
                style={[
                  styles.slotChip,
                  {
                    backgroundColor: slot.isAvailable
                      ? (isDark ? 'rgba(78,205,196,0.15)' : '#F0FDFB')
                      : (isDark ? 'rgba(239,68,68,0.1)' : '#FEF2F2'),
                    borderColor: slot.isAvailable ? Colors.secondary : '#EF4444',
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  toggleMutation.mutate({ date: selectedDate, time: slot.time });
                }}
              >
                <Text style={[styles.slotText, {
                  color: slot.isAvailable ? Colors.secondary : '#EF4444',
                }]}>{formatTime(slot.time)}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 24 },
  calendarCard: {
    marginHorizontal: 20, borderRadius: 20, padding: 16, marginBottom: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  monthNav: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 16, paddingHorizontal: 4,
  },
  monthLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  weekRow: { flexDirection: 'row', marginBottom: 8 },
  weekDay: {
    flex: 1, textAlign: 'center', fontFamily: 'Poppins_500Medium', fontSize: 12,
  },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.28%' as any, aspectRatio: 1, justifyContent: 'center', alignItems: 'center',
    borderRadius: 12,
  },
  dayText: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  bookingDot: { width: 5, height: 5, borderRadius: 2.5, marginTop: 2 },
  section: { paddingHorizontal: 20, marginTop: 16 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, marginBottom: 12 },
  sectionHint: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  emptyDay: {
    borderRadius: 16, padding: 24, alignItems: 'center', gap: 8,
  },
  emptyText: { fontFamily: 'Poppins_400Regular', fontSize: 13 },
  bookingItem: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14,
    marginBottom: 8, gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  timeBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  timeBadgeText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12 },
  bookingService: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  bookingClient: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  bookingPrice: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: {
    paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1,
  },
  slotText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
});
