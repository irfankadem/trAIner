import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
  Button,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import {
  GOAL_LABELS,
  ACTIVITY_LABELS,
  normalizeProfile,
  calcBMI,
  calcCalories,
} from '../utils/profile';

export default function HomeScreen() {
  const isFocused = useIsFocused();
  const navigation = useNavigation();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const profileData = await AsyncStorage.getItem('@user_profile');
        if (profileData) {
          setProfile(normalizeProfile(JSON.parse(profileData)));
        }

        const savedNotes = await AsyncStorage.getItem('@user_notes');
        if (savedNotes) {
          setNotes(JSON.parse(savedNotes));
        }
      } catch (err) {
        console.error('Veriler yüklenemedi:', err);
      } finally {
        setLoading(false);
      }
    };

    if (isFocused) {
      loadData();
    }
  }, [isFocused]);

  const saveNote = async () => {
    if (noteInput.trim() === '') return;

    const updatedNotes = [...notes, noteInput.trim()];
    try {
      await AsyncStorage.setItem('@user_notes', JSON.stringify(updatedNotes));
      setNotes(updatedNotes);
      setNoteInput('');
      Alert.alert('Kaydedildi ✅', 'Notun listeye eklendi.');
    } catch (e) {
      console.error('Not kaydedilemedi:', e);
      Alert.alert('Hata ❌', 'Not kaydedilemedi.');
    }
  };

  const deleteNote = async (index) => {
    const updatedNotes = [...notes];
    updatedNotes.splice(index, 1);
    try {
      await AsyncStorage.setItem('@user_notes', JSON.stringify(updatedNotes));
      setNotes(updatedNotes);
    } catch (e) {
      console.error('Not silinemedi:', e);
      Alert.alert('Hata ❌', 'Not silinemedi.');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // Profil yoksa karşılama ekranı göster ve profil oluşturmaya yönlendir
  if (!profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.greeting}>👋 trAIner'a hoş geldin!</Text>
        <Text style={styles.welcomeText}>
          Sana özel antrenman ve beslenme önerileri için önce profilini oluştur.
        </Text>
        <Button title="Profil Oluştur" onPress={() => navigation.navigate('Profile')} />
      </View>
    );
  }

  // Sağlık özeti için hesaplanan değerler (eksik veri varsa null olur)
  const bmi = calcBMI(profile.weight, profile.height);
  const calories = calcCalories(profile);

  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.container}>
        <Text style={styles.greeting}>👋 Merhaba, {profile.name}!</Text>

        <Text style={styles.motivation}>
          Bugün de hedefin için bir adım at. Sen yaparsın! 💪
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>📏 Boy: {profile.height} cm</Text>
          <Text style={styles.label}>⚖️ Kilo: {profile.weight} kg</Text>
          <Text style={styles.label}>🎯 Hedef: {GOAL_LABELS[profile.goal]}</Text>
          <Text style={styles.label}>💪 Aktivite: {ACTIVITY_LABELS[profile.activity]}</Text>
        </View>

        <View style={styles.healthCard}>
          <Text style={styles.label}>
            📊 Vücut Kitle İndeksi: {bmi ? `${bmi.value} (${bmi.category})` : '-'}
          </Text>
          <Text style={styles.label}>
            🔥 Günlük kalori ihtiyacı: {calories ? `${calories} kcal` : '-'}
          </Text>
        </View>
        <Text style={styles.disclaimer}>Tahmini değerlerdir, tıbbi tavsiye değildir.</Text>

        <View style={styles.noteCard}>
          <Text style={styles.noteTitle}>📝 Notlarım</Text>

          <TextInput
            style={styles.textInput}
            placeholder="Bugün kendin için ne yaptın?"
            value={noteInput}
            onChangeText={setNoteInput}
            multiline
          />
          <Button title="Notu Kaydet" onPress={saveNote} />

          <FlatList
            data={notes}
            keyExtractor={(_, index) => index.toString()}
            renderItem={({ item, index }) => (
              <View style={styles.noteItem}>
                <Text style={styles.noteText}>{item}</Text>
                <TouchableOpacity onPress={() => deleteNote(index)}>
                  <Text style={styles.delete}>❌</Text>
                </TouchableOpacity>
              </View>
            )}
            style={{ marginTop: 20 }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    padding: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  motivation: {
    fontSize: 16,
    marginBottom: 20,
    color: '#333',
  },
  card: {
    backgroundColor: '#f2f2f2',
    padding: 16,
    borderRadius: 10,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
  },
  healthCard: {
    backgroundColor: '#e9f7ef',
    padding: 16,
    borderRadius: 10,
    marginTop: 12,
  },
  disclaimer: {
    fontSize: 12,
    color: 'gray',
    marginTop: 6,
  },
  noteCard: {
    backgroundColor: '#e8f0fe',
    padding: 16,
    borderRadius: 10,
    marginTop: 20,
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  textInput: {
    height: 80,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#fff',
    textAlignVertical: 'top',
  },
  noteItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 6,
    marginBottom: 8,
    borderColor: '#ccc',
    borderWidth: 1,
  },
  noteText: {
    flex: 1,
    fontSize: 15,
  },
  delete: {
    color: 'red',
    fontSize: 16,
    marginLeft: 10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  welcomeText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
});
