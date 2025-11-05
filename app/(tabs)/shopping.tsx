import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  View,
  FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Text, View as ThemedView } from '@/components/Themed';
import { Card, Button, Input, ConfirmDialog } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { spacing, fontSize, fontWeight, borderRadius } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import Constants from 'expo-constants';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type ShoppingItem = {
  name: string;
  amount: string;
  essential: boolean;
};

type ShoppingCategory = {
  category: string;
  items: ShoppingItem[];
};

type ShoppingListData = {
  shoppingList: ShoppingCategory[];
  suggestedRecipes: string[];
  totalEstimatedCost: string;
  tips: string;
};

type ShoppingListDoc = {
  _id: string;
  userId: string;
  shoppingList: ShoppingListData;
  days: number;
  servings?: string;
  priceRange?: { min: number; max: number } | null;
  createdAt?: string;
  updatedAt?: string;
};

const DAYS_OPTIONS = ['1', '3', '5', '7'];
const SERVINGS_OPTIONS = ['1', '2', '3', '4', '5', 'Nhiều hơn'];

export default function ShoppingScreen() {
  const [loading, setLoading] = useState(false);
  const [shoppingList, setShoppingList] = useState<ShoppingListData | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedDays, setSelectedDays] = useState('7');
  const [selectedServings, setSelectedServings] = useState('2');
  const [customServings, setCustomServings] = useState('');
  const [showCustomServingsInput, setShowCustomServingsInput] = useState(false);
  const [priceRangeMin, setPriceRangeMin] = useState('');
  const [priceRangeMax, setPriceRangeMax] = useState('');
  const [hasPriceRange, setHasPriceRange] = useState(false);
  const [history, setHistory] = useState<ShoppingListDoc[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];
  const { showToast, ToastComponent } = useToast();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const getApiBaseUrl = (): string => {
    const envUrl = process.env.EXPO_PUBLIC_API_URL;
    if (envUrl && envUrl.length > 0) return envUrl;
    const extra = (Constants.expoConfig?.extra || {}) as any;
    if (extra.API_URL) return extra.API_URL as string;
    const hostUri = (Constants.expoConfig as any)?.hostUri || (Constants.manifest as any)?.hostUri;
    if (hostUri && typeof hostUri === 'string') {
      const host = hostUri.split(':')[0];
      return `http://${host}:3000`;
    }
    return 'http://localhost:3000';
  };
  
  const API_URL = getApiBaseUrl();

  const generateShoppingList = async () => {
    if (!user?.userId) {
      showToast('Vui lòng đăng nhập để sử dụng tính năng này', 'warning');
      return;
    }

    // Validate custom servings
    let finalServings = selectedServings;
    if (selectedServings === 'Nhiều hơn') {
      if (!customServings.trim() || isNaN(Number(customServings)) || Number(customServings) < 1) {
        showToast('Vui lòng nhập số lượng người hợp lệ', 'warning');
        return;
      }
      finalServings = customServings;
    }

    // Validate price range if enabled
    if (hasPriceRange) {
      const min = parseFloat(priceRangeMin);
      const max = parseFloat(priceRangeMax);
      if (isNaN(min) || isNaN(max) || min < 0 || max < 0 || min > max) {
        showToast('Khoảng giá không hợp lệ. Vui lòng nhập lại', 'warning');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/shopping-list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user.userId, 
          days: selectedDays,
          servings: finalServings,
          priceRange: hasPriceRange ? {
            min: parseFloat(priceRangeMin),
            max: parseFloat(priceRangeMax)
          } : null
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Không thể tạo danh sách mua sắm');
      }
      setShoppingList(data.shoppingList);
      setModalVisible(true);
      // Reload history after creating new shopping list
      loadHistory();
      showToast('Đã tạo danh sách mua sắm!', 'success');
    } catch (error) {
      console.error('Error generating shopping list:', error);
      showToast('Có lỗi xảy ra. Vui lòng thử lại!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    if (!user?.userId) return;
    setLoadingHistory(true);
    try {
      const res = await fetch(`${API_URL}/api/shopping-list/user/${user.userId}`);
      if (!res.ok) {
        throw new Error('Failed to load history');
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.shoppingLists)) {
        setHistory(data.shoppingLists);
      }
    } catch (error) {
      console.error('Error loading shopping list history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const deleteShoppingList = async () => {
    if (!deleteId || !user?.userId) return;
    try {
      const res = await fetch(`${API_URL}/api/shopping-list/${deleteId}?userId=${encodeURIComponent(user.userId)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        throw new Error('Failed to delete');
      }
      setDeleteId(null);
      loadHistory();
      showToast('Đã xóa danh sách mua sắm', 'success');
    } catch (error) {
      console.error('Error deleting shopping list:', error);
      showToast('Có lỗi xảy ra khi xóa', 'error');
    }
  };

  const openShoppingListFromHistory = (item: ShoppingListDoc) => {
    setShoppingList(item.shoppingList);
    setSelectedDays(item.days.toString());
    setModalVisible(true);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        return 'Hôm nay';
      } else if (diffDays === 1) {
        return 'Hôm qua';
      } else if (diffDays < 7) {
        return `${diffDays} ngày trước`;
      } else {
        return date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'short', year: 'numeric' });
      }
    } catch (e) {
      return '';
    }
  };

  // Load history on mount
  useEffect(() => {
    loadHistory();
  }, [user?.userId]);

  // Reload history when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (user?.userId) {
        loadHistory();
      }
    }, [user?.userId])
  );

  return (
    <>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <ThemedView style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Danh sách mua sắm</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Nhận gợi ý mua sắm thông minh dựa trên lịch sử nấu ăn của bạn
            </Text>
          </ThemedView>

          {/* Days selection */}
          <Card style={styles.card}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Chọn số ngày</Text>
            <View style={[styles.daysContainer, { backgroundColor: 'transparent' }]}>
              {DAYS_OPTIONS.map((days) => (
                <TouchableOpacity
                  key={days}
                  onPress={() => setSelectedDays(days)}
                  style={[
                    styles.dayButton,
                    {
                      backgroundColor: selectedDays === days ? colors.primary : colors.cardBackground,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayButtonText,
                      { color: selectedDays === days ? colors.textInverse || '#fff' : colors.text },
                    ]}
                  >
                    {days} {days === '1' ? 'ngày' : 'ngày'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* Servings selection */}
          <Card style={styles.card}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Số lượng người</Text>
            <View style={[styles.daysContainer, { backgroundColor: 'transparent' }]}>
              {SERVINGS_OPTIONS.map((serving) => (
                <TouchableOpacity
                  key={serving}
                  onPress={() => {
                    setSelectedServings(serving);
                    setShowCustomServingsInput(serving === 'Nhiều hơn');
                  }}
                  style={[
                    styles.dayButton,
                    {
                      backgroundColor: selectedServings === serving ? colors.primary : colors.cardBackground,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayButtonText,
                      { color: selectedServings === serving ? colors.textInverse || '#fff' : colors.text },
                    ]}
                  >
                    {serving}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {showCustomServingsInput && (
              <View style={{ marginTop: spacing.md, backgroundColor: 'transparent' }}>
                <Input
                  value={customServings}
                  onChangeText={setCustomServings}
                  placeholder="Ví dụ: 6"
                  keyboardType="numeric"
                  label="Nhập số lượng người"
                />
              </View>
            )}
          </Card>

          {/* Price range */}
          <Card style={styles.card}>
            <View style={[styles.checkboxContainer, { backgroundColor: 'transparent' }]}>
              <TouchableOpacity
                onPress={() => setHasPriceRange(!hasPriceRange)}
                style={styles.checkboxRow}
              >
                <View style={[styles.checkbox, { 
                  backgroundColor: hasPriceRange ? colors.primary : colors.cardBackground,
                  borderColor: colors.primary,
                }]}>
                  {hasPriceRange && <FontAwesome name="check" size={12} color={colors.textInverse || '#fff'} />}
                </View>
                <Text style={[styles.cardTitle, { color: colors.text, marginLeft: spacing.sm, marginBottom: 0 }]}>
                  Giới hạn khoảng giá (VNĐ)
                </Text>
              </TouchableOpacity>
            </View>
            {hasPriceRange && (
              <View style={[styles.priceRangeContainer, { backgroundColor: 'transparent' }]}>
                <View style={{ flex: 1, marginRight: spacing.sm, backgroundColor: 'transparent' }}>
                  <Input
                    value={priceRangeMin}
                    onChangeText={setPriceRangeMin}
                    placeholder="0"
                    keyboardType="numeric"
                    label="Từ (VNĐ)"
                  />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.sm, backgroundColor: 'transparent' }}>
                  <Input
                    value={priceRangeMax}
                    onChangeText={setPriceRangeMax}
                    placeholder="1000000"
                    keyboardType="numeric"
                    label="Đến (VNĐ)"
                  />
                </View>
              </View>
            )}
          </Card>

          {/* Info Card */}
          <Card style={styles.infoCard}>
            <FontAwesome name="info-circle" size={24} color={colors.info} />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              Danh sách sẽ được tạo dựa trên:{'\n'}
              • Lịch sử nấu ăn của bạn{'\n'}
              • Chế độ ăn hiện tại{'\n'}
              • Danh sách dị ứng{'\n'}
              • Số ngày bạn chọn
            </Text>
          </Card>

          {/* Generate Button */}
          <Button
            title={loading ? 'Đang tạo...' : 'Tạo danh sách mua sắm'}
            onPress={generateShoppingList}
            loading={loading}
            disabled={loading}
            style={styles.generateButton}
          />

          {/* History Section */}
          {history.length > 0 && (
            <>
              <ThemedView style={styles.historyHeader}>
                <Text style={[styles.historyTitle, { color: colors.text }]}>Lịch sử</Text>
                <Text style={[styles.historySubtitle, { color: colors.textSecondary }]}>
                  {history.length} {history.length === 1 ? 'danh sách' : 'danh sách'}
                </Text>
              </ThemedView>
              
              <FlatList
                data={history}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                  <Card style={styles.historyCard}>
                    <TouchableOpacity
                      onPress={() => openShoppingListFromHistory(item)}
                      style={{ backgroundColor: 'transparent' }}
                    >
                      <View style={[styles.historyCardContent, { backgroundColor: 'transparent' }]}>
                        <View style={[styles.historyCardLeft, { backgroundColor: 'transparent' }]}>
                          <View style={[styles.historyCardHeader, { backgroundColor: 'transparent' }]}>
                            <FontAwesome name="shopping-cart" size={20} color={colors.primary} />
                            <Text style={[styles.historyCardTitle, { color: colors.text }]}>
                              Danh sách {item.days} ngày
                              {item.servings && ` - ${item.servings} người`}
                            </Text>
                          </View>
                          {item.shoppingList?.totalEstimatedCost && (
                            <Text style={[styles.historyCardCost, { color: colors.success }]}>
                              {item.shoppingList.totalEstimatedCost}
                            </Text>
                          )}
                          <Text style={[styles.historyCardDate, { color: colors.textTertiary }]}>
                            {formatDate(item.createdAt)}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={(e) => {
                            e.stopPropagation();
                            setDeleteId(item._id);
                          }}
                          style={{ padding: spacing.xs }}
                        >
                          <FontAwesome name="trash-o" size={20} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  </Card>
                )}
                scrollEnabled={false}
                ListEmptyComponent={
                  loadingHistory ? (
                    <View style={styles.historyEmpty}>
                      <ActivityIndicator size="small" color={colors.primary} />
                    </View>
                  ) : null
                }
              />
            </>
          )}

          {/* Quick Tips */}
          {shoppingList && !modalVisible && (
            <Card style={styles.tipsCard}>
              <View style={[styles.tipsHeader, { backgroundColor: 'transparent' }]}>
                <FontAwesome name="lightbulb-o" size={20} color={colors.warning} />
                <Text style={[styles.tipsTitle, { color: colors.text }]}>Mẹo tiết kiệm</Text>
              </View>
              <Text style={[styles.tipsText, { color: colors.textSecondary }]}>
                {shoppingList.tips}
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(true)}
                style={styles.viewFullButton}
              >
                <Text style={[styles.viewFullText, { color: colors.primary }]}>
                  Xem chi tiết →
                </Text>
              </TouchableOpacity>
            </Card>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Modal with full shopping list */}
      <Modal visible={modalVisible && !!shoppingList} animationType="slide">
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top']}>
          <ThemedView style={[styles.modalHeader, { 
            backgroundColor: colors.backgroundSecondary,
            paddingTop: insets.top,
          }]}>
            <ThemedView style={[styles.modalHeaderContent, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Danh sách mua sắm {selectedDays} ngày
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={[styles.closeButton, { backgroundColor: colors.backgroundTertiary }]}
              >
                <FontAwesome name="times" size={18} color={colors.text} />
              </TouchableOpacity>
            </ThemedView>
          </ThemedView>

          <ScrollView contentContainerStyle={styles.modalScrollContent}>
            {shoppingList?.shoppingList.map((category, idx) => (
              <Card key={idx} style={styles.categoryCard}>
                <View style={[styles.categoryHeader, { backgroundColor: 'transparent' }]}>
                  <FontAwesome name="list" size={20} color={colors.primary} />
                  <Text style={[styles.categoryTitle, { color: colors.text }]}>
                    {category.category}
                  </Text>
                </View>
                {category.items.map((item, itemIdx) => (
                  <View key={itemIdx} style={[styles.itemRow, { borderBottomColor: colors.border, backgroundColor: 'transparent' }]}>
                    <View style={[styles.itemInfo, { backgroundColor: 'transparent' }]}>
                      <FontAwesome
                        name={item.essential ? 'circle' : 'circle-o'}
                        size={14}
                        color={item.essential ? colors.primary : colors.textTertiary}
                        style={styles.itemIcon}
                      />
                      <Text style={[styles.itemName, { color: colors.text }]}>
                        {item.name}
                      </Text>
                    </View>
                    <Text style={[styles.itemAmount, { color: colors.textSecondary }]}>
                      {item.amount}
                    </Text>
                  </View>
                ))}
              </Card>
            ))}

            {/* Suggested Recipes */}
            {shoppingList?.suggestedRecipes && shoppingList.suggestedRecipes.length > 0 && (
              <Card style={styles.suggestedCard}>
                <View style={[styles.suggestedHeader, { backgroundColor: 'transparent' }]}>
                  <FontAwesome name="cutlery" size={20} color={colors.secondary} />
                  <Text style={[styles.suggestedTitle, { color: colors.text }]}>Gợi ý món ăn</Text>
                </View>
                {shoppingList.suggestedRecipes.map((recipe, idx) => (
                  <View key={idx} style={[styles.recipeItem, { backgroundColor: 'transparent' }]}>
                    <FontAwesome name="spoon" size={12} color={colors.warning} />
                    <Text style={[styles.recipeText, { color: colors.textSecondary }]}>
                      {recipe}
                    </Text>
                  </View>
                ))}
              </Card>
            )}

            {/* Estimated Cost */}
            {shoppingList?.totalEstimatedCost && (
              <Card style={styles.costCard}>
                <View style={[styles.costHeader, { backgroundColor: 'transparent' }]}>
                  <FontAwesome name="money" size={20} color={colors.success} />
                  <Text style={[styles.costTitle, { color: colors.text }]}>Ước tính chi phí</Text>
                </View>
                <Text style={[styles.costAmount, { color: colors.success }]}>
                  {shoppingList.totalEstimatedCost}
                </Text>
              </Card>
            )}

            {/* Tips */}
            {shoppingList?.tips && (
              <Card style={styles.tipsFullCard}>
                <View style={[styles.tipsHeader, { backgroundColor: 'transparent' }]}>
                  <FontAwesome name="lightbulb-o" size={20} color={colors.warning} />
                  <Text style={[styles.tipsTitle, { color: colors.text }]}>Mẹo tiết kiệm</Text>
                </View>
                <Text style={[styles.tipsText, { color: colors.textSecondary }]}>
                  {shoppingList.tips}
                </Text>
              </Card>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        visible={!!deleteId}
        title="Xóa danh sách mua sắm?"
        message="Bạn có chắc muốn xóa danh sách này khỏi lịch sử?"
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        onConfirm={deleteShoppingList}
        onCancel={() => setDeleteId(null)}
      />

      {ToastComponent}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.md,
    lineHeight: 22,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  daysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dayButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    minWidth: 90,
    alignItems: 'center',
  },
  dayButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  infoText: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginLeft: spacing.md,
    flex: 1,
  },
  generateButton: {
    marginBottom: spacing.lg,
  },
  tipsCard: {
    marginBottom: spacing.md,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  tipsTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    marginLeft: spacing.sm,
  },
  tipsText: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  viewFullButton: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
  },
  viewFullText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
  },
  modalHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalScrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  categoryCard: {
    marginBottom: spacing.md,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  categoryTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    marginLeft: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  itemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemIcon: {
    marginRight: spacing.sm,
  },
  itemName: {
    fontSize: fontSize.md,
    flex: 1,
  },
  itemAmount: {
    fontSize: fontSize.sm,
    marginLeft: spacing.sm,
  },
  suggestedCard: {
    marginBottom: spacing.md,
  },
  suggestedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  suggestedTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    marginLeft: spacing.sm,
  },
  recipeItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  recipeText: {
    fontSize: fontSize.md,
    marginLeft: spacing.sm,
    flex: 1,
    lineHeight: 22,
  },
  costCard: {
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  costHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  costTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    marginLeft: spacing.sm,
  },
  costAmount: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  tipsFullCard: {
    marginBottom: spacing.md,
  },
  priceRangeContainer: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  checkboxContainer: {
    marginBottom: spacing.sm,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xs,
  },
  historyHeader: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  historyTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
  },
  historySubtitle: {
    fontSize: fontSize.md,
  },
  historyCard: {
    marginBottom: spacing.md,
  },
  historyCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyCardLeft: {
    flex: 1,
    marginRight: spacing.md,
  },
  historyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  historyCardTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginLeft: spacing.sm,
  },
  historyCardCost: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
    marginLeft: spacing.md + 24, // Align with title (icon width + margin)
  },
  historyCardDate: {
    fontSize: fontSize.xs,
    fontStyle: 'italic',
    marginLeft: spacing.md + 24,
  },
  historyEmpty: {
    padding: spacing.xl,
    alignItems: 'center',
  },
});

