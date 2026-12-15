import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import Markdown from 'react-native-markdown-display';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { GEMINI_API_KEY, GEMINI_MODEL } from '@env';
import {
  GOAL_LABELS,
  ACTIVITY_LABELS,
  GENDER_LABELS,
  normalizeProfile,
  calcBMI,
  calcCalories,
} from '../utils/profile';

// Model adı .env'den okunur; tanımlı değilse varsayılan model kullanılır
const MODEL_NAME = GEMINI_MODEL || 'gemini-3.8-flash';

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const DEFAULT_TITLE = 'Yeni Sohbet';

// Boş sohbette gösterilen örnek sorular
const SUGGESTIONS = [
  'Bana haftalık antrenman programı hazırla',
  'Günlük örnek beslenme planı öner',
  'Evde ekipmansız hangi egzersizleri yapabilirim?',
];

const generateId = () => Date.now().toString() + Math.floor(Math.random() * 1000);

// Modele verilen sabit talimat: rolü, kullanıcının profili ve yanıt kuralları
const buildSystemInstruction = (profile) => {
  let text =
    'Sen Türkçe yanıt veren bir fitness ve beslenme asistanısın. ' +
    'Yanıtlarını kısa ve maddeli ver. Tıbbi teşhis koyma; ' +
    'sağlık sorunlarında kullanıcıyı bir doktora yönlendir.';

  if (profile) {
    const bmi = calcBMI(profile.weight, profile.height);
    const calories = calcCalories(profile);
    text +=
      '\n\nKullanıcının bilgileri:' +
      `\n- Ad: ${profile.name}` +
      `\n- Yaş: ${profile.age}` +
      `\n- Cinsiyet: ${GENDER_LABELS[profile.gender]}` +
      `\n- Boy: ${profile.height} cm` +
      `\n- Kilo: ${profile.weight} kg` +
      `\n- Vücut kitle indeksi: ${bmi ? `${bmi.value} (${bmi.category})` : 'bilinmiyor'}` +
      `\n- Günlük kalori ihtiyacı: ${calories ? `${calories} kcal` : 'bilinmiyor'}` +
      `\n- Hedef: ${GOAL_LABELS[profile.goal]}` +
      `\n- Aktivite seviyesi: ${ACTIVITY_LABELS[profile.activity]}`;
  }

  return text;
};

