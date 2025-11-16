import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  ScrollView,
  Switch,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { auth, db } from '../config/firebase';
import { ref, get, set, update } from 'firebase/database';
import { updateProfile } from 'firebase/auth';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';
import { setAppLanguage, getCurrentLanguage } from '../i18n';

const CROPS = ['apple','banana','blackgram','blueberry','cherry','chickpea','coconut','coffee','corn','cotton','grape','grapes','jute','kidneybeans','lentil','maize','mango','mothbeans','mungbean','muskmelon','orange','papaya','peach','pepper','pigeonpeas','pomegranate','potato','raspberry','rice','soyabean','squash','strawberry','tomato','watermelon'];

export default function ProfileScreen({ navigation, onLogout }) {
  const user = auth.currentUser;
  const uid = user?.uid;
  const { theme, setTheme } = useThemeNW();
  const { t, i18n } = useTranslation();

  const [name, setName] = useState(user?.displayName || '');
  const [email] = useState(user?.email || '');
  const [crops, setCrops] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState(getCurrentLanguage());
  const [, setTranslationRefresh] = useState(0);

  useEffect(() => {
    if (!uid) return;
    const load = async () => {
      try {
        const snap = await get(ref(db, `users/${uid}`));
        const val = snap.val() || {};
        if (val.name) setName(val.name);
        if (Array.isArray(val.crops)) setCrops(val.crops);
        if (val.theme && (val.theme === 'dark' || val.theme === 'light')) setTheme(val.theme);
      } catch (e) {
        // ignore
      }
    };
    load();
  }, [uid]);

  const saveProfile = async () => {
    if (!uid) return;
    try {
      // Update auth display name so new messages use correct sender
      if (auth.currentUser && auth.currentUser.displayName !== name) {
        try {
          await updateProfile(auth.currentUser, { displayName: name });
        } catch (e) {
          // ignore auth update errors
        }
      }

      await update(ref(db, `users/${uid}`), { name, crops, theme });

      // Also update existing forum messages authored by this user so sender name reflects change
      try {
        const forumSnap = await get(ref(db, `forum`));
        const forumVal = forumSnap.val();
        if (forumVal) {
          // iterate rooms
          for (const roomKey of Object.keys(forumVal)) {
            const room = forumVal[roomKey];
            if (room && room.messages) {
              for (const msgId of Object.keys(room.messages)) {
                const msg = room.messages[msgId];
                if (msg && msg.userId === uid) {
                  await update(ref(db, `forum/${roomKey}/messages/${msgId}`), { sender: name });
                }
              }
            }
          }
        }
      } catch (e) {
        // ignore message update errors
      }
      Alert.alert(t('common.saved'), t('common.profileUpdated'));
    } catch (e) {
      Alert.alert(t('common.error'), e.message);
    }
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      if (onLogout) onLogout();
    } catch (error) {
      Alert.alert(t('common.error'), error.message);
    }
  };

  const openAddModal = () => {
    setModalVisible(true);
  };

  const selectCrop = (crop) => {
    setModalVisible(false);
    setCrops((prev) => {
      const next = [...prev];
      if (next.includes(crop)) {
        Alert.alert(t('common.note', { ns: 'translation' }), t('crops.cropAlreadyAdded', { ns: 'translation' }));
        return prev;
      }
      next.push(crop);
      return next;
    });
  };

  const removeCrop = (index) => {
    Alert.alert(t('crops.removeCrop', { ns: 'translation' }), t('crops.removeCropConfirm', { ns: 'translation' }), [
      { text: t('common.cancel', { ns: 'translation' }), style: 'cancel' },
      { text: t('common.delete', { ns: 'translation' }), style: 'destructive', onPress: () => setCrops((p) => p.filter((_, i) => i !== index)) },
    ]);
  };

  const toggleTheme = async (val) => {
    const newTheme = val ? 'dark' : 'light';
    setTheme(newTheme);
    if (uid) {
      try {
        await update(ref(db, `users/${uid}`), { theme: newTheme });
      } catch (e) {}
    }
  };

  const changeLanguage = useCallback(async (lang) => {
    try {
      // Directly change language in i18n first
      await i18n.changeLanguage(lang);
      // Then persist to app storage
      await setAppLanguage(lang);
      setCurrentLanguage(lang);
      // Trigger re-render
      setTranslationRefresh(prev => prev + 1);
    } catch (err) {
      console.error('Error changing language:', err);
    }
  }, []);

  return (
    <View style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      <Text style={[styles.title, theme === 'dark' ? styles.darkText : null]}>{t('common.profile')}</Text>

      <ScrollView style={[styles.cardScroll, theme === 'dark' ? styles.darkCard : null]}>
        <View style={[styles.card, theme === 'dark' ? styles.darkCard : null]}>
        <Text style={[styles.label, theme === 'dark' ? styles.darkText : null]}>{t('common.name')}:</Text>
        <TextInput style={[styles.input, theme === 'dark' ? styles.darkInput : null]} value={name} onChangeText={setName} />

        <Text style={[styles.label, theme === 'dark' ? styles.darkText : null]}>{t('common.email')}:</Text>
        <Text style={[styles.value, theme === 'dark' ? styles.darkText : null]}>{email}</Text>

        <Text style={[styles.label, theme === 'dark' ? styles.darkText : null, { marginTop: 16 }]}>{t('crops.myCrops', { ns: 'translation' })}</Text>
        {crops.length === 0 && <Text style={styles.note}>{t('crops.noCropsAdded', { ns: 'translation' })}</Text>}
        {crops.map((c, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.cropRow, theme === 'dark' ? styles.darkCard : null]}
            onLongPress={() => removeCrop(idx)}
          >
            <Text style={[styles.cropText, theme === 'dark' ? styles.darkText : null]}>{t(`crops.${c}`, { ns: 'translation' })}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
          <Text style={styles.addButtonText}>{t('crops.addCrop', { ns: 'translation' })}</Text>
        </TouchableOpacity>

        <View style={styles.themeRow}>
          <Text style={[styles.label, theme === 'dark' ? styles.darkText : null]}>{t('theme.darkMode')}</Text>
          <Switch value={theme === 'dark'} onValueChange={toggleTheme} />
        </View>

        <Text style={[styles.label, theme === 'dark' ? styles.darkText : null, { marginTop: 16 }]}>{t('language.selectLanguage')}</Text>
        <View style={[styles.languageContainer, theme === 'dark' ? styles.darkLangContainer : null]}>
          <Picker
            selectedValue={currentLanguage}
            style={[styles.picker, theme === 'dark' ? styles.darkPicker : null]}
            onValueChange={(lang) => changeLanguage(lang)}
          >
            <Picker.Item label="🇬🇧 English" value="en" />
            <Picker.Item label="🇮🇳 हिंदी" value="hi" />
            <Picker.Item label="🇮🇳 मराठी" value="mr" />
            <Picker.Item label="🇮🇳 ગુજરાતી" value="gu" />
          </Picker>
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={saveProfile}>
          <Text style={styles.saveText}>{t('common.save')} {t('common.profile')}</Text>
        </TouchableOpacity>
        </View>
      </ScrollView>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>{t('common.logout')}</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, theme === 'dark' ? styles.darkCard : null]}>
            <Text style={[styles.modalTitle, theme === 'dark' ? styles.darkText : null]}>{t('crops.selectCrop', { ns: 'translation' })}</Text>
            <ScrollView>
              {CROPS.filter((crop) => !crops.includes(crop)).map((crop) => (
                <TouchableOpacity key={crop} onPress={() => selectCrop(crop)} style={styles.cropOption}>
                  <Text style={[styles.cropOptionText, theme === 'dark' ? styles.darkText : null]}>{t(`crops.${crop}`, { ns: 'translation' })}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.modalClose} onPress={() => setModalVisible(false)}>
              <Text style={styles.modalCloseText}>{t('common.cancel', { ns: 'translation' })}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#4CAF50', textAlign: 'center', marginBottom: 20 },
  cardScroll: { flex: 1, borderRadius: 10, marginBottom: 10 },
  card: { backgroundColor: '#FFF', padding: 16, borderRadius: 10, elevation: 2 },
  label: { fontWeight: 'bold', fontSize: 16, marginTop: 10 },
  value: { fontSize: 16, color: '#333', marginTop: 5 },
  input: { backgroundColor: '#FFF', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#DDD', marginTop: 8 },
  addButton: { marginTop: 12, backgroundColor: '#4CAF50', padding: 12, borderRadius: 8, alignItems: 'center' },
  addButtonText: { color: '#FFF', fontWeight: 'bold' },
  cropRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6, borderRadius: 6, marginTop: 8 },
  cropText: { fontSize: 16 },
  saveButton: { marginTop: 14, backgroundColor: '#2196F3', padding: 12, borderRadius: 8, alignItems: 'center' },
  saveText: { color: '#FFF', fontWeight: 'bold' },
  logoutButton: { marginTop: 18, backgroundColor: '#E53935', padding: 14, borderRadius: 8, alignItems: 'center' },
  logoutText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  note: { color: '#666', marginTop: 6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#FFF', borderRadius: 10, maxHeight: '80%', padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  cropOption: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  cropOptionText: { fontSize: 16 },
  modalClose: { marginTop: 12, alignItems: 'center' },
  modalCloseText: { color: '#2196F3' },
  themeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  languageContainer: { backgroundColor: '#FFF', borderRadius: 8, borderWidth: 1, borderColor: '#DDD', marginTop: 10 },
  darkLangContainer: { backgroundColor: '#2A2A2A', borderColor: '#444' },
  picker: { height: 50, color: '#000' },
  darkPicker: { color: '#FFF' },
  darkBg: { backgroundColor: '#121212' },
  darkCard: { backgroundColor: '#1E1E1E' },
  darkText: { color: '#FFF' },
  darkInput: { backgroundColor: '#2A2A2A', color: '#FFF', borderColor: '#333' }
});
