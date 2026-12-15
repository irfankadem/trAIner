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

// Metni sayıya çevirir; Türkçe klavyedeki virgülü de ondalık ayırıcı kabul eder
const toNumber = (text) => Number(String(text).trim().replace(',', '.'));

// Değer geçerli bir sayı mı ve verilen aralıkta mı?
const inRange = (text, min, max) => {
  if (String(text).trim() === '') return false;
  const value = toNumber(text);
  return !Number.isNaN(value) && value >= min && value <= max;
};

export default function UserProfileScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { profile } = route.params || {};

  // TextInput metin beklediği için sayılar String() ile metne çevrilir
  const [name, setName] = useState(profile?.name || '');
  const [age, setAge] = useState(profile?.age ? String(profile.age) : '');
  const [height, setHeight] = useState(profile?.height ? String(profile.height) : '');
  const [weight, setWeight] = useState(profile?.weight ? String(profile.weight) : '');
  const [gender, setGender] = useState(profile?.gender || 'male');
  const [goal, setGoal] = useState(profile?.goal || 'maintain');
  const [activity, setActivity] = useState(profile?.activity || 'medium');

  const handleSubmit = async () => {
    // Alanları kontrol et; hata varsa kullanıcıya göster ve kaydetme
    const error = validate();
    if (error) {
      Alert.alert('Eksik veya hatalı bilgi', error);
      return;
    }

    // Sayılar metin değil number olarak kaydedilir
    const updatedProfile = {
      name: name.trim(),
      age: toNumber(age),
      height: toNumber(height),
      weight: toNumber(weight),
      gender,
      goal,
      activity,
    };

    try {
      await AsyncStorage.setItem('@user_profile', JSON.stringify(updatedProfile));
      Alert.alert('Başarılı ✅', 'Profil kaydedildi!');

      // Profil sekmesini başa (Profilim ekranına) döndür:
      // düzenlemede bir geri gidilir, ilk oluşturmada form, profil ekranıyla değiştirilir
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.replace('ProfileMain');
      }

      // Sekmeler üst navigatörde olduğu için Ana Sayfa'ya oradan gidilir
      navigation.getParent()?.navigate('Home');
    } catch (error) {
      console.error('Kaydetme hatası:', error);
      Alert.alert('Hata ❌', 'Profil kaydedilemedi.');
    }
  };

  // İlk hatanın mesajını döndürür, her şey doğruysa null döner
  const validate = () => {
    if (!name.trim()) return 'Ad Soyad boş bırakılamaz.';
    if (!inRange(age, 10, 100)) return 'Yaş 10 ile 100 arasında bir sayı olmalı.';
    if (!inRange(height, 100, 250)) return 'Boy 100 ile 250 cm arasında bir sayı olmalı.';
    if (!inRange(weight, 30, 300)) return 'Kilo 30 ile 300 kg arasında bir sayı olmalı.';
    return null;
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

      <Text style={styles.label}>Cinsiyet</Text>
      <Picker selectedValue={gender} onValueChange={setGender} style={styles.picker}>
        <Picker.Item label="Erkek" value="male" />
        <Picker.Item label="Kadın" value="female" />
      </Picker>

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
