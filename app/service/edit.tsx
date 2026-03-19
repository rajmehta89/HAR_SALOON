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
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { useAuth } from '@/lib/auth-context';
import { getServices, addService, updateService } from '@/lib/storage';
import type { ServiceAddOn } from '@/lib/storage';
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

  // Clear any stale state when adding a new service
  useEffect(() => {
    if (!isEditing) {
      setName(''); setDescription(''); setPrice(''); setDuration('');
      setCategory('Hair'); setIcon('sparkles-outline');
      setAddOns([]); setImageUris([]);
    }
  }, [isEditing]);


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
      setImageUris((prev) => {
        const next = [...prev, ...result.assets!.map((a) => a.uri)];
        return next.slice(0, 6);
      });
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
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    },
    onError: (err: Error) => {
      Alert.alert(
        isEditing ? 'Update failed' : 'Could not add service',
        err?.message || 'Something went wrong. Please try again.',
        [{ text: 'OK' }]
      );
    },
  });

  const priceNum = parseFloat(price);
  const durationNum = parseInt(duration, 10);
  const isValidPrice = !Number.isNaN(priceNum) && priceNum > 0;
  const isValidDuration = !Number.isNaN(durationNum) && durationNum >= 5 && durationNum <= 480;
  const canSave = name.trim().length > 0 && isValidPrice && isValidDuration;

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a service name.');
      return;
    }
    if (!isValidPrice) {
      Alert.alert('Invalid price', 'Please enter a valid price (e.g. 500).');
      return;
    }
    if (!isValidDuration) {
      Alert.alert('Invalid duration', 'Duration must be between 5 and 480 minutes.');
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
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12, borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12} accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {isEditing ? 'Edit Service' : 'Add Service'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textTertiary }]}>
              {isEditing ? 'Update details below' : 'Fill in the service details'}
            </Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Basic details</Text>
            <Text style={[styles.sectionHint, { color: colors.textTertiary }]}>Name, price and duration are required.</Text>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Service name <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={[styles.input, {
                backgroundColor: isDark ? colors.card : '#F9FAFB',
                color: colors.text,
                borderColor: name.trim() ? colors.border : (isDark ? colors.border : '#E5E7EB'),
              }]}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Haircut & Style, Gel Manicure"
              placeholderTextColor={colors.textTertiary}
              maxLength={80}
            />
            {name.length > 0 && <Text style={[styles.charCount, { color: colors.textTertiary }]}>{name.length}/80</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Description (optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea, {
                backgroundColor: isDark ? colors.card : '#F9FAFB',
                color: colors.text, borderColor: colors.border,
              }]}
              value={description}
              onChangeText={setDescription}
              placeholder="What's included? Any aftercare tips?"
              placeholderTextColor={colors.textTertiary}
              multiline
              textAlignVertical="top"
              maxLength={300}
            />
            {description.length > 0 && <Text style={[styles.charCount, { color: colors.textTertiary }]}>{description.length}/300</Text>}
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Price (₹) <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: isDark ? colors.card : '#F9FAFB',
                  color: colors.text,
                  borderColor: isValidPrice || !price ? colors.border : colors.error,
                }]}
                value={price}
                onChangeText={setPrice}
                placeholder="500"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
              {price.length > 0 && !isValidPrice && <Text style={[styles.fieldHint, { color: colors.error }]}>Enter a valid amount</Text>}
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Duration (min) <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: isDark ? colors.card : '#F9FAFB',
                  color: colors.text,
                  borderColor: isValidDuration || !duration ? colors.border : colors.error,
                }]}
                value={duration}
                onChangeText={setDuration}
                placeholder="45"
                placeholderTextColor={colors.textTertiary}
                keyboardType="number-pad"
              />
              {duration.length > 0 && !isValidDuration && <Text style={[styles.fieldHint, { color: colors.error }]}>5–480 min</Text>}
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
            <Text style={[styles.label, { color: colors.textSecondary }]}>Display icon</Text>
            <View style={styles.iconRow}>
              {ICONS.map(ic => (
                <Pressable
                  key={ic.name}
                  style={[
                    styles.iconOption,
                    {
                      backgroundColor: icon === ic.name ? primary : (isDark ? colors.borderSecondary : '#F3F4F6'),
                      borderColor: icon === ic.name ? primary : colors.border,
                    },
                  ]}
                  onPress={() => setIcon(ic.name)}
                >
                  <Ionicons
                    name={ic.name as any}
                    size={22}
                    color={icon === ic.name ? '#FFF' : colors.textSecondary}
                  />
                </Pressable>
              ))}
            </View>
          </View>
          </View>

          <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Add-ons (optional)</Text>
            <Text style={[styles.sectionHint, { color: colors.textTertiary }]}>Extra options like +₹200 for highlights</Text>
          <View style={styles.inputGroup}>
            {addOns.length === 0 && (
              <View style={[styles.emptyAddOns, { backgroundColor: isDark ? colors.borderSecondary : '#F9FAFB' }]}>
                <Ionicons name="add-circle-outline" size={20} color={colors.textTertiary} />
                <Text style={[styles.emptyAddOnsText, { color: colors.textTertiary }]}>No add-ons yet. Tap the button below to add.</Text>
              </View>
            )}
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
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Photos (optional)</Text>
            <Text style={[styles.sectionHint, { color: colors.textTertiary }]}>
              Up to 6 photos. Shown to clients when they book.
            </Text>
            <View style={styles.mediaSection}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.mediaRow, imageUris.length === 0 && styles.mediaRowEmpty]}
              >
                {imageUris.map((uri, i) => (
                  <View key={i} style={styles.mediaThumbWrap}>
                    <Image source={{ uri }} style={styles.mediaThumb} contentFit="cover" />
                    <Pressable style={styles.mediaRemove} onPress={() => removeImage(i)} hitSlop={8}>
                      <Ionicons name="close" size={14} color="#FFF" />
                    </Pressable>
                  </View>
                ))}
                <Pressable
                  style={({ pressed }) => [
                    styles.mediaAdd,
                    { borderColor: primary, backgroundColor: pressed ? `${primary}10` : 'transparent' },
                  ]}
                  onPress={pickImage}
                >
                  <Ionicons name="add" size={28} color={primary} />
                  <Text style={[styles.mediaAddText, { color: primary }]}>Add photo</Text>
                </Pressable>
              </ScrollView>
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
              !canSave && { opacity: 0.5 },
            ]}
            onPress={handleSave}
            disabled={!canSave || saveMutation.isPending}
            accessibilityLabel={isEditing ? 'Update service' : 'Add service'}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveGradient}
            >
              {saveMutation.isPending ? (
                <View style={styles.saveLoadingRow}>
                  <ActivityIndicator color="#FFF" size="small" />
                  <Text style={styles.saveText}>Saving…</Text>
                </View>
              ) : (
                <Text style={styles.saveText}>
                  {isEditing ? 'Update service' : 'Add service'}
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
  headerCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  headerSubtitle: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginTop: 2 },
  scrollContent: { padding: 16, paddingBottom: 140 },
  sectionCard: {
    borderRadius: 16, padding: 16, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  sectionTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, marginBottom: 4 },
  sectionHint: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginBottom: 12 },
  required: { color: Colors.primary },
  inputGroup: { marginBottom: 16 },
  label: { fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 6, marginLeft: 2 },
  charCount: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 4, marginLeft: 2 },
  fieldHint: { fontFamily: 'Poppins_400Regular', fontSize: 11, marginTop: 4, marginLeft: 2 },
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
  emptyAddOns: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: 14,
    borderRadius: 12, marginBottom: 12,
  },
  emptyAddOnsText: { fontFamily: 'Poppins_400Regular', fontSize: 13, flex: 1 },
  iconRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconOption: {
    width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5,
  },
  mediaSection: { minHeight: 120 },
  mediaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  mediaRowEmpty: { paddingRight: 20 },
  mediaThumbWrap: { position: 'relative' },
  mediaThumb: { width: 96, height: 96, borderRadius: 12 },
  mediaRemove: {
    position: 'absolute', top: 6, right: 6,
    width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center', alignItems: 'center',
  },
  mediaAdd: {
    width: 96, height: 96, borderRadius: 12, borderWidth: 2,
    justifyContent: 'center', alignItems: 'center', gap: 6,
  },
  mediaAddText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08, shadowRadius: 12, elevation: 10,
  },
  saveBtn: { borderRadius: 16, overflow: 'hidden' },
  saveGradient: {
    paddingVertical: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 16,
  },
  saveLoadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  saveText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },
});
