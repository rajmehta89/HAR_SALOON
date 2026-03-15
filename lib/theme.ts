import { useColorScheme } from 'react-native';
import Colors from '@/constants/colors';

export function useTheme() {
  const colorScheme = useColorScheme();
  const isDark = (colorScheme ?? 'light') === 'dark';
  return {
    colors: isDark ? Colors.dark : Colors.light,
    isDark,
    primary: Colors.primary,
    primaryLight: Colors.primaryLight,
    primaryDark: Colors.primaryDark,
    secondary: Colors.secondary,
    secondaryLight: Colors.secondaryLight,
    secondaryDark: Colors.secondaryDark,
  };
}
