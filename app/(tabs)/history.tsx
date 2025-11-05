import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, FlatList, TouchableOpacity, Modal, TouchableWithoutFeedback, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Text, View as ThemedView } from '@/components/Themed';
import { Card, Button, ConfirmDialog, Input } from '@/components/ui';
import RecipeModal from '@/components/RecipeModal';
import { spacing, fontSize, fontWeight, borderRadius } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import Constants from 'expo-constants';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type RecipeDoc = { 
  _id: string; 
  recipe: any;
  sourceType?: 'prompt' | 'photo-recipe' | 'photo-ingredients';
  sourceIngredients?: string;
  imageUrl?: string;
  createdAt?: string;
};

export default function HistoryScreen() {
  const [recipes, setRecipes] = useState<RecipeDoc[]>([]);
  const [allRecipes, setAllRecipes] = useState<RecipeDoc[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<any | null>(null);
  const [recipeModalVisible, setRecipeModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];
  const { user } = useAuth();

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

  const load = async () => {
    if (!user?.userId) return;
    try {
      // Lấy tất cả recipes (cả saved và unsaved), sort theo thời gian
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const res = await fetch(`${API_URL}/api/recipes/user/${user.userId}`, {
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
        if (res.status === 404 && errorData.error?.includes('không tồn tại')) {
          // User doesn't exist - should redirect to login
          console.error('User not found, session may be invalid');
          return;
        }
        throw new Error(errorData.error || `HTTP ${res.status}`);
      }
      
      const data = await res.json();
      const loadedRecipes = Array.isArray(data.recipes) ? data.recipes : [];
      // Sort by createdAt descending (newest first) - backend đã sort nhưng đảm bảo
      const sortedRecipes = loadedRecipes.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      });
      setAllRecipes(sortedRecipes);
      setRecipes(sortedRecipes);
    } catch (e: any) {
      console.error('Error loading history:', e);
      if (e.name === 'AbortError') {
        console.error('Request timed out');
      }
    }
  };

  // Load data when component mounts
  useEffect(() => { load(); }, [user?.userId]);

  // Reload data whenever this screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (user?.userId) {
        load();
      }
    }, [user?.userId])
  );

  // Filter recipes based on search and filter
  useEffect(() => {
    let filtered = allRecipes;

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.recipe?.title?.toLowerCase().includes(query) ||
        item.recipe?.description?.toLowerCase().includes(query)
      );
    }

    // Difficulty filter
    if (filterDifficulty !== 'all') {
      filtered = filtered.filter(item =>
        item.recipe?.difficulty?.toLowerCase() === filterDifficulty.toLowerCase()
      );
    }

    setRecipes(filtered);
  }, [searchQuery, filterDifficulty, allRecipes]);


  const del = async () => {
    if (!deleteId) return;
    await fetch(`${API_URL}/api/recipes/${deleteId}?userId=${encodeURIComponent(user?.userId || '')}`, { method: 'DELETE' });
    setDeleteId(null);
    load();
  };

  const getSourceBadge = (sourceType?: string, sourceIngredients?: string) => {
    if (sourceType === 'photo-recipe') {
      return (
        <View style={[styles.badge, { backgroundColor: colors.secondary + '20' }]}>
          <FontAwesome name="camera" size={12} color={colors.secondary} />
          <Text style={[styles.badgeText, { color: colors.secondary }]}>Quét món ăn</Text>
        </View>
      );
    }
    if (sourceType === 'photo-ingredients') {
      return (
        <View style={[styles.badge, { backgroundColor: colors.warning + '20' }]}>
          <FontAwesome name="list" size={12} color={colors.warning} />
          <Text style={[styles.badgeText, { color: colors.warning }]}>Quét nguyên liệu</Text>
        </View>
      );
    }
    if (sourceType === 'prompt' || (!sourceType && sourceIngredients && sourceIngredients !== 'Photo scan')) {
      return (
        <View style={[styles.badge, { backgroundColor: colors.primary + '20' }]}>
          <FontAwesome name="keyboard-o" size={12} color={colors.primary} />
          <Text style={[styles.badgeText, { color: colors.primary }]}>Prompt</Text>
        </View>
      );
    }
    // Fallback for old data
    if (sourceIngredients === 'Photo scan') {
      return (
        <View style={[styles.badge, { backgroundColor: colors.secondary + '20' }]}>
          <FontAwesome name="camera" size={12} color={colors.secondary} />
          <Text style={[styles.badgeText, { color: colors.secondary }]}>Ảnh</Text>
        </View>
      );
    }
    return null;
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

  const renderItem = ({ item }: { item: RecipeDoc }) => (
    <Card 
      style={{ marginBottom: spacing.md }}
      onPress={() => {
        setSelectedRecipe(item.recipe);
        setRecipeModalVisible(true);
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', backgroundColor: 'transparent' }}>
        <View style={{ flex: 1, marginRight: spacing.md, backgroundColor: 'transparent' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4, flexWrap: 'wrap', backgroundColor: 'transparent' }}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{item.recipe?.title || 'Công thức'}</Text>
            {getSourceBadge(item.sourceType, item.sourceIngredients)}
          </View>
          <Text style={[styles.desc, { color: colors.textSecondary }]} numberOfLines={2}>{item.recipe?.description || ''}</Text>
          <Text style={[styles.dateText, { color: colors.textTertiary }]}>{formatDate(item.createdAt)}</Text>
        </View>
        <TouchableOpacity
          onPress={(e: any) => {
            e?.stopPropagation?.();
            setDeleteId(item._id);
          }}
          style={{ padding: spacing.xs }}
        >
          <FontAwesome name="trash-o" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ThemedView style={{ padding: spacing.md, paddingBottom: spacing.sm }}>
        <Text style={[styles.header, { color: colors.text }]}>Lịch sử</Text>
        <Text style={{ color: colors.textSecondary }}>
          {allRecipes.length} {allRecipes.length === 1 ? 'công thức' : 'công thức'}
          {searchQuery || filterDifficulty !== 'all' ? ` (${recipes.length} kết quả)` : ''}
        </Text>
      </ThemedView>
      
      {/* Search Bar */}
      {allRecipes.length > 0 && (
        <View style={styles.searchContainer}>
          <Input
            placeholder="Tìm kiếm công thức..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            containerStyle={styles.searchInput}
            leftIcon={<FontAwesome name="search" size={18} color={colors.textTertiary} />}
          />
          <TouchableOpacity
            onPress={() => setShowFilterModal(true)}
            style={[styles.filterButton, { backgroundColor: colors.backgroundSecondary }]}
          >
            <FontAwesome name="filter" size={18} color={filterDifficulty !== 'all' ? colors.primary : colors.text} />
          </TouchableOpacity>
        </View>
      )}
      
      <FlatList
        data={recipes}
        keyExtractor={(i) => i._id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: spacing.md, paddingTop: spacing.sm }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <FontAwesome 
              name={allRecipes.length === 0 ? "history" : "search"} 
              size={64} 
              color={colors.textTertiary} 
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {allRecipes.length === 0 
                ? 'Chưa có lịch sử'
                : 'Không tìm thấy công thức nào'}
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textTertiary }]}>
              {allRecipes.length === 0
                ? 'Hãy tạo công thức đầu tiên của bạn!'
                : 'Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc'}
            </Text>
          </View>
        }
      />
      <ConfirmDialog
        visible={!!deleteId}
        title="Xóa công thức?"
        message="Bạn có chắc muốn xóa mục này khỏi lịch sử?"
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        onConfirm={del}
        onCancel={() => setDeleteId(null)}
      />
      {/* Filter Modal */}
      <Modal 
        visible={showFilterModal} 
        animationType="slide" 
        transparent 
        onRequestClose={() => setShowFilterModal(false)}
        presentationStyle="overFullScreen"
      >
        <TouchableWithoutFeedback onPress={() => setShowFilterModal(false)}>
          <View style={styles.filterModalOverlay}>
            <TouchableWithoutFeedback>
              <SafeAreaView 
                edges={['bottom']}
                style={[styles.filterModalContent, { backgroundColor: colors.cardBackground }]}
              >
            <Text style={[styles.filterModalTitle, { color: colors.text }]}>Lọc theo độ khó</Text>
            
            <TouchableOpacity
              style={[
                styles.filterOption,
                {
                  backgroundColor: filterDifficulty === 'all' ? colors.primary + '20' : 'transparent',
                  borderColor: filterDifficulty === 'all' ? colors.primary + '40' : 'transparent',
                }
              ]}
              onPress={() => {
                setFilterDifficulty('all');
                setShowFilterModal(false);
              }}
            >
              <Text style={[styles.filterOptionText, { color: filterDifficulty === 'all' ? colors.primary : colors.text }]}>
                Tất cả
              </Text>
            </TouchableOpacity>
            
            {['Dễ', 'Trung Bình', 'Khó'].map(diff => (
              <TouchableOpacity
                key={diff}
                style={[
                  styles.filterOption,
                  {
                    backgroundColor: filterDifficulty === diff ? colors.primary + '20' : 'transparent',
                    borderColor: filterDifficulty === diff ? colors.primary + '40' : 'transparent',
                  }
                ]}
                onPress={() => {
                  setFilterDifficulty(diff);
                  setShowFilterModal(false);
                }}
              >
                <Text style={[styles.filterOptionText, { color: filterDifficulty === diff ? colors.primary : colors.text }]}>
                  {diff}
                </Text>
              </TouchableOpacity>
            ))}
            
                <Button
                  title="Đóng"
                  onPress={() => setShowFilterModal(false)}
                  variant="outline"
                  style={styles.filterModalClose}
                />
              </SafeAreaView>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Recipe Modal */}
      <RecipeModal
        visible={recipeModalVisible}
        recipe={selectedRecipe}
        onClose={() => setRecipeModalVisible(false)}
        onDelete={() => {
          if (selectedRecipe) {
            const recipeDoc = allRecipes.find(r => r.recipe?.title === selectedRecipe?.title);
            if (recipeDoc) {
              setDeleteId(recipeDoc._id);
              setRecipeModalVisible(false);
            }
          }
        }}
        showActions={true}
        imageUrl={allRecipes.find(r => r.recipe?.title === selectedRecipe?.title)?.imageUrl || selectedRecipe?.imageUrl || null}
        sourceType={allRecipes.find(r => r.recipe?.title === selectedRecipe?.title)?.sourceType || selectedRecipe?.sourceType || undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  desc: { fontSize: fontSize.sm, lineHeight: 20 },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterModalContent: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xl + 20,
  },
  filterModalTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.lg,
  },
  filterOption: {
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  filterOptionText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  filterModalClose: {
    marginTop: spacing.md,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: fontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginLeft: spacing.sm,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    marginLeft: 4,
  },
  dateText: {
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
});


