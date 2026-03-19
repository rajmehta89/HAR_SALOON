import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput,
  Platform, Alert, ActivityIndicator, KeyboardAvoidingView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import { getSalon, updateSalon } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

export default function SalonSettingsScreen() {
  const { user } = useAuth();
  const { colors, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const salonId = user?.salonId ?? '';

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');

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

  const saveMutation = useMutation({
    mutationFn: () => updateSalon(salonId, { name: name.trim(), address: address.trim(), phone: phone.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salon'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Saved', 'Salon details updated successfully.');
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

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12, borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Salon Settings</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Basic Info</Text>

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

            <View style={styles.field}>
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

          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Business Hours</Text>
            {['Monday–Friday', 'Saturday', 'Sunday'].map((day, i) => (
              <View key={day} style={[styles.hoursRow, i < 2 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                <Text style={[styles.hoursDay, { color: colors.text }]}>{day}</Text>
                <Text style={[styles.hoursTime, { color: i === 2 ? colors.error : colors.textSecondary }]}>
                  {i === 0 ? '9:00 AM – 7:00 PM' : i === 1 ? '9:00 AM – 5:00 PM' : 'Closed'}
                </Text>
              </View>
            ))}
            <Text style={[styles.hint, { color: colors.textTertiary }]}>Custom hours editing coming soon</Text>
          </View>
        </ScrollView>

        <View style={[styles.footer, { backgroundColor: colors.card, paddingBottom: insets.bottom + 16 }]}>
          <Pressable
            style={[styles.saveBtn, { backgroundColor: primary, opacity: canSave ? 1 : 0.5 }]}
            onPress={() => saveMutation.mutate()}
            disabled={!canSave || saveMutation.isPending}
          >
            {saveMutation.isPending
              ? <ActivityIndicator color="#FFF" size="small" />
              : <Text style={styles.saveBtnText}>Save Changes</Text>
            }
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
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
  content: { padding: 20, paddingBottom: 120 },
  card: {
    borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, marginBottom: 16 },
  field: { marginBottom: 16 },
  label: { fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 6 },
  input: {
    fontFamily: 'Poppins_400Regular', fontSize: 14, paddingHorizontal: 14,
    paddingVertical: 12, borderRadius: 12, borderWidth: 1,
  },
  multiline: { height: 80, paddingTop: 12 },
  hoursRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  hoursDay: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  hoursTime: { fontFamily: 'Poppins_400Regular', fontSize: 13 },
  hint: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 10 },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 8,
  },
  saveBtn: { borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  saveBtnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },
});
