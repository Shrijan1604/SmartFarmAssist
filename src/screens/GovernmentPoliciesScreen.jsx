import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, Alert, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';
import policyTexts from './getPolicyInformation/policyTexts';

export default function GovernmentPoliciesScreen({ navigation }) {
  const { theme } = useThemeNW();
  const { i18n, t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  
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

  // Split the big policy text into individual policy blocks (cards)
  // Use a deterministic list of known headlines (English + Hindi) to avoid accidental splits
  const splitPolicies = (text) => {
    if (!text) return [];
    const lines = text.split('\n');
    const blocks = [];
    let current = [];

    // Headline patterns to split on. All headlines extracted from policyTexts.js
    // Pattern: Split after every service link (new card starts with headline)
    const HEADLINES = [
      // English headlines
      'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
      'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
      'Pradhan Mantri Krishi Sinchai Yojana (PMKSY)',
      'Rashtriya Krishi Vikas Yojana (RKVY-RAFTAAR)',
      'Draft Seeds Bill 2025',
      'Other Major Policies',
      'PM Surya Ghar: Muft Bijli Yojana',
      'Aspirational Districts Programme',
      'Pradhan Mantri Matsya Sampada Yojana (PMMSY)',
      'SVAMITVA Scheme',
      'Atal Bhujal Yojana (ABHY)',
      'National Digital Health Mission (NDHM)',
      'Sahakar Pragya Initiative',
      'Samarth Scheme',
      'Kapila Kalam Program',
      'Make in India',
      'Digital India Mission',
      // Hindi headlines
      'प्रधान मंत्री किसान सम्मान निधि (PM-KISAN)',
      'प्रधान मंत्री फसल बीमा योजना (PMFBY)',
      'प्रधान मंत्री कृषि सिंचाई योजना (PMKSY)',
      'राष्ट्रीय कृषि विकास योजना (RKVY-RAFTAAR)',
      'ड्राफ्ट सीड्स बिल 2025',
      'अन्य प्रमुख योजनाएं',
      'पीएम सूर्य घर: मुफ्त बिजली योजना',
      'आकांक्षी जिलों का कार्यक्रम',
      'प्रधानमंत्री मत्स्य सम्पदा योजना (PMMSY)',
      'स्वामित्व योजना',
      'अटल भूजल योजना (ABHY)',
      'राष्ट्रीय डिजिटल स्वास्थ्य मिशन (NDHM)',
      'सहकार प्रज्ञा पहल',
      'समर्थ योजना',
      'कपिला कलाम कार्यक्रम',
      'मेक इन इंडिया',
      'डिजिटल इंडिया मिशन',
      // Marathi headlines
      'प्रधान मंत्री किसान सन्मान निधी (PM-KISAN)',
      'प्रधान मंत्री पिक विमा योजना (PMFBY)',
      'प्रधान मंत्री कृषी सिंचन योजना (PMKSY)',
      'राष्ट्रीय कृषी विकास योजना (RKVY-RAFTAAR)',
      'ड्राफ्ट सिड्ज बिल २०२५',
      'इतर प्रमुख योजना',
      'पीएम सूर्य घर: मोफत वीज योजना',
      'ध्येयात्मक जिल्हा कार्यक्रम',
      'प्रधानमंत्री मत्स्य संपदा योजना (PMMSY)',
      'स्वामित्व योजना',
      'अटल भूजल योजना (ABHY)',
      'राष्ट्रीय डिजिटल आरोग्य मिशन (NDHM)',
      'सहकार प्रज्ञा उपक्रम',
      'समर्थ योजना',
      'कपिला कलाम कार्यक्रम',
      'मेक इन इंडिया',
      'डिजिटल इंडिया मिशन',
      // Gujarati headlines
      'પ્રધાનમંત્રી ખેડૂત સન્માન નિધિ (PM-KISAN)',
      'પ્રધાનમંત્રી ફસલ બીમા યોજના (PMFBY)',
      'પ્રધાનમંત્રી કૃષિ સિંચાઇ યોજના (PMKSY)',
      'રાષ્ટ્રિય કૃષિ વિકાસ યોજના (RKVY-RAFTAAR)',
      'ડ્રાફ્ટ સિડ્સ બિલ 2025',
      'અન્ય મુખ્ય યોજનાઓ',
      'નેશનલ ડિજિટલ હેલ્થ મિશન (NDHM)',
      'સહકાર પ્રજ્ઞા પહેલ',
      'સમર્થ યોજના',
      'કપિલા કલામ કાર્યક્રમ',
      'મેક ઇન ઇન્ડિયા',
      'ડિજિટલ ઇન્ડિયા મિશન'
    ];

    const isHeadline = (line) => {
      if (!line) return false;
      // normalize: trim and remove invisible characters that may appear in source
      const trimmed = line.trim();
      if (!trimmed) return false;
      const normalized = trimmed.replace(/[\uFEFF\u200B\u00A0]/g, '');

      for (const h of HEADLINES) {
        if (!h) continue;
        const hNorm = h.replace(/[\uFEFF\u200B\u00A0]/g, '');
        // for Latin headlines, compare case-insensitive startsWith; for others do direct startsWith
        if (/^[A-Za-z]/.test(hNorm)) {
          if (normalized.toLowerCase().startsWith(hNorm.toLowerCase())) return true;
        } else {
          if (normalized.startsWith(hNorm)) return true;
        }
      }
      return false;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (isHeadline(line) && current.length > 0) {
        blocks.push(current.join('\n').trim());
        current = [line];
      } else {
        current.push(line);
      }
    }
    if (current.length) blocks.push(current.join('\n').trim());
    return blocks.map(b => b).filter(Boolean);
  };

  const renderLanguageButtons = () => null;

  const [expandedMap, setExpandedMap] = useState({});

  const toggleExpand = (idx) => {
    setExpandedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const extractTitleBody = (text) => {
    if (!text) return { title: '', body: '' };
    const lines = text.split('\n');
    // find first non-empty line as title
    let title = '';
    let start = 0;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim()) {
        title = lines[i].trim();
        start = i + 1;
        break;
      }
    }
    const body = lines.slice(start).join('\n').trim();
    return { title, body };
  };

  // Filter policies based on search query
  const allPolicies = splitPolicies(policyTexts[langKey]);
  const filteredPolicies = searchQuery.trim() === '' 
    ? allPolicies 
    : allPolicies.filter(policy => 
        policy.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <View style={[styles.container, theme === 'dark' ? styles.darkContainer : null]}>
      {/* Search Bar */}
      <View style={[styles.searchContainer, theme === 'dark' ? styles.darkSearchContainer : null]}>
        <Ionicons name="search" size={20} color={theme === 'dark' ? '#AAA' : '#999'} style={{ marginRight: 8 }} />
        <TextInput
          style={[styles.searchInput, theme === 'dark' ? styles.darkSearchInput : null]}
          placeholder={t('search')}
          placeholderTextColor={theme === 'dark' ? '#777' : '#999'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.trim() !== '' && (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={{ marginLeft: 8 }}>
            <Ionicons name="close-circle" size={20} color={theme === 'dark' ? '#AAA' : '#999'} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={[styles.contentWrap, theme === 'dark' ? styles.darkBg : null]} contentContainerStyle={{ padding: 16 }}>
        <View style={styles.formattedContent}>
          {filteredPolicies.length === 0 ? (
            <Text style={[styles.noResultsText, theme === 'dark' ? styles.darkText : null]}>
              {t('noPoliciesFound') || 'No policies found'}
            </Text>
          ) : (
            filteredPolicies.map((policyText, idx) => {
              const { title, body } = extractTitleBody(policyText);
              const isExpanded = !!expandedMap[idx];
              return (
                <View
                  key={`policy-card-${idx}`}
                  style={[
                    styles.policyCard,
                    theme === 'dark' ? styles.darkCard : styles.lightCard,
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => toggleExpand(idx)}
                    activeOpacity={0.8}
                    style={[styles.cardHeader, theme === 'dark' ? styles.darkCardHeader : styles.lightCardHeader]}
                  >
                    <Text style={[styles.cardTitle, theme === 'dark' ? styles.darkText : null]} numberOfLines={2}>
                      {title}
                    </Text>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={24}
                      color={theme === 'dark' ? '#81C784' : '#0B5F20'}
                      style={{ marginLeft: 12, marginTop: 2, flexShrink: 0 }}
                    />
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={[styles.cardBody, theme === 'dark' && { borderTopColor: '#333' }]}>
                      {parseFormattedText(body || policyText)}
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  darkContainer: { backgroundColor: '#121212' },
  darkBg: { backgroundColor: '#121212' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E0E0E0' },
  darkSearchContainer: { backgroundColor: '#1E1E1E', borderBottomColor: '#333' },
  searchInput: { flex: 1, height: 40, fontSize: 14, color: '#333', backgroundColor: '#F5F5F5', borderRadius: 20, paddingHorizontal: 12, borderWidth: 1, borderColor: '#DDD' },
  darkSearchInput: { backgroundColor: '#2A2A2A', color: '#FFF', borderColor: '#444' },
  noResultsText: { textAlign: 'center', fontSize: 16, color: '#999', marginTop: 40 },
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
  policyCard: { padding: 14, borderRadius: 10, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  lightCard: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E0E0E0' },
  darkCard: { backgroundColor: '#1E1E1E', borderWidth: 1, borderColor: '#333' },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingBottom: 0, paddingTop: 2, gap: 12 },
  cardBody: { paddingTop: 12, marginTop: 8, borderTopWidth: 1, borderTopColor: '#E0E0E0' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0B5F20', flex: 1, lineHeight: 22 },
  lightCardHeader: {},
  darkCardHeader: { borderTopColor: '#333' },
  policyName: { fontSize: 20, fontWeight: '900', color: '#0B5F20', marginVertical: 14, marginTop: 20 },
  heading: { fontSize: 18, fontWeight: '900', color: '#1B5E20', marginVertical: 12, marginTop: 16 },
  subheading: { fontSize: 15, fontWeight: '800', color: '#2E7D32', marginVertical: 8, marginTop: 12 },
  bodyText: { fontSize: 14, color: '#333', lineHeight: 22, marginVertical: 4 },
  spacer: { height: 8 },
  link: { fontSize: 13, color: '#1976D2', lineHeight: 20, marginVertical: 4, textDecorationLine: 'underline', paddingVertical: 2 },
  changeBtn: { marginTop: 20, alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 14, backgroundColor: '#4CAF50', borderRadius: 8, marginBottom: 16 },
  changeBtnText: { color: '#FFF', fontWeight: '600' }
});
