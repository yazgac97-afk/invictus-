# INVICTUS — Psychological Training & Human Connection Laboratory

> **The goal is not to eliminate fear. The goal is to become free to act in its presence.**

INVICTUS; BDT, ACT, kademeli maruz kalma, davranışsal deneyler, öz şefkat ve davranışsal aktivasyon temelli, Türkçe/İngilizce, yerel-öncelikli (local-first) bir kişisel psikolojik antrenman uygulamasıdır. **Teşhis koymaz, tedavi vaat etmez ve profesyonel desteğin yerini tutmaz.** Acil durumda Türkiye'de **112**.

## Kurulum (Windows 11)
- **INVICTUS-0.1.0-Setup.exe** — kullanıcı başına kurulum (yönetici izni gerekmez), Başlat menüsü + masaüstü kısayolu, Ayarlar → Uygulamalar'dan kaldırılabilir. Kaldırma, kişisel verileri (`%APPDATA%\INVICTUS`) silmez.
- **INVICTUS-0.1.0-portable.exe** — kurulum yok, tek dosya. Setup ile aynı verileri kullanır.
- Kod imzalı değil: SmartScreen sorarsa **Ek bilgi → Yine de çalıştır**.

## Android (Galaxy Z Fold dahil)
Bu ortamda Android SDK/Gradle depolarına erişim olmadığı için APK burada derlenmedi (sahte APK üretilmedi). İki gerçek yol var:

- **Windows, tek tık:** Android Studio kuruluyken proje klasöründeki `APK-OLUSTUR.cmd` dosyasını çift tıkla. Java'yı (Android Studio JBR) ve SDK'yı kendisi bulur, `npm ci → build → cap sync → gradlew assembleRelease` çalıştırır ve imzalı `INVICTUS-<sürüm>.apk` dosyasını klasöre koyar. macOS/Linux: `./build-apk.sh`.
- **GitHub Actions:** Kodu bir GitHub reposuna push ettiğinde `.github/workflows/build.yml` imzalı APK'yı ve Windows paketlerini Releases'e yükler.

## Geliştirme
```bash
npm install
npm run dev           # tarayıcıda
npm test              # 31 birim testi (motorlar, kripto, AI istek formatları)
npm run typecheck
npm run dist:win      # Windows portable + win-unpacked + Setup (makensis; Linux'ta wine gerekmez)
```

## Belgeler
- [Mimari](docs/ARCHITECTURE.md) · [Veritabanı şeması](docs/DATABASE.md) · [AI yapılandırması](docs/AI-CONFIG.md)
- [Gizlilik ve güvenlik](docs/PRIVACY-SECURITY.md) · [Test raporu](docs/TESTING.md) · [Bilinen sınırlamalar](docs/KNOWN-LIMITATIONS.md) · [Geliştirme kontrol listesi](docs/CHECKLIST.md)

## Teknoloji
React 18 + TypeScript + Vite (tek kod tabanı) · Electron 45 (Windows) · Capacitor 8 (Android) · IndexedDB (yerel veri) · WebCrypto (AES-256-GCM + PBKDF2) · Lucide ikonlar · Inter / Geist / IBM Plex Sans / Manrope.

**Neden Flutter değil?** Spesifikasyon Flutter'ı "değerlendir" diyordu. Bu derleme ortamında Flutter SDK, pub.dev, Android SDK ve Maven depolarına erişim yok; Flutter kodu burada derlenemez ve test edilemezdi. Aynı tek-kod-tabanı hedefini (Windows + Android + web) karşılayan, Mnemonic Quant Lab ve Verbum'da zaten çalışan React/Electron/Capacitor hattı seçildi; böylece her ekran gerçek bir Chromium'da çalıştırılıp test edilebildi.
