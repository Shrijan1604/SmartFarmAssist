import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, ScrollView, FlatList, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import CropRecommendationService from '../services/CropRecommendationService';
import { useColorScheme } from 'react-native';
import { useThemeNW } from '../context/ThemeContextNativeWind';

export default function CropSuggestScreen() {
  const { theme } = useThemeNW();
  const isDarkMode = theme === 'dark';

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
  const regionOptions = ['tropical', 'subtropical', 'arid', 'temperate', 'coastal'];

  useEffect(() => {
    const initializeModel = async () => {
      try {
        setModelLoading(true);
        setError(null);
        await CropRecommendationService.initializeTensorFlow();
        await CropRecommendationService.loadModel();
        const base = CropRecommendationService.getBaseUrl();
        setServerBase(base);
        if (base) {
          try {
            const health = await CropRecommendationService.health();
            setServerHealth(health);
          } catch {
            setServerHealth(null);
          }
        }
        setModelLoading(false);
      } catch (err) {
        setError(err.message || 'Failed to load crop recommendation model');
        setModelLoading(false);
      }
    };

    initializeModel();
    return () => {
      CropRecommendationService.disposeModel();
    };
  }, []);

  const requestLocation = async () => {
    try {
      setLocationLoading(true);
      setError(null);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Location permission is needed to get accurate crop recommendations.');
        return;
      }
      const currentLocation = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLocation(currentLocation.coords);
      setUseLocation(true);
    } catch (err) {
      setError('Failed to get location. Please try again.');
    } finally {
      setLocationLoading(false);
    }
  };

  const handleRecommend = async () => {
    try {
      setLoading(true);
      setError(null);
      setRecommendations([]);
      if (!selectedRegion) {
        Alert.alert('Region Required', 'Select a region before requesting recommendations.');
        return;
      }
      const result = await CropRecommendationService.recommendCrops(selectedRegion, location?.latitude, location?.longitude);
      setRecommendations(result.recommendations || []);
    } catch (err) {
      setError(err.message || 'Failed to get crop recommendations');
    } finally {
      setLoading(false);
    }
  };

  if (modelLoading) {
    return (
      <View style={[styles.centerContainer, isDarkMode && styles.darkBackground]}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={[styles.loadingText, isDarkMode && styles.darkText]}>Initializing Crop Recommendation Model...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, isDarkMode && styles.darkBackground]} contentContainerStyle={styles.scrollContent}>
      <Text style={[styles.title, isDarkMode && styles.darkText]}>Crop Recommendations</Text>
      <Text style={[styles.subtitle, isDarkMode && styles.darkSubText]}>
        Select region (soil N/P/K/pH) and Location for live temperature, humidity & rainfall.
      </Text>

      <View style={styles.statusBanner}>
        <Text style={styles.statusText}>
          Click the button to check if the Machine Learning Model is Running.
        </Text>
        <TouchableOpacity
          style={styles.checkServerButton}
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
          <Text style={styles.checkServerButtonText}>
            Check Server
          </Text>
        </TouchableOpacity>
      </View>

      {/* Region Selection */}
      <View style={styles.regionSelection}>
        <Text style={styles.regionLabel}>
          Region (Soil Profile)
        </Text>
        <View style={styles.regionPickerContainer}>
          <Picker
            selectedValue={selectedRegion}
            onValueChange={(val) => setSelectedRegion(val)}
            enabled={!loading}
            style={styles.regionPicker}
          >
            <Picker.Item label="Select region" value="" />
            {regionOptions.map(r => (
              <Picker.Item key={r} label={r.charAt(0).toUpperCase()+r.slice(1)} value={r} />
            ))}
          </Picker>
        </View>
      </View>

      {/* Location Toggle */}
      <View style={styles.locationToggle}>
        <TouchableOpacity
          style={[
            styles.locationButton,
            useLocation ? styles.locationButtonActive : styles.locationButtonInactive
          ]}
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
          <Text style={[
            styles.locationButtonText,
            useLocation ? styles.locationButtonTextActive : styles.locationButtonTextInactive
          ]}>
            {useLocation ? 'Using Your Location' : 'Use Current Location'}
          </Text>
        </TouchableOpacity>
        
        {useLocation && location && (
          <Text style={styles.locationCoords}>
            📍 Lat: {location.latitude.toFixed(2)}, Lon: {location.longitude.toFixed(2)}
          </Text>
        )}
      </View>

      {/* Weather Metrics */}
      {useLocation && weather && (
        <View style={styles.weatherMetrics}>
          <Text style={styles.weatherTitle}>
            Live Weather Parameters
          </Text>
          <View style={styles.weatherRow}>
            <Text style={styles.weatherLabel}>Temperature:</Text>
            <Text style={styles.weatherValue}>{weather.temp}°C</Text>
          </View>
          <View style={styles.weatherRow}>
            <Text style={styles.weatherLabel}>Humidity:</Text>
            <Text style={styles.weatherValue}>{weather.humidity}%</Text>
          </View>
          <View style={styles.weatherRow}>
            <Text style={styles.weatherLabel}>Rainfall:</Text>
            <Text style={styles.weatherValue}>{weather.rainfall} mm</Text>
          </View>
        </View>
      )}
      
      <TouchableOpacity 
        style={[
          styles.recommendButton,
          loading ? styles.recommendButtonLoading : styles.recommendButtonActive
        ]} 
        onPress={handleRecommend}
        disabled={loading || modelLoading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFF" />
        ) : (
          <Text style={styles.recommendButtonText}>
            Get Crop Recommendations
          </Text>
        )}
      </TouchableOpacity>

      {/* Model Output (Top 4 from /predict) */}
      <View style={styles.modelOutput}>
        <Text style={styles.modelOutputTitle}>
          Model Output (Top 4)
        </Text>
        {predictedCrops && predictedCrops.length > 0 ? (
          <View style={styles.predictedCropsContainer}>
            {predictedCrops.map((c, i) => (
              <View key={`${c}-${i}`} style={styles.predictedCropBadge}>
                <Text style={styles.predictedCropText}>
                  {c}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.noRecommendationsText}>
            Run a recommendation to see crops here.
          </Text>
        )}
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorMessage}>
          <Text style={styles.errorText}>
            Error: {error}
          </Text>
        </View>
      )}

      {/* Recommendations List */}
      <FlatList
        data={recommendations}
        scrollEnabled={false}
        keyExtractor={(item, idx) => `${item.crop}-${idx}`}
        renderItem={({ item }) => (
          <View style={styles.recommendationItem}>
            <View style={styles.recommendationHeader}>
              <Text style={styles.recommendationCrop}>
                {item.crop}
              </Text>
              <View style={styles.confidenceBadge}>
                <Text style={styles.confidenceText}>
                  {item.confidence}% 
                </Text>
              </View>
            </View>
            <View style={styles.confidenceBarContainer}>
              <View
                style={[
                  styles.confidenceBar,
                  { 
                    width: `${Math.min(item.confidence, 100)}%`,
                    backgroundColor: item.confidence >= 10 ? '#4CAF50' : '#FF9500'
                  }
                ]}
              />
            </View>
            <Text style={styles.recommendationLabel}>
              {item.confidence >= 10 ? 'Highly Recommended' : 'Moderate Match'}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          !loading && recommendations.length === 0 && !error ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>🌱</Text>
              <Text style={styles.emptyStateText}>
                Enter your region to get crop recommendations
              </Text>
            </View>
          ) : null
        }
      />

      {/* Information Panel */}
      <View style={styles.infoPanel}>
        <Text style={styles.infoTitle}>
          ℹ️ How It Works
        </Text>
        <Text style={styles.infoText}>
          Choose a region to set soil nutrients (N/P/K) and pH. Grant location access to fetch live temperature, humidity and rainfall via the weather API. We combine these 7 inputs and query the backend model through ngrok.
        </Text>
        {!!selectedRegion && weather && (
          <Text style={styles.readyInputsText}>
            Inputs ready: Region + Weather collected.
          </Text>
        )}
        {!!serverBase && (
          <Text style={styles.serverStatusText}>
            Server status: {serverHealth ? 'reachable' : 'unknown'}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  darkBackground: { backgroundColor: '#121212' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F5' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#4CAF50', textAlign: 'center', marginBottom: 20 },
  darkText: { color: '#FFF' },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  darkSubText: { color: '#AAA' },
  loadingText: { marginTop: 12, fontSize: 14, color: '#666' },
  statusBanner: { backgroundColor: '#FFF', borderColor: '#E0E0E0', borderWidth: 1, borderRadius: 8, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusText: { flex: 1, fontSize: 12, color: '#666' },
  checkServerButton: { backgroundColor: '#4CAF50', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12 },
  checkServerButtonText: { color: '#FFF', fontSize: 12, fontWeight: 'semibold' },
  regionSelection: { marginBottom: 16 },
  regionLabel: { fontSize: 12, fontWeight: 'semibold', color: '#333', marginBottom: 8 },
  regionPickerContainer: { backgroundColor: '#FFF', borderRadius: 8, borderColor: '#E0E0E0', borderWidth: 1 },
  regionPicker: { backgroundColor: '#FFF' },
  locationToggle: { marginBottom: 16 },
  locationButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 16, borderWidth: 2 },
  locationButtonActive: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
  locationButtonInactive: { backgroundColor: '#F0F0F0', borderColor: '#CCC' },
  locationButtonText: { marginLeft: 8, fontSize: 14, fontWeight: 'semibold' },
  locationButtonTextActive: { color: '#FFF' },
  locationButtonTextInactive: { color: '#4CAF50' },
  locationCoords: { fontSize: 12, color: '#666', textAlign: 'center', marginTop: 8 },
  weatherMetrics: { backgroundColor: '#FFF', borderRadius: 8, borderColor: '#E0E0E0', borderWidth: 1, padding: 16, marginBottom: 16 },
  weatherTitle: { fontSize: 12, fontWeight: 'semibold', color: '#333', marginBottom: 12 },
  weatherRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  weatherLabel: { fontSize: 12, color: '#666' },
  weatherValue: { fontSize: 12, fontWeight: 'semibold', color: '#333' },
  recommendButton: { borderRadius: 8, paddingVertical: 12, marginBottom: 16, alignItems: 'center' },
  recommendButtonLoading: { backgroundColor: '#4CAF50' },
  recommendButtonActive: { backgroundColor: '#4CAF50' },
  recommendButtonText: { color: '#FFF', fontSize: 14, fontWeight: 'semibold' },
  modelOutput: { backgroundColor: '#FFF', borderRadius: 8, borderColor: '#E0E0E0', borderWidth: 1, padding: 16, marginBottom: 16 },
  modelOutputTitle: { fontSize: 12, fontWeight: 'semibold', color: '#333', marginBottom: 12 },
  predictedCropsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  predictedCropBadge: { backgroundColor: '#E8F5E9', borderColor: '#C8E6C9', borderWidth: 1, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, marginRight: 8, marginBottom: 8 },
  predictedCropText: { color: '#2E7D32', fontSize: 12, fontWeight: 'semibold', textAlign: 'center' },
  noRecommendationsText: { fontSize: 12, textAlign: 'center', color: '#AAA', italic: true },
  errorMessage: { backgroundColor: '#FFEBEE', borderColor: '#FFCDD2', borderWidth: 1, borderRadius: 8, padding: 16, marginBottom: 16 },
  errorText: { color: '#C62828', fontSize: 12 },
  recommendationItem: { backgroundColor: '#FFF', borderRadius: 8, borderColor: '#E0E0E0', borderWidth: 1, padding: 16, marginBottom: 12 },
  recommendationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  recommendationCrop: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  confidenceBadge: { backgroundColor: '#E8F5E9', borderRadius: 16, paddingVertical: 4, paddingHorizontal: 12 },
  confidenceText: { color: '#2E7D32', fontSize: 12, fontWeight: 'semibold' },
  confidenceBarContainer: { height: 4, backgroundColor: '#F0F0F0', borderRadius: 2, overflow: 'hidden', marginBottom: 4 },
  confidenceBar: { height: '100%', borderRadius: 2 },
  recommendationLabel: { fontSize: 12, color: '#666', italic: true },
  emptyState: { flex: 1, alignItems: 'center', paddingTop: 40, paddingBottom: 20 },
  emptyStateIcon: { fontSize: 48, color: '#E0E0E0', marginBottom: 8 },
  emptyStateText: { fontSize: 14, color: '#666', textAlign: 'center' },
  infoPanel: { backgroundColor: '#F1F8E9', borderRadius: 8, borderColor: '#C8E6C9', borderWidth: 1, padding: 16, marginTop: 16 },
  infoTitle: { fontSize: 12, fontWeight: 'semibold', color: '#2E7D32', marginBottom: 8 },
  infoText: { fontSize: 12, color: '#666', lineHeight: 18 },
  readyInputsText: { fontSize: 12, color: '#2E7D32', marginTop: 8 },
  serverStatusText: { fontSize: 12, color: '#2E7D32', marginTop: 4 },
});
