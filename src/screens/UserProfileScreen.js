import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Button,
  ScrollView,
  Alert,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRoute, useNavigation } from '@react-navigation/native';

export default function UserProfileScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { profile } = route.params || {};

  const [name, setName] = useState(profile?.name || '');
  const [age, setAge] = useState(profile?.age || '');
  const [height, setHeight] = useState(profile?.height || '');
  const [weight, setWeight] = useState(profile?.weight || '');
  const [goal, setGoal] = useState(profile?.goal || 'maintain');
  const [activity, setActivity] = useState(profile?.activity || 'medium');

  const handleSubmit = async () => {
    const updatedProfile = {
      name,
      age,
      height,
      weight,
      goal,
      activity,
    };

    try {
      await AsyncStorage.setItem('@user_profile', JSON.stringify(updatedProfile));
      Alert.alert('Başarılı ✅', 'Profil kaydedildi!');

      // 🔥 Reset navigasyon — eski stack’leri sıfırlar
      if (profile) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Profile' }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Home' }],
        });
      }
    } catch (error) {
      console.error('Kaydetme hatası:', error);
      Alert.alert('Hata ❌', 'Profil kaydedilemedi.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Ad Soyad</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} />

      <Text style={styles.label}>Yaş</Text>
      <TextInput style={styles.input} value={age} onChangeText={setAge} keyboardType="numeric" />

      <Text style={styles.label}>Boy (cm)</Text>
      <TextInput style={styles.input} value={height} onChangeText={setHeight} keyboardType="numeric" />

      <Text style={styles.label}>Kilo (kg)</Text>
      <TextInput style={styles.input} value={weight} onChangeText={setWeight} keyboardType="numeric" />

      <Text style={styles.label}>Hedef</Text>
      <Picker selectedValue={goal} onValueChange={setGoal} style={styles.picker}>
        <Picker.Item label="Korumak" value="maintain" />
        <Picker.Item label="Kilo Vermek" value="lose" />
        <Picker.Item label="Kilo Almak" value="gain" />
      </Picker>

      <Text style={styles.label}>Aktivite Seviyesi</Text>
      <Picker selectedValue={activity} onValueChange={setActivity} style={styles.picker}>
        <Picker.Item label="Düşük" value="low" />
        <Picker.Item label="Orta" value="medium" />
        <Picker.Item label="Yüksek" value="high" />
      </Picker>

      <View style={{ marginTop: 20 }}>
        <Button title="Kaydet ve Devam Et" onPress={handleSubmit} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  label: { fontSize: 16, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  picker: {
    borderWidth: 1,
    borderColor: '#ccc',
    marginTop: 4,
  },
});
