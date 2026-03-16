import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert,
  Platform, ActivityIndicator, KeyboardAvoidingView,
} from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { useAuth } from '@/lib/auth-context';
import { getServices, addService, updateService } from '@/lib/storage';
import type { ServiceAddOn } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

const DRAFT_KEY = '@lumi:serviceDraft';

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
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const { user } = useAuth();
  const salonId = user?.salonId ?? 'salon-1';
  const isEditing = !!params.id;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [category, setCategory] = useState('Hair');
  const [icon, setIcon] = useState('sparkles-outline');
  const [addOns, setAddOns] = useState<ServiceAddOn[]>([]);
  const [imageUris, setImageUris] = useState<string[]>([]);

  const { data: services = [] } = useQuery({
    queryKey: ['services', salonId],
    queryFn: () => getServices(salonId),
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
        setAddOns(svc.addOns ?? []);
        setImageUris(svc.imageUrls ?? []);
      }
    }
  }, [isEditing, services, params.id]);

  useEffect(() => {
    if (!isEditing) {
      AsyncStorage.getItem(DRAFT_KEY).then((raw) => {
        if (raw) {
          try {
            const d = JSON.parse(raw) as { name?: string; description?: string; price?: string; duration?: string; category?: string; icon?: string; addOns?: ServiceAddOn[] };
            if (d.name != null) setName(d.name);
            if (d.description != null) setDescription(d.description);
            if (d.price != null) setPrice(d.price);
            if (d.duration != null) setDuration(d.duration);
            if (d.category != null) setCategory(d.category);
            if (d.icon != null) setIcon(d.icon);
            if (d.addOns?.length) setAddOns(d.addOns);
          } catch {}
        }
      });
    }
  }, [isEditing]);

  const saveDraft = useCallback(() => {
    if (isEditing) return;
    AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({
      name, description, price, duration, category, icon, addOns,
    }));
  }, [isEditing, name, description, price, duration, category, icon, addOns]);

  useEffect(() => {
    const t = setTimeout(saveDraft, 800);
    return () => clearTimeout(t);
  }, [saveDraft]);

  const addAddOn = () => setAddOns((prev) => [...prev, { name: '', price: 0 }]);
  const updateAddOn = (i: number, field: 'name' | 'price', value: string | number) => {
    setAddOns((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: field === 'price' ? Number(value) || 0 : value };
      return next;
    });
  };
  const removeAddOn = (i: number) => setAddOns((prev) => prev.filter((_, idx) => idx !== i));

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow access to photos to add images.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.length) {
      setImageUris((prev) => [...prev, ...result.assets.map((a) => a.uri)]);
    }
  };
  const removeImage = (index: number) => setImageUris((prev) => prev.filter((_, i) => i !== index));

  const saveMutation = useMutation({
    mutationFn: async () => {
      const data = {
        salonId,
        name: name.trim(),
        description: description.trim(),
        price: parseFloat(price) || 0,
        durationMinutes: parseInt(duration) || 30,
        category,
        icon,
        rating: 4.5,
        addOns: addOns.filter((a) => a.name.trim()),
        imageUrls: imageUris,
      };
      if (isEditing && params.id) {
        await updateService(params.id, data);
      } else {
        await addService(data);
        await AsyncStorage.removeItem(DRAFT_KEY);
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
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, borderBottomColor: colors.border }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {isEditing ? 'Edit Service' : 'Add Service'}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Details</Text>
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
              <Text style={[styles.label, { color: colors.textSecondary }]}>Price (₹)</Text>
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
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Add-ons</Text>
            <Text style={[styles.sectionHint, { color: colors.textTertiary }]}>e.g. +₹200 for highlights</Text>
          <View style={styles.inputGroup}>
            {addOns.map((a, i) => (
              <View key={i} style={styles.addOnRow}>
                <TextInput
                  style={[styles.input, styles.addOnName, {
                    backgroundColor: isDark ? colors.card : '#F9FAFB',
                    color: colors.text,
                    borderColor: colors.border,
                  }]}
                  value={a.name}
                  onChangeText={(v) => updateAddOn(i, 'name', v)}
                  placeholder="Add-on name"
                  placeholderTextColor={colors.textTertiary}
                />
                <TextInput
                  style={[styles.input, styles.addOnPrice, {
                    backgroundColor: isDark ? colors.card : '#F9FAFB',
                    color: colors.text,
                    borderColor: colors.border,
                  }]}
                  value={a.price ? String(a.price) : ''}
                  onChangeText={(v) => updateAddOn(i, 'price', v)}
                  placeholder="₹"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="numeric"
                />
                <Pressable onPress={() => removeAddOn(i)} style={styles.removeAddOn}>
                  <Ionicons name="close-circle" size={24} color={colors.error} />
                </Pressable>
              </View>
            ))}
            <Pressable
              style={({ pressed }) => [styles.addAddOnBtn, { backgroundColor: pressed ? undefined : `${primary}18`, borderColor: primary }]}
              onPress={addAddOn}
            >
              <Ionicons name="add-circle-outline" size={20} color={primary} />
              <Text style={[styles.addAddOnText, { color: primary }]}>Add add-on</Text>
            </Pressable>
          </View>
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Media</Text>
          <View style={styles.inputGroup}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mediaRow}>
              {imageUris.map((uri, i) => (
                <View key={i} style={styles.mediaThumbWrap}>
                  <Image source={{ uri }} style={styles.mediaThumb} contentFit="cover" />
                  <Pressable style={styles.mediaRemove} onPress={() => removeImage(i)}>
                    <Ionicons name="close" size={16} color="#FFF" />
                  </Pressable>
                </View>
              ))}
              <Pressable style={[styles.mediaAdd, { borderColor: colors.border }]} onPress={pickImage}>
                <Ionicons name="images-outline" size={32} color={colors.textTertiary} />
                <Text style={[styles.mediaAddText, { color: colors.textTertiary }]}>Add photo</Text>
              </Pressable>
            </ScrollView>
          </View>
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Icon</Text>
          <View style={styles.inputGroup}>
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
    paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  scrollContent: { padding: 16, paddingBottom: 140 },
  sectionCard: {
    borderRadius: 16, padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, marginBottom: 4 },
  sectionHint: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginBottom: 12 },
  inputGroup: { marginBottom: 16 },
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
  addOnRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  addOnName: { flex: 1 },
  addOnPrice: { width: 72 },
  removeAddOn: { padding: 4 },
  addAddOnBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12, borderRadius: 14, borderWidth: 1,
  },
  addAddOnText: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
  mediaRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  mediaThumbWrap: { position: 'relative' },
  mediaThumb: { width: 80, height: 80, borderRadius: 12 },
  mediaRemove: {
    position: 'absolute', top: 4, right: 4,
    width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center',
  },
  mediaAdd: {
    width: 80, height: 80, borderRadius: 12, borderWidth: 1,
    justifyContent: 'center', alignItems: 'center', gap: 4,
  },
  mediaAddText: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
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
