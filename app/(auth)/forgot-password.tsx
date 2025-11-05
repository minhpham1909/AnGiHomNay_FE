import React, { useState } from 'react';
import { StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from '@/components/Themed';
import { Input, Button } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import { spacing, fontSize, fontWeight } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const { forgotPassword } = useAuth();
  const { showToast, ToastComponent } = useToast();
  const router = useRouter();
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSendReset = async () => {
    setError('');

    if (!email.trim()) {
      setError('Vui lòng nhập email');
      return;
    }

    if (!validateEmail(email)) {
      setError('Email không hợp lệ');
      return;
    }

    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
      showToast('Email đặt lại mật khẩu đã được gửi!', 'success');
    } catch (error: any) {
      setError(error.message || 'Gửi email thất bại. Vui lòng thử lại!');
      showToast(error.message || 'Gửi email thất bại. Vui lòng thử lại!', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <>
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
          <View style={styles.successContainer}>
            <FontAwesome name="check-circle" size={64} color={colors.success} style={styles.successIcon} />
            <Text style={[styles.successTitle, { color: colors.text }]}>
              Email đã được gửi!
            </Text>
            <Text style={[styles.successText, { color: colors.textSecondary }]}>
              Vui lòng kiểm tra hộp thư của bạn và làm theo hướng dẫn trong email để đặt lại mật khẩu.
            </Text>
            <Button
              title="Quay lại đăng nhập"
              onPress={() => router.replace('/(auth)/login')}
              variant="primary"
              size="large"
              style={styles.backButton}
            />
          </View>
        </SafeAreaView>
        {ToastComponent}
      </>
    );
  }

  return (
    <>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity
                onPress={() => router.back()}
                style={styles.backButtonHeader}
              >
                <FontAwesome name="arrow-left" size={24} color={colors.text} />
              </TouchableOpacity>
              <FontAwesome name="key" size={48} color={colors.primary} style={styles.logo} />
              <Text style={[styles.title, { color: colors.text }]}>
                Quên mật khẩu?
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Nhập email của bạn, chúng tôi sẽ gửi link để đặt lại mật khẩu
              </Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              <Input
                label="Email"
                placeholder="Nhập email của bạn"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (error) setError('');
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={error}
                leftIcon={<FontAwesome name="envelope" size={18} color={colors.textTertiary} />}
              />

              <Button
                title={loading ? 'Đang gửi...' : 'Gửi email đặt lại mật khẩu'}
                onPress={handleSendReset}
                variant="primary"
                size="large"
                loading={loading}
                disabled={loading}
                style={styles.sendButton}
              />

              <TouchableOpacity
                onPress={() => router.back()}
                style={styles.cancelButton}
              >
                <Text style={[styles.cancelText, { color: colors.textSecondary }]}>
                  Hủy
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      {ToastComponent}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  backButtonHeader: {
    alignSelf: 'flex-start',
    marginBottom: spacing.md,
    padding: spacing.xs,
  },
  logo: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.md,
  },
  form: {
    width: '100%',
  },
  sendButton: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  cancelButton: {
    alignItems: 'center',
    padding: spacing.md,
  },
  cancelText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  successIcon: {
    marginBottom: spacing.lg,
  },
  successTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  successText: {
    fontSize: fontSize.sm,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  backButton: {
    marginTop: spacing.md,
  },
});

