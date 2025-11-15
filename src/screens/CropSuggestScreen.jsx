import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { recommendCrops } from '../utils/cropRecommendations';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  FlatList, 
  ActivityIndicator,
  Alert 
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import CropRecommendationService from '../services/CropRecommendationService';

export default function CropSuggestScreen() {
  const { theme } = useThemeNW();
  const [region, setRegion] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modelLoading, setModelLoading] = useState(true);
  const [error, setError] = useState(null);
  const [location, setLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [useLocation, setUseLocation] = useState(false);

  /**
   * Initialize model on component mount
   */
  useEffect(() => {
    initializeModel();
    return () => {
      // Cleanup: dispose model when component unmounts
      CropRecommendationService.disposeModel();
    };
  }, []);

  /**
   * Initialize TensorFlow and load the crop recommendation model
   */
  const initializeModel = async () => {
    try {
      setModelLoading(true);
      setError(null);
      
      await CropRecommendationService.initializeTensorFlow();
      await CropRecommendationService.loadModel();
      
      setModelLoading(false);
    } catch (err) {
      console.error('Model initialization error:', err);
      setError(err.message || 'Failed to load crop recommendation model');
      setModelLoading(false);
    }
  };

  /**
   * Request location permissions and get current location
   */
  const requestLocation = async () => {
    try {
      setLocationLoading(true);
      setError(null);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Location permission is needed to get accurate crop recommendations based on your current weather conditions.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => Location.requestForegroundPermissionsAsync() }
          ]
        );
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLocation(currentLocation.coords);
      setUseLocation(true);
      
      Alert.alert(
        'Location Enabled',
        `Location obtained successfully! Now you'll get personalized crop recommendations based on your current weather conditions.`
      );
    } catch (err) {
      console.error('Location error:', err);
      setError('Failed to get location. Please try again or enter a region manually.');
      Alert.alert('Location Error', 'Failed to get your location. You can still enter a region manually.');
    } finally {
      setLocationLoading(false);
    }
  };

  /**
   * Get crop recommendations using current location (weather-based) or region fallback
   */
  const handleRecommend = async () => {
    try {
      setLoading(true);
      setError(null);
      setRecommendations([]);

      let result;
      
      if (useLocation && location) {
        // Use location-based recommendations with real weather data
        result = await CropRecommendationService.recommendCropsForLocation(
          location.latitude, 
          location.longitude, 
          {
            topK: 8,
            confidenceThreshold: 0.005
          }
        );
      } else if (region.trim()) {
        // Use region-based fallback recommendations
        result = await CropRecommendationService.recommendCropsByRegion(region, {
          topK: 8,
          confidenceThreshold: 0.005
        });
      } else {
        Alert.alert(
          'Input Required', 
          'Please either enable location services or enter a region name to get crop recommendations.'
        );
        return;
      }

      setRecommendations(result.recommendations || []);
      
      if (!result.recommendations || result.recommendations.length === 0) {
        Alert.alert(
          'No Recommendations', 
          'No suitable crops found for the current conditions. This might be due to extreme weather or insufficient data.'
        );
      }
    } catch (err) {
      console.error('Recommendation error:', err);
      setError(err.message || 'Failed to get crop recommendations');
      Alert.alert('Error', err.message || 'Failed to analyze conditions for crop recommendations');
    } finally {
      setLoading(false);
    }
  };

  // Loading state - show while model is initializing
  if (modelLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Initializing Crop Recommendation Model...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      <Text style={[styles.title, theme === 'dark' ? styles.darkText : null]}>Crop Recommendations</Text>
      <TextInput
        style={[styles.input, theme === 'dark' ? styles.darkInput : null]}
        placeholder="Enter your region (e.g., Maharashtra)"
        placeholderTextColor={theme === 'dark' ? '#999' : '#999'}
        value={region}
        onChangeText={setRegion}
      />
      <TouchableOpacity style={styles.button} onPress={handleRecommend}>
        <Text style={styles.buttonText}>Get Recommendations</Text>
    <View style={styles.container}>
      <Text style={styles.title}>🌾 AI Crop Recommendations</Text>
      <Text style={styles.subtitle}>
        Get personalized crop suggestions based on real-time weather and agricultural conditions
      </Text>

      {/* Location Toggle */}
      <View style={styles.locationContainer}>
        <TouchableOpacity
          style={[styles.locationButton, useLocation && styles.locationButtonActive]}
          onPress={requestLocation}
          disabled={locationLoading}
        >
          {locationLoading ? (
            <ActivityIndicator size="small" color="#4CAF50" />
          ) : (
            <Ionicons 
              name={useLocation ? "location" : "location-outline"} 
              size={20} 
              color={useLocation ? "#FFF" : "#4CAF50"} 
            />
          )}
          <Text style={[styles.locationButtonText, useLocation && styles.locationButtonTextActive]}>
            {useLocation ? 'Using Your Location' : 'Use Current Location'}
          </Text>
        </TouchableOpacity>
        
        {useLocation && location && (
          <Text style={styles.locationInfo}>
            📍 Lat: {location.latitude.toFixed(2)}, Lon: {location.longitude.toFixed(2)}
          </Text>
        )}
      </View>

      {/* Region Input (fallback option) */}
      {!useLocation && (
        <TextInput
          style={styles.input}
          placeholder="Or enter your region (e.g., Maharashtra, Punjab, Tamil Nadu)"
          value={region}
          onChangeText={setRegion}
          editable={!loading}
        />
      )}
      
      <TouchableOpacity 
        style={[styles.button, loading && styles.buttonDisabled]} 
        onPress={handleRecommend}
        disabled={loading || modelLoading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFF" />
        ) : (
          <Text style={styles.buttonText}>
            {useLocation ? 'Get Weather-Based Recommendations' : 'Get AI Recommendations'}
          </Text>
        )}
      </TouchableOpacity>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {/* Recommendations List */}
      <FlatList
        data={recommendations}
        keyExtractor={(item, idx) => `${item.crop}-${idx}`}
        renderItem={({ item }) => (
          <View style={[styles.card, theme === 'dark' ? styles.darkCard : null]}>
            <Text style={[styles.cropName, theme === 'dark' ? styles.darkText : null]}>{item}</Text>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cropName}>{item.crop}</Text>
              <View style={styles.confidenceBadge}>
                <Text style={styles.confidenceText}>{item.confidence}%</Text>
              </View>
            </View>
            <View style={styles.confidenceBar}>
              <View
                style={[
                  styles.confidenceBarFill,
                  { 
                    width: `${Math.min(item.confidence, 100)}%`,
                    backgroundColor: item.confidence >= 10 ? '#4CAF50' : '#FF9500'
                  }
                ]}
              />
            </View>
            <Text style={styles.cropConfidence}>
              {item.confidence >= 10 ? 'Highly Recommended' : 'Moderate Match'}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          !loading && recommendations.length === 0 && !error ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>🌱</Text>
              <Text style={styles.emptySubText}>Enter your region to get crop recommendations</Text>
            </View>
          ) : null
        }
      />

      {/* Information Panel */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>
          {useLocation ? '🌤️ Weather-Based Recommendations' : '📍 Location-Based Features'}
        </Text>
        <Text style={styles.infoText}>
          {useLocation 
            ? 'Using real-time weather data including temperature, humidity, and rainfall estimates to provide the most accurate crop recommendations for your exact location.'
            : 'Enable location services to get personalized recommendations based on your current weather conditions, or manually enter your region for general suggestions.'
          }
        </Text>
      </View>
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
  desc: { marginTop: 5, color: '#555' },
  darkBg: { backgroundColor: '#121212' },
  darkCard: { backgroundColor: '#1E1E1E' },
  darkText: { color: '#FFF' },
  darkInput: { backgroundColor: '#2A2A2A', color: '#FFF', borderColor: '#333' }
  container: { 
    flex: 1, 
    backgroundColor: '#F5F5F5', 
    padding: 20 
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  title: { 
    fontSize: 28, 
    fontWeight: '700', 
    color: '#4CAF50', 
    textAlign: 'center', 
    marginBottom: 8 
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  input: { 
    backgroundColor: '#FFF', 
    borderRadius: 12, 
    padding: 16, 
    fontSize: 16, 
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  button: { 
    backgroundColor: '#4CAF50', 
    padding: 16, 
    borderRadius: 12, 
    alignItems: 'center', 
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#A5D6A7',
  },
  buttonText: { 
    color: '#FFF', 
    fontSize: 16, 
    fontWeight: '600',
    marginLeft: 8,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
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
  card: { 
    backgroundColor: '#FFF', 
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cropName: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#333',
    textTransform: 'capitalize',
    flex: 1,
  },
  confidenceBadge: {
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4CAF50',
  },
  confidenceBar: {
    height: 4,
    backgroundColor: '#E5E5EA',
    borderRadius: 2,
    marginBottom: 8,
    overflow: 'hidden',
  },
  confidenceBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  cropConfidence: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  infoContainer: {
    backgroundColor: '#E8F5E8',
    borderRadius: 8,
    padding: 16,
    marginTop: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#2E7D32',
    lineHeight: 18,
  },
  locationContainer: {
    marginBottom: 16,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F5E8',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4CAF50',
    marginBottom: 8,
  },
  locationButtonActive: {
    backgroundColor: '#4CAF50',
    borderColor: '#388E3C',
  },
  locationButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
  },
  locationButtonTextActive: {
    color: '#FFF',
  },
  locationInfo: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
