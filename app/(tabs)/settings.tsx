import React, { useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  View as RNView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from '@/components/Themed';
import { Card, Button } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { useThemeContext } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { spacing, fontSize, fontWeight, borderRadius } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';

type ThemeMode = 'light' | 'dark' | 'auto';

const themeOptions: { value: ThemeMode; label: string; icon: string; description: string }[] = [
  { 
    value: 'light', 
    label: 'Sáng', 
    icon: 'sun-o',
    description: 'Giao diện sáng, dễ nhìn vào ban ngày'
  },
  { 
    value: 'dark', 
    label: 'Tối', 
    icon: 'moon-o',
    description: 'Giao diện tối, bảo vệ mắt vào ban đêm'
  },
  { 
    value: 'auto', 
    label: 'Tự động', 
    icon: 'refresh',
    description: 'Tự động theo cài đặt hệ thống'
  },
];

export default function SettingsScreen() {
  const { themeMode, actualTheme, setThemeMode } = useThemeContext();
  const { logout, user } = useAuth();
  const colorScheme = actualTheme ?? 'light';
  const colors = Colors[colorScheme];
  const { showToast, ToastComponent } = useToast();
  const router = useRouter();

  // Future settings can be added here
  const [notifications, setNotifications] = useState(true);
  const [saveHistory, setSaveHistory] = useState(true);

  const handleThemeChange = (mode: ThemeMode) => {
    setThemeMode(mode);
    showToast(`Đã chuyển sang chế độ ${themeOptions.find(o => o.value === mode)?.label.toLowerCase()}`, 'success');
  };

  return (
    <>
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top']}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              Cài đặt
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Tùy chỉnh ứng dụng theo ý thích của bạn
            </Text>
          </View>

          {/* Appearance Section */}
          <Card style={styles.card}>
            <RNView style={styles.cardHeader}>
              <FontAwesome name="paint-brush" size={20} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Giao diện
              </Text>
            </RNView>

            <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
              Chọn chế độ hiển thị
            </Text>

            <RNView style={styles.themeOptionsContainer}>
              {themeOptions.map((option) => {
                const isSelected = themeMode === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                      style={[
                        styles.themeOption,
                        {
                          backgroundColor: isSelected
                            ? colors.primary
                            : (colors.unselectedBackground || colors.backgroundSecondary),
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                    onPress={() => handleThemeChange(option.value)}
                    activeOpacity={0.7}
                  >
                    <FontAwesome
                      name={option.icon as any}
                      size={24}
                      color={isSelected ? '#FFFFFF' : colors.text}
                      style={styles.themeOptionIcon}
                    />
                    <RNView style={styles.themeOptionTextContainer}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.themeOptionLabel,
                          {
                            color: isSelected ? '#FFFFFF' : colors.text,
                            fontWeight: isSelected ? fontWeight.bold : fontWeight.semibold,
                            textShadowColor: isSelected ? 'rgba(0, 0, 0, 0.3)' : 'transparent',
                            textShadowOffset: isSelected ? { width: 0, height: 1 } : { width: 0, height: 0 },
                            textShadowRadius: isSelected ? 2 : 0,
                          },
                        ]}
                      >
                        {option.label}
                      </Text>
                      <Text
                        numberOfLines={2}
                        ellipsizeMode="tail"
                        style={[
                          styles.themeOptionDescription,
                          {
                            color: isSelected
                              ? '#FFFFFF'
                              : colors.textSecondary,
                            opacity: isSelected ? 0.95 : 1,
                            textShadowColor: isSelected ? 'rgba(0, 0, 0, 0.2)' : 'transparent',
                            textShadowOffset: isSelected ? { width: 0, height: 1 } : { width: 0, height: 0 },
                            textShadowRadius: isSelected ? 1 : 0,
                          },
                        ]}
                      >
                        {option.description}
                      </Text>
                    </RNView>
                    {isSelected && (
                      <RNView style={styles.checkIconContainer}>
                        <FontAwesome
                          name="check-circle"
                          size={22}
                          color="#FFFFFF"
                        />
                      </RNView>
                    )}
                  </TouchableOpacity>
                );
              })}
            </RNView>
          </Card>

          {/* Preferences Section */}
          <Card style={styles.card}>
            <RNView style={styles.cardHeader}>
              <FontAwesome name="cog" size={20} color={colors.secondary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Tùy chọn
              </Text>
            </RNView>

            {/* Notification Toggle */}
            <RNView style={[styles.settingRow, { borderBottomColor: colors.borderLight }]}>
              <RNView style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  Thông báo
                </Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                  Nhận thông báo về công thức mới và cập nhật
                </Text>
              </RNView>
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ 
                  false: colorScheme === 'dark' ? colors.border : '#e0e0e0', 
                  true: colors.primary 
                }}
                thumbColor={notifications ? '#FFFFFF' : (colorScheme === 'dark' ? '#9E9E9E' : '#f4f3f4')}
              />
            </RNView>

            {/* Save History Toggle */}
            <RNView style={[styles.settingRow, { borderBottomColor: colors.borderLight }]}>
              <RNView style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  Lưu lịch sử
                </Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                  Tự động lưu các công thức bạn đã xem
                </Text>
              </RNView>
              <Switch
                value={saveHistory}
                onValueChange={setSaveHistory}
                trackColor={{ 
                  false: colorScheme === 'dark' ? colors.border : '#e0e0e0', 
                  true: colors.primary 
                }}
                thumbColor={saveHistory ? '#FFFFFF' : (colorScheme === 'dark' ? '#9E9E9E' : '#f4f3f4')}
              />
            </RNView>
          </Card>

          {/* Account Section */}
          <Card style={styles.card}>
            <RNView style={styles.cardHeader}>
              <FontAwesome name="user-circle" size={20} color={colors.secondary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Tài khoản
              </Text>
            </RNView>

            {user && (
              <RNView style={styles.aboutRow}>
                <Text style={[styles.aboutLabel, { color: colors.textSecondary }]}>
                  Email
                </Text>
                <Text style={[styles.aboutValue, { color: colors.text }]}>
                  {user.email}
                </Text>
              </RNView>
            )}

            <Button
              title="Đăng xuất"
              onPress={async () => {
                try {
                  await logout();
                  showToast('Đã đăng xuất thành công', 'success');
                  router.replace('/(auth)/login');
                } catch (error) {
                  showToast('Có lỗi xảy ra', 'error');
                }
              }}
              variant="outline"
              size="medium"
              style={styles.logoutButton}
            />
          </Card>

          {/* About Section */}
          <Card style={styles.card}>
            <RNView style={styles.cardHeader}>
              <FontAwesome name="info-circle" size={20} color={colors.info} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Về ứng dụng
              </Text>
            </RNView>

            <RNView style={styles.aboutRow}>
              <Text style={[styles.aboutLabel, { color: colors.textSecondary }]}>
                Phiên bản
              </Text>
              <Text style={[styles.aboutValue, { color: colors.text }]}>
                1.0.0
              </Text>
            </RNView>
          </Card>
        </ScrollView>
      </SafeAreaView>
      {ToastComponent}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  card: {
    marginBottom: spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  cardTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginLeft: spacing.sm,
  },
  cardDescription: {
    fontSize: fontSize.sm,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  themeOptionsContainer: {
    gap: spacing.sm,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    overflow: 'hidden', // Prevent content overflow
    position: 'relative', // Ensure proper layering
  },
  themeOptionIcon: {
    marginRight: spacing.sm,
    flexShrink: 0, // Prevent icon from shrinking
  },
  themeOptionTextContainer: {
    marginLeft: spacing.sm,
    flex: 1,
    flexShrink: 1,
    minWidth: 0, // Allow text to shrink properly
  },
  themeOptionLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
    lineHeight: fontSize.md * 1.2,
  },
  themeOptionDescription: {
    fontSize: fontSize.xs,
    lineHeight: 16,
  },
  checkIconContainer: {
    marginLeft: spacing.sm,
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  settingInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  settingLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xs,
  },
  settingDescription: {
    fontSize: fontSize.sm,
    lineHeight: 18,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  aboutLabel: {
    fontSize: fontSize.sm,
  },
  aboutValue: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  logoutButton: {
    marginTop: spacing.md,
  },
});

