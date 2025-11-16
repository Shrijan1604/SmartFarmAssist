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
  Alert,
  ScrollView
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import CropRecommendationService, { NGROK_BASE_URL } from '../services/CropRecommendationService';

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
  const [serverBase, setServerBase] = useState('');
  const [serverHealth, setServerHealth] = useState(null);
  const [weather, setWeather] = useState(null);
  const [selectedRegion, setSelectedRegion] = useState('');
  const [predictedCrops, setPredictedCrops] = useState([]);
  const regionOptions = ['tropical','subtropical','arid','temperate','coastal'];

  /**
   * Initialize model on component mount
   */
  useEffect(() => {
    initializeModel();
    // Intercept only the /predict response log and surface top-4 crops
    const original = {
      log: console.log,
      warn: console.warn,
      error: console.error,
    };
    console.log = (...args) => {
      try {
        if (args && args[0] === 'Crop /predict response ←') {
          const payload = args[1];
          let crops = [];
          if (Array.isArray(payload)) {
            crops = payload.slice(0, 4).map(String);
          } else if (payload && Array.isArray(payload.recommendations)) {
            crops = payload.recommendations.slice(0, 4).map((r) => r.label || String(r));
          }
          setPredictedCrops(crops);
        }
      } catch (e) {
        // ignore parse errors
      }
      original.log(...args);
    };
    console.warn = (...args) => { original.warn(...args); };
    console.error = (...args) => { original.error(...args); };

    return () => {
      // Cleanup: dispose model when component unmounts
      CropRecommendationService.disposeModel();
      // Restore console methods
      console.log = original.log;
      console.warn = original.warn;
      console.error = original.error;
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
      // Capture current backend base and attempt a health check (non-blocking)
      const base = CropRecommendationService.getBaseUrl();
      setServerBase(base);
      if (base) {
        try {
          const health = await CropRecommendationService.health();
          setServerHealth(health);
        } catch (e) {
          // Health check failed; surface via error banner but don't block UI
          setServerHealth(null);
        }
      } else {
        setServerHealth(null);
      }
      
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

      const coords = currentLocation.coords;
      setLocation(coords);
      setUseLocation(true);
      // Fetch weather immediately after location acquisition
      try {
        const w = await CropRecommendationService.getWeatherBasedParameters
        // old logic placeholder
      } catch {}
      try {
        // We call WeatherService directly via service's getWeatherData import path
        // but simpler: reuse getWeatherData; service uses it internally too
        const { getWeatherData } = require('../services/WeatherService.js');
        const wdata = await getWeatherData(coords.latitude, coords.longitude);
        setWeather(wdata);
      } catch (we) {
        console.warn('Weather fetch failed:', we.message || we);
        setWeather(null);
      }
      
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

      if (!selectedRegion) {
        Alert.alert('Region Required', 'Select a region before requesting recommendations.');
        return;
      }
      if (!(useLocation && location)) {
        Alert.alert('Location Required', 'Enable location to fetch weather parameters (temperature, humidity, rainfall).');
        return;
      }
      const result = await CropRecommendationService.recommendCrops(
        selectedRegion,
        location.latitude,
        location.longitude,
        { topK: 8, confidenceThreshold: 0.005 }
      );

      setRecommendations(result.recommendations || []);
      // If service returned parameters, update weather panel
      if (result.parameters) {
        setWeather({
          temp: result.parameters.temperature,
          humidity: result.parameters.humidity,
          rainfall: result.parameters.rainfall,
        });
      }
      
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
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Text style={styles.title}>🌾 AI Crop Recommendations</Text>
      <Text style={styles.subtitle}>
        Select region (soil N/P/K/pH) + allow location for live temperature, humidity & rainfall.
      </Text>

      {/* Backend status banner */}
      <View style={styles.backendBanner}>
        <Text style={styles.backendText}>
          Backend: {serverBase ? serverBase : 'Not configured (set NGROK_BASE_URL in service)'}
        </Text>
        <TouchableOpacity
          style={styles.backendButton}
          onPress={async () => {
            try {
              const health = await CropRecommendationService.health();
              setServerHealth(health);
              Alert.alert('Server Healthy', 'Model/labels loaded: ' + (health?.model_loaded ? 'yes' : 'no'));
            } catch (e) {
              setServerHealth(null);
              Alert.alert('Server Check Failed', (e && e.message) || 'Unable to reach backend');
            }
          }}
        >
          <Text style={styles.backendButtonText}>Check Server</Text>
        </TouchableOpacity>
      </View>

      {/* Region Selection */}
      <View style={styles.regionContainer}>
        <Text style={styles.regionLabel}>Region (Soil Profile)</Text>
        <View style={styles.pickerWrapper}>
          <Picker
            selectedValue={selectedRegion}
            onValueChange={(val) => setSelectedRegion(val)}
            enabled={!loading}
          >
            <Picker.Item label="Select region" value="" />
            {regionOptions.map(r => (
              <Picker.Item key={r} label={r.charAt(0).toUpperCase()+r.slice(1)} value={r} />
            ))}
          </Picker>
        </View>
      </View>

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
      {/* Weather Metrics */}
      {useLocation && weather && (
        <View style={styles.weatherPanel}>
          <Text style={styles.weatherTitle}>Live Weather Parameters</Text>
          <View style={styles.weatherRow}>
            <Text style={styles.weatherKey}>Temperature:</Text>
            <Text style={styles.weatherVal}>{weather.temp}°C</Text>
          </View>
            <View style={styles.weatherRow}>
            <Text style={styles.weatherKey}>Humidity:</Text>
            <Text style={styles.weatherVal}>{weather.humidity}%</Text>
          </View>
          <View style={styles.weatherRow}>
            <Text style={styles.weatherKey}>Rainfall:</Text>
            <Text style={styles.weatherVal}>{weather.rainfall} mm</Text>
          </View>
        </View>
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
            Get Crop Recommendations
          </Text>
        )}
      </TouchableOpacity>

      {/* Model Output (Top 4 from /predict) */}
      <View style={styles.outputContainer}>
        <Text style={styles.outputTitle}>Model Output (Top 4)</Text>
        {predictedCrops && predictedCrops.length > 0 ? (
          <View style={styles.chipsRow}>
            {predictedCrops.map((c, i) => (
              <View key={`${c}-${i}`} style={styles.chip}>
                <Text style={styles.chipText}>{c}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.outputPlaceholder}>Run a recommendation to see crops here.</Text>
        )}
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {/* Recommendations List */}
      <FlatList
        data={recommendations}
        scrollEnabled={false}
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
        <Text style={styles.infoTitle}>ℹ️ How It Works</Text>
        <Text style={styles.infoText}>
          Choose a region to set soil nutrients (N/P/K) and pH. Grant location access to fetch live temperature, humidity and rainfall via the weather API. We combine these 7 inputs and query the backend model through ngrok.
        </Text>
        {!!selectedRegion && weather && (
          <Text style={[styles.infoText, { marginTop: 8 }]}>Inputs ready: Region + Weather collected.</Text>
        )}
        {!!serverBase && (
          <Text style={[styles.infoText, { marginTop: 8 }]}>Server status: {serverHealth ? 'reachable' : 'unknown'}</Text>
        )}
      </View>
    </ScrollView>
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
    backgroundColor: '#F5F5F5'
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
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
  backendBanner: {
    backgroundColor: '#FFF',
    borderColor: '#E5E5EA',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backendText: {
    flex: 1,
    fontSize: 12,
    color: '#555',
    marginRight: 8,
  },
  backendButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  backendButtonText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  // Model output chips
  outputContainer: {
    backgroundColor: '#FFF',
    borderColor: '#E5E5EA',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  outputTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333',
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#E8F5E8',
    borderColor: '#4CAF50',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: {
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  outputPlaceholder: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
  },
});