export default function ChatBotScreen() {
  const isFocused = useIsFocused();
  const listRef = useRef(null);

  const [threads, setThreads] = useState([]);
  const [currentThreadId, setCurrentThreadId] = useState(null);
  const [input, setInput] = useState('');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Yeniden adlandırma penceresinin durumu
  const [renameId, setRenameId] = useState(null);
  const [renameText, setRenameText] = useState('');

  // Sohbetleri ilk açılışta yükle; hiç sohbet yoksa otomatik bir tane oluştur
  useEffect(() => {
    const loadThreads = async () => {
      const threadsData = await AsyncStorage.getItem('@chat_threads');
      const savedId = await AsyncStorage.getItem('@current_thread_id');
      let saved = threadsData ? JSON.parse(threadsData) : [];

      if (saved.length === 0) {
        saved = [{ id: generateId(), title: DEFAULT_TITLE, messages: [] }];
      }

      // Kayıtlı aktif sohbet artık yoksa son sohbeti seç
      const exists = saved.some(t => t.id === savedId);
      setThreads(saved);
      setCurrentThreadId(exists ? savedId : saved[saved.length - 1].id);
      setLoaded(true);
    };

    loadThreads();
  }, []);

  // Profil her ekran açılışında yeniden okunur (profil düzenlenmiş olabilir)
  useEffect(() => {
    const loadProfile = async () => {
      const profileData = await AsyncStorage.getItem('@user_profile');
      setProfile(profileData ? normalizeProfile(JSON.parse(profileData)) : null);
    };

    if (isFocused) loadProfile();
  }, [isFocused]);

  // Sohbetler veya aktif sohbet değiştikçe otomatik kaydet
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem('@chat_threads', JSON.stringify(threads));
    if (currentThreadId) AsyncStorage.setItem('@current_thread_id', currentThreadId);
  }, [threads, currentThreadId, loaded]);

  const currentMessages = threads.find(t => t.id === currentThreadId)?.messages || [];

  // Aktif sohbete bir mesaj ekler
  const addMessage = (threadId, message) => {
    setThreads(prev =>
      prev.map(t => {
        if (t.id !== threadId) return t;

        // İlk kullanıcı mesajı, adlandırılmamış sohbetin başlığı olur
        const isFirstMessage = t.messages.length === 0 && message.role === 'user';
        const title = isFirstMessage && !t.renamed ? message.text.slice(0, 20) : t.title;

        return { ...t, title, messages: [...t.messages, message] };
      })
    );
  };

  const sendMessage = async (text) => {
    const messageText = text.trim();
    if (!messageText || !currentThreadId || loading) return;

    const threadId = currentThreadId;

    // Önceki mesajlar Gemini'nin beklediği formata çevrilir (bot → model)
    const history = currentMessages.map(m => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

    // Kullanıcı mesajı yanıt beklenmeden ekranda görünsün
    addMessage(threadId, { role: 'user', text: messageText });
    setInput('');
    setLoading(true);

    try {
      const model = genAI.getGenerativeModel({
        model: MODEL_NAME,
        systemInstruction: buildSystemInstruction(profile),
      });
      const chat = model.startChat({ history });
      const result = await chat.sendMessage(messageText);

      addMessage(threadId, { role: 'bot', text: result.response.text() });
    } catch (err) {
      // Kullanıcı mesajı ekranda kalır, sadece hata bildirilir
      console.error(err);
      Alert.alert('Hata', 'Yanıt alınamadı. İnternet bağlantını kontrol edip tekrar dene.');
    } finally {
      setLoading(false);
    }
  };

  const handleNewThread = () => {
    const id = generateId();
    const newThread = { id, title: DEFAULT_TITLE, messages: [] };

    // En fazla 3 sohbet tutulur; fazlası olursa en eskisi silinir
    setThreads(prev => [...prev, newThread].slice(-3));
    setCurrentThreadId(id);
  };

  const openRename = (thread) => {
    setRenameId(thread.id);
    setRenameText(thread.title);
  };

  const saveRename = () => {
    const newTitle = renameText.trim();
    if (newTitle) {
      // renamed: kullanıcının verdiği ad, ilk mesajla değiştirilmesin
      setThreads(prev =>
        prev.map(t => (t.id === renameId ? { ...t, title: newTitle, renamed: true } : t))
      );
    }
    setRenameId(null);
  };

  // Bot mesajları Markdown olarak, kullanıcı mesajları düz metin olarak gösterilir
  const renderMessage = ({ item }) => (
    <View
      style={[
        styles.messageBubble,
        item.role === 'user' ? styles.userBubble : styles.botBubble,
      ]}
    >
      {item.role === 'user' ? (
        <Text style={styles.userText}>{item.text}</Text>
      ) : (
        <Markdown>{item.text}</Markdown>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        {/* Sohbet sekmeleri: dokun = seç, uzun bas = yeniden adlandır */}
        <View style={styles.tabBar}>
          {threads.map(thread => (
            <TouchableOpacity
              key={thread.id}
              onLongPress={() => openRename(thread)}
              onPress={() => setCurrentThreadId(thread.id)}
              style={[
                styles.tab,
                currentThreadId === thread.id && styles.activeTab,
              ]}
            >
              <Text style={{ color: '#000' }}>{thread.title}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.newTab} onPress={handleNewThread}>
            <Text style={{ fontSize: 18 }}>➕</Text>
          </TouchableOpacity>
        </View>

        {/* Mesaj listesi: yeni mesaj gelince en alta kayar */}
        <FlatList
          ref={listRef}
          data={currentMessages}
          keyExtractor={(_, i) => i.toString()}
          renderItem={renderMessage}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <View style={styles.suggestions}>
              <Text style={styles.suggestionTitle}>Ne sormak istersin?</Text>
              {SUGGESTIONS.map(suggestion => (
                <TouchableOpacity
                  key={suggestion}
                  style={styles.suggestionButton}
                  onPress={() => sendMessage(suggestion)}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </View>
          }
          ListFooterComponent={
            loading ? (
              <View style={[styles.messageBubble, styles.botBubble]}>
                <Text style={styles.typingText}>Yazıyor...</Text>
              </View>
            ) : null
          }
        />

        {/* Mesaj yazma alanı */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Mesaj yaz..."
          />
          <Button title="Gönder" onPress={() => sendMessage(input)} disabled={loading} />
        </View>
      </KeyboardAvoidingView>

      {/* Sohbeti yeniden adlandırma penceresi */}
      <Modal
        visible={renameId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameId(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Sohbeti yeniden adlandır</Text>
            <TextInput
              style={styles.modalInput}
              value={renameText}
              onChangeText={setRenameText}
              placeholder="Yeni sohbet adı"
              autoFocus
            />
            <View style={styles.modalButtons}>
              <Button title="İptal" onPress={() => setRenameId(null)} />
              <Button title="Kaydet" onPress={saveRename} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  tabBar: {
    flexDirection: 'row',
    padding: 10,
    gap: 8,
    flexWrap: 'wrap',
  },
  tab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#eee',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#b0e0e6',
  },
  newTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#ccc',
    borderRadius: 8,
  },
  messageBubble: {
    padding: 10,
    borderRadius: 10,
    marginVertical: 4,
    maxWidth: '80%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#e5e5ea',
  },
  userText: {
    color: '#fff',
  },
  typingText: {
    fontStyle: 'italic',
    color: '#555',
  },
  suggestions: {
    flex: 1,
    justifyContent: 'center',
    gap: 10,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 6,
  },
  suggestionButton: {
    backgroundColor: '#e8f0fe',
    padding: 12,
    borderRadius: 10,
  },
  suggestionText: {
    color: '#007AFF',
    textAlign: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalInput: {
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
