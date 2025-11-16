import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';
import policyTexts from './getPolicyInformation/policyTexts';

export default function GovernmentPoliciesScreen({ navigation }) {
  const { theme } = useThemeNW();
  const { i18n } = useTranslation();
  
  // Get current language from i18n
  const currentLang = i18n.language.substring(0, 2).toLowerCase();
  const langKey = currentLang === 'en' ? 'en' : currentLang === 'hi' ? 'hi' : currentLang === 'mr' ? 'mr' : currentLang === 'gu' ? 'gu' : 'en';

  const handleLinkPress = async (url) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Cannot open this link');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open link: ' + error.message);
    }
  };

  const parseFormattedText = (text) => {
    const lines = text.split('\n');
    const elements = [];
    
    lines.forEach((line, index) => {
      if (!line.trim()) {
        elements.push(<View key={`space-${index}`} style={styles.spacer} />);
      } else if (line.match(/^https?:\/\//)) {
        // Clickable link
        elements.push(
          <TouchableOpacity
            key={index}
            onPress={() => handleLinkPress(line.trim())}
            activeOpacity={0.7}
          >
            <Text style={[styles.link, theme === 'dark' ? { color: '#64B5F6' } : null]}>
              {line}
            </Text>
          </TouchableOpacity>
        );
      } else if (line.match(/\([A-Z\-]+\)\s*$/)) {
        // Policy scheme name with acronym: "Word Word Word (ACRONYM)"
        elements.push(
          <Text key={index} style={[styles.policyName, theme === 'dark' ? { color: '#81C784' } : null]}>
            {line}
          </Text>
        );
      } else if (line.match(/^[A-Z][a-z\s]+\(/)) {
        // Heading pattern: "Word Word Word ("
        elements.push(
          <Text key={index} style={[styles.heading, theme === 'dark' ? { color: '#66BB6A' } : null]}>
            {line}
          </Text>
        );
      } else if (line.match(/^[A-Z][a-z]+:/)) {
        // Subheading pattern: "Word: " or "Word1 Word2: "
        elements.push(
          <Text key={index} style={[styles.subheading, theme === 'dark' ? { color: '#4CAF50' } : null]}>
            {line}
          </Text>
        );
      } else {
        elements.push(
          <Text key={index} style={[styles.bodyText, theme === 'dark' ? { color: '#E0E0E0' } : null]}>
            {line}
          </Text>
        );
      }
    });
    
    return elements;
  };

  const renderLanguageButtons = () => null;

  return (
    <View style={[styles.container, theme === 'dark' ? styles.darkContainer : null]}>
      <View style={[styles.header, theme === 'dark' ? styles.darkHeader : null]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={theme === 'dark' ? '#FFF' : '#333'} />
        </TouchableOpacity>
        <Text style={[styles.title, theme === 'dark' ? styles.darkText : null]}>Government Policies</Text>
      </View>

      <ScrollView style={[styles.contentWrap, theme === 'dark' ? styles.darkBg : null]} contentContainerStyle={{ padding: 16 }}>
        <View style={styles.formattedContent}>
          {parseFormattedText(policyTexts[langKey])}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  darkContainer: { backgroundColor: '#121212' },
  darkBg: { backgroundColor: '#121212' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#FFF', elevation: 2 },
  darkHeader: { backgroundColor: '#1E1E1E' },
  backBtn: { marginRight: 8 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  darkText: { color: '#FFF' },
  selectorWrap: { padding: 16, flex: 1 },
  selectTitle: { fontSize: 16, marginBottom: 12, color: '#333', fontWeight: '600' },
  langRow: { flexDirection: 'row', flexWrap: 'wrap' },
  langButton: { paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#FFF', borderRadius: 8, borderWidth: 1, borderColor: '#DDD', marginRight: 8, marginBottom: 8 },
  darkLangButton: { backgroundColor: '#2A2A2A', borderColor: '#444' },
  langText: { color: '#333', fontWeight: '600' },
  darkLangText: { color: '#FFF' },
  contentWrap: { flex: 1, backgroundColor: '#FFF' },
  formattedContent: { paddingVertical: 8 },
  policyName: { fontSize: 20, fontWeight: '900', color: '#0B5F20', marginVertical: 14, marginTop: 20 },
  heading: { fontSize: 18, fontWeight: '900', color: '#1B5E20', marginVertical: 12, marginTop: 16 },
  subheading: { fontSize: 15, fontWeight: '800', color: '#2E7D32', marginVertical: 8, marginTop: 12 },
  bodyText: { fontSize: 14, color: '#333', lineHeight: 22, marginVertical: 4 },
  spacer: { height: 8 },
  link: { fontSize: 13, color: '#1976D2', lineHeight: 20, marginVertical: 4, textDecorationLine: 'underline', paddingVertical: 2 },
  changeBtn: { marginTop: 20, alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 14, backgroundColor: '#4CAF50', borderRadius: 8, marginBottom: 16 },
  changeBtnText: { color: '#FFF', fontWeight: '600' }
});
