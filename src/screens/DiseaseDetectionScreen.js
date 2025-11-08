import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  Button, 
  Image, 
  ActivityIndicator, 
  StyleSheet, 
  TouchableOpacity,
  Alert 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { loadDiseaseModel, preprocessImage, predictDisease } from '../services/diseaseDetection';

export default function DiseaseDetectionScreen() {
  const [imageUri, setImageUri] = useState(null);
  const [result, setResult] = useState(null);
  const [confidence, setConfidence] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);

  useEffect(() => {
    initializeModel();
  }, []);

  const initializeModel = async () => {
    try {
      await loadDiseaseModel();
      setModelLoaded(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to load disease detection model');
      console.error(error);
    }
  };

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Please grant access to your photo library');
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!pickerResult.canceled && pickerResult.assets[0]) {
      setImageUri(pickerResult.assets[0].uri);
      setResult(null);
      setConfidence(null);
      await analyzeImage(pickerResult.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Please grant access to your camera');
      return;
    }

    const pickerResult = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!pickerResult.canceled && pickerResult.assets[0]) {
      setImageUri(pickerResult.assets[0].uri);
      setResult(null);
      setConfidence(null);
      await analyzeImage(pickerResult.assets[0].uri);
    }
  };

  const analyzeImage = async (uri) => {
    if (!modelLoaded) {
      Alert.alert('Error', 'Model is not loaded yet. Please wait.');
      return;
    }

    setLoading(true);
    try {
      const model = await loadDiseaseModel();
      const imageTensor = await preprocessImage(uri);
      const { predictedIndex, confidence: conf } = await predictDisease(model, imageTensor);
      setResult(classNames[predictedIndex]);
      setConfidence(conf.toFixed(2));
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze image');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Plant Disease Detection</Text>
      <Text style={styles.subtitle}>
        {modelLoaded ? 'Model Ready' : 'Loading Model...'}
      </Text>

      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.cameraButton]} 
          onPress={handleTakePhoto}
          disabled={!modelLoaded}
        >
          <Text style={styles.buttonText}>Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.galleryButton]} 
          onPress={handlePickImage}
          disabled={!modelLoaded}
        >
          <Text style={styles.buttonText}>Pick from Gallery</Text>
        </TouchableOpacity>
      </View>

      {imageUri && (
        <View style={styles.imageContainer}>
          <Image source={{ uri: imageUri }} style={styles.image} />
        </View>
      )}

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Analyzing image...</Text>
        </View>
      )}

      {result && !loading && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultLabel}>Detection Result:</Text>
          <Text style={styles.resultText}>{result}</Text>
          <Text style={styles.confidenceText}>
            Confidence: {confidence}%
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 16,
    backgroundColor: '#f5f5f5'
  },
  title: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    marginBottom: 8,
    color: '#333'
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 20
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  cameraButton: {
    backgroundColor: '#4CAF50',
  },
  galleryButton: {
    backgroundColor: '#2196F3',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  imageContainer: {
    marginVertical: 20,
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  image: { 
    width: 280, 
    height: 280,
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: 20
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666'
  },
  resultContainer: {
    marginTop: 20,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 10,
    width: '90%',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  resultLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8
  },
  resultText: { 
    fontSize: 22, 
    color: '#4CAF50', 
    fontWeight: 'bold',
    marginBottom: 8
  },
  confidenceText: {
    fontSize: 16,
    color: '#666'
  }
});