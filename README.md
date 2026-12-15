# trAIner

trAIner is a mobile app that gives personalised workout and nutrition advice based on the user's profile. It is built with React Native (Expo) and uses the Google Gemini API for its AI features. The app's interface is in Turkish.

## Features

- **Profile:** Stores name, age, gender, height, weight, goal (maintain / lose weight / gain weight) and activity level. The form warns about invalid values before saving.
- **Home:** Profile summary, body mass index (BMI) with its category, daily calorie needs and personal notes.
- **ChatBot:** A fitness and nutrition assistant powered by Gemini.
  - The profile is passed to the model as a system instruction (systemInstruction).
  - Chat history is kept, so the model remembers earlier messages.
  - Replies are rendered as Markdown (bold text, lists, headings).
  - Up to 3 chats are kept; a long press on a chat renames it.
  - An empty chat shows buttons with example questions.
- **First launch:** If no profile exists, Home shows a welcome message and a "Profil Oluştur" (Create profile) button.

BMI and calorie values are estimates, not medical advice. Daily calorie needs are calculated with the Mifflin-St Jeor equation.

## Tech stack

| Technology | Purpose |
| --- | --- |
| Expo SDK 53, React Native 0.79 | Mobile app framework |
| React Navigation (bottom-tabs, native-stack) | Tabs and screen navigation |
| AsyncStorage | Storing the profile, notes and chats on the device |
| @google/generative-ai | Gemini API client |
| react-native-markdown-display | Rendering bot replies as Markdown |
| react-native-dotenv | Reading the API key and model name from `.env` |
| @react-native-picker/picker | Gender, goal and activity selectors |

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and add your own Gemini API key:

   ```bash
   cp .env.example .env
   ```

   ```
   GEMINI_API_KEY=buraya_anahtar
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

   Replace `buraya_anahtar` ("your key here") with your key. You can get an API key from [Google AI Studio](https://aistudio.google.com/). The `.env` file is not committed to git.

3. Start the app (`-c` clears the cache; this is required whenever `.env` changes):

   ```bash
   npx expo start -c
   ```

   Then scan the QR code with Expo Go, or press `a` to open it in an Android emulator.

## Folder structure

```
trAIner/
├── App.js                       # App entry point, navigation container
├── index.js                     # Expo registration file
├── app.json                     # Expo settings
├── babel.config.js              # .env loading (react-native-dotenv) config
├── .env.example                 # Example environment variables
├── assets/                      # App icons and splash image
└── src/
    ├── navigation/
    │   ├── TabNavigator.js      # Bottom tabs: Home, ChatBot, Profile
    │   └── ProfileStack.js      # Profile view and edit screens
    ├── screens/
    │   ├── HomeScreen.js        # Profile summary, health card, notes
    │   ├── ChatBotScreen.js     # Gemini chat screen
    │   ├── ProfileViewScreen.js # Profile details
    │   └── UserProfileScreen.js # Create / edit profile form
    └── utils/
        └── profile.js           # Turkish labels, BMI and calorie calculations
```

## Data storage

All data is stored on the device with AsyncStorage:

| Key | Content |
| --- | --- |
| `@user_profile` | User profile |
| `@user_notes` | Notes on the Home screen |
| `@chat_threads` | Chats and their messages |
| `@current_thread_id` | ID of the currently open chat |
