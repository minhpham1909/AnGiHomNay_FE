/**
 * Learn more about Light and Dark modes:
 * https://docs.expo.io/guides/color-schemes/
 */

import { Text as DefaultText, View as DefaultView } from 'react-native';

import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps & DefaultText['props'];
export type ViewProps = ThemeProps & DefaultView['props'];

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  const { actualTheme } = useThemeContext();
  const colorFromProps = props[actualTheme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[actualTheme][colorName];
  }
}

// Helper to get current theme colors
export function useTheme() {
  const { actualTheme } = useThemeContext();
  return Colors[actualTheme];
}

export function Text(props: TextProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return <DefaultText style={[{ color }, style]} {...otherProps} />;
}

export function View(props: ViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  // Check if style has backgroundColor (handle both object and array styles)
  const styleArray = Array.isArray(style) ? style : (style ? [style] : []);
  const hasCustomBackground = styleArray.some(
    (s) => s && typeof s === 'object' && s !== null && 'backgroundColor' in s
  );

  // If no custom background, apply theme background first, then user styles
  const finalStyle = hasCustomBackground
    ? style
    : [{ backgroundColor }, style].filter(Boolean);

  return <DefaultView style={finalStyle} {...otherProps} />;
}
