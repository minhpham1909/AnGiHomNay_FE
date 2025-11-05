import { useColorScheme as useRNColorScheme } from 'react-native';
import { useThemeContext } from '@/contexts/ThemeContext';

// Use ThemeContext if available, otherwise fall back to system theme
export function useColorScheme() {
  try {
    const { actualTheme } = useThemeContext();
    return actualTheme;
  } catch {
    // ThemeContext not available, use system theme
    return useRNColorScheme();
  }
}
