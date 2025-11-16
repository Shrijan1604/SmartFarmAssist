import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../config/firebase';

export default function HomeScreen({ navigation }) {
  const { theme } = useThemeNW();
  const { t } = useTranslation();

  const features = [
    { titleKey: 'features.cropDetection', icon: 'leaf-outline', screen: 'DiseaseDetection', color: '#4CAF50' },
    { titleKey: 'features.weather', icon: 'cloud-outline', screen: 'Weather', color: '#2196F3' },
    { titleKey: 'features.cropSuggestions', icon: 'bulb-outline', screen: 'CropSuggest', color: '#FF9800' },
    { titleKey: 'features.forum', icon: 'chatbubbles-outline', screen: 'ChatSelector', color: '#9C27B0' },
    { titleKey: 'features.govPolicies', icon: 'document-text-outline', screen: 'GovernmentPolicies', color: '#3F51B5' }
  ];

  return (
    <ScrollView style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      <View style={[styles.header, theme === 'dark' ? styles.darkHeader : null]}>
        <Text style={[styles.greeting, theme === 'dark' ? styles.darkText : null]}>{t('screen.home.welcome', { name: auth.currentUser?.displayName || t('screen.home.farmer') })}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
          <Ionicons name="person-circle-outline" size={40} color={theme === 'dark' ? '#FFF' : '#4CAF50'} />
        </TouchableOpacity>
      </View>

      <View style={styles.featuresGrid}>
        {features.map((feature, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.featureCard, { borderColor: feature.color }, theme === 'dark' ? styles.darkCard : null]}
            onPress={() => navigation.navigate(feature.screen)}
          >
            <Ionicons name={feature.icon} size={50} color={feature.color} />
            <Text style={[styles.featureTitle, theme === 'dark' ? styles.darkText : null]}>{t(feature.titleKey)}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  darkBg: { backgroundColor: '#121212' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#FFF' },
  darkHeader: { backgroundColor: '#1E1E1E' },
  greeting: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  darkText: { color: '#FFF' },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', padding: 10 },
  featureCard: {
    width: '45%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    margin: 8,
    alignItems: 'center',
    borderWidth: 2,
    elevation: 3
  },
  darkCard: { backgroundColor: '#2A2A2A' },
  featureTitle: { marginTop: 10, fontSize: 14, fontWeight: '600', textAlign: 'center', color: '#333' }
});
