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
import type { UserRole } from '@/lib/storage';

export default function LoginScreen() {
  const { user, isLoading, signUp, signIn, login } = useAuth();
  const { colors, isDark, primary, primaryDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('client');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && user) {
      if (user.role === 'client') router.replace('/(client)');
      else if (user.role === 'stylist') router.replace('/(stylist)');
      else router.replace('/(owner)');
    }
  }, [user, isLoading]);

  const hasSupabase = !!(
    typeof process !== 'undefined' &&
    process.env?.EXPO_PUBLIC_SUPABASE_URL &&
    process.env?.EXPO_PUBLIC_SUPABASE_KEY
  );

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);
    if (hasSupabase) {
      if (!email.trim() || !password.trim()) {
        setError('Email and password are required.');
        return;
      }
      if (mode === 'signup' && !name.trim()) {
        setError('Name is required to sign up.');
        return;
      }
      if (mode === 'signup' && password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      setSubmitting(true);
      if (mode === 'signup') {
        const result = await signUp(name.trim(), email.trim(), password, selectedRole, [selectedRole]);
        setSubmitting(false);
        if (result && result !== 'email_verification_sent') {
          setError(result.message);
          return;
        }
      } else {
        const err = await signIn(email.trim(), password);
        setSubmitting(false);
        if (err) {
          setError(err.message);
          return;
        }
        // Redirect is handled by useEffect when user state updates (role from profile)
      }
    } else {
      if (!name.trim() || !email.trim()) return;
      setSubmitting(true);
      await login(name.trim(), email.trim(), selectedRole, [selectedRole]);
      setSubmitting(false);
      // Redirect is handled by useEffect when user state updates
    }
  };

  const canSubmit = hasSupabase
    ? !!email.trim() && !!password.trim() && (mode === 'signin' || !!name.trim())
    : !!name.trim() && !!email.trim();

  const toggleRole = (role: UserRole) => {
    setSelectedRole(role);
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={primary} />
      </View>
    );
  }

  if (user) return null;

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const roleOptions: { role: UserRole; label: string; icon: any; description: string }[] = [
    { role: 'client', label: 'Client', icon: 'person', description: 'Book services' },
    { role: 'stylist', label: 'Stylist', icon: 'cut', description: 'Manage schedule' },
    { role: 'owner', label: 'Owner', icon: 'business', description: 'Manage salon' },
  ];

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
          colors={[primary, primaryDark]}
          style={[styles.header, { paddingTop: insets.top + webTopInset + 40 }]}
        >
          <View style={[styles.iconCircle, { backgroundColor: isDark ? colors.card : '#FFF' }]}>
            <Ionicons name="sparkles" size={32} color={primary} />
          </View>
          <Text style={styles.appName}>Lumi</Text>
          <Text style={[styles.tagline, { color: isDark ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.85)' }]}>Your beauty, your schedule</Text>
        </LinearGradient>

        <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
          <Text style={[styles.welcomeText, { color: colors.text }]}>Welcome</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {mode === 'signup' ? 'Create an account' : 'Sign in to continue'}
          </Text>

          <View style={styles.form}>
            {hasSupabase && (
              <View style={[styles.toggleRow, { backgroundColor: isDark ? colors.border : 'rgba(0,0,0,0.06)', borderRadius: 12 }]}>
                <Pressable
                  style={[styles.toggleBtn, { backgroundColor: mode === 'signin' ? primary : 'transparent' }]}
                  onPress={() => { setMode('signin'); setError(null); setSuccess(null); }}
                >
                  <Text style={[styles.toggleText, { color: mode === 'signin' ? '#FFF' : colors.textSecondary }]}>Sign In</Text>
                </Pressable>
                <Pressable
                  style={[styles.toggleBtn, { backgroundColor: mode === 'signup' ? primary : 'transparent' }]}
                  onPress={() => { setMode('signup'); setError(null); setSuccess(null); }}
                >
                  <Text style={[styles.toggleText, { color: mode === 'signup' ? '#FFF' : colors.textSecondary }]}>Sign Up</Text>
                </Pressable>
              </View>
            )}

            {error ? (
              <View style={[styles.messageBox, styles.errorBox, { backgroundColor: isDark ? 'rgba(239,68,68,0.2)' : '#FEE2E2' }]}>
                <Ionicons name="alert-circle" size={18} color={colors.error} />
                <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
              </View>
            ) : null}

            {success ? (
              <View style={[styles.messageBox, styles.successBox, { backgroundColor: isDark ? 'rgba(34,197,94,0.2)' : '#DCFCE7' }]}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <Text style={[styles.successText, { color: colors.success }]}>{success}</Text>
              </View>
            ) : null}

            {(mode === 'signup' || !hasSupabase) && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Name</Text>
                <View style={[styles.inputWrapper, {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                }]}>
                  <Ionicons name="person-outline" size={18} color={colors.textTertiary} />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    value={name}
                    onChangeText={setName}
                    placeholder="Your name"
                    placeholderTextColor={colors.textTertiary}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Email</Text>
              <View style={[styles.inputWrapper, {
                backgroundColor: colors.card,
                borderColor: colors.border,
              }]}>
                <Ionicons name="mail-outline" size={18} color={colors.textTertiary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            {hasSupabase && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Password</Text>
                <View style={[styles.inputWrapper, {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                }]}>
                  <Ionicons name="lock-closed-outline" size={18} color={colors.textTertiary} />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    value={password}
                    onChangeText={setPassword}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                    placeholderTextColor={colors.textTertiary}
                    secureTextEntry
                    autoCapitalize="none"
                  />
                </View>
              </View>
            )}

            {(mode === 'signup' || !hasSupabase) && (
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                {mode === 'signup' ? 'Select your role' : 'Select role'}
              </Text>
              <Text style={[styles.roleHint, { color: colors.textTertiary }]}>
                {mode === 'signup' ? 'This will be saved to your account' : 'Choose your role'}
              </Text>
              <View style={styles.roleGrid}>
                {roleOptions.map(option => {
                  const isSelected = selectedRole === option.role;
                  return (
                    <Pressable
                      key={option.role}
                      style={[
                        styles.roleCard,
                        {
                          backgroundColor: isSelected ? primary : colors.card,
                          borderColor: isSelected ? primary : colors.border,
                        },
                      ]}
                      onPress={() => toggleRole(option.role)}
                    >
                      <View style={[styles.roleIconWrap, {
                        backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : colors.borderSecondary,
                      }]}>
                        <Ionicons
                          name={option.icon}
                          size={22}
                          color={isSelected ? '#FFF' : primary}
                        />
                      </View>
                      <Text style={[styles.roleLabel, {
                        color: isSelected ? '#FFF' : colors.text,
                      }]}>{option.label}</Text>
                      <Text style={[styles.roleDesc, {
                        color: isSelected ? 'rgba(255,255,255,0.8)' : colors.textTertiary,
                      }]}>{option.description}</Text>
                      {isSelected && (
                        <View style={styles.checkmark}>
                          <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.loginButton,
                !canSubmit && styles.loginButtonDisabled,
                { opacity: pressed ? 0.9 : 1 },
              ]}
              onPress={handleSubmit}
              disabled={!canSubmit || submitting}
            >
              <LinearGradient
                colors={[primary, primaryDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.loginGradient}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.loginText}>
                    {hasSupabase ? (mode === 'signup' ? 'Sign Up' : 'Sign In') : 'Continue'}
                  </Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingBottom: 40, alignItems: 'center', borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFF',
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  appName: { fontFamily: 'Poppins_700Bold', fontSize: 28, color: '#FFF' },
  tagline: {
    fontFamily: 'Poppins_400Regular', fontSize: 15, color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  formContainer: { flex: 1, padding: 24, paddingTop: 32 },
  welcomeText: { fontFamily: 'Poppins_700Bold', fontSize: 24, marginBottom: 4 },
  subtitle: { fontFamily: 'Poppins_400Regular', fontSize: 14, marginBottom: 24 },
  form: {},
  toggleRow: { flexDirection: 'row', gap: 4, marginBottom: 16, padding: 4 },
  toggleBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center',
  },
  toggleText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  messageBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, marginBottom: 16,
  },
  errorBox: {},
  errorText: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#DC2626', flex: 1 },
  successBox: {},
  successText: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#16A34A', flex: 1 },
  inputGroup: { marginBottom: 20 },
  label: { fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 8 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14,
    borderRadius: 14, borderWidth: 1, gap: 10,
  },
  input: { flex: 1, fontFamily: 'Poppins_400Regular', fontSize: 15, paddingVertical: 14 },
  roleHint: { fontFamily: 'Poppins_400Regular', fontSize: 12, marginBottom: 12 },
  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  roleCard: {
    width: '31%', borderRadius: 16, padding: 14, alignItems: 'center',
    borderWidth: 2, position: 'relative',
  },
  roleIconWrap: {
    width: 44, height: 44, borderRadius: 14, justifyContent: 'center',
    alignItems: 'center', marginBottom: 8,
  },
  roleLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, marginBottom: 2 },
  roleDesc: { fontFamily: 'Poppins_400Regular', fontSize: 10, textAlign: 'center' },
  checkmark: { position: 'absolute', top: 8, right: 8 },
  loginButton: { marginTop: 12, borderRadius: 16, overflow: 'hidden' },
  loginButtonDisabled: { opacity: 0.5 },
  loginGradient: {
    paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
    borderRadius: 16,
  },
  loginText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#FFF' },
});
