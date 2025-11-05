import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, ScrollView, Modal, TouchableOpacity, View as RNView, Image, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, View } from '@/components/Themed';
import { Card, Input, Button } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import DateTimePicker from '@react-native-community/datetimepicker';
import { spacing, fontSize, fontWeight, borderRadius } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/contexts/AuthContext';
import Constants from 'expo-constants';

type Diet = { value: string; label: string; icon: string; description?: string };

const defaultDiets: Diet[] = [
  { value: 'default', label: 'Bình thường', icon: 'cutlery' },
  { value: 'vegetarian', label: 'Ăn chay', icon: 'leaf' },
  { value: 'vegan', label: 'Thuần chay', icon: 'circle' },
  { value: 'keto', label: 'Keto', icon: 'tint' },
  { value: 'paleo', label: 'Paleo', icon: 'apple' },
  { value: 'halal', label: 'Halal', icon: 'star' },
  { value: 'diet', label: 'Ăn kiêng', icon: 'heart' },
  { value: 'gym', label: 'Tập Gym', icon: 'trophy' },
];

export default function ProfileScreen() {
  // State for all fields
  const { user, token } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [editingName, setEditingName] = useState(false);
  const [allergies, setAllergies] = useState('');
  const [editingAllergy, setEditingAllergy] = useState(false);
  const [diets, setDiets] = useState<Diet[]>([defaultDiets[0]]); // first = selected
  const [customDiets, setCustomDiets] = useState<Diet[]>([]);
  const [showDietModal, setShowDietModal] = useState(false);
  const [newDiet, setNewDiet] = useState({ name: '', description: '', icon: 'edit' });
  const [dietModalEditIdx, setDietModalEditIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [dobPickerVisible, setDobPickerVisible] = useState(false);
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];
  const { showToast, ToastComponent } = useToast();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null); // Avatar state
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const allDietOptions = useMemo(() => [...defaultDiets, ...customDiets], [customDiets]);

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

  const isDefaultDiet = (diet: Diet) => defaultDiets.some(d => d.value === diet.value);

  // Edit or add logic for custom diet
  const handleSaveDietModal = () => {
    if (!newDiet.name.trim()) return;
    const dietObj = {
      value: newDiet.name.trim().toLowerCase(),
      label: newDiet.name.trim(),
      icon: newDiet.icon || 'edit',
      description: newDiet.description
    };
    if (dietModalEditIdx !== null) {
      const updatedCustom = [...customDiets];
      updatedCustom[dietModalEditIdx] = dietObj;
      setCustomDiets(updatedCustom);
      setDiets(diets.map((d, idx) => idx === dietModalEditIdx + defaultDiets.length ? dietObj : d));
    } else {
      setCustomDiets([...customDiets, dietObj]);
      setDiets([...diets, dietObj]);
    }
    setShowDietModal(false);
    setNewDiet({ name: '', description: '', icon: 'edit' });
    setDietModalEditIdx(null);
  };

  const handleRemoveDiet = (idx: number) => {
    if (isDefaultDiet(diets[idx])) {
      showToast('Không thể xoá chế độ ăn mặc định.', 'warning');
      return;
    }
    const updated = diets.slice();
    updated.splice(idx, 1);
    setDiets(updated);
  };

  // Nút edit chế độ ăn custom
  const handleEditDiet = (idx: number) => {
    if (!isDefaultDiet(diets[idx])) {
      const localIdx = idx - defaultDiets.length;
      const editingDiet = customDiets[localIdx];
      setNewDiet({ name: editingDiet.label, description: editingDiet.description || '', icon: editingDiet.icon || 'edit' });
      setDietModalEditIdx(localIdx);
      setShowDietModal(true);
    }
  };

  // Nút add chế độ ăn mới
  const handleAddDiet = () => {
    setNewDiet({ name: '', description: '', icon: 'edit' });
    setDietModalEditIdx(null);
    setShowDietModal(true);
  };

  // Chọn/chụp và upload Avatar lên Cloudinary
  const CLOUDINARY_URL = 'https://api.cloudinary.com/v1_1/dwgkatihn/image/upload';
  const CLOUDINARY_UPLOAD_PRESET = 'Angihomnay-image-saver';

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('Bạn cần cho phép truy cập ảnh!', 'warning');
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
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

  // Đảm bảo khi chọn custom diet, luôn chỉ lấy 1 customDietary
  const handleSave = async () => {
    setSaving(true);
    try {
      let dietaryPreferences = diets[0]?.value || 'default';
      let customDietary = null;
      if (dietaryPreferences === 'custom') {
        const selectedCustom = customDiets[0]; // chỉ lấy 1 custom diet
        customDietary = {
          label: selectedCustom?.label,
          description: selectedCustom?.description,
          icon: selectedCustom?.icon,
        };
      }
      const payload = {
        userId: user?.userId || 'guest',
        name,
        dietaryPreferences,
        customDietary,
        allergies: allergies
          ? allergies.split(',').map(s => s.trim()).filter(Boolean)
          : [],
        avatarUrl,
        gender,
        dateOfBirth,
      };
      if (!isValidDateISO(dateOfBirth)) {
        showToast('Ngày sinh không hợp lệ. Định dạng: YYYY-MM-DD', 'warning');
        setSaving(false);
        return;
      }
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
      
      // Add Authorization header if token exists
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
        try { const j = await res.json(); if (j?.error) msg = j.error; } catch { }
        throw new Error(msg);
      }
      showToast('Đã lưu hồ sơ!', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Có lỗi xảy ra.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Load profile from BE
  useEffect(() => {
    const loadProfile = async () => {
      if (!user?.userId) return;
      try {
        const extra = (Constants.expoConfig?.extra || {}) as any;
        const hostUri = (Constants.expoConfig as any)?.hostUri || (Constants as any)?.manifest?.hostUri;
        const API_URL = extra.API_URL || process.env.EXPO_PUBLIC_API_URL || (hostUri ? `http://${String(hostUri).split(':')[0]}:3000` : 'http://localhost:3000');
        const res = await fetch(`${API_URL}/api/users/${user.userId}`);
        if (!res.ok) return;
        const data = await res.json();
        const u = data.user || {};
        setName(u.name || '');
        setAvatarUrl(u.avatarUrl || null);
        setGender(u.gender || '');
        setDateOfBirth(u.dateOfBirth || '');
        setAllergies(Array.isArray(u.allergies) ? u.allergies.join(', ') : (u.allergies || ''));
        // diet
        const pref = u.dietaryPreferences || 'default';
        const found = defaultDiets.find(d => d.value === pref);
        if (found) setDiets([found]);
      } catch { }
    };
    loadProfile();
  }, [user?.userId]);

  return (
    <>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={{ alignItems: 'center', marginBottom: spacing.md }}>
              <RNView style={styles.avatarWrap}>
                <TouchableOpacity
                  onPress={pickAvatar}
                  disabled={uploadingAvatar}
                  style={{ position: 'relative' }}>
                  <RNView style={[styles.avatarCircle, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
                    {avatarUrl ? (
                      <Image source={{ uri: avatarUrl }} style={{ width: 104, height: 104, borderRadius: 60 }} />
                    ) : (
                      <FontAwesome name="user-circle-o" size={92} color={colors.primary} />
                    )}
                    <RNView style={[styles.avatarEditBtn, { backgroundColor: colors.primary }]}>
                      {uploadingAvatar ? (
                        <FontAwesome name="spinner" size={18} color={colors.textInverse} style={{ marginRight: 2 }} />
                      ) : (
                        <FontAwesome name="camera" size={18} color={colors.textInverse} />
                      )}
                    </RNView>
                  </RNView>
                </TouchableOpacity>
              </RNView>
            </View>
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Tên hiển thị</Text>
              {editingName ? (
                <RNView style={styles.inlineEditRow}>
                  <RNView style={{ flex: 1 }}>
                    <Input
                      value={name}
                      onChangeText={setName}
                      placeholder="Tên gọi của bạn"
                      autoFocus
                      style={{ width: '100%' }}
                      returnKeyType="done"
                      blurOnSubmit
                      onSubmitEditing={Keyboard.dismiss}
                    />
                  </RNView>
                  <Button title="Lưu" onPress={() => setEditingName(false)} style={{ marginLeft: spacing.sm }} size="small" />
                </RNView>
              ) : (
                <TouchableOpacity onPress={() => setEditingName(true)}>
                  <Text style={[styles.value, { color: colors.text }]} numberOfLines={1}>{name || 'Chưa có tên'}</Text>
                  <Text style={[styles.editHint, { color: colors.primary }]}>Nhấn để sửa</Text>
                </TouchableOpacity>
              )}
            </Card>
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Thông tin cơ bản</Text>
              <RNView style={styles.inlineEditRow}>
                <Button title={gender === 'male' ? 'Nam ✓' : 'Nam'} onPress={() => setGender('male')} size="small" style={{ marginRight: 8 }} />
                <Button title={gender === 'female' ? 'Nữ ✓' : 'Nữ'} onPress={() => setGender('female')} size="small" style={{ marginRight: 8 }} />
                <Button title={gender === 'other' ? 'Khác ✓' : 'Khác'} onPress={() => setGender('other')} size="small" />
              </RNView>
              <RNView style={{ marginTop: spacing.sm, alignItems: 'flex-start' }}>
                <TouchableOpacity 
                  onPress={() => setDobPickerVisible(true)} 
                  style={[styles.dobPickerBtn, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}
                  activeOpacity={0.7}
                >
                  <FontAwesome name="calendar" size={17} color={colors.primary} />
                  <Text style={[styles.dobText, { color: colors.text, marginLeft: 8 }]}>{formatDisplayDOB(dateOfBirth)}</Text>
                </TouchableOpacity>
                {dobPickerVisible && (
                  <DateTimePicker
                    value={dateOfBirth ? new Date(dateOfBirth) : new Date("2002-01-01")}
                    mode="date"
                    display="default"
                    onChange={(_e, selected) => {
                      setDobPickerVisible(false);
                      if (selected) {
                        // Save as YYYY-MM-DD
                        const iso = selected.toISOString().slice(0, 10);
                        setDateOfBirth(iso);
                      }
                    }}
                    maximumDate={new Date()}
                  />
                )}
              </RNView>
            </Card>
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Dị ứng thực phẩm</Text>
              {editingAllergy ? (
                <RNView>
                  <Input value={allergies} onChangeText={setAllergies} multiline numberOfLines={3} placeholder="VD: đậu phộng, hải sản..." style={{ minHeight: 64 }} textAlignVertical="top" />
                  <Button title="Lưu" onPress={() => setEditingAllergy(false)} size="small" style={{ marginTop: spacing.xs }} />
                </RNView>
              ) : (
                <TouchableOpacity onPress={() => setEditingAllergy(true)}>
                  <Text style={[styles.value, { color: colors.text }]} numberOfLines={2}>{allergies || 'Chưa khai báo'}</Text>
                  <Text style={[styles.editHint, { color: colors.primary }]}>Nhấn để sửa</Text>
                </TouchableOpacity>
              )}
            </Card>
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Chế độ ăn</Text>
              <RNView style={styles.dietTagsWrap}>
                {allDietOptions.map((diet, idx) => {
                  const isSelected = diets[0]?.value === diet.value;
                  const isDefault = idx < defaultDiets.length;
                  return (
                    <TouchableOpacity key={diet.value} onPress={() => setDiets([diet])} activeOpacity={0.8}>
                      <RNView style={[styles.dietTag, { backgroundColor: isSelected ? colors.primary : colors.backgroundSecondary, borderWidth: isSelected ? 0 : 1, borderColor: colors.border }]}>
                        <FontAwesome name={diet.icon as any} size={16} color={isSelected ? '#FFF' : colors.text} />
                        <Text style={[styles.dietTagText, { color: isSelected ? '#FFF' : colors.text }]}>{diet.label}</Text>
                        {!isDefault && (
                          <TouchableOpacity onPress={() => handleEditDiet(idx)} style={{ marginHorizontal: 2 }}>
                            <FontAwesome name="pencil" color={isSelected ? '#FFF' : colors.text} size={13} />
                          </TouchableOpacity>
                        )}
                        {!isDefault && (
                          <TouchableOpacity onPress={() => handleRemoveDiet(idx)}>
                            <FontAwesome name="times" color={isSelected ? '#FFF' : colors.text} size={13} />
                          </TouchableOpacity>
                        )}
                      </RNView>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity onPress={handleAddDiet} style={[styles.dietTag, styles.addDietBtn, { borderColor: colors.primary }]}>
                  <FontAwesome name="plus" size={16} color={colors.primary} />
                  <Text style={[styles.dietTagText, { color: colors.primary }]}>Thêm mới</Text>
                </TouchableOpacity>
              </RNView>
            </Card>
            <Button title={saving ? 'Đang lưu...' : 'Lưu thông tin'} onPress={handleSave} loading={saving} style={styles.saveButton} variant="primary" size="large" />
          </ScrollView>
        </TouchableWithoutFeedback>
      </SafeAreaView>
      {/* Modal thêm/sửa chế độ ăn */}
      <Modal visible={showDietModal} transparent animationType="fade" onRequestClose={() => setShowDietModal(false)}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <RNView style={styles.modalBackdrop}>
            <RNView style={[styles.modalContainer, { backgroundColor: colors.cardBackground }]}>
              <TouchableOpacity onPress={() => setShowDietModal(false)} style={styles.modalCloseBtn}>
                <FontAwesome name="close" size={18} color={colors.text} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{dietModalEditIdx !== null ? 'Sửa' : 'Thêm'} chế độ ăn</Text>
              <Input
                label="Tên chế độ ăn*"
                value={newDiet.name}
                onChangeText={text => setNewDiet(d => ({ ...d, name: text }))}
                placeholder="Tên..."
                autoFocus
              />
              <Input
                label="Mô tả"
                value={newDiet.description}
                onChangeText={text => setNewDiet(d => ({ ...d, description: text }))}
                placeholder="Chi tiết chế độ ăn"
                multiline
              />
              <Button title={dietModalEditIdx !== null ? 'Lưu' : 'Thêm'} onPress={handleSaveDietModal} disabled={!newDiet.name.trim()} style={{ marginVertical: spacing.md }} />
              <Button title="Hủy" onPress={() => setShowDietModal(false)} variant="outline" />
            </RNView>
          </RNView>
        </TouchableWithoutFeedback>
      </Modal>
      {ToastComponent}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xl },
  header: { alignItems: 'center', marginBottom: spacing.lg },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, marginBottom: spacing.xs },
  subtitle: { fontSize: fontSize.sm, marginBottom: spacing.md },
  card: { marginBottom: spacing.lg },
  sectionTitle: { fontWeight: 'bold', fontSize: fontSize.md, marginBottom: spacing.sm },
  value: { fontSize: fontSize.md, marginTop: 2 },
  editHint: { fontSize: fontSize.xs, marginTop: 1 },
  dietTagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'center' },
  dietTag: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, marginBottom: 4, marginRight: 6 },
  addDietBtn: { borderWidth: 2, borderStyle: 'dashed', backgroundColor: 'transparent' },
  dietTagText: { fontSize: fontSize.sm, marginLeft: 6 },
  saveButton: { marginTop: spacing.md },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { width: '88%', borderRadius: 18, padding: spacing.lg, elevation: 4 },
  modalTitle: { fontWeight: 'bold', fontSize: fontSize.lg, marginBottom: spacing.md, textAlign: 'center' },
  modalCloseBtn: { position: 'absolute', right: 10, top: 10, padding: 6 },
  avatarWrap: { justifyContent: 'center', alignItems: 'center', marginBottom: spacing.sm },
  avatarCircle: { width: 104, height: 104, borderRadius: 60, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 2 },
  avatarEditBtn: { position: 'absolute', bottom: 5, right: 4, padding: 6, borderRadius: 20, elevation: 2 },
  inlineEditRow: { flexDirection: 'row', alignItems: 'center' },
  dobPickerBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderRadius: 8, minWidth: 160 },
  dobText: { fontSize: fontSize.md },
});

