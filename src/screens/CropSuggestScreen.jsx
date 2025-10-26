import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { recommendCrops } from '../utils/cropRecommendations';

export default function CropSuggestScreen() {
  const [region, setRegion] = useState('');
  const [recommendations, setRecommendations] = useState([]);

  const handleRecommend = () => {
    if (!region.trim()) return;
    const crops = recommendCrops(region);
    setRecommendations(crops);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Crop Recommendations</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your region (e.g., Maharashtra)"
        value={region}
        onChangeText={setRegion}
      />
      <TouchableOpacity style={styles.button} onPress={handleRecommend}>
        <Text style={styles.buttonText}>Get Recommendations</Text>
      </TouchableOpacity>

      <FlatList
        data={recommendations}
        keyExtractor={(item, idx) => String(idx)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cropName}>{item}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#4CAF50', textAlign: 'center', marginBottom: 20 },
  input: { backgroundColor: '#FFF', borderRadius: 8, padding: 15, fontSize: 16, marginBottom: 10 },
  button: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  card: { backgroundColor: '#FFF', padding: 15, borderRadius: 8, marginBottom: 10 },
  cropName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  desc: { marginTop: 5, color: '#555' }
});
