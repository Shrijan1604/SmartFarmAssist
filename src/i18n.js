import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { I18nManager } from 'react-native';
import en from './assets/lang/en.json';
import hi from './assets/lang/hi.json';
import mr from './assets/lang/mr.json';
import gu from './assets/lang/gu.json';

/**
 * ========================================
 * i18n Configuration for React Native
 * ========================================
 * 
 * Features:
 * - Device language detection via react-native-localize
 * - Persistent language selection via AsyncStorage
 * - Fallback to English if language not available
 * - RTL support toggle
 * - No suspense mode for React Native compatibility
 */

const STORAGE_KEY = 'APP_LANGUAGE';

// Device language detection
const getDeviceLanguage = () => {
  try {
    const locale = Localization.getLocales()[0]?.languageCode;
    if (locale === 'hi') return 'hi';
    if (locale === 'mr') return 'mr';
    if (locale === 'gu') return 'gu';
    return 'en'; // fallback
  } catch (e) {
    console.log('Error detecting device language:', e);
  }
  return 'en';
};

// Get saved language from AsyncStorage
const getSavedLanguage = async () => {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved && (saved === 'en' || saved === 'hi' || saved === 'mr' || saved === 'gu')) {
      return saved;
    }
  } catch (e) {
    console.log('Error reading saved language:', e);
  }
  return null;
};

// Initialize i18next
export const initializeI18n = async () => {
  // Determine language: saved > device > default
  const saved = await getSavedLanguage();
  const device = getDeviceLanguage();
  const initialLanguage = saved || device || 'en';

  i18next.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      mr: { translation: mr },
      gu: { translation: gu },
    },
    lng: initialLanguage,
    fallbackLng: 'en',
    ns: ['translation'],
    defaultNS: 'translation',
    interpolation: {
      escapeValue: false, // React Native doesn't require HTML escaping
    },
    react: {
      useSuspense: false, // Disable suspense for React Native
    },
  });

  // Set RTL only for true RTL languages
  const RTL_LANGS = ['ar', 'he', 'fa', 'ur'];
  const isRTL = RTL_LANGS.includes(initialLanguage);
  I18nManager.forceRTL(isRTL);

  return initialLanguage;
};

/**
 * Set app language and persist to AsyncStorage
 * @param {string} lang - Language code ('en' or 'hi')
 */
export const setAppLanguage = async (lang) => {
  if (!['en', 'hi', 'mr', 'gu'].includes(lang)) {
    console.warn(`Language '${lang}' not supported. Using 'en' instead.`);
    lang = 'en';
  }

  try {
    // Update i18next
    await i18next.changeLanguage(lang);

    // Set RTL only for true RTL languages
    const RTL_LANGS = ['ar', 'he', 'fa', 'ur'];
    const isRTL = RTL_LANGS.includes(lang);
    I18nManager.forceRTL(isRTL);

    // Save to AsyncStorage
    await AsyncStorage.setItem(STORAGE_KEY, lang);

    console.log(`✅ Language changed to: ${lang}`);
    return lang;
  } catch (e) {
    console.error('Error setting language:', e);
    throw e;
  }
};

/**
 * Get current language
 * @returns {string} Current language code
 */
export const getCurrentLanguage = () => {
  return i18next.language || 'en';
};

export default i18next;
