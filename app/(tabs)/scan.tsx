import React, { useState } from 'react';
import {
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View as ThemedView } from '@/components/Themed';
import { Button, Card } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { spacing, fontSize, fontWeight, borderRadius } from '@/constants/Theme';
import Colors from '@/constants/Colors';
import { useThemeContext } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import Constants from 'expo-constants';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

export default function ScanScreen() {
  const [loading, setLoading] = useState(false);
  const [recipe, setRecipe] = useState<any | null>(null);
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [recipeImageUrl, setRecipeImageUrl] = useState<string | null>(null);
  const [recipeSourceType, setRecipeSourceType] = useState<'prompt' | 'photo-recipe' | 'photo-ingredients' | undefined>(undefined);
  const [recipeModalVisible, setRecipeModalVisible] = useState(false);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [scanMode, setScanMode] = useState<'recipe' | 'ingredients' | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [processingVisible, setProcessingVisible] = useState(false);
  const [processingImage, setProcessingImage] = useState<string | null>(null);
  const [suggestedRecipes, setSuggestedRecipes] = useState<any[]>([]);
  const [suggestedRecipesModalVisible, setSuggestedRecipesModalVisible] = useState(false);
  const [detectedIngredients, setDetectedIngredients] = useState<string[]>([]);
  const [suggestedRecipesIds, setSuggestedRecipesIds] = useState<string[]>([]);
  const [suggestedRecipesImageUrl, setSuggestedRecipesImageUrl] = useState<string | null>(null);
  
  const { actualTheme } = useThemeContext();
  const colors = Colors[actualTheme];
  const { showToast, ToastComponent } = useToast();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const getApiBaseUrl = (): string => {
    const envUrl = process.env.EXPO_PUBLIC_API_URL;
    if (envUrl && envUrl.length > 0) {
      console.log('[Scan] Using API URL from env:', envUrl);
      return envUrl;
    }
    const extra = (Constants.expoConfig?.extra || {}) as any;
    if (extra.API_URL) {
      console.log('[Scan] Using API URL from extra:', extra.API_URL);
      return extra.API_URL as string;
    }
    const hostUri = (Constants.expoConfig as any)?.hostUri || (Constants.manifest as any)?.hostUri;
    if (hostUri && typeof hostUri === 'string') {
      const host = hostUri.split(':')[0];
      const url = `http://${host}:3000`;
      console.log('[Scan] Using API URL from hostUri:', url);
      return url;
    }
    const defaultUrl = 'http://localhost:3000';
    console.log('[Scan] Using default API URL:', defaultUrl);
    return defaultUrl;
  };
  
  const API_URL = getApiBaseUrl();
  
  // Debug log modal states (only in development)
  React.useEffect(() => {
    if (__DEV__) {
      console.log('[Scan] Modal states:', {
        processingVisible,
        recipeModalVisible,
        previewVisible,
        photoModalVisible,
        loading,
        hasRecipe: !!recipe,
        hasProcessingImage: !!processingImage,
        hasSelectedImage: !!selectedImage,
        selectedImageUri: selectedImage?.substring(0, 50),
      });
    }
  }, [processingVisible, recipeModalVisible, previewVisible, photoModalVisible, loading, recipe, processingImage, selectedImage]);

  // Debug log when preview modal visibility changes
  React.useEffect(() => {
    if (__DEV__) {
      if (previewVisible) {
        console.log('[Scan] Preview modal should be visible now', {
          selectedImage: !!selectedImage,
          imageUri: selectedImage?.substring(0, 100),
          scanMode,
        });
      }
    }
  }, [previewVisible, selectedImage, scanMode]);

  const handlePhotoScan = async (mode: 'recipe' | 'ingredients') => {
    setScanMode(mode);
    setPhotoModalVisible(true);
  };

  const selectImageFromLibrary = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showToast('Bạn cần cho phép truy cập ảnh!', 'warning');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: false,
        quality: 1.0,
      });

      console.log('[Scan] Library result:', { canceled: result.canceled, hasAssets: !!result.assets });

      if (!result.canceled && result.assets && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        console.log('[Scan] Image selected successfully, setting preview', {
          uri: imageUri,
          uriLength: imageUri?.length,
          width: result.assets[0].width,
          height: result.assets[0].height,
        });
        
        // Close all other modals first  
        setPhotoModalVisible(false);
        setProcessingVisible(false);
        setRecipeModalVisible(false);
        
        // Wait for modals to close completely, then set image and open preview
        setTimeout(() => {
          setSelectedImage(imageUri);
          console.log('[Scan] Selected image set, opening preview in 250ms');
          // Wait a bit more before opening preview modal to ensure all state is stable
          setTimeout(() => {
            setPreviewVisible(true);
            console.log('[Scan] Preview modal visible state set to true');
          }, 250);
        }, 400);
      } else {
        console.log('[Scan] Image picker canceled or no image');
        // Re-open photo modal if user canceled (so they can choose again)
        if (scanMode) {
          setTimeout(() => setPhotoModalVisible(true), 300);
        }
      }
    } catch (error) {
      console.error('[Scan] Error picking image:', error);
      showToast('Không thể chọn ảnh', 'error');
      // Close modal on error and re-open if needed
      setPhotoModalVisible(false);
      if (scanMode) {
        setTimeout(() => setPhotoModalVisible(true), 300);
      }
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        showToast('Bạn cần cho phép truy cập camera!', 'warning');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 1.0,
      });

      console.log('[Scan] Camera result:', { canceled: result.canceled, hasAssets: !!result.assets });

      if (!result.canceled && result.assets && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        console.log('[Scan] Photo taken successfully, setting preview', {
          uri: imageUri,
          uriLength: imageUri?.length,
          width: result.assets[0].width,
          height: result.assets[0].height,
        });
        
        // Close all other modals first
        setPhotoModalVisible(false);
        setProcessingVisible(false);
        setRecipeModalVisible(false);
        
        // Wait for modals to close completely, then set image and open preview
        setTimeout(() => {
          setSelectedImage(imageUri);
          console.log('[Scan] Selected image set, opening preview in 250ms');
          // Wait a bit more before opening preview modal to ensure all state is stable
          setTimeout(() => {
            setPreviewVisible(true);
            console.log('[Scan] Preview modal visible state set to true');
          }, 250);
        }, 400);
      } else {
        console.log('[Scan] Camera canceled or no image');
        // Re-open photo modal if user canceled (so they can choose again)
        if (scanMode) {
          setTimeout(() => setPhotoModalVisible(true), 300);
        }
      }
    } catch (error) {
      console.error('[Scan] Error taking photo:', error);
      showToast('Không thể chụp ảnh', 'error');
      // Close modal on error and re-open if needed
      setPhotoModalVisible(false);
      if (scanMode) {
        setTimeout(() => setPhotoModalVisible(true), 300);
      }
    }
  };

  const processSelectedImage = async () => {
    if (!selectedImage || !scanMode) {
      console.warn('[Scan] Cannot process: missing image or scanMode', { selectedImage: !!selectedImage, scanMode });
      return;
    }

    console.log('[Scan] Processing selected image...', { scanMode, imageUri: selectedImage.substring(0, 50) + '...' });

    // Save image for processing modal
    setProcessingImage(selectedImage);
    
    // Close preview and open processing modal
    console.log('[Scan] Opening processing modal...');
    setPreviewVisible(false);
    setPhotoModalVisible(false);
    setProcessingVisible(true);
    setLoading(true);

    try {
      console.log('[Scan] Resizing image...');
      // Resize image to reduce payload
      const manipulatedImage = await manipulateAsync(
        selectedImage,
        [{ resize: { width: 800 } }],
        { compress: 0.7, format: SaveFormat.JPEG }
      );

      console.log('[Scan] Converting to base64...');
      // Convert to base64 using FileSystem
      const base64data = await FileSystem.readAsStringAsync(manipulatedImage.uri, {
        encoding: 'base64' as any,
      });
      
      console.log('[Scan] Base64 length:', base64data.length);
      await processPhotoScan(base64data, scanMode);
    } catch (error) {
      console.error('[Scan] Error processing image:', error);
      showToast('Có lỗi xảy ra. Vui lòng thử lại!', 'error');
      setLoading(false);
      setProcessingVisible(false);
      setProcessingImage(null);
    }
  };

  const processPhotoScan = async (imageBase64: string, mode: 'recipe' | 'ingredients') => {
    setLoading(true);
    console.log('[Scan] Starting photo processing...', { mode, hasImage: !!imageBase64, apiUrl: API_URL });
    
    try {
      console.log('[Scan] Calling API:', `${API_URL}/api/photo-recipe`);
      
      const res = await fetch(`${API_URL}/api/photo-recipe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, userId: user?.userId || 'guest', mode }),
      });
      
      console.log('[Scan] API Response status:', res.status);
      
      // Check if response is JSON
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await res.text();
        console.error('[Scan] Non-JSON response:', text);
        throw new Error('Server trả về dữ liệu không hợp lệ. Vui lòng kiểm tra kết nối server.');
      }
      
      const data = await res.json();
      console.log('[Scan] API Response data:', { success: data?.success, hasResult: !!data?.result, keys: Object.keys(data || {}) });
      
      if (!res.ok || !data?.success) {
        const errorMsg = data?.error || 'Không thể phân tích ảnh';
        console.error('[Scan] API Error:', errorMsg);
        throw new Error(errorMsg);
      }
      
      // Close processing modal first
      setProcessingVisible(false);
      setProcessingImage(null);
      
      // Normalize response from backend (backend returns dishName, frontend expects title)
      if (mode === 'recipe' && data.result) {
        // Convert dishName to title if needed
        const recipe = { ...data.result };
        if (recipe.dishName && !recipe.title) {
          recipe.title = recipe.dishName;
        }
        
        console.log('[Scan] Normalized recipe:', { 
          title: recipe.title, 
          hasIngredients: !!recipe.ingredientsList, 
          hasSteps: !!recipe.steps 
        });
        
        recipe.fromPhotoScan = true;
        setRecipe(recipe);
        // Get ID from data.result (backend returns id in result object, not recipe object)
        setRecipeId(data.result?.id || data.id || null);
        // Get imageUrl from API response if available
        setRecipeImageUrl(data.result?.imageUrl || data.imageUrl || null);
        setRecipeSourceType(mode === 'recipe' ? 'photo-recipe' : 'photo-ingredients');
        console.log('[Scan] Recipe ID set:', data.result?.id || data.id || null);
        console.log('[Scan] Recipe imageUrl set:', data.result?.imageUrl || data.imageUrl || null);
        setRecipeModalVisible(true);
        showToast('Đã phân tích thành công!', 'success');
      } else if (mode === 'ingredients' && data.result) {
        console.log('[Scan] Ingredients mode result:', data.result);
        const result = data.result;
        
        if (result.suggestedRecipes && Array.isArray(result.suggestedRecipes) && result.suggestedRecipes.length > 0) {
          // Normalize suggested recipes (convert dishName to title if needed)
          const normalizedRecipes = result.suggestedRecipes.map((r: any) => {
            if (r.dishName && !r.title) {
              r.title = r.dishName;
            }
            return r;
          });
          
          setSuggestedRecipes(normalizedRecipes);
          setDetectedIngredients(result.detectedIngredients || []);
          // Save IDs from backend if available (recipes are already saved to history)
          setSuggestedRecipesIds(result.savedIds || []);
          // Store imageUrl for suggested recipes (same imageUrl for all)
          setSuggestedRecipesImageUrl(data.result?.imageUrl || data.imageUrl || null);
          setSuggestedRecipesModalVisible(true);
          showToast(`Đã tìm thấy ${normalizedRecipes.length} công thức!`, 'success');
        } else {
          showToast('Không tìm thấy công thức phù hợp', 'warning');
        }
      } else {
        console.warn('[Scan] Unexpected response format:', data);
        showToast('Không nhận được kết quả từ server', 'error');
      }
    } catch (error) {
      console.error('[Scan] Error processing photo:', error);
      const errorMessage = error instanceof Error ? error.message : 'Có lỗi xảy ra. Vui lòng thử lại!';
      showToast(errorMessage, 'error');
      setProcessingVisible(false);
      setProcessingImage(null);
    } finally {
      setLoading(false);
      setSelectedImage(null);
      setScanMode(null);
    }
  };


  const handleClearRecipe = () => {
    setRecipe(null);
    setRecipeId(null);
    setRecipeImageUrl(null);
    setRecipeSourceType(undefined);
    setRecipeModalVisible(false);
  };

  const handleRegenerate = () => {
    if (selectedImage && scanMode) {
      processSelectedImage();
    }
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
          <ThemedView style={styles.header}>
            <FontAwesome name="camera" size={64} color={colors.primary} />
            <Text style={[styles.title, { color: colors.text }]}>Quét ảnh</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Chụp ảnh món ăn hoặc nguyên liệu để nhận công thức
            </Text>
          </ThemedView>

          {/* Mode Selection */}
          <Card style={styles.modeCard}>
            <Text style={[styles.modeTitle, { color: colors.text }]}>Chọn chức năng</Text>
            
            <TouchableOpacity
              style={[styles.modeButton, { backgroundColor: colors.cardBackground }]}
              onPress={() => handlePhotoScan('recipe')}
            >
              <View style={[styles.modeIconContainer, { backgroundColor: 'transparent' }]}>
                <FontAwesome name="cutlery" size={40} color={colors.primary} />
              </View>
              <View style={[styles.modeTextContainer, { backgroundColor: 'transparent' }]}>
                <Text style={[styles.modeButtonTitle, { color: colors.text }]}>
                  Quét món ăn
                </Text>
                <Text style={[styles.modeButtonDesc, { color: colors.textSecondary }]}>
                  Chụp ảnh món ăn để nhận công thức chi tiết
                </Text>
              </View>
              <FontAwesome name="chevron-right" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modeButton, { backgroundColor: colors.cardBackground }]}
              onPress={() => handlePhotoScan('ingredients')}
            >
              <View style={[styles.modeIconContainer, { backgroundColor: 'transparent' }]}>
                <FontAwesome name="list" size={40} color={colors.secondary} />
              </View>
              <View style={[styles.modeTextContainer, { backgroundColor: 'transparent' }]}>
                <Text style={[styles.modeButtonTitle, { color: colors.text }]}>
                  Quét nguyên liệu
                </Text>
                <Text style={[styles.modeButtonDesc, { color: colors.textSecondary }]}>
                  Chụp ảnh nguyên liệu để nhận công thức gợi ý
                </Text>
              </View>
              <FontAwesome name="chevron-right" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
          </Card>

          {/* Info Card */}
          <Card style={styles.infoCard}>
            <FontAwesome name="info-circle" size={24} color={colors.info} />
            <Text style={[styles.infoText, { color: colors.textSecondary }]}>
              AI sẽ phân tích ảnh và đưa ra công thức phù hợp. Đảm bảo ảnh rõ nét, đủ ánh sáng.
            </Text>
          </Card>

          {/* Recently Scanned */}
          {recipe && !recipeModalVisible && (
            <Card style={{ marginTop: spacing.lg }}>
              <TouchableOpacity onPress={() => setRecipeModalVisible(true)}>
                <Text style={[styles.recentTitle, { color: colors.text }]} numberOfLines={1}>
                  {recipe.title}
                </Text>
                <Text style={[styles.recentMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  Nhấn để mở công thức
                </Text>
              </TouchableOpacity>
            </Card>
          )}
        </ScrollView>
      </SafeAreaView>

      {ToastComponent}

      {/* Processing Modal */}
      <Modal 
        visible={processingVisible} 
        animationType="slide" 
        onRequestClose={() => {
          // Prevent closing during processing
          if (!loading) {
            setProcessingVisible(false);
            setProcessingImage(null);
          }
        }}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top']}>
          {/* Modal Header */}
          <ThemedView style={[styles.modalHeader, { 
            backgroundColor: colors.backgroundSecondary,
            paddingTop: insets.top,
          }]}>
            <ThemedView style={[styles.modalHeaderContent, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {scanMode === 'recipe' ? 'Đang phân tích món ăn...' : 'Đang phân tích nguyên liệu...'}
              </Text>
              {!loading && (
                <TouchableOpacity
                  onPress={() => {
                    setProcessingVisible(false);
                    setProcessingImage(null);
                  }}
                  style={[styles.closeButton, { backgroundColor: colors.backgroundTertiary }]}
                >
                  <FontAwesome name="times" size={18} color={colors.text} />
                </TouchableOpacity>
              )}
            </ThemedView>
          </ThemedView>

          <ScrollView 
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Image Preview */}
            {processingImage && (
              <Card style={styles.processingImageCard}>
                <Image 
                  source={{ uri: processingImage }} 
                  style={styles.processingImage}
                  resizeMode="cover"
                />
              </Card>
            )}

            {/* Loading State */}
            <Card style={styles.processingStatusCard}>
              <View style={[styles.processingStatusContent, { backgroundColor: 'transparent' }]}>
                <ActivityIndicator 
                  size="large" 
                  color={colors.primary} 
                  style={styles.processingSpinner}
                />
                <Text style={[styles.processingTitle, { color: colors.text }]}>
                  Đang xử lý ảnh...
                </Text>
                <Text style={[styles.processingDescription, { color: colors.textSecondary }]}>
                  AI đang phân tích ảnh và tạo công thức cho bạn. Vui lòng đợi trong giây lát.
                </Text>
                
                {/* Progress Steps */}
                <View style={[styles.progressSteps, { backgroundColor: 'transparent' }]}>
                  <View style={[styles.progressStep, { backgroundColor: 'transparent' }]}>
                    <View style={[styles.progressStepIcon, { backgroundColor: colors.primary }]}>
                      <FontAwesome name="check" size={14} color={colors.textInverse} />
                    </View>
                    <Text style={[styles.progressStepText, { color: colors.text }]}>
                      Đã tải ảnh
                    </Text>
                  </View>
                  
                  <View style={[styles.progressStep, { backgroundColor: 'transparent' }]}>
                    {loading ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <View style={[styles.progressStepIcon, { backgroundColor: colors.primary }]}>
                        <FontAwesome name="check" size={14} color={colors.textInverse} />
                      </View>
                    )}
                    <Text style={[styles.progressStepText, { color: colors.text }]}>
                      Đang phân tích với AI
                    </Text>
                  </View>
                  
                  <View style={[styles.progressStep, { backgroundColor: 'transparent' }]}>
                    {loading ? (
                      <View style={[styles.progressStepIconPending, { borderColor: colors.border }]}>
                        <FontAwesome name="circle-o" size={14} color={colors.textTertiary} />
                      </View>
                    ) : (
                      <View style={[styles.progressStepIcon, { backgroundColor: colors.primary }]}>
                        <FontAwesome name="check" size={14} color={colors.textInverse} />
                      </View>
                    )}
                    <Text style={[
                      styles.progressStepText, 
                      { color: loading ? colors.textTertiary : colors.text }
                    ]}>
                      Tạo công thức
                    </Text>
                  </View>
                </View>
              </View>
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Recipe Modal */}
      <Modal 
        visible={recipeModalVisible} 
        animationType="slide" 
        onRequestClose={() => setRecipeModalVisible(false)}
        presentationStyle="fullScreen"
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
          {/* Modal Header */}
          <View style={[styles.modalHeader, { 
            backgroundColor: colors.backgroundSecondary,
            paddingTop: insets.top,
          }]}>
            <View style={styles.modalHeaderContent}>
              <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={2}>
                {recipe?.title || 'Công thức'}
              </Text>
              <TouchableOpacity
                onPress={() => setRecipeModalVisible(false)}
                style={[styles.closeButton, { backgroundColor: colors.backgroundTertiary }]}
              >
                <FontAwesome name="times" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView 
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {recipe && (
              <>
                {/* Recipe Header Card */}
                <Card style={styles.recipeHeaderCard}>
                  {/* Display image for photo-recipe and photo-ingredients */}
                  {(recipeSourceType === 'photo-recipe' || recipeSourceType === 'photo-ingredients') && recipeImageUrl && (
                    <View style={styles.recipeImageContainer}>
                      <Image 
                        source={{ uri: recipeImageUrl }} 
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
                          {recipe.totalTime || recipe.prepTime && recipe.cookTime 
                            ? `${recipe.prepTime} + ${recipe.cookTime}` 
                            : '-'}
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
                <View style={[styles.actionButtonsContainer, { backgroundColor: 'transparent' }]}>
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

      {/* Source Selection Modal (Camera vs Gallery) */}
      <Modal 
        visible={!!scanMode && !previewVisible && photoModalVisible} 
        animationType="slide" 
        transparent
        onRequestClose={() => {
          setScanMode(null);
          setPhotoModalVisible(false);
        }}
      >
        <View style={styles.photoModalOverlay}>
          <View style={[styles.photoModalContent, { backgroundColor: colors.cardBackground }]}>
            <Text style={[styles.photoModalTitle, { color: colors.text }]}>
              {scanMode === 'recipe' ? 'Chụp ảnh món ăn' : 'Chụp ảnh nguyên liệu'}
            </Text>
            <Text style={[styles.photoModalSubtitle, { color: colors.textSecondary }]}>
              Chọn nguồn ảnh
            </Text>
            
            <TouchableOpacity
              style={[styles.photoOption, { backgroundColor: colors.cardBackground }]}
              onPress={takePhoto}
            >
              <View style={[styles.photoOptionIcon, { backgroundColor: 'transparent' }]}>
                <FontAwesome name="camera" size={32} color={colors.primary} />
              </View>
              <View style={[styles.photoOptionText, { backgroundColor: 'transparent' }]}>
                <Text style={[styles.photoOptionTitle, { color: colors.text }]}>
                  Chụp ảnh
                </Text>
                <Text style={[styles.photoOptionDesc, { color: colors.textSecondary }]}>
                  Sử dụng camera để chụp ảnh mới
                </Text>
              </View>
              <FontAwesome name="chevron-right" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.photoOption, { backgroundColor: colors.cardBackground }]}
              onPress={selectImageFromLibrary}
            >
              <View style={[styles.photoOptionIcon, { backgroundColor: 'transparent' }]}>
                <FontAwesome name="photo" size={32} color={colors.secondary} />
              </View>
              <View style={[styles.photoOptionText, { backgroundColor: 'transparent' }]}>
                <Text style={[styles.photoOptionTitle, { color: colors.text }]}>
                  Chọn từ thư viện
                </Text>
                <Text style={[styles.photoOptionDesc, { color: colors.textSecondary }]}>
                  Chọn ảnh có sẵn từ thư viện
                </Text>
              </View>
              <FontAwesome name="chevron-right" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
            
            <Button
              title="Hủy"
              onPress={() => {
                setScanMode(null);
                setPhotoModalVisible(false);
              }}
              variant="outline"
              style={styles.photoModalCancel}
            />
          </View>
        </View>
      </Modal>

      {/* Suggested Recipes Modal (for ingredients mode) */}
      <Modal
        visible={suggestedRecipesModalVisible}
        animationType="slide"
        onRequestClose={() => setSuggestedRecipesModalVisible(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top']}>
          {/* Modal Header */}
          <ThemedView style={[styles.modalHeader, { 
            backgroundColor: colors.backgroundSecondary,
            paddingTop: insets.top,
          }]}>
            <ThemedView style={[styles.modalHeaderContent, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Công thức gợi ý
              </Text>
              <TouchableOpacity
                onPress={() => setSuggestedRecipesModalVisible(false)}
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
            {/* Detected Ingredients */}
            {detectedIngredients.length > 0 && (
              <Card style={styles.detectedIngredientsCard}>
                <View style={[styles.sectionHeader, { backgroundColor: 'transparent' }]}>
                  <FontAwesome name="check-circle" size={20} color={colors.success} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Nguyên liệu đã nhận diện</Text>
                </View>
                <View style={[styles.ingredientsTags, { backgroundColor: 'transparent' }]}>
                  {detectedIngredients.map((ing, idx) => (
                    <View key={idx} style={[styles.ingredientTag, { backgroundColor: colors.cardBackground }]}>
                      <Text style={[styles.ingredientTagText, { color: colors.text }]}>{ing}</Text>
                    </View>
                  ))}
                </View>
              </Card>
            )}

            {/* Suggested Recipes List */}
            {suggestedRecipes.map((suggestedRecipe, idx) => (
              <Card 
                key={idx} 
                style={styles.suggestedRecipeCard}
                onPress={() => {
                  setRecipe(suggestedRecipe);
                  // Get ID from savedIds array if available (recipes are already saved to history)
                  setRecipeId(suggestedRecipesIds[idx] || null);
                  // Set imageUrl if available (same imageUrl for all suggested recipes from ingredients scan)
                  setRecipeImageUrl(suggestedRecipesImageUrl);
                  setRecipeSourceType('photo-ingredients');
                  setSuggestedRecipesModalVisible(false);
                  setRecipeModalVisible(true);
                }}
              >
                <View style={[styles.suggestedRecipeHeader, { backgroundColor: 'transparent' }]}>
                  <View style={[styles.suggestedRecipeInfo, { backgroundColor: 'transparent' }]}>
                    <Text style={[styles.suggestedRecipeTitle, { color: colors.text }]}>
                      {suggestedRecipe.title || `Công thức ${idx + 1}`}
                    </Text>
                    {suggestedRecipe.description && (
                      <Text style={[styles.suggestedRecipeDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                        {suggestedRecipe.description}
                      </Text>
                    )}
                    <View style={[styles.suggestedRecipeMeta, { backgroundColor: 'transparent' }]}>
                      <FontAwesome name="clock-o" size={12} color={colors.textTertiary} />
                      <Text style={[styles.suggestedRecipeMetaText, { color: colors.textTertiary }]}>
                        {suggestedRecipe.totalTime || suggestedRecipe.cookTime || '-'}
                      </Text>
                      <Text style={[styles.suggestedRecipeMetaText, { color: colors.textTertiary, marginLeft: spacing.sm }]}>•</Text>
                      <FontAwesome name="signal" size={12} color={colors.textTertiary} style={{ marginLeft: spacing.sm }} />
                      <Text style={[styles.suggestedRecipeMetaText, { color: colors.textTertiary }]}>
                        {suggestedRecipe.difficulty || 'Dễ'}
                      </Text>
                    </View>
                  </View>
                  <FontAwesome name="chevron-right" size={16} color={colors.textTertiary} />
                </View>
              </Card>
            ))}

            <Text style={[styles.suggestedRecipesHint, { color: colors.textSecondary }]}>
              Nhấn vào công thức để xem chi tiết
            </Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Preview Modal */}
      <Modal 
        visible={previewVisible} 
        animationType="slide" 
        presentationStyle="pageSheet"
        onRequestClose={() => {
          console.log('[Scan] Preview modal onRequestClose called');
          setPreviewVisible(false);
          setSelectedImage(null);
        }}
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]} edges={['top']}>
          {/* Modal Header */}
          <ThemedView style={[styles.modalHeader, { 
            backgroundColor: colors.backgroundSecondary,
            paddingTop: insets.top,
          }]}>
            <ThemedView style={[styles.modalHeaderContent, { backgroundColor: 'transparent' }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Xem trước ảnh
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setPreviewVisible(false);
                  setSelectedImage(null);
                }}
                style={[styles.closeButton, { backgroundColor: colors.backgroundTertiary }]}
              >
                <FontAwesome name="times" size={18} color={colors.text} />
              </TouchableOpacity>
            </ThemedView>
          </ThemedView>

          <ScrollView 
            contentContainerStyle={styles.previewScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {selectedImage && (
              <Card style={styles.previewImageCard}>
                <Image 
                  source={{ uri: selectedImage }} 
                  style={styles.previewImage}
                  resizeMode="contain"
                />
              </Card>
            )}
            
            <View style={styles.previewActions}>
              <Button
                title="Chụp lại"
                onPress={() => {
                  setPreviewVisible(false);
                  if (scanMode) setPhotoModalVisible(true);
                }}
                variant="outline"
                style={styles.previewButtonRetry}
              />
              <Button
                title="Xác nhận"
                onPress={processSelectedImage}
                loading={loading}
                disabled={loading}
                style={styles.previewButtonConfirm}
              />
            </View>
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
  scrollContent: {
    padding: spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.xl,
  },
  title: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.md,
    textAlign: 'center',
    lineHeight: 22,
  },
  modeCard: {
    marginBottom: spacing.lg,
  },
  modeTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
  },
  modeIconContainer: {
    marginRight: spacing.md,
  },
  modeTextContainer: {
    flex: 1,
  },
  modeButtonTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  modeButtonDesc: {
    fontSize: fontSize.sm,
    lineHeight: 20,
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
  recentTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
  },
  recentMeta: {
    fontSize: fontSize.sm,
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
    borderWidth: 1,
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
  photoModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  photoModalContent: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xl + 20,
  },
  photoModalTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
  },
  photoModalSubtitle: {
    fontSize: fontSize.md,
    marginBottom: spacing.xl,
  },
  photoOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
  },
  photoOptionIcon: {
    marginRight: spacing.md,
  },
  photoOptionText: {
    flex: 1,
  },
  photoOptionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  photoOptionDesc: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  photoModalCancel: {
    marginTop: spacing.md,
  },
  previewScrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  previewImageCard: {
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 400,
    borderRadius: borderRadius.md,
  },
  previewActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  previewButtonRetry: {
    flex: 1,
    marginRight: spacing.sm,
    marginBottom: 0,
  },
  previewButtonConfirm: {
    flex: 1,
    marginBottom: 0,
  },
  // Processing Modal styles
  processingImageCard: {
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  processingImage: {
    width: '100%',
    height: 250,
    borderRadius: borderRadius.md,
  },
  processingStatusCard: {
    marginBottom: spacing.md,
  },
  processingStatusContent: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  processingSpinner: {
    marginBottom: spacing.md,
  },
  processingTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  processingDescription: {
    fontSize: fontSize.md,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  progressSteps: {
    width: '100%',
    gap: spacing.md,
  },
  progressStep: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  progressStepIcon: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  progressStepIconPending: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  progressStepText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    flex: 1,
  },
  // Suggested Recipes Modal styles
  detectedIngredientsCard: {
    marginBottom: spacing.lg,
  },
  ingredientsTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  ingredientTag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
  },
  ingredientTagText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  suggestedRecipeCard: {
    marginBottom: spacing.md,
  },
  suggestedRecipeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  suggestedRecipeInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  suggestedRecipeTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  suggestedRecipeDesc: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  suggestedRecipeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  suggestedRecipeMetaText: {
    fontSize: fontSize.xs,
    marginLeft: spacing.xs,
  },
  suggestedRecipesHint: {
    fontSize: fontSize.sm,
    textAlign: 'center',
    marginTop: spacing.md,
    fontStyle: 'italic',
  },
});

