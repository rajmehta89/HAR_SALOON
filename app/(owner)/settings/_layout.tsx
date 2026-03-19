import { Stack } from 'expo-router';

export default function SettingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="salon" />
      <Stack.Screen name="staff" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="analytics" />
    </Stack>
  );
}
