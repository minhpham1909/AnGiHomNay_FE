import React, { useState } from 'react';
import { StyleSheet, ScrollView, Modal, TouchableOpacity, View as RNView, Image, Keyboard, TouchableWithoutFeedback, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from '@/components/Themed';
import { Card, Input, Button } from '@/components/ui';
import { Formik } from 'formik';
import * as Yup from 'yup';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import { spacing, fontSize, fontWeight, borderRadius } from '@/constants/Theme';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useToast } from '@/hooks/useToast';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/contexts/AuthContext';
import DateTimePicker from '@react-native-community/datetimepicker';
import Constants from 'expo-constants';

type DietOption = { value: string; label: string; icon: string; description?: string };

const defaultDiets: DietOption[] = [
  { value: 'default', label: 'Bình thường', icon: 'cutlery' },
  { value: 'vegetarian', label: 'Ăn chay', icon: 'leaf' },
  { value: 'vegan', label: 'Thuần chay', icon: 'circle' },
  { value: 'keto', label: 'Keto', icon: 'tint' },
  { value: 'paleo', label: 'Paleo', icon: 'apple' },
  { value: 'halal', label: 'Halal', icon: 'star' },
  { value: 'diet', label: 'Ăn kiêng', icon: 'heart' },
  { value: 'gym', label: 'Tập Gym', icon: 'trophy' },
];

const ValidationSchema = Yup.object().shape({
  displayName: Yup.string().required('Vui lòng nhập tên của bạn'),
  allergies: Yup.string(),
  diet: Yup.string().required(),
});

