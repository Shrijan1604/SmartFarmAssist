import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, ScrollView, FlatList, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import CropRecommendationService from '../services/CropRecommendationService';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';

export default function CropSuggestScreen() {
  const { theme } = useThemeNW();
  const { t } = useTranslation();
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
      setPredictedCrops(result.predicted_crops || []);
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
      <Text style={[styles.title, isDarkMode && styles.darkText]}>{t('screen.cropRecommend.title')}</Text>
      <Text style={[styles.subtitle, isDarkMode && styles.darkSubText]}>
        Select region (soil N/P/K/pH) and Location for live temperature, humidity & rainfall.
      </Text>

      <View style={[styles.statusBanner, isDarkMode && styles.darkStatusBanner]}>
        <Text style={[styles.statusText, isDarkMode && styles.darkStatusText]}>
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
        <Text style={[styles.regionLabel, isDarkMode && styles.darkText]}>
          Region (Soil Profile)
        </Text>
        <View style={[styles.regionPickerContainer, isDarkMode && styles.darkRegionPickerContainer]}>
          <Picker
            selectedValue={selectedRegion}
            onValueChange={(val) => setSelectedRegion(val)}
            enabled={!loading}
            style={[styles.regionPicker, isDarkMode && styles.darkRegionPicker]}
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
            useLocation ? styles.locationButtonActive : styles.locationButtonInactive,
            isDarkMode && useLocation && styles.darkLocationButtonActive,
            isDarkMode && !useLocation && styles.darkLocationButtonInactive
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
          <Text style={[styles.locationCoords, isDarkMode && styles.darkLocationCoords]}>
            📍 Lat: {location.latitude.toFixed(2)}, Lon: {location.longitude.toFixed(2)}
          </Text>
        )}
      </View>

      {/* Weather Metrics */}
      {useLocation && weather && (
        <View style={[styles.weatherMetrics, isDarkMode && styles.darkWeatherMetrics]}>
          <Text style={[styles.weatherTitle, isDarkMode && styles.darkText]}>
            Live Weather Parameters
          </Text>
          <View style={styles.weatherRow}>
            <Text style={[styles.weatherLabel, isDarkMode && styles.darkWeatherLabel]}>Temperature:</Text>
            <Text style={[styles.weatherValue, isDarkMode && styles.darkText]}>{weather.temp}°C</Text>
          </View>
          <View style={styles.weatherRow}>
            <Text style={[styles.weatherLabel, isDarkMode && styles.darkWeatherLabel]}>Humidity:</Text>
            <Text style={[styles.weatherValue, isDarkMode && styles.darkText]}>{weather.humidity}%</Text>
          </View>
          <View style={styles.weatherRow}>
            <Text style={[styles.weatherLabel, isDarkMode && styles.darkWeatherLabel]}>Rainfall:</Text>
            <Text style={[styles.weatherValue, isDarkMode && styles.darkText]}>{weather.rainfall} mm</Text>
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
            {t('screen.cropRecommend.getRecommendations')}
          </Text>
        )}
      </TouchableOpacity>

      {/* Model Output (Top 4 from /predict) */}
      <View style={[styles.modelOutput, isDarkMode && styles.darkModelOutput]}>
        <Text style={[styles.modelOutputTitle, isDarkMode && styles.darkText]}>
          Model Output (Top 4)
        </Text>
        {predictedCrops && predictedCrops.length > 0 ? (
          <View style={styles.predictedCropsContainer}>
            {predictedCrops.map((c, i) => (
              <View key={`${c}-${i}`} style={[styles.predictedCropBadge, isDarkMode && styles.darkPredictedCropBadge]}>
                <Text style={[styles.predictedCropText, isDarkMode && styles.darkPredictedCropText]}>
                  {c}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[styles.noRecommendationsText, isDarkMode && styles.darkNoRecommendationsText]}>
            Run a recommendation to see crops here.
          </Text>
        )}
      </View>

      {/* Error Message */}
      {error && (
        <View style={[styles.errorMessage, isDarkMode && styles.darkErrorMessage]}>
          <Text style={[styles.errorText, isDarkMode && styles.darkErrorText]}>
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
          <View style={[styles.recommendationItem, isDarkMode && styles.darkRecommendationItem]}>
            <View style={styles.recommendationHeader}>
              <Text style={[styles.recommendationCrop, isDarkMode && styles.darkText]}>
                {item.crop}
              </Text>
              <View style={[styles.confidenceBadge, isDarkMode && styles.darkConfidenceBadge]}>
                <Text style={[styles.confidenceText, isDarkMode && styles.darkConfidenceText]}>
                  {item.confidence}% 
                </Text>
              </View>
            </View>
            <View style={[styles.confidenceBarContainer, isDarkMode && styles.darkConfidenceBarContainer]}>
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
            <Text style={[styles.recommendationLabel, isDarkMode && styles.darkRecommendationLabel]}>
              {item.confidence >= 10 ? 'Highly Recommended' : 'Moderate Match'}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          !loading && recommendations.length === 0 && !error ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>🌱</Text>
              <Text style={[styles.emptyStateText, isDarkMode && styles.darkEmptyStateText]}>
                Enter your region to get crop recommendations
              </Text>
            </View>
          ) : null
        }
      />

      {/* Information Panel */}
      <View style={[styles.infoPanel, isDarkMode && styles.darkInfoPanel]}>
        <Text style={[styles.infoTitle, isDarkMode && styles.darkInfoTitle]}>
          ℹ️ How It Works
        </Text>
        <Text style={[styles.infoText, isDarkMode && styles.darkInfoText]}>
          Choose a region to set soil nutrients (N/P/K) and pH. Grant location access to fetch live temperature, humidity and rainfall via the weather API. We combine these 7 inputs and query the backend model through ngrok.
        </Text>
        {!!selectedRegion && weather && (
          <Text style={[styles.readyInputsText, isDarkMode && styles.darkReadyInputsText]}>
            Inputs ready: Region + Weather collected.
          </Text>
        )}
        {!!serverBase && (
          <Text style={[styles.serverStatusText, isDarkMode && styles.darkServerStatusText]}>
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
  darkStatusBanner: { backgroundColor: '#1E1E1E', borderColor: '#333' },
  statusText: { flex: 1, fontSize: 12, color: '#666' },
  darkStatusText: { color: '#AAA' },
  checkServerButton: { backgroundColor: '#4CAF50', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12 },
  checkServerButtonText: { color: '#FFF', fontSize: 12, fontWeight: 'semibold' },
  regionSelection: { marginBottom: 16 },
  regionLabel: { fontSize: 12, fontWeight: 'semibold', color: '#333', marginBottom: 8 },
  regionPickerContainer: { backgroundColor: '#FFF', borderRadius: 8, borderColor: '#E0E0E0', borderWidth: 1 },
  darkRegionPickerContainer: { backgroundColor: '#1E1E1E', borderColor: '#333' },
  regionPicker: { backgroundColor: '#FFF' },
  darkRegionPicker: { backgroundColor: '#1E1E1E', color: '#FFF' },
  locationToggle: { marginBottom: 16 },
  locationButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 16, borderWidth: 2 },
  locationButtonActive: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
  locationButtonInactive: { backgroundColor: '#F0F0F0', borderColor: '#CCC' },
  darkLocationButtonActive: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
  darkLocationButtonInactive: { backgroundColor: '#2A2A2A', borderColor: '#444' },
  locationButtonText: { marginLeft: 8, fontSize: 14, fontWeight: 'semibold' },
  locationButtonTextActive: { color: '#FFF' },
  locationButtonTextInactive: { color: '#4CAF50' },
  locationCoords: { fontSize: 12, color: '#666', textAlign: 'center', marginTop: 8 },
  darkLocationCoords: { color: '#AAA' },
  weatherMetrics: { backgroundColor: '#FFF', borderRadius: 8, borderColor: '#E0E0E0', borderWidth: 1, padding: 16, marginBottom: 16 },
  darkWeatherMetrics: { backgroundColor: '#1E1E1E', borderColor: '#333' },
  weatherTitle: { fontSize: 12, fontWeight: 'semibold', color: '#333', marginBottom: 12 },
  weatherRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  weatherLabel: { fontSize: 12, color: '#666' },
  darkWeatherLabel: { color: '#AAA' },
  weatherValue: { fontSize: 12, fontWeight: 'semibold', color: '#333' },
  recommendButton: { borderRadius: 8, paddingVertical: 12, marginBottom: 16, alignItems: 'center' },
  recommendButtonLoading: { backgroundColor: '#4CAF50' },
  recommendButtonActive: { backgroundColor: '#4CAF50' },
  recommendButtonText: { color: '#FFF', fontSize: 14, fontWeight: 'semibold' },
  modelOutput: { backgroundColor: '#FFF', borderRadius: 8, borderColor: '#E0E0E0', borderWidth: 1, padding: 16, marginBottom: 16 },
  darkModelOutput: { backgroundColor: '#1E1E1E', borderColor: '#333' },
  modelOutputTitle: { fontSize: 12, fontWeight: 'semibold', color: '#333', marginBottom: 12 },
  predictedCropsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  predictedCropBadge: { backgroundColor: '#E8F5E9', borderColor: '#C8E6C9', borderWidth: 1, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, marginRight: 8, marginBottom: 8 },
  darkPredictedCropBadge: { backgroundColor: '#1B5E20', borderColor: '#2E7D32' },
  predictedCropText: { color: '#2E7D32', fontSize: 12, fontWeight: 'semibold', textAlign: 'center' },
  darkPredictedCropText: { color: '#81C784' },
  noRecommendationsText: { fontSize: 12, textAlign: 'center', color: '#AAA', fontStyle: 'italic' },
  darkNoRecommendationsText: { color: '#666' },
  errorMessage: { backgroundColor: '#FFEBEE', borderColor: '#FFCDD2', borderWidth: 1, borderRadius: 8, padding: 16, marginBottom: 16 },
  darkErrorMessage: { backgroundColor: '#5F1B1B', borderColor: '#7F2121' },
  errorText: { color: '#C62828', fontSize: 12 },
  darkErrorText: { color: '#FF8A80' },
  recommendationItem: { backgroundColor: '#FFF', borderRadius: 8, borderColor: '#E0E0E0', borderWidth: 1, padding: 16, marginBottom: 12 },
  darkRecommendationItem: { backgroundColor: '#1E1E1E', borderColor: '#333' },
  recommendationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  recommendationCrop: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  confidenceBadge: { backgroundColor: '#E8F5E9', borderRadius: 16, paddingVertical: 4, paddingHorizontal: 12 },
  darkConfidenceBadge: { backgroundColor: '#1B5E20' },
  confidenceText: { color: '#2E7D32', fontSize: 12, fontWeight: 'semibold' },
  darkConfidenceText: { color: '#81C784' },
  confidenceBarContainer: { height: 4, backgroundColor: '#F0F0F0', borderRadius: 2, overflow: 'hidden', marginBottom: 4 },
  darkConfidenceBarContainer: { backgroundColor: '#333' },
  confidenceBar: { height: '100%', borderRadius: 2 },
  recommendationLabel: { fontSize: 12, color: '#666', fontStyle: 'italic' },
  darkRecommendationLabel: { color: '#AAA' },
  emptyState: { flex: 1, alignItems: 'center', paddingTop: 40, paddingBottom: 20 },
  emptyStateIcon: { fontSize: 48, color: '#E0E0E0', marginBottom: 8 },
  emptyStateText: { fontSize: 14, color: '#666', textAlign: 'center' },
  darkEmptyStateText: { color: '#AAA' },
  infoPanel: { backgroundColor: '#F1F8E9', borderRadius: 8, borderColor: '#C8E6C9', borderWidth: 1, padding: 16, marginTop: 16 },
  darkInfoPanel: { backgroundColor: '#1B5E20', borderColor: '#2E7D32' },
  infoTitle: { fontSize: 12, fontWeight: 'semibold', color: '#2E7D32', marginBottom: 8 },
  darkInfoTitle: { color: '#81C784' },
  infoText: { fontSize: 12, color: '#666', lineHeight: 18 },
  darkInfoText: { color: '#AAA' },
  readyInputsText: { fontSize: 12, color: '#2E7D32', marginTop: 8 },
  darkReadyInputsText: { color: '#81C784' },
  serverStatusText: { fontSize: 12, color: '#2E7D32', marginTop: 4 },
  darkServerStatusText: { color: '#81C784' }
});
