import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Colors from '@/constants/Colors';
import { spacing, borderRadius, fontSize, fontWeight } from '@/constants/Theme';
import { useThemeContext } from '@/contexts/ThemeContext';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number;
  onClose: () => void;
  visible: boolean;
}

export default function Toast({
  message,
  type = 'info',
  duration = 3000,
  onClose,
  visible,
}: ToastProps) {
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];
  const translateY = React.useRef(new Animated.Value(-100)).current;
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Slide in
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto dismiss
      const timer = setTimeout(() => {
        handleClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const typeConfig = {
    success: {
      icon: 'check-circle',
      backgroundColor: colors.success,
      iconColor: '#FFFFFF',
    },
    error: {
      icon: 'exclamation-circle',
      backgroundColor: colors.error,
      iconColor: '#FFFFFF',
    },
    info: {
      icon: 'info-circle',
      backgroundColor: colors.info,
      iconColor: '#FFFFFF',
    },
    warning: {
      icon: 'exclamation-triangle',
      backgroundColor: colors.warning,
      iconColor: '#FFFFFF',
    },
  };

  const config = typeConfig[type];

  if (!visible) return null;

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top']}
      pointerEvents="box-none"
    >
      <Animated.View
        style={[
          styles.toast,
          {
            backgroundColor: config.backgroundColor,
            transform: [{ translateY }],
            opacity,
          },
        ]}
      >
        <FontAwesome
          name={config.icon as any}
          size={20}
          color={config.iconColor}
          style={styles.icon}
        />
        <Text style={styles.message}>{message}</Text>
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <FontAwesome name="times" size={16} color={config.iconColor} />
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    minHeight: 56,
  },
  icon: {
    marginRight: spacing.sm,
  },
  message: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  closeButton: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
  },
});

