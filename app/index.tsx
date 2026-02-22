import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator,
  Platform, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import type { UserRole } from '@/lib/storage';

export default function LoginScreen() {
  const { user, isLoading, login } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('client');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && user) {
      if (user.role === 'client') {
        router.replace('/(client)');
      } else {
        router.replace('/(owner)');
      }
    }
  }, [user, isLoading]);

  const handleLogin = async () => {
    if (!name.trim() || !email.trim()) return;
    setSubmitting(true);
    await login(name.trim(), email.trim(), role);
    setSubmitting(false);
    if (role === 'client') {
      router.replace('/(client)');
    } else {
      router.replace('/(owner)');
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (user) return null;

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient
          colors={[Colors.primary, Colors.primaryDark]}
          style={[styles.header, { paddingTop: insets.top + webTopInset + 40 }]}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="sparkles" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.appName}>SalonBook Pro</Text>
          <Text style={styles.tagline}>Your beauty, your schedule</Text>
        </LinearGradient>

        <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
          <Text style={[styles.welcomeText, { color: colors.text }]}>Welcome</Text>
          <Text style={[styles.subtitleText, { color: colors.textSecondary }]}>
            Sign in to manage your appointments
          </Text>

          <View style={styles.roleSelector}>
            <Pressable
              style={[
                styles.roleButton,
                role === 'client' && styles.roleButtonActive,
                { backgroundColor: role === 'client' ? Colors.primary : (isDark ? Colors.dark.card : '#F3F4F6') },
              ]}
              onPress={() => setRole('client')}
            >
              <Ionicons
                name="person-outline"
                size={20}
                color={role === 'client' ? '#FFF' : colors.textSecondary}
              />
              <Text style={[
                styles.roleText,
                { color: role === 'client' ? '#FFF' : colors.textSecondary },
              ]}>Client</Text>
            </Pressable>
            <Pressable
              style={[
                styles.roleButton,
                role === 'owner' && styles.roleButtonActive,
                { backgroundColor: role === 'owner' ? Colors.primary : (isDark ? Colors.dark.card : '#F3F4F6') },
              ]}
              onPress={() => setRole('owner')}
            >
              <Ionicons
                name="business-outline"
                size={20}
                color={role === 'owner' ? '#FFF' : colors.textSecondary}
              />
              <Text style={[
                styles.roleText,
                { color: role === 'owner' ? '#FFF' : colors.textSecondary },
              ]}>Salon Owner</Text>
            </Pressable>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Full Name</Text>
            <TextInput
              style={[styles.input, {
                backgroundColor: isDark ? Colors.dark.card : '#F9FAFB',
                color: colors.text,
                borderColor: colors.border,
              }]}
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
            <TextInput
              style={[styles.input, {
                backgroundColor: isDark ? Colors.dark.card : '#F9FAFB',
                color: colors.text,
                borderColor: colors.border,
              }]}
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email"
              placeholderTextColor={colors.textTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.loginButton,
              { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
              (!name.trim() || !email.trim()) && styles.loginButtonDisabled,
            ]}
            onPress={handleLogin}
            disabled={!name.trim() || !email.trim() || submitting}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.loginGradient}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.loginText}>Get Started</Text>
              )}
            </LinearGradient>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
  },
  header: {
    paddingBottom: 40, alignItems: 'center', borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFF',
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  appName: {
    fontFamily: 'Poppins_700Bold', fontSize: 28, color: '#FFF',
  },
  tagline: {
    fontFamily: 'Poppins_400Regular', fontSize: 15, color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  formContainer: {
    flex: 1, padding: 24, paddingTop: 32,
  },
  welcomeText: {
    fontFamily: 'Poppins_700Bold', fontSize: 24, marginBottom: 4,
  },
  subtitleText: {
    fontFamily: 'Poppins_400Regular', fontSize: 14, marginBottom: 24,
  },
  roleSelector: {
    flexDirection: 'row', gap: 12, marginBottom: 24,
  },
  roleButton: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 14, borderRadius: 16,
  },
  roleButtonActive: {},
  roleText: {
    fontFamily: 'Poppins_600SemiBold', fontSize: 14,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 6, marginLeft: 4,
  },
  input: {
    fontFamily: 'Poppins_400Regular', fontSize: 15, paddingHorizontal: 16,
    paddingVertical: 14, borderRadius: 16, borderWidth: 1,
  },
  loginButton: {
    marginTop: 8, borderRadius: 16, overflow: 'hidden',
  },
  loginButtonDisabled: {
    opacity: 0.5,
  },
  loginGradient: {
    paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
    borderRadius: 16,
  },
  loginText: {
    fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#FFF',
  },
});
