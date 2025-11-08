import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { ref, push, onValue, remove } from 'firebase/database';
import { db, auth } from '../config/firebase';

export default function ForumScreen({ route }) {
  const roomId = route?.params?.roomId || 'general'; // Defaults to 'general' room

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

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
        renderItem={({ item }) => (
          <View style={styles.messageContainer}>
            <Text style={styles.sender}>{item.sender}</Text>
            <Text style={styles.messageText}>{item.text}</Text>
            <Text style={styles.timestamp}>{new Date(item.timestamp).toLocaleString()}</Text>
            {item.userId === auth.currentUser?.uid && (
              <TouchableOpacity onPress={() => deleteMessage(item.id, item.userId)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      />
      <View style={styles.inputContainer}>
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
  messageContainer: { backgroundColor: '#FFF', padding: 15, marginVertical: 5, marginHorizontal: 10, borderRadius: 8 },
  sender: { fontWeight: 'bold', color: '#4CAF50', marginBottom: 5 },
  messageText: { fontSize: 16, color: '#333' },
  timestamp: { fontSize: 12, color: '#999', marginTop: 5 },
  deleteText: { color: 'red', marginTop: 5, fontSize: 12 },
  inputContainer: { flexDirection: 'row', padding: 10, backgroundColor: '#FFF' },
  input: { flex: 1, borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 10, marginRight: 10 },
  sendButton: { backgroundColor: '#4CAF50', paddingHorizontal: 20, justifyContent: 'center', borderRadius: 8 },
  sendButtonText: { color: '#FFF', fontWeight: 'bold' }
});
