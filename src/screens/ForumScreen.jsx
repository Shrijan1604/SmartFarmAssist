import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ref, push, onValue, remove } from 'firebase/database';
import { db, auth } from '../config/firebase';

export default function ForumScreen({ route }) {
  const roomId = route?.params?.roomId || 'general'; // Defaults to 'general' room

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const messagesRef = ref(db, `forum/${roomId}/messages`);
    const unsubscribe = onValue(messagesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const messageList = Object.keys(data).map(key => ({ id: key, ...data[key] }));
        setMessages(messageList.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setMessages([]);
      }
    });
    return () => unsubscribe();
  }, [roomId]);

  const sendMessage = async () => {
    if (!newMessage.trim()) return;
    const messagesRef = ref(db, `forum/${roomId}/messages`);
    await push(messagesRef, {
      text: newMessage,
      sender: auth.currentUser?.displayName || 'Anonymous',
      userId: auth.currentUser?.uid,
      timestamp: Date.now()
    });
    setNewMessage('');
  };

  const deleteMessage = async (messageId, userId) => {
    if (auth.currentUser?.uid === userId) {
      await remove(ref(db, `forum/${roomId}/messages/${messageId}`));
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={messages}
        inverted
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 10, 20) }}
        renderItem={({ item }) => {
          const isMine = item.userId === auth.currentUser?.uid;
          return (
            <View style={[styles.messageRow, isMine ? styles.messageRowRight : styles.messageRowLeft]}>
              <TouchableOpacity
                activeOpacity={0.85}
                onLongPress={() => {
                  if (!isMine) return;
                  Alert.alert('Delete message', 'Do you want to delete this message?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => deleteMessage(item.id, item.userId) }
                  ]);
                }}
                style={[styles.messageBubble, isMine ? styles.myBubble : styles.theirBubble]}
              >
                <Text style={[styles.sender, isMine ? styles.mySender : styles.theirSender]}>{item.sender}</Text>
                <Text style={styles.messageText}>{item.text}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.timestamp}>{new Date(item.timestamp).toLocaleString()}</Text>
                </View>
              </TouchableOpacity>
            </View>
          );
        }}
      />
      <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          style={styles.input}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder="Type your message..."
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  messageRow: { flexDirection: 'row', paddingHorizontal: 10, marginVertical: 5 },
  messageRowLeft: { justifyContent: 'flex-start' },
  messageRowRight: { justifyContent: 'flex-end' },
  messageBubble: { maxWidth: '80%', padding: 12, borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 1, elevation: 1 },
  myBubble: { backgroundColor: '#DCF8C6', alignSelf: 'flex-end' },
  theirBubble: { backgroundColor: '#FFF', alignSelf: 'flex-start', borderWidth: 1, borderColor: '#EEE' },
  sender: { fontWeight: 'bold', marginBottom: 4 },
  mySender: { color: '#155724' },
  theirSender: { color: '#4CAF50' },
  messageText: { fontSize: 16, color: '#333' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  timestamp: { fontSize: 12, color: '#999' },
  deleteText: { color: 'red', marginLeft: 10, fontSize: 12 },
  inputContainer: { flexDirection: 'row', padding: 10, backgroundColor: '#FFF' },
  input: { flex: 1, borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 10, marginRight: 10 },
  sendButton: { backgroundColor: '#4CAF50', paddingHorizontal: 20, justifyContent: 'center', borderRadius: 8 },
  sendButtonText: { color: '#FFF', fontWeight: 'bold' }
});
