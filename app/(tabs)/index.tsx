import React, { useState } from 'react';
import {
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Modal,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View as ThemedView } from '@/components/Themed';
import { Button, Card, Input } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { spacing, fontSize, fontWeight, borderRadius } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import Constants from 'expo-constants';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function HomeScreen() {
  const [ingredients, setIngredients] = useState('');
  const [loading, setLoading] = useState(false);
  const [recipe, setRecipe] = useState<any | null>(null);
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [recipeModalVisible, setRecipeModalVisible] = useState(false);
  
  // Option states
  const [difficulty, setDifficulty] = useState<'Dễ' | 'Trung Bình' | 'Khó'>('Dễ');
  const [timeRange, setTimeRange] = useState<'5~10 Phút' | '20~30 Phút' | 'Hơn 1 Tiếng'>('20~30 Phút');
  const [servings, setServings] = useState<string>('2'); // '1', '2', '3', '4', '5', hoặc 'Nhiều hơn'
  const [customServings, setCustomServings] = useState<string>('');
  const [showCustomServingsInput, setShowCustomServingsInput] = useState(false);
  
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

  const handleGenerateRecipe = async () => {
    if (!ingredients.trim()) {
      showToast('Vui lòng nhập nguyên liệu bạn có', 'warning');
      return;
    }

    // Validate custom servings nếu chọn "Nhiều hơn"
    let finalServings = servings;
    if (servings === 'Nhiều hơn') {
      if (!customServings.trim() || isNaN(Number(customServings)) || Number(customServings) < 1) {
        showToast('Vui lòng nhập số lượng người hợp lệ', 'warning');
        return;
      }
      finalServings = customServings;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/recipes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients,
          userId: user?.userId || 'guest',
          difficulty,
          timeRange,
          servings: finalServings
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Không thể tạo công thức');
      }
      setRecipe(data.recipe);
      setRecipeId(data.id || null);
      setRecipeModalVisible(true);
      showToast('Đã tạo công thức thành công!', 'success');
    } catch (error) {
      console.error('Error generating recipe:', error);
      showToast('Có lỗi xảy ra. Vui lòng thử lại!', 'error');
    } finally {
      setLoading(false);
    }
  };


  const handleClearRecipe = () => {
    setRecipe(null);
    setRecipeId(null);
    setRecipeModalVisible(false);
  };

  const handleRegenerate = () => {
    handleGenerateRecipe();
  };

  return (
    <>
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
        edges={['top']}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
          keyboardVerticalOffset={0}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
              <ThemedView style={styles.content}>
              {/* Simple Header */}
              <ThemedView style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>
                  Ăn gì hôm nay?
                </Text>
              </ThemedView>

              {/* Large Input - Only Essential */}
              <Input
                placeholder="Nhập nguyên liệu mà bạn đang có... (vd: thịt, cá, trứng, ...)"
                value={ingredients}
                onChangeText={setIngredients}
                multiline
                numberOfLines={5}
                style={styles.textArea}
                containerStyle={styles.inputContainer}
                textAlignVertical="top"
                returnKeyType="done"
                blurOnSubmit
                onSubmitEditing={Keyboard.dismiss}
              />

              {/* Options Section */}
              <Card style={styles.optionsCard}>
                {/* Difficulty Selection */}
                <View style={[styles.optionSection, { backgroundColor: 'transparent' }]}>
                  <Text style={[styles.optionLabel, { color: colors.text }]}>Độ khó:</Text>
                  <View style={[styles.optionButtons, { backgroundColor: 'transparent' }]}>
                    {(['Dễ', 'Trung Bình', 'Khó'] as const).map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => setDifficulty(opt)}
                        style={[
                          styles.optionButton,
                          {
                            backgroundColor: difficulty === opt ? colors.primary : colors.cardBackground,
                            borderColor: colors.primary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionButtonText,
                            { color: difficulty === opt ? colors.textInverse || '#fff' : colors.text },
                          ]}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Time Range Selection */}
                <View style={[styles.optionSection, { backgroundColor: 'transparent' }]}>
                  <Text style={[styles.optionLabel, { color: colors.text }]}>Thời gian:</Text>
                  <View style={[styles.optionButtons, { backgroundColor: 'transparent' }]}>
                    {(['5~10 Phút', '20~30 Phút', 'Hơn 1 Tiếng'] as const).map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => setTimeRange(opt)}
                        style={[
                          styles.optionButton,
                          {
                            backgroundColor: timeRange === opt ? colors.primary : colors.cardBackground,
                            borderColor: colors.primary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionButtonText,
                            { color: timeRange === opt ? colors.textInverse || '#fff' : colors.text },
                          ]}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Servings Selection */}
                <View style={[styles.optionSection, { backgroundColor: 'transparent' }]}>
                  <Text style={[styles.optionLabel, { color: colors.text }]}>Số lượng người:</Text>
                  <View style={[styles.optionButtons, { backgroundColor: 'transparent' }]}>
                    {['1', '2', '3', '4', '5'].map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => {
                          setServings(opt);
                          setShowCustomServingsInput(false);
                        }}
                        style={[
                          styles.optionButton,
                          {
                            backgroundColor: servings === opt && !showCustomServingsInput ? colors.primary : colors.cardBackground,
                            borderColor: colors.primary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionButtonText,
                            { color: servings === opt && !showCustomServingsInput ? colors.textInverse || '#fff' : colors.text },
                          ]}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    <TouchableOpacity
                      onPress={() => {
                        setServings('Nhiều hơn');
                        setShowCustomServingsInput(true);
                      }}
                      style={[
                        styles.optionButton,
                        {
                          backgroundColor: showCustomServingsInput ? colors.primary : colors.cardBackground,
                          borderColor: colors.primary,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionButtonText,
                          { color: showCustomServingsInput ? colors.textInverse || '#fff' : colors.text },
                        ]}
                      >
                        Nhiều hơn
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {showCustomServingsInput && (
                    <Input
                      placeholder="Nhập số lượng người"
                      value={customServings}
                      onChangeText={setCustomServings}
                      keyboardType="numeric"
                      containerStyle={styles.customInputContainer}
                      style={styles.customInput}
                    />
                  )}
                </View>
              </Card>

              {/* Action Button */}
              <Button
                title={loading ? 'Đang tạo...' : 'Tạo công thức'}
                onPress={handleGenerateRecipe}
                variant="primary"
                size="large"
                loading={loading}
                disabled={!ingredients.trim() || loading}
                style={styles.generateButton}
              />

              {/* Floating collapsed bar to reopen modal */}
              {recipe && !recipeModalVisible && (
                <Card style={{ marginTop: spacing.lg }}>
                  <TouchableOpacity onPress={() => setRecipeModalVisible(true)}>
                    <Text style={[styles.recipeTitle, { color: colors.text }]} numberOfLines={1}>
                      {recipe.title}
                    </Text>
                    <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
                      Nhấn để mở công thức
                    </Text>
                  </TouchableOpacity>
                </Card>
              )}
              </ThemedView>
            </TouchableWithoutFeedback>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      {ToastComponent}
      {/* Recipe Modal */}
      <Modal visible={!!recipe && recipeModalVisible} animationType="slide" onRequestClose={() => setRecipeModalVisible(false)}>
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top']}>
          {/* Modal Header */}
          <ThemedView style={[styles.modalHeader, { 
            backgroundColor: colors.backgroundSecondary,
            paddingTop: insets.top,
          }]}>
            <ThemedView style={[styles.modalHeaderContent, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={2}>
                {recipe?.title || 'Công thức'}
              </Text>
              <TouchableOpacity
                onPress={() => setRecipeModalVisible(false)}
                style={[styles.closeButton, { backgroundColor: colors.backgroundTertiary }]}
              >
                <FontAwesome name="times" size={18} color={colors.text} />
              </TouchableOpacity>
            </ThemedView>
          </ThemedView>

          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {recipe && (
              <>
                {/* Recipe Header Card */}
                <Card style={styles.recipeHeaderCard}>
                  {recipe.description ? (
                    <Text style={[styles.recipeDescription, { color: colors.textSecondary }]}>
                      {recipe.description}
                    </Text>
                  ) : null}

                  {/* Recipe Meta Info */}
                  <View style={[styles.recipeMetaContainer, { backgroundColor: 'transparent' }]}>
                    <View style={[styles.metaItem, { backgroundColor: colors.cardBackground }]}>
                      <FontAwesome name="clock-o" size={16} color={colors.primary} />
                      <View style={[styles.metaItemContent, { backgroundColor: 'transparent' }]}>
                        <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Thời gian</Text>
                        <Text style={[styles.metaValue, { color: colors.text }]}>
                          {recipe.totalTime || recipe.prepTime && recipe.cookTime
                            ? `${recipe.prepTime} + ${recipe.cookTime}`
                            : '-'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.metaItem, { backgroundColor: colors.cardBackground }]}>
                      <FontAwesome name="signal" size={16} color={colors.secondary} />
                      <View style={[styles.metaItemContent, { backgroundColor: 'transparent' }]}>
                        <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Độ khó</Text>
                        <Text style={[styles.metaValue, { color: colors.text }]}>{recipe.difficulty || 'Dễ'}</Text>
                      </View>
                    </View>

                    <View style={[styles.metaItem, { backgroundColor: colors.cardBackground }]}>
                      <FontAwesome name="users" size={16} color={colors.warning} />
                      <View style={[styles.metaItemContent, { backgroundColor: 'transparent' }]}>
                        <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Khẩu phần</Text>
                        <Text style={[styles.metaValue, { color: colors.text }]}>{recipe.servings || '-'}</Text>
                      </View>
                    </View>
                  </View>
                </Card>

                {/* Ingredients Section */}
                {Array.isArray(recipe.ingredientsList) && recipe.ingredientsList.length > 0 && (
                  <Card style={styles.sectionCard}>
                    <View style={[styles.sectionHeader, { backgroundColor: 'transparent' }]}>
                      <FontAwesome name="list-ul" size={20} color={colors.primary} />
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Nguyên liệu chính</Text>
                    </View>
                    <View style={[styles.ingredientsList, { backgroundColor: 'transparent' }]}>
                      {recipe.ingredientsList.map((item: any, idx: number) => (
                        <View key={idx} style={[styles.ingredientItem, { backgroundColor: colors.cardBackground }]}>
                          <View style={[styles.ingredientBullet, { backgroundColor: colors.primary }]} />
                          <View style={[styles.ingredientContent, { backgroundColor: 'transparent' }]}>
                            <Text style={[styles.ingredientName, { color: colors.text }]}>{item.name}</Text>
                            {item.amount && (
                              <Text style={[styles.ingredientAmount, { color: colors.textSecondary }]}>
                                {item.amount}
                              </Text>
                            )}
                          </View>
                        </View>
                      ))}
                    </View>
                  </Card>
                )}

                {/* Optional Ingredients Section */}
                {Array.isArray(recipe.optionalIngredients) && recipe.optionalIngredients.length > 0 && (
                  <Card style={styles.sectionCard}>
                    <View style={[styles.sectionHeader, { backgroundColor: 'transparent' }]}>
                      <FontAwesome name="star-o" size={20} color={colors.warning} />
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Nguyên liệu tùy chọn</Text>
                    </View>
                    <View style={[styles.ingredientsList, { backgroundColor: 'transparent' }]}>
                      {recipe.optionalIngredients.map((item: any, idx: number) => (
                        <View key={idx} style={[styles.ingredientItem, { backgroundColor: colors.cardBackground }]}>
                          <View style={[styles.ingredientBullet, { backgroundColor: colors.warning }]} />
                          <View style={[styles.ingredientContent, { backgroundColor: 'transparent' }]}>
                            <Text style={[styles.ingredientName, { color: colors.text }]}>{item.name}</Text>
                            {item.amount && (
                              <Text style={[styles.ingredientAmount, { color: colors.textSecondary }]}>
                                {item.amount}
                              </Text>
                            )}
                            {item.purpose && (
                              <Text style={[styles.ingredientPurpose, { color: colors.textTertiary }]}>
                                {item.purpose}
                              </Text>
                            )}
                          </View>
                        </View>
                      ))}
                    </View>
                  </Card>
                )}

                {/* Steps Section */}
                {Array.isArray(recipe.steps) && recipe.steps.length > 0 && (
                  <Card style={styles.sectionCard}>
                    <View style={[styles.sectionHeader, { backgroundColor: 'transparent' }]}>
                      <FontAwesome name="tasks" size={20} color={colors.secondary} />
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Cách làm</Text>
                    </View>
                    <View style={[styles.stepsList, { backgroundColor: 'transparent' }]}>
                      {recipe.steps.map((step: any, idx: number) => (
                        <View key={idx} style={[styles.stepItem, { backgroundColor: 'transparent' }]}>
                          <View style={[styles.stepNumber, { backgroundColor: colors.primary }]}>
                            <Text style={[styles.stepNumberText, { color: colors.textInverse }]}>{idx + 1}</Text>
                          </View>
                          <View style={[styles.stepContent, { backgroundColor: 'transparent' }]}>
                            <Text style={[styles.stepText, { color: colors.text }]}>{String(step)}</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </Card>
                )}

                {/* Tips Section */}
                {recipe.tips && (
                  <View style={[styles.sectionCard, { backgroundColor: colors.warning + '15', borderRadius: borderRadius.lg, padding: spacing.md }]}>
                    <View style={[styles.sectionHeader, { backgroundColor: 'transparent' }]}>
                      <FontAwesome name="lightbulb-o" size={20} color={colors.warning} />
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Mẹo nhỏ</Text>
                    </View>
                    <Text style={[styles.tipsText, { color: colors.text }]}>{recipe.tips}</Text>
                  </View>
                )}

                {/* Equipment Section */}
                {recipe.equipment && (
                  <Card style={styles.sectionCard}>
                    <View style={[styles.sectionHeader, { backgroundColor: 'transparent' }]}>
                      <FontAwesome name="wrench" size={20} color={colors.info} />
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Dụng cụ cần thiết</Text>
                    </View>
                    <Text style={[styles.equipmentText, { color: colors.text }]}>{recipe.equipment}</Text>
                  </Card>
                )}

                {/* Action Buttons */}
                <View style={[styles.actionButtonsContainer, { backgroundColor: 'transparent' }]}>
                  <Button
                    title={loading ? 'Đang tạo lại...' : 'Tạo lại'}
                    onPress={handleRegenerate}
                    disabled={loading}
                    variant="outline"
                    style={styles.actionButton}
                  />
                  <TouchableOpacity
                    onPress={handleClearRecipe}
                    style={[styles.deleteButton, { borderColor: colors.error }]}
                  >
                    <Text style={[styles.deleteButtonText, { color: colors.error }]}>Đóng</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  },
  content: {
    minHeight: '100%',
    justifyContent: 'flex-start',
  },
  header: {
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  title: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: spacing.lg,
  },
  textArea: {
    minHeight: 140,
    paddingTop: spacing.md,
    fontSize: fontSize.md,
  },
  generateButton: {
    // Button takes full width by default
  },
  generateButtonFlex: {
    flex: 1,
    marginRight: spacing.sm,
  },
  optionsCard: {
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  optionSection: {
    marginBottom: spacing.md,
  },
  optionLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.sm,
  },
  optionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    minWidth: 80,
    alignItems: 'center',
  },
  optionButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  customInputContainer: {
    marginTop: spacing.sm,
  },
  customInput: {
    fontSize: fontSize.md,
  },
  recipeTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  recipeDesc: {
    fontSize: fontSize.md,
    marginBottom: spacing.sm,
    lineHeight: 22,
  },
  meta: {
    fontSize: fontSize.sm,
    opacity: 0.7,
  },
  // Modal styles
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
    flex: 1,
    marginRight: spacing.md,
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
  recipeHeaderCard: {
    marginBottom: spacing.md,
  },
  recipeDescription: {
    fontSize: fontSize.md,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  recipeMetaContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    flex: 1,
    minWidth: '30%',
  },
  metaItemContent: {
    marginLeft: spacing.sm,
  },
  metaLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  sectionCard: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    marginLeft: spacing.sm,
  },
  ingredientsList: {
    gap: spacing.sm,
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xs,
  },
  ingredientBullet: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    marginTop: 6,
    marginRight: spacing.sm,
  },
  ingredientContent: {
    flex: 1,
  },
  ingredientName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    marginBottom: 2,
  },
  ingredientAmount: {
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  ingredientPurpose: {
    fontSize: fontSize.xs,
    fontStyle: 'italic',
    marginTop: 2,
  },
  stepsList: {
    gap: spacing.md,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    flexShrink: 0,
  },
  stepNumberText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  stepContent: {
    flex: 1,
    paddingTop: 4,
  },
  stepText: {
    fontSize: fontSize.md,
    lineHeight: 24,
  },
  tipsText: {
    fontSize: fontSize.md,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  equipmentText: {
    fontSize: fontSize.md,
    lineHeight: 22,
  },
  actionButtonsContainer: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  actionButton: {
    marginBottom: spacing.sm,
  },
  deleteButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    minHeight: 48,
  },
  deleteButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
});
