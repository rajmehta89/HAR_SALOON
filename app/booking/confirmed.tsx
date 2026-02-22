import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withDelay } from 'react-native-reanimated';

export default function BookingConfirmed() {
  const params = useLocalSearchParams<{
    serviceName: string; date: string; time: string; stylist: string; price: string;
  }>();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const checkScale = useSharedValue(0);
  const cardOpacity = useSharedValue(0);
  const cardTranslate = useSharedValue(30);

  useEffect(() => {
    checkScale.value = withSpring(1, { damping: 8, stiffness: 120 });
    cardOpacity.value = withDelay(300, withSpring(1));
    cardTranslate.value = withDelay(300, withSpring(0, { damping: 15 }));
  }, []);

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardTranslate.value }],
  }));

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  };

  const formatTime = (time: string) => {
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.content, { paddingTop: insets.top + webTopInset + 40 }]}>
        <Animated.View style={[styles.checkCircle, checkStyle]}>
          <LinearGradient
            colors={[Colors.secondary, Colors.secondaryDark]}
            style={styles.checkGradient}
          >
            <Ionicons name="checkmark" size={48} color="#FFF" />
          </LinearGradient>
        </Animated.View>

        <Text style={[styles.title, { color: colors.text }]}>Booking Confirmed</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Your appointment has been booked successfully
        </Text>

        <Animated.View style={[styles.detailsCard, { backgroundColor: colors.card }, cardStyle]}>
          <View style={styles.detailRow}>
            <View style={[styles.detailIcon, { backgroundColor: isDark ? 'rgba(255,107,157,0.15)' : '#FFF0F5' }]}>
              <Ionicons name="sparkles" size={18} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Service</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{params.serviceName}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.detailRow}>
            <View style={[styles.detailIcon, { backgroundColor: isDark ? 'rgba(78,205,196,0.15)' : '#F0FDFB' }]}>
              <Ionicons name="calendar" size={18} color={Colors.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Date & Time</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>
                {formatDate(params.date || '')} at {formatTime(params.time || '')}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.detailRow}>
            <View style={[styles.detailIcon, { backgroundColor: isDark ? 'rgba(251,191,36,0.15)' : '#FFFBEB' }]}>
              <Ionicons name="person" size={18} color="#F59E0B" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Stylist</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{params.stylist}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.detailRow}>
            <View style={[styles.detailIcon, { backgroundColor: isDark ? 'rgba(16,185,129,0.15)' : '#ECFDF5' }]}>
              <Ionicons name="card" size={18} color="#10B981" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Total</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>${params.price}</Text>
            </View>
          </View>
        </Animated.View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) }]}>
        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            { opacity: pressed ? 0.9 : 1 },
          ]}
          onPress={() => router.dismissAll()}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.btnGradient}
          >
            <Text style={styles.btnText}>Back to Home</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 24 },
  checkCircle: { marginBottom: 24 },
  checkGradient: {
    width: 96, height: 96, borderRadius: 48, justifyContent: 'center', alignItems: 'center',
  },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 24, marginBottom: 8 },
  subtitle: { fontFamily: 'Poppins_400Regular', fontSize: 14, textAlign: 'center', marginBottom: 32 },
  detailsCard: {
    width: '100%', borderRadius: 20, padding: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 },
  detailIcon: {
    width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center',
  },
  detailLabel: { fontFamily: 'Poppins_400Regular', fontSize: 12 },
  detailValue: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
  divider: { height: 1, marginVertical: 12 },
  footer: { paddingHorizontal: 24, paddingTop: 16 },
  primaryBtn: { borderRadius: 16, overflow: 'hidden' },
  btnGradient: {
    paddingVertical: 16, alignItems: 'center', borderRadius: 16,
  },
  btnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },
});
