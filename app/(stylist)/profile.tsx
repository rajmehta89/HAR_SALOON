import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Platform, TextInput, Modal } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import * as Haptics from 'expo-haptics';

export default function StylistProfile() {
  const { user, logout } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  
  const [showSkillsModal, setShowSkillsModal] = useState(false);
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [skills, setSkills] = useState(user?.skills || ['Haircut', 'Coloring', 'Styling']);
  const [newSkill, setNewSkill] = useState('');

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await logout();
          // Use href to force a complete navigation reset
          router.replace('/');
        },
      },
    ]);
  };

  const addSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const removeSkill = (skill: string) => {
    setSkills(skills.filter(s => s !== skill));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const workingHours = [
    { day: 'Monday', start: '09:00', end: '18:00', enabled: true },
    { day: 'Tuesday', start: '09:00', end: '18:00', enabled: true },
    { day: 'Wednesday', start: '09:00', end: '18:00', enabled: true },
    { day: 'Thursday', start: '09:00', end: '18:00', enabled: true },
    { day: 'Friday', start: '09:00', end: '18:00', enabled: true },
    { day: 'Saturday', start: '10:00', end: '16:00', enabled: true },
    { day: 'Sunday', start: '10:00', end: '16:00', enabled: false },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
      </View>

      <View style={[styles.profileCard, { backgroundColor: colors.card }]}>
        <View style={[styles.avatar, { backgroundColor: isDark ? 'rgba(255,107,157,0.2)' : '#FFF0F5' }]}>
          <Text style={styles.avatarText}>
            {user?.name?.charAt(0)?.toUpperCase() || 'S'}
          </Text>
        </View>
        <Text style={[styles.profileName, { color: colors.text }]}>{user?.name}</Text>
        <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{user?.email}</Text>
        <View style={[styles.rolePill, { backgroundColor: isDark ? 'rgba(78,205,196,0.15)' : '#F0FDFB' }]}>
          <Text style={[styles.roleText, { color: Colors.secondary }]}>Stylist</Text>
        </View>
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={16} color="#F59E0B" />
          <Text style={[styles.ratingText, { color: colors.text }]}>{user?.rating || 4.8}</Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>My Skills</Text>
          <Pressable onPress={() => setShowSkillsModal(true)}>
            <Ionicons name="create-outline" size={20} color={Colors.primary} />
          </Pressable>
        </View>
        <View style={styles.skillsGrid}>
          {skills.map((skill, idx) => (
            <View key={idx} style={[styles.skillChip, {
              backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5',
            }]}>
              <Text style={[styles.skillText, { color: Colors.primary }]}>{skill}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Working Hours</Text>
          <Pressable onPress={() => setShowAvailabilityModal(true)}>
            <Ionicons name="time-outline" size={20} color={Colors.primary} />
          </Pressable>
        </View>
        {workingHours.filter(h => h.enabled).map((hour, idx) => (
          <View key={idx} style={[styles.hourRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.dayText, { color: colors.text }]}>{hour.day}</Text>
            <Text style={[styles.timeText, { color: colors.textSecondary }]}>
              {hour.start} - {hour.end}
            </Text>
          </View>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.logoutButton,
          { backgroundColor: isDark ? 'rgba(239,68,68,0.1)' : '#FEF2F2', opacity: pressed ? 0.7 : 1 },
        ]}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={20} color="#EF4444" />
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>

      {/* Skills Edit Modal */}
      <Modal
        visible={showSkillsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSkillsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Skills</Text>
              <Pressable onPress={() => setShowSkillsModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>
            
            <View style={styles.skillsGrid}>
              {skills.map((skill, idx) => (
                <View key={idx} style={[styles.skillChipEditable, {
                  backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5',
                }]}>
                  <Text style={[styles.skillText, { color: Colors.primary }]}>{skill}</Text>
                  <Pressable onPress={() => removeSkill(skill)} hitSlop={8}>
                    <Ionicons name="close-circle" size={18} color={Colors.primary} />
                  </Pressable>
                </View>
              ))}
            </View>

            <View style={[styles.inputWrapper, {
              backgroundColor: isDark ? colors.background : '#F9FAFB',
              borderColor: colors.border,
            }]}>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={newSkill}
                onChangeText={setNewSkill}
                placeholder="Add new skill..."
                placeholderTextColor={colors.textTertiary}
                onSubmitEditing={addSkill}
              />
              <Pressable onPress={addSkill}>
                <Ionicons name="add-circle" size={24} color={Colors.primary} />
              </Pressable>
            </View>

            <Pressable
              style={[styles.saveButton, { backgroundColor: Colors.primary }]}
              onPress={() => setShowSkillsModal(false)}
            >
              <Text style={styles.saveButtonText}>Save Changes</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Availability Modal */}
      <Modal
        visible={showAvailabilityModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAvailabilityModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Working Hours</Text>
              <Pressable onPress={() => setShowAvailabilityModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>
            
            {workingHours.map((hour, idx) => (
              <View key={idx} style={[styles.hourEditRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.dayText, { color: colors.text, flex: 1 }]}>{hour.day}</Text>
                <Text style={[styles.timeText, { color: colors.textSecondary }]}>
                  {hour.start} - {hour.end}
                </Text>
                <Ionicons 
                  name={hour.enabled ? "checkmark-circle" : "close-circle"} 
                  size={20} 
                  color={hour.enabled ? Colors.secondary : colors.textTertiary} 
                />
              </View>
            ))}

            <Pressable
              style={[styles.saveButton, { backgroundColor: Colors.primary }]}
              onPress={() => setShowAvailabilityModal(false)}
            >
              <Text style={styles.saveButtonText}>Save Changes</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 24 },
  profileCard: {
    marginHorizontal: 20, borderRadius: 20, padding: 24, alignItems: 'center',
    marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36, justifyContent: 'center',
    alignItems: 'center', marginBottom: 12,
  },
  avatarText: { fontFamily: 'Poppins_700Bold', fontSize: 28, color: Colors.primary },
  profileName: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  profileEmail: { fontFamily: 'Poppins_400Regular', fontSize: 13, marginTop: 2 },
  rolePill: { marginTop: 10, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 10 },
  roleText: { fontFamily: 'Poppins_500Medium', fontSize: 12 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  ratingText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  card: {
    marginHorizontal: 20, borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  cardTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  skillChipEditable: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  skillText: { fontFamily: 'Poppins_500Medium', fontSize: 13 },
  hourRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1,
  },
  hourEditRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderBottomWidth: 1,
  },
  dayText: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  timeText: { fontFamily: 'Poppins_400Regular', fontSize: 13 },
  logoutButton: {
    marginHorizontal: 20, borderRadius: 16, padding: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  logoutText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#EF4444' },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14,
    borderRadius: 14, borderWidth: 1, gap: 10, marginTop: 16,
  },
  input: { flex: 1, fontFamily: 'Poppins_400Regular', fontSize: 15, paddingVertical: 14 },
  saveButton: {
    marginTop: 20, borderRadius: 14, paddingVertical: 14, alignItems: 'center',
  },
  saveButtonText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },
});
