import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { ref, set } from 'firebase/database';
import { auth, database } from '../config/firebase';
import { useThemeNW } from '../context/ThemeContextNativeWind';

export default function RegisterScreen({ navigation }) {
  const { theme } = useThemeNW();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [region, setRegion] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Update display name
      await updateProfile(user, { displayName: name });

      // Save user details in Realtime Database
      await set(ref(database, `users/${user.uid}`), {
        name,
        email,
        region: region || 'Not specified',
        createdAt: new Date().toISOString(),
      });

      Alert.alert('Success', 'Account created successfully!');

      // Navigate to Login screen after registration
      navigation.replace('Login');
    } catch (error) {
      Alert.alert('Registration Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      <Text style={[styles.title, theme === 'dark' ? styles.darkText : null]}>Create Account</Text>

      <TextInput style={[styles.input, theme === 'dark' ? styles.darkInput : null]} placeholder="Full Name *" placeholderTextColor={theme === 'dark' ? '#999' : '#999'} value={name} onChangeText={setName} />
      <TextInput
        style={[styles.input, theme === 'dark' ? styles.darkInput : null]}
        placeholder="Email *"
        placeholderTextColor={theme === 'dark' ? '#999' : '#999'}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={[styles.input, theme === 'dark' ? styles.darkInput : null]}
        placeholder="Password *"
        placeholderTextColor={theme === 'dark' ? '#999' : '#999'}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      <TextInput
        style={[styles.input, theme === 'dark' ? styles.darkInput : null]}
        placeholder="Region (e.g., Maharashtra, Punjab)"
        placeholderTextColor={theme === 'dark' ? '#999' : '#999'}
        value={region}
        onChangeText={setRegion}
      />

      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Creating Account...' : 'Register'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.link}>Already have an account? Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#F5F5F5' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#4CAF50', textAlign: 'center', marginBottom: 30 },
  input: { backgroundColor: '#FFF', padding: 15, borderRadius: 8, marginBottom: 15, fontSize: 16 },
  button: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  link: { color: '#4CAF50', textAlign: 'center', marginTop: 20, fontSize: 16 },
  darkBg: { backgroundColor: '#121212' },
  darkText: { color: '#FFF' },
  darkInput: { backgroundColor: '#2A2A2A', color: '#FFF', borderColor: '#333' }
});
