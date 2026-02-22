import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, FlatList, Pressable, TextInput, Alert,
  Platform, RefreshControl, ActivityIndicator, KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getCampaigns, createCampaign, type Campaign } from '@/lib/storage';
import * as Haptics from 'expo-haptics';

export default function CampaignsScreen() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState<'all' | 'selected' | 'inactive'>('all');

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: () => getCampaigns('salon-1'),
  });

  const sendMutation = useMutation({
    mutationFn: () => createCampaign({
      salonId: 'salon-1',
      title: title.trim(),
      message: message.trim(),
      targetType,
      selectedUserIds: [],
      status: 'sent',
      createdBy: user?.id || '',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowForm(false);
      setTitle('');
      setMessage('');
      setTargetType('all');
      Alert.alert('Campaign Sent', 'Your campaign has been sent successfully.');
    },
  });

  const handleSend = () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert('Missing Info', 'Please fill in both the title and message.');
      return;
    }
    sendMutation.mutate();
  };

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['campaigns'] });
  }, [queryClient]);

  const targetLabels: Record<string, string> = {
    all: 'All Clients',
    selected: 'Selected Clients',
    inactive: 'Inactive (30+ days)',
  };

  const renderCampaign = ({ item }: { item: Campaign }) => (
    <View style={[styles.campaignCard, { backgroundColor: colors.card }]}>
      <View style={styles.campaignHeader}>
        <View style={[styles.statusPill, {
          backgroundColor: item.status === 'sent'
            ? (isDark ? 'rgba(16,185,129,0.15)' : '#ECFDF5')
            : (isDark ? 'rgba(251,191,36,0.15)' : '#FFFBEB'),
        }]}>
          <Ionicons
            name={item.status === 'sent' ? 'checkmark-circle' : 'time'}
            size={14}
            color={item.status === 'sent' ? '#10B981' : '#F59E0B'}
          />
          <Text style={[styles.statusText, {
            color: item.status === 'sent' ? '#10B981' : '#F59E0B',
          }]}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
        <Text style={[styles.campaignDate, { color: colors.textTertiary }]}>
          {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </Text>
      </View>
      <Text style={[styles.campaignTitle, { color: colors.text }]}>{item.title}</Text>
      <Text style={[styles.campaignMessage, { color: colors.textSecondary }]} numberOfLines={2}>
        {item.message}
      </Text>
      <View style={[styles.targetTag, { backgroundColor: isDark ? '#2D2D44' : '#F3F4F6' }]}>
        <Ionicons name="people-outline" size={12} color={colors.textSecondary} />
        <Text style={[styles.targetText, { color: colors.textSecondary }]}>
          {targetLabels[item.targetType]}
        </Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Campaigns</Text>
          <Pressable
            style={[styles.newBtn]}
            onPress={() => setShowForm(!showForm)}
          >
            <Ionicons name={showForm ? 'close' : 'add'} size={24} color="#FFF" />
          </Pressable>
        </View>

        {showForm && (
          <ScrollView style={styles.formContainer} keyboardShouldPersistTaps="handled">
            <View style={[styles.formCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.formTitle, { color: colors.text }]}>New Campaign</Text>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Title</Text>
                <TextInput
                  style={[styles.input, {
                    backgroundColor: isDark ? '#2D2D44' : '#F9FAFB',
                    color: colors.text,
                    borderColor: colors.border,
                  }]}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Campaign title"
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Message</Text>
                <TextInput
                  style={[styles.input, styles.textArea, {
                    backgroundColor: isDark ? '#2D2D44' : '#F9FAFB',
                    color: colors.text,
                    borderColor: colors.border,
                  }]}
                  value={message}
                  onChangeText={setMessage}
                  placeholder="Write your campaign message..."
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Target Audience</Text>
                <View style={styles.targetOptions}>
                  {(['all', 'selected', 'inactive'] as const).map(t => (
                    <Pressable
                      key={t}
                      style={[
                        styles.targetOption,
                        {
                          backgroundColor: targetType === t ? Colors.primary : (isDark ? '#2D2D44' : '#F3F4F6'),
                          borderColor: targetType === t ? Colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setTargetType(t)}
                    >
                      <Text style={[styles.targetOptionText, {
                        color: targetType === t ? '#FFF' : colors.textSecondary,
                      }]}>
                        {targetLabels[t]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.sendBtn,
                  { opacity: pressed ? 0.9 : 1 },
                  (!title.trim() || !message.trim()) && { opacity: 0.5 },
                ]}
                onPress={handleSend}
                disabled={!title.trim() || !message.trim() || sendMutation.isPending}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.primaryDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.sendGradient}
                >
                  {sendMutation.isPending ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <>
                      <Ionicons name="send" size={18} color="#FFF" />
                      <Text style={styles.sendText}>Send Campaign</Text>
                    </>
                  )}
                </LinearGradient>
              </Pressable>
            </View>
          </ScrollView>
        )}

        {!showForm && (
          isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : campaigns.length === 0 ? (
            <View style={styles.centered}>
              <Ionicons name="megaphone-outline" size={48} color={colors.textTertiary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No campaigns yet</Text>
              <Text style={[styles.emptyHint, { color: colors.textTertiary }]}>
                Create your first campaign to engage with clients
              </Text>
            </View>
          ) : (
            <FlatList
              data={campaigns}
              renderItem={renderCampaign}
              keyExtractor={item => item.id}
              contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
              showsVerticalScrollIndicator={false}
              scrollEnabled={!!campaigns.length}
              refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={Colors.primary} />}
            />
          )
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 12,
  },
  headerTitle: { fontFamily: 'Poppins_700Bold', fontSize: 24 },
  newBtn: {
    width: 40, height: 40, borderRadius: 14, backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyText: { fontFamily: 'Poppins_500Medium', fontSize: 16 },
  emptyHint: { fontFamily: 'Poppins_400Regular', fontSize: 13, textAlign: 'center', paddingHorizontal: 40 },
  formContainer: { flex: 1 },
  formCard: {
    marginHorizontal: 20, borderRadius: 20, padding: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  formTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, marginBottom: 16 },
  inputGroup: { marginBottom: 16 },
  label: { fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 6 },
  input: {
    fontFamily: 'Poppins_400Regular', fontSize: 14, paddingHorizontal: 14,
    paddingVertical: 12, borderRadius: 14, borderWidth: 1,
  },
  textArea: { height: 100, paddingTop: 12 },
  targetOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  targetOption: {
    paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1,
  },
  targetOptionText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  sendBtn: { borderRadius: 16, overflow: 'hidden', marginTop: 4 },
  sendGradient: {
    flexDirection: 'row', paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
    gap: 8, borderRadius: 16,
  },
  sendText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#FFF' },
  campaignCard: {
    borderRadius: 18, padding: 18, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  campaignHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8,
  },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 8, gap: 4,
  },
  statusText: { fontFamily: 'Poppins_500Medium', fontSize: 11 },
  campaignDate: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
  campaignTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, marginBottom: 4 },
  campaignMessage: { fontFamily: 'Poppins_400Regular', fontSize: 13, marginBottom: 10 },
  targetTag: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, gap: 4,
  },
  targetText: { fontFamily: 'Poppins_400Regular', fontSize: 11 },
});
