/**
 * ========================================
 * HomeScreen - i18n Example Implementation
 * ========================================
 * 
 * This example demonstrates:
 * - Using useTranslation() hook
 * - Displaying translated text
 * - Using interpolation for names/variables
 * - Language switching buttons
 * - Integration with theme context
 */

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { setAppLanguage, getCurrentLanguage } from '../i18n';
import { auth } from '../config/firebase';

export default function HomeScreen({ navigation, onLogout }) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeNW();
  const user = auth.currentUser;
  const currentLang = getCurrentLanguage();

  // Determine greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'home.greetingMorning';
    if (hour < 18) return 'home.greetingAfternoon';
    return 'home.greetingEvening';
  };

  const handleLanguageChange = async (lang) => {
    try {
      await setAppLanguage(lang);
      // Trigger re-render by updating i18n
      i18n.changeLanguage(lang);
    } catch (e) {
      alert('Error changing language: ' + e.message);
    }
  };

  const features = [
    {
      id: 'detection',
      titleKey: 'features.cropDetection',
      descKey: 'features.diseaseDetectionDesc',
      icon: 'leaf',
      route: 'Disease',
      color: '#4CAF50',
    },
    {
      id: 'weather',
      titleKey: 'features.weather',
      descKey: 'features.weatherDesc',
      icon: 'cloudy',
      route: 'Weather',
      color: '#2196F3',
    },
    {
      id: 'crops',
      titleKey: 'features.cropSuggestions',
      descKey: 'features.suggestionsDesc',
      icon: 'nutrition',
      route: 'CropSuggest',
      color: '#FF9800',
    },
    {
      id: 'forum',
      titleKey: 'features.forum',
      descKey: 'features.forumDesc',
      icon: 'chatbubbles',
      route: 'ChatSelector',
      color: '#9C27B0',
    },
  ];

  return (
    <ScrollView style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      {/* Header with Profile */}
      <View style={[styles.header, theme === 'dark' ? styles.darkHeader : null]}>
        <View style={styles.greetingContainer}>
          <Text style={[styles.greeting, theme === 'dark' ? styles.darkText : null]}>
            {/* Example 1: Interpolation with user name */}
            {t(getGreeting(), { name: user?.displayName || 'Farmer' })}
          </Text>
          <Text style={[styles.subtext, theme === 'dark' ? styles.darkSubtext : null]}>
            {/* Example 2: Simple translated text */}
            {t('common.appName')}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.profileIcon}
          onPress={() => navigation.navigate('Profile')}
        >
          <Ionicons
            name="person-circle"
            size={40}
            color={theme === 'dark' ? '#FFF' : '#4CAF50'}
          />
        </TouchableOpacity>
      </View>

      {/* Language Selector */}
      <View style={[styles.languageSection, theme === 'dark' ? styles.darkCard : null]}>
        <Text style={[styles.sectionTitle, theme === 'dark' ? styles.darkText : null]}>
          {/* Example 3: Section title translation */}
          {t('language.selectLanguage')}
        </Text>
        <View style={styles.languageButtonsRow}>
          <TouchableOpacity
            style={[
              styles.langButton,
              currentLang === 'en' && styles.langButtonActive,
              theme === 'dark' && currentLang === 'en' ? styles.darkLangButtonActive : null,
            ]}
            onPress={() => handleLanguageChange('en')}
          >
            <Text
              style={[
                styles.langButtonText,
                currentLang === 'en' && styles.langButtonTextActive,
              ]}
            >
              {t('language.english')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.langButton,
              currentLang === 'hi' && styles.langButtonActive,
              theme === 'dark' && currentLang === 'hi' ? styles.darkLangButtonActive : null,
            ]}
            onPress={() => handleLanguageChange('hi')}
          >
            <Text
              style={[
                styles.langButtonText,
                currentLang === 'hi' && styles.langButtonTextActive,
              ]}
            >
              {t('language.hindi')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Features Section */}
      <View style={styles.featuresSection}>
        <Text style={[styles.sectionTitle, theme === 'dark' ? styles.darkText : null]}>
          {t('home.features')}
        </Text>

        <View style={styles.featuresGrid}>
          {features.map((feature) => (
            <TouchableOpacity
              key={feature.id}
              style={[styles.featureCard, theme === 'dark' ? styles.darkCard : null]}
              onPress={() => navigation.navigate(feature.route)}
            >
              <View style={[styles.iconContainer, { backgroundColor: feature.color }]}>
                <Ionicons name={feature.icon} size={32} color="#FFF" />
              </View>
              <Text style={[styles.featureTitle, theme === 'dark' ? styles.darkText : null]}>
                {t(feature.titleKey)}
              </Text>
              <Text style={[styles.featureDesc, theme === 'dark' ? styles.darkSubtext : null]}>
                {t(feature.descKey)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: '#E53935' }]}
          onPress={() => {
            if (onLogout) onLogout();
          }}
        >
          <Text style={styles.buttonText}>{t('common.logout')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    paddingBottom: 20,
  },
  darkBg: {
    backgroundColor: '#121212',
  },
  header: {
    backgroundColor: '#4CAF50',
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  darkHeader: {
    backgroundColor: '#1E1E1E',
  },
  greetingContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  subtext: {
    fontSize: 14,
    color: '#E8F5E9',
  },
  darkSubtext: {
    color: '#BBB',
  },
  profileIcon: {
    marginLeft: 10,
  },
  darkText: {
    color: '#FFF',
  },
  languageSection: {
    margin: 15,
    padding: 15,
    backgroundColor: '#FFF',
    borderRadius: 10,
  },
  darkCard: {
    backgroundColor: '#1E1E1E',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  languageButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  langButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  langButtonActive: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  darkLangButtonActive: {
    backgroundColor: '#0b8043',
    borderColor: '#0b8043',
  },
  langButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  langButtonTextActive: {
    color: '#FFF',
  },
  featuresSection: {
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureCard: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
    elevation: 2,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
    marginBottom: 6,
  },
  featureDesc: {
    fontSize: 12,
    textAlign: 'center',
    color: '#666',
  },
  buttonsContainer: {
    paddingHorizontal: 15,
    marginTop: 10,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
