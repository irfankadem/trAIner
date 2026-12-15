// Profil verileriyle ilgili ortak yardımcılar.
// Ekranlar arasında tekrar eden çeviri ve hesaplama kodu burada toplanır.

// Kayıtta İngilizce kod tutulur, arayüzde Türkçe karşılığı gösterilir
export const GOAL_LABELS = {
  maintain: 'Korumak',
  lose: 'Kilo Vermek',
  gain: 'Kilo Almak',
};

export const ACTIVITY_LABELS = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
};

export const GENDER_LABELS = {
  male: 'Erkek',
  female: 'Kadın',
};

// Aktivite seviyesine göre günlük enerji çarpanı
const ACTIVITY_FACTORS = {
  low: 1.375,
  medium: 1.55,
  high: 1.725,
};

// Hedefe göre günlük kaloriye eklenen/çıkarılan miktar (kcal)
const GOAL_ADJUSTMENTS = {
  lose: -500,
  gain: 300,
  maintain: 0,
};

// Kayıtlı profili kullanıma hazır hale getirir.
// Eski kayıtlarda sayılar metin olarak tutulmuş olabilir, cinsiyet hiç olmayabilir.
export function normalizeProfile(profile) {
  if (!profile) return null;
  return {
    ...profile,
    age: Number(profile.age),
    height: Number(profile.height),
    weight: Number(profile.weight),
    gender: profile.gender || 'male',
    goal: profile.goal || 'maintain',
    activity: profile.activity || 'medium',
  };
}

// Vücut kitle indeksi: kilo (kg) / boy (m)²
export function calcBMI(weight, height) {
  const kg = Number(weight);
  const meters = Number(height) / 100;
  if (!kg || !meters) return null;

  const value = Math.round((kg / (meters * meters)) * 10) / 10;

  let category;
  if (value < 18.5) category = 'Zayıf';
  else if (value < 25) category = 'Normal';
  else if (value < 30) category = 'Fazla kilolu';
  else category = 'Obez';

  return { value, category };
}

// Günlük kalori ihtiyacı (Mifflin-St Jeor formülü)
export function calcCalories(profile) {
  const { weight, height, age, gender, activity, goal } = normalizeProfile(profile);
  if (!weight || !height || !age) return null;

  // Bazal metabolizma hızı (BMR)
  const base = 10 * weight + 6.25 * height - 5 * age;
  const bmr = gender === 'female' ? base - 161 : base + 5;

  // Aktivite çarpanı ve hedef farkı uygulanır
  const factor = ACTIVITY_FACTORS[activity] || ACTIVITY_FACTORS.medium;
  const adjustment = GOAL_ADJUSTMENTS[goal] || 0;

  return Math.round(bmr * factor + adjustment);
}
