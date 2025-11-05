// Color Palette - Friendly & Easy to Read
// Designed for students and young people

// Primary Colors (Bright, Energetic, Fresh)
const primary = {
  main: '#FF6B35',      // Vibrant orange - energetic, friendly
  light: '#FF8C61',     // Lighter orange
  dark: '#E85A2B',      // Darker orange
};

// Secondary Colors (Fresh, Modern, Food-themed)
const secondary = {
  main: '#4ECDC4',      // Bright teal - fresh, modern
  light: '#6FD9D2',
  dark: '#3AB3AB',
};

// Accent Colors (Bright & Vibrant)
const accent = {
  success: '#52C41A',   // Bright green for success
  warning: '#FAAD14',   // Sunny yellow for warnings
  error: '#FF4D4F',     // Red for errors
  info: '#1890FF',      // Sky blue for info
  // New bright colors
  pink: '#FF69B4',      // Hot pink
  purple: '#9B59B6',    // Bright purple
  yellow: '#FFD700',    // Gold yellow
};


// Neutral Colors (Readable, Soft)
const neutral = {
  50: '#F9FAFB',
  100: '#F3F4F6',
  200: '#E5E7EB',
  300: '#D1D5DB',
  400: '#9CA3AF',
  500: '#6B7280',
  600: '#4B5563',
  700: '#374151',
  800: '#1F2937',
  900: '#111827',
};

// Light Theme
export const light = {
  // Primary
  primary: primary.main,
  primaryLight: primary.light,
  primaryDark: primary.dark,

  // Secondary
  secondary: secondary.main,
  secondaryLight: secondary.light,
  secondaryDark: secondary.dark,

  // Accent (Bright Colors)
  success: accent.success,
  warning: accent.warning,
  error: accent.error,
  info: accent.info,
  pink: accent.pink,
  purple: accent.purple,
  yellow: accent.yellow,

  // Text
  text: neutral[900],
  textSecondary: neutral[600],
  textTertiary: neutral[400],
  textInverse: '#FFFFFF',

  // Background (Bright & Fresh)
  background: '#FFFFFF',
  backgroundSecondary: '#F8F9FA',  // Very light gray-blue
  backgroundTertiary: '#F0F4F8',   // Soft light blue-gray

  // Borders
  border: neutral[200],
  borderLight: neutral[100],

  // Tab Bar
  tabIconDefault: neutral[400],
  tabIconSelected: primary.main,

  // Card
  cardBackground: '#FFFFFF',
  cardShadow: neutral[200],

  // Selection states
  selectedBackground: primary.main,
  unselectedBackground: neutral[50],
};

// Dark Theme
export const dark = {
  // Primary
  primary: primary.light,
  primaryLight: '#FF9D78',
  primaryDark: primary.main,

  // Secondary
  secondary: secondary.light,
  secondaryLight: '#8FE5E0',
  secondaryDark: secondary.main,

  // Accent (Bright Colors)
  success: accent.success,
  warning: accent.warning,
  error: accent.error,
  info: accent.info,
  pink: accent.pink,
  purple: accent.purple,
  yellow: accent.yellow,

  // Text
  text: '#FFFFFF',
  textSecondary: neutral[300],
  textTertiary: neutral[400],
  textInverse: neutral[900],

  // Background (Softer Dark)
  background: '#1A1F2E',  // Soft dark blue-gray
  backgroundSecondary: '#2A2F3E',  // Same as cardBackground for consistent card appearance
  backgroundTertiary: '#2E3440',   // Even lighter

  // Borders
  border: neutral[700],
  borderLight: neutral[800],

  // Tab Bar
  tabIconDefault: neutral[500],
  tabIconSelected: primary.light,

  // Card
  cardBackground: '#2A2F3E',  // Slightly lighter than backgroundSecondary for better contrast
  cardShadow: neutral[900],

  // Selection states
  selectedBackground: primary.light,
  unselectedBackground: '#2A2F3E', // cùng tone với cardBackground
};

// Default export for backward compatibility
export default {
  light,
  dark,
  tint: primary.main,
};
