# Günlük Takip

Kişisel beslenme, takviye ve antrenman takibi için Android uygulaması. Sunucu ve üyelik yoktur, kayıtlar telefondaki SQLite veritabanında durur.

Durum: 1. aşama (Bugün ekranı, yemek girişi, su, hedefler).

## Geliştirme

```bash
npm install
npm test        # kalori hesabı ve veritabanı testleri
npm run tip     # TypeScript denetimi
```

## APK derleme

Java 17 ve 21, Android SDK (platform 37, build-tools 37.0.0, NDK 27.1.12297006) gerekir.

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Çıkan APK, hep aynı kişisel anahtarla `apksigner` ile imzalanır. Anahtar değişirse güncelleme eski sürümün üzerine kurulamaz. Anahtar ve `kisisel.local.json` (profil varsayılanları) depoya konmaz.

## Besin değerleri

`src/veri/yiyecekler.json`, `scripts/usda_uret.py` ile USDA FoodData Central SR Legacy arşivinden üretilir (CC0 1.0). Her yiyecekte kayıt numarası bulunur. Karşılığı olmayan ürünlerin değeri boştur ve ambalajdan girilir.

U.S. Department of Agriculture, Agricultural Research Service. FoodData Central. fdc.nal.usda.gov.
