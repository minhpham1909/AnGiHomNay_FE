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

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const { login } = useAuth();
  const { showToast, ToastComponent } = useToast();
  const router = useRouter();
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleLogin = async () => {
    // Reset errors
    setErrors({});

    // Validation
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

    if (password.length < 6) {
      setErrors({ password: 'Mật khẩu phải có ít nhất 6 ký tự' });
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      showToast('Đăng nhập thành công!', 'success');
      router.replace('/(tabs)');
    } catch (error: any) {
      showToast(error.message || 'Đăng nhập thất bại. Vui lòng thử lại!', 'error');
    } finally {
      setLoading(false);
    }
  };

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
              <FontAwesome name="cutlery" size={48} color={colors.primary} style={styles.logo} />
              <Text style={[styles.title, { color: colors.text }]}>
                Chào mừng trở lại!
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Đăng nhập để tiếp tục sử dụng ứng dụng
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
                placeholder="Nhập mật khẩu của bạn"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errors.password) setErrors({ ...errors, password: undefined });
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password"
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

              <TouchableOpacity
                onPress={() => router.push('/(auth)/forgot-password')}
                style={styles.forgotPasswordButton}
              >
                <Text style={[styles.forgotPasswordText, { color: colors.primary }]}>
                  Quên mật khẩu?
                </Text>
              </TouchableOpacity>

              <Button
                title={loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                onPress={handleLogin}
                variant="primary"
                size="large"
                loading={loading}
                disabled={loading}
                style={styles.loginButton}
              />

              {/* Register Link */}
              <RNView style={styles.registerContainer}>
                <Text style={[styles.registerText, { color: colors.textSecondary }]}>
                  Chưa có tài khoản?{' '}
                </Text>
                <Link href="/(auth)/register" asChild>
                  <TouchableOpacity>
                    <Text style={[styles.registerLink, { color: colors.primary }]}>
                      Đăng ký ngay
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
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  forgotPasswordText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  loginButton: {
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
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerText: {
    fontSize: fontSize.sm,
  },
  registerLink: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  eyeButton: {
    padding: spacing.xs,
  },
});

