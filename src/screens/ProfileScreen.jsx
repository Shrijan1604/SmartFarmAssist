import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { auth } from '../config/firebase';

export default function ProfileScreen({ navigation, onLogout }) {
  const user = auth.currentUser;

  const handleLogout = async () => {
    try {
      await auth.signOut();
      // Removed manual navigation to 'Login'
      // navigation.replace('Login');  // DO NOT USE THIS LINE
      if (onLogout) {
        onLogout(); // Optionally notify parent if needed
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Name:</Text>
        <Text style={styles.value}>{user?.displayName || 'N/A'}</Text>

        <Text style={styles.label}>Email:</Text>
        <Text style={styles.value}>{user?.email}</Text>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#4CAF50', textAlign: 'center', marginBottom: 30 },
  card: { backgroundColor: '#FFF', padding: 20, borderRadius: 10, elevation: 2 },
  label: { fontWeight: 'bold', fontSize: 16, marginTop: 10 },
  value: { fontSize: 16, color: '#333', marginTop: 5 },
  logoutButton: { marginTop: 30, backgroundColor: '#E53935', padding: 15, borderRadius: 8, alignItems: 'center' },
  logoutText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});
