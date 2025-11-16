import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';

export default function ChatSelectorScreen({ navigation }) {
  const { theme } = useThemeNW();
  const { t } = useTranslation();

  const rooms = [
    { id: 'hindi', nameKey: 'forum.hindiChat' },
    { id: 'english', nameKey: 'forum.englishChat' },
    { id: 'marathi', nameKey: 'forum.marathiChat' },
    { id: 'gujarati', nameKey: 'forum.gujaratiChat' }
  ];

  return (
    <View style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      <Text style={[styles.title, theme === 'dark' ? styles.darkText : null]}>{t('forum.selectChatRoom')}</Text>
      {rooms.map(room => (
        <TouchableOpacity
          key={room.id}
          style={styles.roomButton}
          onPress={() => navigation.navigate('Forum', { roomId: room.id })}
        >
          <Text style={styles.roomText}>{t(room.nameKey)}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 30, textAlign: 'center' },
  roomButton: {
    backgroundColor: '#4CAF50',
    padding: 20,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: 'center',
  },
  roomText: { color: 'white', fontSize: 18, fontWeight: '600' },
  darkBg: { backgroundColor: '#121212' },
  darkText: { color: '#FFF' },
});
