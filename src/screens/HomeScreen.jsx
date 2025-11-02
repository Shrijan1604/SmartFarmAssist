import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../config/firebase';

export default function HomeScreen({ navigation }) {
  const features = [
    { title: 'Crop Disease Detection', icon: 'leaf-outline', screen: 'DiseaseDetection', color: '#4CAF50' },
    { title: 'Weather & Alerts', icon: 'cloud-outline', screen: 'Weather', color: '#2196F3' },
    { title: 'Crop Recommendations', icon: 'bulb-outline', screen: 'CropSuggest', color: '#FF9800' },
    { title: 'Farmer Forum', icon: 'chatbubbles-outline', screen: 'ChatSelector', color: '#9C27B0' }
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Welcome, {auth.currentUser?.displayName || 'Farmer'}!</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
          <Ionicons name="person-circle-outline" size={40} color="#4CAF50" />
        </TouchableOpacity>
      </View>

      <View style={styles.featuresGrid}>
        {features.map((feature, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.featureCard, { borderColor: feature.color }]}
            onPress={() => navigation.navigate(feature.screen)}
          >
            <Ionicons name={feature.icon} size={50} color={feature.color} />
            <Text style={styles.featureTitle}>{feature.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#FFF' },
  greeting: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', padding: 10 },
  featureCard: {
    width: '45%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    margin: 8,
    alignItems: 'center',
    borderWidth: 2,
    elevation: 3
  },
  featureTitle: { marginTop: 10, fontSize: 14, fontWeight: '600', textAlign: 'center', color: '#333' }
});
