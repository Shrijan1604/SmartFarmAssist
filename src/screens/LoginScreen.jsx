import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';
import { setAppLanguage } from '../i18n';

export default function LoginScreen({ navigation }) {
  const { theme } = useThemeNW();
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(i18n.language || 'en');

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(t('common.error'), t('auth.pleaseEnterAllFields'));
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      Alert.alert(t('auth.loginFailed'), error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      {/* Language Selection Dropdown */}
      <View style={[styles.languageContainer, theme === 'dark' ? styles.darkLangContainer : null]}>
        <Text style={[styles.languageLabel, theme === 'dark' ? styles.darkText : null]}>{t('language.selectLanguage')}</Text>
        <Picker
          selectedValue={selectedLanguage}
          style={[styles.picker, theme === 'dark' ? styles.darkPicker : null]}
          onValueChange={(lang) => {
            setSelectedLanguage(lang);
            setAppLanguage(lang);
          }}
        >
          <Picker.Item label="🇬🇧 English" value="en" />
          <Picker.Item label="🇮🇳 हिंदी" value="hi" />
          <Picker.Item label="🇮🇳 मराठी" value="mr" />
          <Picker.Item label="🇮🇳 ગુજરાતી" value="gu" />
        </Picker>
      </View>

      <Text style={[styles.title, theme === 'dark' ? styles.darkText : null]}>{t('common.appName')}</Text>
      <Text style={[styles.subtitle, theme === 'dark' ? styles.darkSubtitle : null]}>{t('auth.empoweringFarmers')}</Text>

      <TextInput
        style={[styles.input, theme === 'dark' ? styles.darkInput : null]}
        placeholder={t('common.email')}
        placeholderTextColor={theme === 'dark' ? '#999' : '#999'}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={[styles.input, theme === 'dark' ? styles.darkInput : null]}
        placeholder={t('common.password')}
        placeholderTextColor={theme === 'dark' ? '#999' : '#999'}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? t('auth.loggingIn') : t('auth.login')}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={styles.link}>{t('auth.dontHaveAccount')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#F5F5F5' },
  languageContainer: { marginBottom: 30, backgroundColor: '#FFF', borderRadius: 8, borderWidth: 1, borderColor: '#DDD' },
  darkLangContainer: { backgroundColor: '#2A2A2A', borderColor: '#444' },
  languageLabel: { fontSize: 14, color: '#333', paddingHorizontal: 12, paddingTop: 10, fontWeight: '600' },
  picker: { height: 50, color: '#000' },
  darkPicker: { color: '#FFF' },
  title: { fontSize: 32, fontWeight: 'bold', color: '#4CAF50', textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 40 },
  input: { backgroundColor: '#FFF', padding: 15, borderRadius: 8, marginBottom: 15, fontSize: 16 },
  button: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  link: { color: '#4CAF50', textAlign: 'center', marginTop: 20, fontSize: 16 },
  darkBg: { backgroundColor: '#121212' },
  darkText: { color: '#FFF' },
  darkSubtitle: { color: '#BBB' },
  darkInput: { backgroundColor: '#2A2A2A', color: '#FFF', borderColor: '#333' }
});
