import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { recommendCrops } from '../utils/cropRecommendations';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';

export default function CropSuggestScreen() {
  const { theme } = useThemeNW();
  const { t } = useTranslation();
  const [region, setRegion] = useState('');
  const [recommendations, setRecommendations] = useState([]);

  const handleRecommend = () => {
    if (!region.trim()) return;
    const crops = recommendCrops(region);
    setRecommendations(crops);
  };

  return (
    <View style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      <Text style={[styles.title, theme === 'dark' ? styles.darkText : null]}>{t('screen.cropRecommend.title')}</Text>
      <TextInput
        style={[styles.input, theme === 'dark' ? styles.darkInput : null]}
        placeholder={t('screen.cropRecommend.regionPlaceholder')}
        placeholderTextColor={theme === 'dark' ? '#999' : '#999'}
        value={region}
        onChangeText={setRegion}
      />
      <TouchableOpacity style={styles.button} onPress={handleRecommend}>
        <Text style={styles.buttonText}>{t('screen.cropRecommend.getRecommendations')}</Text>
      </TouchableOpacity>

      <FlatList
        data={recommendations}
        keyExtractor={(item, idx) => String(idx)}
        renderItem={({ item }) => (
          <View style={[styles.card, theme === 'dark' ? styles.darkCard : null]}>
            <Text style={[styles.cropName, theme === 'dark' ? styles.darkText : null]}>{t(`crops.${item}`)}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#4CAF50', textAlign: 'center', marginBottom: 20 },
  input: { backgroundColor: '#FFF', borderRadius: 8, padding: 15, fontSize: 16, marginBottom: 10 },
  button: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  card: { backgroundColor: '#FFF', padding: 15, borderRadius: 8, marginBottom: 10 },
  cropName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  desc: { marginTop: 5, color: '#555' },
  darkBg: { backgroundColor: '#121212' },
  darkCard: { backgroundColor: '#1E1E1E' },
  darkText: { color: '#FFF' },
  darkInput: { backgroundColor: '#2A2A2A', color: '#FFF', borderColor: '#333' }
});