export default function CollectInfoScreen() {
  const [customDiets, setCustomDiets] = useState<{ value: string; label: string; icon: string; description?: string }[]>([]);
  const [showAddDiet, setShowAddDiet] = useState(false);
  const [newDiet, setNewDiet] = useState({ name: '', description: '' });
  const [avatarUrl, setAvatarUrl] = useState<string|null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [dobPickerVisible, setDobPickerVisible] = useState(false);
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];
  const { showToast, ToastComponent } = useToast();
  const router = useRouter();
  const { user, token } = useAuth();

  const fullDiets = [...defaultDiets, ...(customDiets.length ? customDiets.map(d => ({ ...d, value: d.label })) : [])];

  const isValidDateISO = (value: string) => {
    if (!value) return true;
    const m = value.match(/^\d{4}-\d{2}-\d{2}$/);
    if (!m) return false;
    const d = new Date(value);
    return !isNaN(d.getTime()) && value === d.toISOString().slice(0, 10);
  };

  const formatDisplayDOB = (v: string) => {
    if (!v) return 'Chọn ngày sinh';
    const dt = v.split('-');
    if (dt.length === 3) return `${dt[2]}/${dt[1]}/${dt[0]}`;
    return v;
  };

  // Đảm bảo chỉ 1 customDietary được chọn
  const handleAddCustomDiet = () => {
    if (!newDiet.name.trim()) return;
    setCustomDiets([{ value: newDiet.name.trim(), label: newDiet.name.trim(), icon: 'edit', description: newDiet.description }]); // chỉ giữ 1 custom diet
    setShowAddDiet(false);
    setNewDiet({ name: '', description: '' });
  };

  const CLOUDINARY_URL = 'https://api.cloudinary.com/v1_1/dwgkatihn/image/upload';
  const CLOUDINARY_UPLOAD_PRESET = 'Angihomnay-image-saver';

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('Bạn cần cho phép truy cập ảnh!', 'warning');
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1,1],
      quality: 0.8
    });
    if (!result.canceled && result.assets && result.assets[0]?.uri) {
      uploadAvatar(result.assets[0].uri);
    }
  };
  const uploadAvatar = async (uri: string) => {
    try {
      setUploadingAvatar(true);
      let formData = new FormData();
      formData.append('file', {
        uri,
        type: 'image/jpeg',
        name: 'avatar.jpg',
      } as any);
      formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
      const response = await fetch(CLOUDINARY_URL, {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = await response.json();
      if (data.secure_url) {
        setAvatarUrl(data.secure_url);
        showToast('Đã đổi avatar!', 'success');
      } else {
        throw new Error('Không upload được ảnh!');
      }
    } catch (e) {
      showToast('Lỗi upload ảnh!', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={{alignItems:'center', marginBottom: spacing.lg}}>
            <RNView style={styles.avatarWrap}>
              <TouchableOpacity
                onPress={pickAvatar}
                disabled={uploadingAvatar}
                style={{position:'relative'}}>
                <RNView style={[styles.avatarCircle, {backgroundColor: colors.cardBackground, borderColor: colors.border}]}> 
                  {avatarUrl ? (
                    <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
                  ) : (
                    <FontAwesome name="user-circle-o" size={92} color={colors.primary} />
                  )}
                  <RNView style={[styles.avatarEditBtn, {backgroundColor: colors.primary}]}>
                    {uploadingAvatar ? (
                      <FontAwesome name="spinner" size={18} color={colors.textInverse} style={{marginRight:2}} />
                    ) : (
                      <FontAwesome name="camera" size={18} color={colors.textInverse} />
                    )}
                  </RNView>
                </RNView>
              </TouchableOpacity>
            </RNView>
          </View>
          <Formik
            initialValues={{ displayName: '', allergies: '', diet: 'default', avatar: undefined }}
            validationSchema={ValidationSchema}
            onSubmit={async (values, { setSubmitting }) => {
              setSubmitting(true);
              try {
                // Validate date of birth if provided
                if (dateOfBirth && !isValidDateISO(dateOfBirth)) {
                  showToast('Ngày sinh không hợp lệ. Định dạng: YYYY-MM-DD', 'warning');
                  setSubmitting(false);
                  return;
                }

                let dietaryPreferences = values.diet || 'default';
                let customDietary = null;
                if (dietaryPreferences === 'custom') {
                  const custom = customDiets[0];
                  customDietary = {
                    label: custom?.label,
                    description: custom?.description,
                    icon: custom?.icon
                  };
                }

                const payload = {
                  userId: user?.userId || 'guest',
                  name: values.displayName,
                  dietaryPreferences,
                  customDietary,
                  allergies: values.allergies
                    ? values.allergies.split(',').map((s: string) => s.trim()).filter(Boolean)
                    : [],
                  avatarUrl,
                  gender,
                  dateOfBirth,
                };

                // Get API URL
                const getApiBaseUrl = () => {
                  const extra = (Constants.expoConfig?.extra || {}) as any;
                  if (extra.API_URL) return extra.API_URL as string;
                  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL as string;
                  const hostUri = (Constants.expoConfig as any)?.hostUri || (Constants as any)?.manifest?.hostUri;
                  if (hostUri) {
                    const host = String(hostUri).split(':')[0];
                    return `http://${host}:3000`;
                  }
                  return 'http://localhost:3000';
                };

                const API_URL = getApiBaseUrl();
                
                // Prepare headers with token
                const headers: HeadersInit = {
                  'Content-Type': 'application/json',
                };
                
                if (token) {
                  headers['Authorization'] = `Bearer ${token}`;
                }

                const res = await fetch(`${API_URL}/api/user/profile`, {
                  method: 'POST',
                  headers,
                  body: JSON.stringify(payload),
                });

                if (!res.ok) {
                  let msg = `Không thể cập nhật hồ sơ (${res.status})`;
                  try {
                    const j = await res.json();
                    if (j?.error) msg = j.error;
                  } catch {}
                  throw new Error(msg);
                }

                showToast('Đã lưu thông tin!', 'success');
                router.replace('/(tabs)');
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Lỗi. Vui lòng thử lại.', 'error');
              } finally {
                setSubmitting(false);
              }
            }}
          >
            {({ handleChange, handleBlur, handleSubmit, setFieldValue, values, isSubmitting, errors, touched }) => (
              <RNView>
                <Card style={styles.card}>
                  <Input
                    label="Tên hiển thị*"
                    value={values.displayName}
                    onChangeText={handleChange('displayName')}
                    onBlur={handleBlur('displayName')}
                    placeholder="Tên của bạn"
                    error={touched.displayName && errors.displayName ? errors.displayName : undefined}
                  />
                  <Input
                    label="Dị ứng thực phẩm"
                    value={values.allergies}
                    onChangeText={handleChange('allergies')}
                    onBlur={handleBlur('allergies')}
                    placeholder="Ví dụ: đậu phộng, hải sản..."
                    multiline
                  />
                </Card>
                <Card style={styles.card}>
                  <Text style={styles.sectionTitle}>Thông tin cơ bản</Text>
                  <RNView style={styles.genderRow}>
                    <TouchableOpacity
                      onPress={() => setGender('male')}
                      style={[
                        styles.genderButton,
                        { backgroundColor: gender === 'male' ? colors.primary : colors.cardBackground, borderColor: colors.primary }
                      ]}
                    >
                      <Text style={{ color: gender === 'male' ? '#FFF' : colors.text, textAlign: 'center' }}>
                        {gender === 'male' ? 'Nam ✓' : 'Nam'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setGender('female')}
                      style={[
                        styles.genderButton,
                        { backgroundColor: gender === 'female' ? colors.primary : colors.cardBackground, borderColor: colors.primary }
                      ]}
                    >
                      <Text style={{ color: gender === 'female' ? '#FFF' : colors.text, textAlign: 'center' }}>
                        {gender === 'female' ? 'Nữ ✓' : 'Nữ'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setGender('other')}
                      style={[
                        styles.genderButton,
                        { backgroundColor: gender === 'other' ? colors.primary : colors.cardBackground, borderColor: colors.primary }
                      ]}
                    >
                      <Text style={{ color: gender === 'other' ? '#FFF' : colors.text, textAlign: 'center' }}>
                        {gender === 'other' ? 'Khác ✓' : 'Khác'}
                      </Text>
                    </TouchableOpacity>
                  </RNView>
                  <RNView style={{ marginTop: spacing.md, alignItems: 'flex-start' }}>
                    <TouchableOpacity 
                      onPress={() => setDobPickerVisible(true)} 
                      style={[styles.dobPickerBtn, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                      activeOpacity={0.7}
                    >
                      <FontAwesome name="calendar" size={17} color={colors.primary} />
                      <Text style={[styles.dobText, { color: colors.text, marginLeft: spacing.sm }]}>{formatDisplayDOB(dateOfBirth)}</Text>
                    </TouchableOpacity>
                    {dobPickerVisible && Platform.OS !== 'ios' && (
                      <DateTimePicker
                        value={dateOfBirth ? new Date(dateOfBirth) : new Date("2002-01-01")}
                        mode="date"
                        display="default"
                        onChange={(_e, selected) => {
                          setDobPickerVisible(false);
                          if (selected) {
                            const iso = selected.toISOString().slice(0, 10);
                            setDateOfBirth(iso);
                          }
                        }}
                        maximumDate={new Date()}
                      />
                    )}
                    {dobPickerVisible && Platform.OS === 'ios' && (
                      <Modal
                        visible={dobPickerVisible}
                        transparent
                        animationType="slide"
                        onRequestClose={() => setDobPickerVisible(false)}
                      >
                        <RNView style={styles.iosPickerModal}>
                          <RNView style={[styles.iosPickerContainer, { backgroundColor: colors.cardBackground }]}>
                            <RNView style={styles.iosPickerHeader}>
                              <TouchableOpacity onPress={() => setDobPickerVisible(false)}>
                                <Text style={[styles.iosPickerButton, { color: colors.primary }]}>Hoàn tất</Text>
                              </TouchableOpacity>
                            </RNView>
                            <DateTimePicker
                              value={dateOfBirth ? new Date(dateOfBirth) : new Date("2002-01-01")}
                              mode="date"
                              display="spinner"
                              onChange={(_e, selected) => {
                                if (selected) {
                                  const iso = selected.toISOString().slice(0, 10);
                                  setDateOfBirth(iso);
                                }
                              }}
                              maximumDate={new Date()}
                            />
                          </RNView>
                        </RNView>
                      </Modal>
                    )}
                  </RNView>
                </Card>
                <Card style={styles.card}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Chế độ ăn yêu thích*</Text>
                  <RNView style={styles.dietsContainer}>
                    {fullDiets.map(option => {
                      const isSelected = values.diet === option.value;
                      return (
                        <TouchableOpacity
                          key={option.label}
                          style={[
                            styles.dietOption,
                            { backgroundColor: isSelected ? colors.primary : colors.backgroundSecondary, borderColor: isSelected ? colors.primary : colors.border },
                          ]}
                          onPress={() => setFieldValue('diet', option.value)}
                        >
                          <FontAwesome name={option.icon as any} size={18} color={isSelected ? '#FFF' : colors.text} />
                          <Text style={{ color: isSelected ? '#FFF' : colors.text, fontWeight: isSelected ? 'bold' : 'normal', marginLeft: spacing.sm }}>
                            {option.label}
                          </Text>
                          {!!option.description && (
                            <Text numberOfLines={1} style={{ fontSize: fontSize.xs, color: isSelected ? '#FFF' : colors.textSecondary, opacity: 0.7 }}>{option.description}</Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                    <TouchableOpacity onPress={() => setShowAddDiet(true)} style={[styles.dietOption, { borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: 'transparent' }]}> 
                      <FontAwesome name="plus-circle" size={18} color={colors.primary} />
                      <Text style={{ color: colors.primary, marginLeft: spacing.sm, fontWeight: 'bold' }}>Thêm mới</Text>
                    </TouchableOpacity>
                  </RNView>
                  {touched.diet && errors.diet && <Text style={{ color: colors.error }}>{errors.diet}</Text>}
                </Card>
                <Button
                  title={isSubmitting ? 'Đang lưu...' : 'Lưu và tiếp tục'}
                  onPress={handleSubmit as any}
                  loading={isSubmitting}
                  variant="primary"
                  size="large"
                  style={styles.saveButton}
                />
                <Button title="Bỏ qua" onPress={() => router.replace('/(tabs)')} variant="outline" style={styles.skipButton} />
              </RNView>
            )}
          </Formik>
          </ScrollView>
        </TouchableWithoutFeedback>
      </SafeAreaView>
      <Modal visible={showAddDiet} animationType="slide" transparent>
        <RNView style={styles.modalBackdrop}>
          <RNView style={[styles.modalContent, { backgroundColor: colors.cardBackground }]}> 
            <Text style={[styles.modalTitle, { color: colors.text }]}>Thêm chế độ ăn</Text>
            <Input
              label="Tên chế độ ăn*"
              value={newDiet.name}
              onChangeText={(text) => setNewDiet(d => ({ ...d, name: text }))}
              placeholder="Nhập tên chế độ ăn"
              autoFocus
            />
            <Input
              label="Mô tả (không bắt buộc)"
              value={newDiet.description}
              onChangeText={(text) => setNewDiet(d => ({ ...d, description: text }))}
              placeholder="Thêm một số mô tả chi tiết"
              multiline
            />
            <Button title="Thêm" onPress={handleAddCustomDiet} disabled={!newDiet.name.trim()} style={{ marginVertical: spacing.md }} />
            <Button title="Hủy" onPress={() => setShowAddDiet(false)} variant="outline" />
          </RNView>
        </RNView>
      </Modal>
      {ToastComponent}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xl },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  subtitle: { fontSize: fontSize.sm, textAlign: 'center', marginBottom: spacing.md },
  card: { marginBottom: spacing.lg },
  cardTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  dietsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  dietOption: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, borderWidth: 2, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, marginBottom: spacing.sm, marginRight: spacing.sm },
  saveButton: { marginTop: spacing.sm },
  skipButton: { marginTop: spacing.sm },
  modalBackdrop: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.5)', 
    justifyContent: 'center', 
    alignItems: 'center',
    padding: spacing.md,
  },
  modalContent: { 
    width: '90%', 
    maxWidth: 400,
    borderRadius: borderRadius.xl, 
    padding: spacing.xl, 
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  modalTitle: { 
    fontWeight: fontWeight.bold, 
    fontSize: fontSize.xl, 
    marginBottom: spacing.lg, 
    textAlign: 'center' 
  },
  avatarWrap: { justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  avatarCircle: { 
    width: 104, 
    height: 104, 
    borderRadius: 60, 
    justifyContent: 'center', 
    alignItems: 'center', 
    overflow: 'hidden', 
    borderWidth: 2 
  },
  avatarEditBtn: { position: 'absolute', bottom: 5, right: 4, padding: 6, borderRadius: 20, elevation: 2 },
  avatarImage: { width: 104, height: 104, borderRadius: 60 },
  genderRow: { 
    flexDirection: 'row', 
    gap: spacing.sm, 
    marginBottom: spacing.md 
  },
  genderButton: {
    flex: 1,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dobPickerBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingVertical: spacing.sm, 
    paddingHorizontal: spacing.md, 
    borderWidth: 1, 
    borderRadius: borderRadius.md, 
    minWidth: 200 
  },
  dobText: { fontSize: fontSize.md },
  iosPickerModal: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  iosPickerContainer: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingBottom: spacing.xl,
  },
  iosPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  iosPickerButton: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
});
