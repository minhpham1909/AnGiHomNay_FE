# ✅ Frontend Pre-Build Checklist

## 📋 Tổng Kết Kiểm Tra Frontend Trước Khi Build APK

---

## ✅ ĐÃ KIỂM TRA - OK

### 1. **app.json Configuration** ✅
- [x] **API_URL đã được cấu hình đúng**
  - ✅ `extra.API_URL`: `https://web-production-80e53.up.railway.app`
  - ✅ URL hợp lệ và đã test kết nối OK
- [x] **App name, slug, version** ✅
  - Name: `AnGiHomNay`
  - Slug: `angi-hom-nay`
  - Version: `1.0.0`
- [x] **Android config** ✅
  - Package: `com.angihomnay.app`
  - Version code: `1`
  - Permissions: Camera, Storage (đầy đủ)
- [x] **iOS config** ✅
  - Bundle identifier: `com.angihomnay.app`

---

### 2. **API URL Configuration Logic** ✅

Tất cả các hàm `getApiBaseUrl()` đều có **thứ tự ưu tiên đúng**:

1. ✅ `process.env.EXPO_PUBLIC_API_URL` (nếu có)
2. ✅ `Constants.expoConfig.extra.API_URL` ← **Railway URL (đã set)**
3. ✅ `hostUri` derivation (chỉ khi Expo Go)
4. ✅ `localhost:3000` (fallback cuối cùng)

**Kết luận:** 
- ✅ Khi build APK, app sẽ **luôn dùng** `extra.API_URL` từ `app.json` (Railway URL)
- ✅ Không bao giờ rơi vào localhost fallback trong production build
- ✅ Code hoạt động đúng cho cả development và production

**Các file có hàm `getApiBaseUrl()`:**
- ✅ `contexts/AuthContext.tsx` - OK
- ✅ `app/collect-info.tsx` - OK
- ✅ `app/(tabs)/index.tsx` - OK
- ✅ `app/(tabs)/scan.tsx` - OK
- ✅ `app/(tabs)/shopping.tsx` - OK
- ✅ `app/(tabs)/history.tsx` - OK
- ✅ `app/(tabs)/profile.tsx` - OK (2 chỗ, đều OK)

---

### 3. **Dependencies** ✅

- [x] **Package.json** đầy đủ dependencies
- [x] **React Native** version: `0.81.5` (compatible với Expo 54)
- [x] **Expo SDK** version: `~54.0.20`
- [x] **TypeScript** config: OK

---

### 4. **TypeScript Config** ✅

- [x] `tsconfig.json` có paths alias `@/*` 
- [x] Strict mode enabled
- [x] Include config đúng

---

## ⚠️ CẦN KIỂM TRA THÊM

### 1. **Assets Files (Icon, Splash)** ⚠️

**Yêu cầu từ app.json:**
- `icon`: `./assets/images/icon.png`
- `splash.image`: `./assets/images/splash-icon.png`
- `android.adaptiveIcon.foregroundImage`: `./assets/images/adaptive-icon.png`
- `web.favicon`: `./assets/images/favicon.png`

**Trạng thái:** 
- ⚠️ **CẦN KIỂM TRA** - Đảm bảo các file này tồn tại

**Nếu thiếu, có thể:**
1. Tạo các file icon/splash mới
2. Hoặc tạm thời dùng placeholder images
3. Hoặc Expo sẽ tự generate (không khuyến nghị)

**Khuyến nghị:**
- ✅ Tạo icon: 1024x1024px PNG
- ✅ Tạo splash: 1284x2778px PNG (full screen)
- ✅ Tạo adaptive icon: 1024x1024px PNG (cho Android)
- ✅ Tạo favicon: 48x48px PNG (cho web)

---

### 2. **EAS Build Config** ℹ️

**Trạng thái:** Chưa có `eas.json`

**Khuyến nghị:** Tạo file `eas.json` để config build profiles:

```json
{
  "cli": {
    "version": ">= 5.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "apk"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

**Lưu ý:** Không bắt buộc, nhưng nên có để dễ quản lý build profiles.

---

## ✅ CODE QUALITY CHECKS

### 1. **No Hardcoded URLs** ✅
- ✅ Không có hardcoded localhost trong production code
- ✅ Tất cả API calls đều dùng `getApiBaseUrl()`

### 2. **Error Handling** ✅
- ✅ Các API calls có error handling
- ✅ Toast messages cho user feedback

### 3. **Environment Detection** ✅
- ✅ Code phân biệt development và production
- ✅ Sử dụng `__DEV__` cho debug logs (scan.tsx)

---

## 📦 BUILD REQUIREMENTS

### Đã Sẵn Sàng:
- [x] ✅ Backend đã deploy lên Railway
- [x] ✅ Railway URL đã được config trong app.json
- [x] ✅ Dependencies đầy đủ
- [x] ✅ TypeScript config OK
- [x] ✅ Package.json OK
- [x] ✅ Permissions đã config

### Cần Kiểm Tra:
- [ ] ⚠️ Assets files (icon, splash) có tồn tại không?
- [ ] ⚠️ EAS account đã setup chưa? (`eas login`)
- [ ] ⚠️ EAS build config (`eas.json`) - optional

---

## 🚀 SẴN SÀNG BUILD APK

### ✅ Kết Luận:

Frontend đã **SẴN SÀNG** để build APK, với các lưu ý:

1. ✅ **API URL** đã config đúng với Railway
2. ✅ **Code logic** đúng, sẽ dùng Railway URL trong production
3. ✅ **Dependencies** đầy đủ
4. ⚠️ **Cần kiểm tra assets** (icon, splash) trước khi build

### 📝 Bước Tiếp Theo:

1. **Kiểm tra assets** (icon.png, splash-icon.png, adaptive-icon.png, favicon.png)
   - Nếu thiếu → Tạo hoặc tạm thời dùng placeholder
   - Nếu có → OK, tiếp tục

2. **Setup EAS Build** (nếu chưa):
   ```bash
   npm install -g eas-cli
   eas login
   eas build:configure
   ```

3. **Build APK**:
   ```bash
   cd FrontEnd/app
   eas build --platform android --profile production
   ```

---

## 🔍 Quick Test Checklist

Trước khi build, test với Expo Go:

- [ ] ✅ App connect được với Railway backend
- [ ] ✅ Login/Register hoạt động
- [ ] ✅ Tạo recipe hoạt động
- [ ] ✅ Quét ảnh hoạt động
- [ ] ✅ Shopping list hoạt động
- [ ] ✅ Profile update hoạt động
- [ ] ✅ History load được recipes

---

**Frontend đã sẵn sàng! Chỉ cần kiểm tra assets và có thể build APK ngay!** 🎉

