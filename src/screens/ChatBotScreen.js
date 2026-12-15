import React, { useEffect, useState } from 'react';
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
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { GEMINI_API_KEY, GEMINI_MODEL } from '@env';
import { GOAL_LABELS, ACTIVITY_LABELS, normalizeProfile } from '../utils/profile';

// Model adı .env'den okunur; tanımlı değilse varsayılan model kullanılır
const MODEL_NAME = GEMINI_MODEL || 'gemini-3.8-flash';

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: MODEL_NAME });


const generateId = () => Date.now().toString() + Math.floor(Math.random() * 1000);

export default function ChatBotScreen() {
  const [threads, setThreads] = useState([]);
  const [currentThreadId, setCurrentThreadId] = useState(null);
  const [input, setInput] = useState('');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const threadsData = await AsyncStorage.getItem('@chat_threads');
      const threadId = await AsyncStorage.getItem('@current_thread_id');
      const profileData = await AsyncStorage.getItem('@user_profile');

      if (threadsData) setThreads(JSON.parse(threadsData));
      if (threadId) setCurrentThreadId(threadId);
      if (profileData) setProfile(normalizeProfile(JSON.parse(profileData)));
    };

    loadData();
  }, []);

  const currentMessages = threads.find(t => t.id === currentThreadId)?.messages || [];

  const buildPrompt = (userMessage) => {
    if (!profile) return userMessage;
    return `Ben ${profile.weight} kilo, ${profile.height} cm boyunda, hedefi "${GOAL_LABELS[profile.goal]}" olan ve "${ACTIVITY_LABELS[profile.activity]}" seviyede spor yapan biriyim. ${userMessage}`;
  };

  const handleSend = async () => {
    if (!input.trim() || !currentThreadId) return;

    const userMsg = { role: 'user', text: input.trim() };
    const prompt = buildPrompt(input.trim());

    setLoading(true);

    try {
      const result = await model.generateContent(prompt);
      const botResponse = result.response.text();

      const botMsg = { role: 'bot', text: botResponse };

      const updatedThreads = threads.map(t => {
        if (t.id === currentThreadId) {
          const updatedMessages = [...t.messages, userMsg, botMsg];
          return { ...t, messages: updatedMessages };
        }
        return t;
      });

      setThreads(updatedThreads);
      setInput('');
      await AsyncStorage.setItem('@chat_threads', JSON.stringify(updatedThreads));
    } catch (err) {
      Alert.alert('Hata', 'Gemini API yanıt veremedi.');
      console.error(err);
    }

    setLoading(false);
  };

  const handleNewThread = async () => {
    const id = generateId();
    const newThread = {
      id,
      title: 'Yeni Sohbet',
      messages: [],
    };

    let updated = Array.isArray(threads) ? [...threads] : [];
    if (updated.length >= 3) updated.shift();

    updated.push(newThread);
    setThreads(updated);
    setCurrentThreadId(id);
    await AsyncStorage.setItem('@chat_threads', JSON.stringify(updated));
    await AsyncStorage.setItem('@current_thread_id', id);
  };

  const renameThread = async (id) => {
    const newTitle = prompt("Yeni sohbet adı:");
    if (!newTitle) return;

    const updated = threads.map(t =>
      t.id === id ? { ...t, title: newTitle } : t
    );

    setThreads(updated);
    await AsyncStorage.setItem('@chat_threads', JSON.stringify(updated));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        {}
        <View style={styles.tabBar}>
          {threads.map(thread => (
            <TouchableOpacity
              key={thread.id}
              onLongPress={() => renameThread(thread.id)}
              onPress={async () => {
                setCurrentThreadId(thread.id);
                await AsyncStorage.setItem('@current_thread_id', thread.id);
              }}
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

        {}
        <FlatList
          data={currentMessages}
          keyExtractor={(_, i) => i.toString()}
          renderItem={({ item }) => (
            <View
              style={[
                styles.messageBubble,
                item.role === 'user' ? styles.userBubble : styles.botBubble,
              ]}
            >
              <Text>{item.text}</Text>
            </View>
          )}
          contentContainerStyle={{ padding: 16 }}
        />

        {}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Mesaj yaz..."
          />
          <Button title={loading ? "..." : "Gönder"} onPress={handleSend} disabled={loading} />
        </View>
      </KeyboardAvoidingView>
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
});
