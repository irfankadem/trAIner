import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Button,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  GOAL_LABELS,
  ACTIVITY_LABELS,
  GENDER_LABELS,
  normalizeProfile,
} from '../utils/profile';

export default function ProfileViewScreen() {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const json = await AsyncStorage.getItem('@user_profile');
        if (json) {
          setProfile(normalizeProfile(JSON.parse(json)));
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error('Profil yüklenemedi:', error);
      } finally {
        setLoading(false);
      }
    };

    if (isFocused) {
      setLoading(true);
      loadProfile();
    }
  }, [isFocused]);

  // Profil yoksa bu ekranın yerine doğrudan profil formunu aç
  useEffect(() => {
    if (!loading && !profile) {
      navigation.replace('UserProfile');
    }
  }, [loading, profile, navigation]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Profil Bilgileri</Text>
        <Text style={styles.item}>👤 Ad Soyad: {profile.name}</Text>
        <Text style={styles.item}>📅 Yaş: {profile.age}</Text>
        <Text style={styles.item}>🚻 Cinsiyet: {GENDER_LABELS[profile.gender]}</Text>
        <Text style={styles.item}>📏 Boy: {profile.height} cm</Text>
        <Text style={styles.item}>⚖️ Kilo: {profile.weight} kg</Text>
        <Text style={styles.item}>🎯 Hedef: {GOAL_LABELS[profile.goal]}</Text>
        <Text style={styles.item}>💪 Aktivite: {ACTIVITY_LABELS[profile.activity]}</Text>

        <View style={{ marginTop: 30 }}>
          <Button
            title="Profili Düzenle"
            onPress={() => navigation.navigate('UserProfile', { profile })}
          />
        </View>
      </ScrollView>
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
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  item: {
    fontSize: 16,
    marginBottom: 10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
