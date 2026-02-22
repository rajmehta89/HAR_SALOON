import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator,
  Alert, Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import {
  getServices, getTimeSlots, getStylists, createBooking, addNotification,
} from '@/lib/storage';
import * as Haptics from 'expo-haptics';

export default function BookingScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [selectedStylist, setSelectedStylist] = useState<string>('');
  const [showStylists, setShowStylists] = useState(false);

  const { data: services = [] } = useQuery({
    queryKey: ['services'],
    queryFn: () => getServices('salon-1'),
  });

  const service = services.find(s => s.id === serviceId);

  const dates = useMemo(() => {
    const result = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      result.push({
        dateStr: d.toISOString().split('T')[0],
        dayName: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthStr: d.toLocaleDateString('en-US', { month: 'short' }),
      });
    }
    return result;
  }, []);

  const { data: timeSlots = [], isLoading: loadingSlots } = useQuery({
    queryKey: ['timeSlots', selectedDate],
    queryFn: () => getTimeSlots('salon-1', selectedDate),
    enabled: !!selectedDate,
  });

  const stylists = getStylists();

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!service || !user || !selectedDate || !selectedTime || !selectedStylist) return;
      await createBooking({
        clientId: user.id,
        clientName: user.name,
        salonId: 'salon-1',
        serviceId: service.id,
        serviceName: service.name,
        stylistName: selectedStylist,
        date: selectedDate,
        time: selectedTime,
        duration: service.durationMinutes,
        price: service.price,
        status: 'confirmed',
        rating: null,
      });
      await addNotification({
        userId: 'owner-1',
        title: 'New Booking',
        message: `${user.name} booked ${service.name} on ${selectedDate} at ${selectedTime}`,
        read: false,
      });
      await addNotification({
        userId: user.id,
        title: 'Booking Confirmed',
        message: `Your ${service.name} appointment is confirmed for ${selectedDate} at ${selectedTime}`,
        read: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['timeSlots'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: '/booking/confirmed',
        params: {
          serviceName: service?.name || '',
          date: selectedDate,
          time: selectedTime,
          stylist: selectedStylist,
          price: String(service?.price || 0),
        },
      });
    },
  });

  const handleConfirm = () => {
    if (!selectedDate || !selectedTime || !selectedStylist) {
      Alert.alert('Missing Info', 'Please select a date, time, and stylist.');
      return;
    }
    bookMutation.mutate();
  };

  const formatTime = (time: string) => {
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  if (!service) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const canBook = selectedDate && selectedTime && selectedStylist;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Book Appointment</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <View style={[styles.serviceInfo, { backgroundColor: colors.card }]}>
          <View style={[styles.serviceIcon, { backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5' }]}>
            <Ionicons name="sparkles" size={28} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.serviceName, { color: colors.text }]}>{service.name}</Text>
            <Text style={[styles.serviceDesc, { color: colors.textSecondary }]}>{service.description}</Text>
            <View style={styles.serviceMetaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={14} color={colors.textTertiary} />
                <Text style={[styles.metaText, { color: colors.textTertiary }]}>{service.durationMinutes}min</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text style={[styles.metaText, { color: colors.textTertiary }]}>{service.rating}</Text>
              </View>
            </View>
          </View>
          <Text style={[styles.servicePrice, { color: Colors.primary }]}>${service.price}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateScroll}>
            {dates.map(d => (
              <Pressable
                key={d.dateStr}
                style={[
                  styles.dateCard,
                  {
                    backgroundColor: selectedDate === d.dateStr ? Colors.primary : colors.card,
                    borderColor: selectedDate === d.dateStr ? Colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedDate(d.dateStr);
                  setSelectedTime('');
                }}
              >
                <Text style={[styles.dateDayName, {
                  color: selectedDate === d.dateStr ? '#FFF' : colors.textSecondary,
                }]}>{d.dayName}</Text>
                <Text style={[styles.dateDayNum, {
                  color: selectedDate === d.dateStr ? '#FFF' : colors.text,
                }]}>{d.dayNum}</Text>
                <Text style={[styles.dateMonth, {
                  color: selectedDate === d.dateStr ? 'rgba(255,255,255,0.8)' : colors.textTertiary,
                }]}>{d.monthStr}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {selectedDate && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Time</Text>
            {loadingSlots ? (
              <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
            ) : (
              <View style={styles.timeGrid}>
                {timeSlots.map(slot => (
                  <Pressable
                    key={slot.id}
                    style={[
                      styles.timeSlot,
                      {
                        backgroundColor: !slot.isAvailable
                          ? (isDark ? '#1A1A2E' : '#F3F4F6')
                          : selectedTime === slot.time
                            ? Colors.primary
                            : colors.card,
                        borderColor: !slot.isAvailable
                          ? 'transparent'
                          : selectedTime === slot.time
                            ? Colors.primary
                            : colors.border,
                        opacity: slot.isAvailable ? 1 : 0.4,
                      },
                    ]}
                    onPress={() => {
                      if (slot.isAvailable) {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSelectedTime(slot.time);
                      }
                    }}
                    disabled={!slot.isAvailable}
                  >
                    <Text style={[styles.timeText, {
                      color: !slot.isAvailable
                        ? colors.textTertiary
                        : selectedTime === slot.time
                          ? '#FFF'
                          : colors.text,
                    }]}>{formatTime(slot.time)}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Stylist</Text>
          <View style={styles.stylistGrid}>
            {stylists.map(s => (
              <Pressable
                key={s}
                style={[
                  styles.stylistCard,
                  {
                    backgroundColor: selectedStylist === s ? Colors.primary : colors.card,
                    borderColor: selectedStylist === s ? Colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedStylist(s);
                }}
              >
                <View style={[styles.stylistAvatar, {
                  backgroundColor: selectedStylist === s ? 'rgba(255,255,255,0.3)' : (isDark ? '#2D2D44' : '#F9FAFB'),
                }]}>
                  <Text style={[styles.stylistInitial, {
                    color: selectedStylist === s ? '#FFF' : Colors.primary,
                  }]}>{s.charAt(0)}</Text>
                </View>
                <Text style={[styles.stylistName, {
                  color: selectedStylist === s ? '#FFF' : colors.text,
                }]}>{s}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, {
        backgroundColor: colors.card,
        paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16),
      }]}>
        <View>
          <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Total</Text>
          <Text style={[styles.totalPrice, { color: colors.text }]}>${service.price}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.confirmBtn,
            !canBook && styles.confirmBtnDisabled,
            { opacity: pressed && canBook ? 0.9 : 1 },
          ]}
          onPress={handleConfirm}
          disabled={!canBook || bookMutation.isPending}
        >
          <LinearGradient
            colors={canBook ? [Colors.primary, Colors.primaryDark] : ['#CCC', '#BBB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.confirmGradient}
          >
            {bookMutation.isPending ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.confirmText}>Confirm Booking</Text>
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12,
  },
  backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 17 },
  serviceInfo: {
    marginHorizontal: 20, borderRadius: 20, padding: 18, flexDirection: 'row',
    alignItems: 'flex-start', gap: 14, marginBottom: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  serviceIcon: {
    width: 52, height: 52, borderRadius: 18, justifyContent: 'center', alignItems: 'center',
  },
  serviceName: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  serviceDesc: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  serviceMetaRow: { flexDirection: 'row', gap: 14, marginTop: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  servicePrice: { fontFamily: 'Poppins_700Bold', fontSize: 20 },
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, marginBottom: 12 },
  dateScroll: { gap: 10 },
  dateCard: {
    width: 72, paddingVertical: 14, borderRadius: 18, alignItems: 'center',
    borderWidth: 1.5,
  },
  dateDayName: { fontFamily: 'Poppins_500Medium', fontSize: 11 },
  dateDayNum: { fontFamily: 'Poppins_700Bold', fontSize: 20, marginVertical: 2 },
  dateMonth: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  timeGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
  },
  timeSlot: {
    paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1,
  },
  timeText: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
  stylistGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stylistCard: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14,
    borderRadius: 16, borderWidth: 1.5, gap: 10,
  },
  stylistAvatar: {
    width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center',
  },
  stylistInitial: { fontFamily: 'Poppins_700Bold', fontSize: 15 },
  stylistName: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08, shadowRadius: 12, elevation: 10,
  },
  totalLabel: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  totalPrice: { fontFamily: 'Poppins_700Bold', fontSize: 22 },
  confirmBtn: { flex: 1, marginLeft: 20, borderRadius: 16, overflow: 'hidden' },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmGradient: {
    paddingVertical: 16, alignItems: 'center', borderRadius: 16,
  },
  confirmText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },
});
