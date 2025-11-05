import React from 'react';
import {
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  ViewStyle,
  View,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View as ThemedView } from '@/components/Themed';
import { Button, Card } from '@/components/ui';
import { spacing, fontSize, fontWeight, borderRadius } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';

interface RecipeModalProps {
  visible: boolean;
  recipe: any | null;
  onClose: () => void;
  onRegenerate?: () => void;
  onDelete?: () => void;
  loading?: boolean;
  showActions?: boolean;
  imageUrl?: string | null;
  sourceType?: 'prompt' | 'photo-recipe' | 'photo-ingredients';
}

export default function RecipeModal({
  visible,
  recipe,
  onClose,
  onRegenerate,
  onDelete,
  loading = false,
  showActions = true,
  imageUrl,
  sourceType,
}: RecipeModalProps) {
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];
  const insets = useSafeAreaInsets();

  if (!recipe) return null;

  return (
    <Modal 
      visible={visible} 
      animationType="slide" 
      onRequestClose={onClose}
      presentationStyle="fullScreen"
    >
      <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top']}>
        {/* Modal Header */}
        <ThemedView style={[styles.modalHeader, { 
          backgroundColor: colors.cardBackground, 
          borderBottomColor: colors.border,
          paddingTop: insets.top,
        }]}>
          <ThemedView style={[styles.modalHeaderContent, { backgroundColor: 'transparent' }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={2}>
              {recipe.title || 'Công thức'}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeButton, { backgroundColor: colors.cardBackground }]}
            >
              <FontAwesome name="times" size={18} color={colors.text} />
            </TouchableOpacity>
          </ThemedView>
        </ThemedView>

        <ScrollView 
          contentContainerStyle={styles.modalScrollContent}
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Recipe Header Card */}
          <Card style={styles.recipeHeaderCard}>
            {/* Display image for photo-recipe and photo-ingredients */}
            {(sourceType === 'photo-recipe' || sourceType === 'photo-ingredients') && imageUrl && (
              <View style={styles.recipeImageContainer}>
                <Image 
                  source={{ uri: imageUrl }} 
                  style={styles.recipeImage}
                  resizeMode="cover"
                />
              </View>
            )}
            
            {recipe.description ? (
              <Text style={[styles.recipeDescription, { color: colors.textSecondary }]}>
                {recipe.description}
              </Text>
            ) : null}
            
            {/* Recipe Meta Info */}
            <View style={[styles.recipeMetaContainer, { backgroundColor: 'transparent' }]}>
              <View style={[styles.metaItem, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
                <FontAwesome name="clock-o" size={16} color={colors.primary} />
                <View style={[styles.metaItemContent, { backgroundColor: 'transparent' }]}>
                  <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Thời gian</Text>
                  <Text style={[styles.metaValue, { color: colors.text }]}>
                    {recipe.totalTime || (recipe.prepTime && recipe.cookTime 
                      ? `${recipe.prepTime} + ${recipe.cookTime}` 
                      : '-')}
                  </Text>
                </View>
              </View>
              
              <View style={[styles.metaItem, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
                <FontAwesome name="signal" size={16} color={colors.secondary} />
                <View style={[styles.metaItemContent, { backgroundColor: 'transparent' }]}>
                  <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Độ khó</Text>
                  <Text style={[styles.metaValue, { color: colors.text }]}>{recipe.difficulty || 'Dễ'}</Text>
                </View>
              </View>
              
              <View style={[styles.metaItem, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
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
                  <View key={idx} style={[styles.ingredientItem, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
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
                  <View key={idx} style={[styles.ingredientItem, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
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
          {showActions && (
            <View style={[styles.actionButtonsContainer, { backgroundColor: 'transparent' }]}>
              {onRegenerate && (
                <Button 
                  title={loading ? 'Đang tạo lại...' : 'Tạo lại'} 
                  onPress={onRegenerate} 
                  disabled={loading} 
                  variant="outline"
                  style={styles.actionButton}
                />
              )}
              {onDelete && (
                <TouchableOpacity
                  onPress={onDelete}
                  style={[styles.deleteButton, { borderColor: colors.error }]}
                >
                  <Text style={[styles.deleteButtonText, { color: colors.error }]}>Xóa</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    flexGrow: 1,
  },
  recipeHeaderCard: {
    marginBottom: spacing.md,
  },
  recipeImageContainer: {
    width: '100%',
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  recipeImage: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.md,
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
    borderWidth: 1,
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

