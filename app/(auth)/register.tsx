import React, { useState } from 'react';
import { StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, View as RNView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from '@/components/Themed';
import { Input, Button } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import { spacing, fontSize, fontWeight } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import { Link, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const { register } = useAuth();
  const { showToast, ToastComponent } = useToast();
  const router = useRouter();
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string) => {
    // At least 6 characters
    return password.length >= 6;
  };

  const getPasswordStrength = (password: string): { strength: string; color: string } => {
    if (password.length === 0) return { strength: '', color: colors.textSecondary };
    if (password.length < 6) return { strength: 'Yếu', color: colors.error };
    if (password.length < 8) return { strength: 'Trung bình', color: colors.warning };
    if (password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password)) {
      return { strength: 'Mạnh', color: colors.success };
    }
    return { strength: 'Khá', color: colors.info };
  };

  const handleRegister = async () => {
    // Reset errors
    setErrors({});

    // Validation
    if (!name.trim()) {
      setErrors({ name: 'Vui lòng nhập tên của bạn' });
      return;
    }

    if (!email.trim()) {
      setErrors({ email: 'Vui lòng nhập email' });
      return;
    }

    if (!validateEmail(email)) {
      setErrors({ email: 'Email không hợp lệ' });
      return;
    }

    if (!password) {
      setErrors({ password: 'Vui lòng nhập mật khẩu' });
      return;
    }

    if (!validatePassword(password)) {
      setErrors({ password: 'Mật khẩu phải có ít nhất 6 ký tự' });
      return;
    }

    if (password !== confirmPassword) {
      setErrors({ confirmPassword: 'Mật khẩu xác nhận không khớp' });
      return;
    }

    setLoading(true);
    try {
      await register(email.trim(), password, name.trim());
      showToast('Đăng ký thành công!', 'success');
      router.replace('/(tabs)');
    } catch (error: any) {
      showToast(error.message || 'Đăng ký thất bại. Vui lòng thử lại!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(password);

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
              <FontAwesome name="user-plus" size={48} color={colors.primary} style={styles.logo} />
              <Text style={[styles.title, { color: colors.text }]}>
                Tạo tài khoản
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Đăng ký để bắt đầu sử dụng ứng dụng
              </Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              <Input
                label="Tên của bạn"
                placeholder="Nhập tên của bạn"
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (errors.name) setErrors({ ...errors, name: undefined });
                }}
                autoCapitalize="words"
                error={errors.name}
                leftIcon={<FontAwesome name="user" size={18} color={colors.textTertiary} />}
              />

              <Input
                label="Email"
                placeholder="Nhập email của bạn"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (errors.email) setErrors({ ...errors, email: undefined });
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={errors.email}
                leftIcon={<FontAwesome name="envelope" size={18} color={colors.textTertiary} />}
              />

              <Input
                label="Mật khẩu"
                placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errors.password) setErrors({ ...errors, password: undefined });
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password-new"
                error={errors.password}
                leftIcon={<FontAwesome name="lock" size={18} color={colors.textTertiary} />}
                rightIcon={
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                  >
                    <FontAwesome
                      name={showPassword ? 'eye' : 'eye-slash'}
                      size={18}
                      color={colors.textTertiary}
                    />
                  </TouchableOpacity>
                }
              />

              {password.length > 0 && (
                <RNView style={styles.passwordStrength}>
                  <Text style={[styles.passwordStrengthText, { color: passwordStrength.color }]}>
                    Độ mạnh: {passwordStrength.strength}
                  </Text>
                </RNView>
              )}

              <Input
                label="Xác nhận mật khẩu"
                placeholder="Nhập lại mật khẩu"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: undefined });
                }}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoComplete="password-new"
                error={errors.confirmPassword}
                leftIcon={<FontAwesome name="lock" size={18} color={colors.textTertiary} />}
                rightIcon={
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeButton}
                  >
                    <FontAwesome
                      name={showConfirmPassword ? 'eye' : 'eye-slash'}
                      size={18}
                      color={colors.textTertiary}
                    />
                  </TouchableOpacity>
                }
              />

              <Button
                title={loading ? 'Đang đăng ký...' : 'Đăng ký'}
                onPress={handleRegister}
                variant="primary"
                size="large"
                loading={loading}
                disabled={loading}
                style={styles.registerButton}
              />

              {/* Login Link */}
              <RNView style={styles.loginContainer}>
                <Text style={[styles.loginText, { color: colors.textSecondary }]}>
                  Đã có tài khoản?{' '}
                </Text>
                <Link href="/(auth)/login" asChild>
                  <TouchableOpacity>
                    <Text style={[styles.loginLink, { color: colors.primary }]}>
                      Đăng nhập ngay
                    </Text>
                  </TouchableOpacity>
                </Link>
              </RNView>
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
  },
  form: {
    width: '100%',
  },
  passwordStrength: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  passwordStrengthText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  registerButton: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: spacing.md,
    fontSize: fontSize.sm,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    fontSize: fontSize.sm,
  },
  loginLink: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  eyeButton: {
    padding: spacing.xs,
  },
});

