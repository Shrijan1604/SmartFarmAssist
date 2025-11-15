// DiseaseDetectionScreen.jsx
// React Native screen component for disease detection using camera/gallery

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
  StyleSheet,
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import DiseaseDetectionService from '../services/DiseaseDetectionService';

const { width: screenWidth } = Dimensions.get('window');

const DiseaseDetectionScreen = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modelLoading, setModelLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Initialize model on component mount
   */
  useEffect(() => {
    initializeModel();
    return () => {
      // Cleanup: dispose model when component unmounts
      DiseaseDetectionService.disposeModel();
    };
  }, []);

  /**
   * Initialize TensorFlow and load the model
   */
  const initializeModel = async () => {
    try {
      setModelLoading(true);
      setError(null);
      
      console.log('Initializing TensorFlow...');
      await DiseaseDetectionService.initializeTensorFlow();
      
      console.log('Loading disease detection model...');
      await DiseaseDetectionService.loadModel();
      
      console.log('Model loaded successfully!');
      setModelLoading(false);
    } catch (err) {
      console.error('Model initialization error:', err);
      setError(err.message || 'Failed to load disease detection model. Please restart the app.');
      setModelLoading(false);
      
      // Show alert for critical error
      Alert.alert(
        'Model Loading Failed',
        'The disease detection model could not be loaded. Please restart the app and try again.',
        [
          { text: 'Retry', onPress: initializeModel },
          { text: 'OK', style: 'cancel' },
        ]
      );
    }
  };

  /**
   * Request camera and media library permissions
   */
  const requestPermissions = async () => {
    try {
      const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
      const mediaLibraryPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (
        cameraPermission.status !== 'granted' ||
        mediaLibraryPermission.status !== 'granted'
      ) {
        Alert.alert(
          'Permissions Required',
          'Camera and media library permissions are needed to use this feature.'
        );
        return false;
      }
      return true;
    } catch (err) {
      console.error('Permission request error:', err);
      Alert.alert('Permission Error', 'Failed to request permissions');
      return false;
    }
  };

  /**
   * Open camera and take a photo
   */
  const takeCameraPhoto = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedImage(asset.uri);
        setPrediction(null);
        await predictDisease(asset);
      }
    } catch (err) {
      console.error('Camera error:', err);
      Alert.alert('Camera Error', 'Failed to open camera');
    }
  };

  /**
   * Open gallery and select an image
   */
  const selectImageFromGallery = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedImage(asset.uri);
        setPrediction(null);
        await predictDisease(asset);
      }
    } catch (err) {
      console.error('Gallery error:', err);
      Alert.alert('Gallery Error', 'Failed to open gallery');
    }
  };

  /**
   * Run disease prediction on selected image
   */
  const predictDisease = async (imageUri) => {
    try {
      setLoading(true);
      setError(null);
      setPrediction(null);

      const result = await DiseaseDetectionService.predictDisease(imageUri, {
        imageWidth: 224,
        imageHeight: 224,
        confidenceThreshold: 0.5,
      });

      setPrediction(result);
    } catch (err) {
      console.error('Prediction error:', err);
      setError(err.message || 'Failed to predict disease');
      Alert.alert('Prediction Error', err.message || 'Failed to analyze image');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Re-analyze the current image
   */
  const reanalyzeImage = async () => {
    if (selectedImage) {
      await predictDisease(selectedImage);
    }
  };

  /**
   * Clear current image and prediction
   */
  const clearImage = () => {
    setSelectedImage(null);
    setPrediction(null);
    setError(null);
  };

  /**
   * Show action sheet for selecting image source
   */
  const showImageSourceOptions = () => {
    Alert.alert(
      'Select Image Source',
      'Choose where to get your image from',
      [
        { text: 'Take Photo', onPress: takeCameraPhoto },
        { text: 'Choose from Gallery', onPress: selectImageFromGallery },
        { text: 'Cancel', onPress: () => {}, style: 'cancel' },
      ]
    );
  };

  // Loading state - show while model is initializing
  if (modelLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Initializing Model...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Plant Disease Detection</Text>
        <Text style={styles.subtitle}>
          Capture or upload a plant image to detect diseases
        </Text>
      </View>

      {/* Image Display */}
      <View style={styles.imageContainer}>
        {selectedImage ? (
          <>
            <Image
              source={{ uri: selectedImage }}
              style={styles.image}
              resizeMode="contain"
            />
            <TouchableOpacity
              style={styles.clearButton}
              onPress={clearImage}
            >
              <Text style={styles.clearButtonText}>Clear</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderText}>📷</Text>
            <Text style={styles.placeholderSubText}>No image selected</Text>
          </View>
        )}
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {/* Prediction Result */}
      {prediction && !loading && (
        <View style={styles.predictionContainer}>
          <Text style={styles.predictionTitle}>Analysis Result</Text>

          {/* Disease Type */}
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Disease Detected:</Text>
            <Text
              style={[
                styles.resultValue,
                {
                  color:
                    prediction.disease.toLowerCase().includes('healthy')
                      ? '#34C759'
                      : '#FF3B30',
                },
              ]}
            >
              {prediction.disease}
            </Text>
          </View>

          {/* Confidence Score */}
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Confidence:</Text>
            <Text style={styles.resultValue}>
              {prediction.confidence}%
            </Text>
          </View>

          {/* Confidence Status */}
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Confidence Status:</Text>
            <Text
              style={[
                styles.resultValue,
                {
                  color: prediction.isConfident ? '#34C759' : '#FF9500',
                },
              ]}
            >
              {prediction.isConfident ? 'High Confidence' : 'Low Confidence'}
            </Text>
          </View>

          {/* Top Predictions */}
          <View style={styles.allPredictionsContainer}>
            <Text style={styles.allPredictionsTitle}>Top Predictions:</Text>
            {prediction.allPredictions
              .sort((a, b) => b.confidence - a.confidence)
              .slice(0, 5)
              .map((pred, index) => (
              <View key={index} style={styles.predictionRow}>
                <Text style={styles.predictionRowLabel}>{pred.disease}</Text>
                <View style={styles.predictionBar}>
                  <View
                    style={[
                      styles.predictionBarFill,
                      { width: `${pred.confidence}%` },
                    ]}
                  />
                </View>
                <Text style={styles.predictionRowValue}>
                  {pred.confidence}%
                </Text>
              </View>
            ))}
          </View>

          {/* Re-analyze Button */}
          <TouchableOpacity
            style={styles.reanalyzeButton}
            onPress={reanalyzeImage}
            disabled={loading}
          >
            <Text style={styles.reanalyzeButtonText}>Re-analyze Image</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Loading Spinner During Prediction */}
      {loading && (
        <View style={styles.predictionContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.analyzingText}>Analyzing image...</Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={showImageSourceOptions}
          disabled={modelLoading || loading}
        >
          <Text style={styles.buttonText}>
            {selectedImage ? 'Select Another Image' : 'Select Image'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={takeCameraPhoto}
          disabled={modelLoading || loading}
        >
          <Text style={styles.secondaryButtonText}>Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={selectImageFromGallery}
          disabled={modelLoading || loading}
        >
          <Text style={styles.secondaryButtonText}>Choose from Gallery</Text>
        </TouchableOpacity>
      </View>

      {/* App Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>Plant Disease Detection</Text>
        <Text style={styles.infoItem}>
          • Supports 38 different plant diseases
        </Text>
        <Text style={styles.infoItem}>
          • Works with Apple, Tomato, Potato, Corn, Grape and more
        </Text>
        <Text style={styles.infoItem}>
          • Uses advanced AI for accurate detection
        </Text>
        <Text style={styles.infoItem}>
          • Best results with well-lit, focused leaf images
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  imageContainer: {
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  image: {
    width: '100%',
    height: screenWidth - 32,
  },
  imagePlaceholder: {
    height: screenWidth - 32,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
  },
  placeholderText: {
    fontSize: 48,
    marginBottom: 8,
  },
  placeholderSubText: {
    fontSize: 14,
    color: '#999',
  },
  clearButton: {
    padding: 12,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#FFE5E5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 14,
  },
  predictionContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  predictionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 16,
  },
  resultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  resultLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  resultValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#007AFF',
  },
  allPredictionsContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  allPredictionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  predictionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  predictionRowLabel: {
    fontSize: 12,
    color: '#666',
    width: 100,
  },
  predictionBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#E5E5EA',
    borderRadius: 3,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  predictionBarFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 3,
  },
  predictionRowValue: {
    fontSize: 12,
    color: '#999',
    width: 40,
    textAlign: 'right',
  },
  reanalyzeButton: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    alignItems: 'center',
  },
  reanalyzeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  analyzingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: '#E5E5EA',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  infoContainer: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0066CC',
    marginBottom: 8,
  },
  infoItem: {
    fontSize: 13,
    color: '#0066CC',
    lineHeight: 20,
  },
});

export default DiseaseDetectionScreen;