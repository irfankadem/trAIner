# trAIner

trAIner, kullanıcının profiline göre kişisel antrenman ve beslenme önerileri veren bir mobil uygulamadır. React Native (Expo) ile yazılmıştır ve yapay zeka tarafında Google Gemini API'sini kullanır.

## Özellikler

- **Profil:** Ad, yaş, cinsiyet, boy, kilo, hedef (korumak / kilo vermek / kilo almak) ve aktivite seviyesi kaydedilir. Form, hatalı değerleri kaydetmeden önce uyarır.
- **Ana Sayfa:** Profil özeti, vücut kitle indeksi (BMI) ve kategorisi, günlük kalori ihtiyacı ve kişisel notlar.
- **ChatBot:** Gemini tabanlı fitness ve beslenme asistanı.
  - Profil bilgileri modele sistem talimatı (systemInstruction) olarak verilir.
  - Sohbet geçmişi korunur; model önceki mesajları hatırlar.
  - Yanıtlar Markdown olarak (kalın yazı, liste, başlık) gösterilir.
  - En fazla 3 sohbet tutulur; sohbetler uzun basılarak yeniden adlandırılır.
  - Boş sohbette örnek soru butonları bulunur.
- **İlk açılış:** Profil yoksa Ana Sayfa'da karşılama metni ve "Profil Oluştur" butonu görünür.

BMI ve kalori değerleri tahminidir, tıbbi tavsiye değildir. Kalori ihtiyacı Mifflin-St Jeor formülüyle hesaplanır.

## Kullanılan teknolojiler

| Teknoloji | Kullanım amacı |
| --- | --- |
| Expo SDK 53, React Native 0.79 | Mobil uygulama altyapısı |
| React Navigation (bottom-tabs, native-stack) | Sekmeler ve ekranlar arası geçiş |
| AsyncStorage | Profil, not ve sohbetlerin cihazda saklanması |
| @google/generative-ai | Gemini API istemcisi |
| react-native-markdown-display | Bot yanıtlarının Markdown gösterimi |
| react-native-dotenv | API anahtarı ve model adının `.env` dosyasından okunması |
| @react-native-picker/picker | Cinsiyet, hedef ve aktivite seçimi |

## Kurulum

1. Bağımlılıkları kur:

   ```bash
   npm install
   ```

2. `.env.example` dosyasını `.env` olarak kopyala ve kendi Gemini API anahtarını yaz:

   ```bash
   cp .env.example .env
   ```

   ```
   GEMINI_API_KEY=buraya_anahtar
   GEMINI_MODEL=gemini-3.8-flash
   ```

   API anahtarı [Google AI Studio](https://aistudio.google.com/) üzerinden alınabilir. `.env` dosyası git'e eklenmez.

3. Uygulamayı başlat (`-c` önbelleği temizler; `.env` değiştiğinde gereklidir):

   ```bash
   npx expo start -c
   ```

   Ardından Expo Go ile QR kodu okut veya Android emülatör için `a` tuşuna bas.

## Klasör yapısı

```
trAIner/
├── App.js                      # Uygulamanın girişi, navigasyon kapsayıcısı
├── index.js                    # Expo kayıt dosyası
├── app.json                    # Expo ayarları
├── babel.config.js             # .env okuma (react-native-dotenv) ayarı
├── .env.example                # Örnek ortam değişkenleri
├── assets/                     # Uygulama ikonları ve açılış görseli
└── src/
    ├── navigation/
    │   ├── TabNavigator.js     # Alt sekmeler: Ana Sayfa, ChatBot, Profil
    │   └── ProfileStack.js     # Profil görüntüleme ve düzenleme ekranları
    ├── screens/
    │   ├── HomeScreen.js       # Profil özeti, sağlık kartı, notlar
    │   ├── ChatBotScreen.js    # Gemini sohbet ekranı
    │   ├── ProfileViewScreen.js# Profil bilgileri
    │   └── UserProfileScreen.js# Profil oluşturma / düzenleme formu
    └── utils/
        └── profile.js          # Türkçe etiketler, BMI ve kalori hesaplama
```

## Veri saklama

Tüm veriler cihazda AsyncStorage ile tutulur:

| Anahtar | İçerik |
| --- | --- |
| `@user_profile` | Kullanıcı profili |
| `@user_notes` | Ana Sayfa notları |
| `@chat_threads` | Sohbetler ve mesajları |
| `@current_thread_id` | Açık olan sohbetin kimliği |
