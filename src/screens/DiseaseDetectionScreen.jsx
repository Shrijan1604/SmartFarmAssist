// src/screens/DiseaseDetectionScreen.jsx
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
  ScrollView,
  useColorScheme,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import DiseaseDetectionService from '../services/DiseaseDetectionService';
import { useThemeNW } from '../context/ThemeContextNativeWind';

export default function DiseaseDetectionScreen() {
  const { theme } = useThemeNW();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const [imageUri, setImageUri] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const baseUrlInfo = useMemo(() => {
    const url = DiseaseDetectionService.NGROK_BASE_URL;
    return { url };
  }, []);

  const requestPermissions = async () => {
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (cam.status !== 'granted' || lib.status !== 'granted') {
      Alert.alert('Permissions required', 'Allow camera and media library access.');
      return false;
    }
    return true;
  };

  const pickFromGallery = async () => {
    if (!(await requestPermissions())) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.9,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setImageUri(res.assets[0].uri);
      setResult(null);
      setError(null);
    }
  };

  const takePhoto = async () => {
    if (!(await requestPermissions())) return;
    const res = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.9,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setImageUri(res.assets[0].uri);
      setResult(null);
      setError(null);
    }
  };

  const clearImage = () => {
    setImageUri(null);
    setResult(null);
    setError(null);
  };

  const analyze = async () => {
    if (!imageUri) {
      Alert.alert('No image', 'Please select or capture an image first.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await DiseaseDetectionService.sendImage(imageUri);
      setResult({
        predicted_class: data.predicted_class,
        confidence: data.confidence,
      });
    } catch (e) {
      setError(e.message);
      Alert.alert('Prediction error', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, isDarkMode && styles.darkContainer]}
      contentContainerStyle={styles.scrollContent}
    >
      <Text style={[styles.title, isDarkMode && styles.darkTitle]}>
        Plant Disease Detection
      </Text>
      <Text style={[styles.subtitle, isDarkMode && styles.darkSubtitle]}>
        Upload a leaf photo to detect disease using your AI backend.
      </Text>

      {/* Connection hint */}
      <View style={[ baseUrlInfo.isPlaceholder && styles.infoCardWarning]}>
        {baseUrlInfo.isPlaceholder && (
          <Text style={styles.warnText}>Replace NGROK_BASE_URL in DiseaseDetectionService.js</Text>
        )}
      </View>

      {/* Image preview */}
      <View style={styles.preview}>
        {imageUri ? (
          <>
            <Image source={{ uri: imageUri }} style={styles.image} />
            <TouchableOpacity style={styles.clearButton} onPress={clearImage}>
              <Text style={styles.clearButtonText}>Clear</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderIcon}>📷</Text>
            <Text style={styles.placeholder}>No image selected</Text>
          </View>
        )}
      </View>

      {/* Error */}
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {/* Result */}
      {result && (
        <View style={styles.resultBox}>
          <Text style={styles.resultTitle}>Result</Text>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Predicted:</Text>
            <Text style={styles.resultValue}>{result.predicted_class}</Text>
          </View>
        </View>
      )}

      {/* Loading */}
      {loading && (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Analyzing...</Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.buttons}>
        <TouchableOpacity style={[styles.btn, styles.primary]} onPress={takePhoto} disabled={loading}>
          <Text style={styles.btnText}>Take Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.secondary]} onPress={pickFromGallery} disabled={loading}>
          <Text style={styles.btnText}>Choose from Gallery</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.analyze]} onPress={analyze} disabled={!imageUri || loading}>
          <Text style={styles.btnText}>Analyze</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  darkContainer: { backgroundColor: '#121212' },
  scrollContent: { padding: 16 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 6, color: '#0B0B0B' },
  darkTitle: { color: '#FFF' },
  subtitle: { fontSize: 13, color: '#6B7280', marginBottom: 16 },
  darkSubtitle: { color: '#AAA' },
  infoCard: {
    backgroundColor: '#F0F9FF', borderLeftWidth: 4, borderLeftColor: '#38BDF8',
    padding: 12, borderRadius: 10, marginBottom: 16,
  },
  infoCardWarning: { backgroundColor: '#FFF7ED', borderLeftColor: '#FB923C' },
  infoTitle: { fontSize: 12, fontWeight: '700', color: '#111827' },
  infoText: { fontSize: 12, color: '#374151', marginTop: 4 },
  warnText: { fontSize: 12, color: '#B45309', marginTop: 6 },
  preview: {
    height: 280, borderRadius: 12, overflow: 'hidden', backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 16,
  },
  placeholderBox: { alignItems: 'center' },
  placeholderIcon: { fontSize: 48 },
  placeholder: { color: '#9CA3AF', marginTop: 6 },
  image: { width: '100%', height: '100%', resizeMode: 'contain' },
  clearButton: { position: 'absolute', right: 12, bottom: 12, backgroundColor: '#EF4444', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  clearButtonText: { color: '#fff', fontWeight: '700' },
  errorBox: { backgroundColor: '#FEF2F2', borderLeftWidth: 4, borderLeftColor: '#EF4444', padding: 12, borderRadius: 10, marginBottom: 16 },
  errorText: { color: '#991B1B' },
  resultBox: { backgroundColor: '#fff', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 16 },
  resultTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10, color: '#111827' },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  resultLabel: { color: '#6B7280', fontWeight: '600' },
  resultValue: { color: '#111827', fontWeight: '700' },
  loadingBox: { alignItems: 'center', marginBottom: 16 },
  loadingText: { marginTop: 8, color: '#6B7280' },
  buttons: {},
  btn: { paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginBottom: 10 },
  primary: { backgroundColor: '#22C55E' },
  secondary: { backgroundColor: '#3B82F6' },
  analyze: { backgroundColor: '#F59E0B' },
  btnText: { color: '#fff', fontWeight: '800' },
});
