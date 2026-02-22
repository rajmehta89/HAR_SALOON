import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert,
  Platform, ActivityIndicator, KeyboardAvoidingView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getServices, addService, updateService } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

const CATEGORIES = ['Hair', 'Skin', 'Nails', 'Beauty', 'Wellness'];
const ICONS = [
  { name: 'cut-outline', label: 'Scissors' },
  { name: 'sparkles-outline', label: 'Sparkles' },
  { name: 'color-palette-outline', label: 'Palette' },
  { name: 'brush-outline', label: 'Brush' },
  { name: 'eye-outline', label: 'Eye' },
  { name: 'leaf-outline', label: 'Leaf' },
  { name: 'flash-outline', label: 'Flash' },
  { name: 'heart-outline', label: 'Heart' },
];

export default function EditServiceScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const isEditing = !!params.id;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [category, setCategory] = useState('Hair');
  const [icon, setIcon] = useState('sparkles-outline');

  const { data: services = [] } = useQuery({
    queryKey: ['services'],
    queryFn: () => getServices('salon-1'),
  });

  useEffect(() => {
    if (isEditing) {
      const svc = services.find(s => s.id === params.id);
      if (svc) {
        setName(svc.name);
        setDescription(svc.description);
        setPrice(String(svc.price));
        setDuration(String(svc.durationMinutes));
        setCategory(svc.category);
        setIcon(svc.icon);
      }
    }
  }, [isEditing, services, params.id]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const data = {
        salonId: 'salon-1',
        name: name.trim(),
        description: description.trim(),
        price: parseFloat(price) || 0,
        durationMinutes: parseInt(duration) || 30,
        category,
        icon,
        rating: 4.5,
      };
      if (isEditing && params.id) {
        await updateService(params.id, data);
      } else {
        await addService(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    },
  });

  const handleSave = () => {
    if (!name.trim() || !price || !duration) {
      Alert.alert('Missing Info', 'Please fill in the name, price, and duration.');
      return;
    }
    saveMutation.mutate();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {isEditing ? 'Edit Service' : 'Add Service'}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Service Name</Text>
            <TextInput
              style={[styles.input, {
                backgroundColor: isDark ? colors.card : '#F9FAFB',
                color: colors.text, borderColor: colors.border,
              }]}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Haircut & Style"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea, {
                backgroundColor: isDark ? colors.card : '#F9FAFB',
                color: colors.text, borderColor: colors.border,
              }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe this service..."
              placeholderTextColor={colors.textTertiary}
              multiline
              textAlignVertical="top"
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Price ($)</Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: isDark ? colors.card : '#F9FAFB',
                  color: colors.text, borderColor: colors.border,
                }]}
                value={price}
                onChangeText={setPrice}
                placeholder="65"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Duration (min)</Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: isDark ? colors.card : '#F9FAFB',
                  color: colors.text, borderColor: colors.border,
                }]}
                value={duration}
                onChangeText={setDuration}
                placeholder="45"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
            <View style={styles.chipRow}>
              {CATEGORIES.map(c => (
                <Pressable
                  key={c}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: category === c ? Colors.primary : (isDark ? colors.card : '#F3F4F6'),
                      borderColor: category === c ? Colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.chipText, {
                    color: category === c ? '#FFF' : colors.textSecondary,
                  }]}>{c}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Icon</Text>
            <View style={styles.iconGrid}>
              {ICONS.map(ic => (
                <Pressable
                  key={ic.name}
                  style={[
                    styles.iconOption,
                    {
                      backgroundColor: icon === ic.name
                        ? Colors.primary
                        : (isDark ? colors.card : '#F9FAFB'),
                      borderColor: icon === ic.name ? Colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setIcon(ic.name)}
                >
                  <Ionicons
                    name={ic.name as any}
                    size={24}
                    color={icon === ic.name ? '#FFF' : colors.textSecondary}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={[styles.footer, {
          backgroundColor: colors.card,
          paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16),
        }]}>
          <Pressable
            style={({ pressed }) => [
              styles.saveBtn,
              { opacity: pressed ? 0.9 : 1 },
              (!name.trim() || !price || !duration) && { opacity: 0.5 },
            ]}
            onPress={handleSave}
            disabled={!name.trim() || !price || !duration || saveMutation.isPending}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveGradient}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.saveText}>
                  {isEditing ? 'Update Service' : 'Add Service'}
                </Text>
              )}
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 17 },
  inputGroup: { marginBottom: 18 },
  label: { fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 6, marginLeft: 2 },
  input: {
    fontFamily: 'Poppins_400Regular', fontSize: 14, paddingHorizontal: 14,
    paddingVertical: 12, borderRadius: 14, borderWidth: 1,
  },
  textArea: { height: 80, paddingTop: 12 },
  row: { flexDirection: 'row', gap: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1,
  },
  chipText: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconOption: {
    width: 52, height: 52, borderRadius: 16, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5,
  },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08, shadowRadius: 12, elevation: 10,
  },
  saveBtn: { borderRadius: 16, overflow: 'hidden' },
  saveGradient: {
    paddingVertical: 16, alignItems: 'center', borderRadius: 16,
  },
  saveText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },
});
