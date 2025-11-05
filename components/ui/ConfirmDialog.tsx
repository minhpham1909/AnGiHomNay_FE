import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Colors from '@/constants/Colors';
import { spacing, borderRadius, fontSize, fontWeight, shadows } from '@/constants/Theme';
import { useThemeContext } from '@/contexts/ThemeContext';
import { Button } from './';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'danger' | 'info';
}

export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  onConfirm,
  onCancel,
  type = 'info',
}: ConfirmDialogProps) {
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.dialog,
                {
                  backgroundColor: colors.cardBackground,
                },
                shadows.large,
              ]}
            >
              <SafeAreaView edges={['bottom']}>
                {/* Icon */}
                <View style={styles.iconContainer}>
                  <FontAwesome
                    name={type === 'danger' ? 'exclamation-triangle' : 'info-circle'}
                    size={48}
                    color={type === 'danger' ? colors.error : colors.info}
                  />
                </View>

                {/* Title */}
                <Text
                  style={[
                    styles.title,
                    { color: colors.text },
                  ]}
                >
                  {title}
                </Text>

                {/* Message */}
                <Text
                  style={[
                    styles.message,
                    { color: colors.textSecondary },
                  ]}
                >
                  {message}
                </Text>

                {/* Buttons */}
                <View style={styles.buttonContainer}>
                  <Button
                    title={cancelText}
                    onPress={onCancel}
                    variant="outline"
                    size="medium"
                    style={[styles.button, styles.cancelButton]}
                  />
                  <Button
                    title={confirmText}
                    onPress={onConfirm}
                    variant={type === 'danger' ? 'primary' : 'secondary'}
                    size="medium"
                    style={[styles.button, styles.confirmButton]}
                  />
                </View>
              </SafeAreaView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  message: {
    fontSize: fontSize.md,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
  },
  cancelButton: {
    // Styles handled by variant
  },
  confirmButton: {
    // Styles handled by variant
  },
});

