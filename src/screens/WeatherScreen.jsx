import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { getWeatherData } from '../services/WeatherService';

export default function WeatherScreen() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWeather();
  }, []);

  const fetchWeather = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        alert('Location permission denied');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const data = await getWeatherData(location.coords.latitude, location.coords.longitude);
      setWeather(data);
    } catch (error) {
      console.error('Weather fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Fetching weather data...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {weather && (
        <>
          <View style={styles.currentWeather}>
            <Text style={styles.city}>{weather.name}</Text>
            <Ionicons name={weather.icon} size={80} color="#4CAF50" />
            <Text style={styles.temp}>{Math.round(weather.temp)}°C</Text>
            <Text style={styles.description}>{weather.description}</Text>
          </View>

          <View style={styles.details}>
            <View style={styles.detailItem}>
              <Ionicons name="water-outline" size={24} color="#2196F3" />
              <Text style={styles.detailText}>Humidity: {weather.humidity}%</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="speedometer-outline" size={24} color="#FF9800" />
              <Text style={styles.detailText}>Wind: {weather.windSpeed} km/h</Text>
            </View>
          </View>

          {weather.alerts && weather.alerts.length > 0 && (
            <View style={styles.alertsContainer}>
              <Text style={styles.alertTitle}>⚠ Weather Alerts</Text>
              {weather.alerts.map((alert, index) => (
                <Text key={index} style={styles.alertText}>{alert}</Text>
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 16, color: '#666' },
  currentWeather: { backgroundColor: '#FFF', padding: 30, alignItems: 'center', marginBottom: 20 },
  city: { fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
  temp: { fontSize: 48, fontWeight: 'bold', color: '#4CAF50' },
  description: { fontSize: 18, color: '#666', textTransform: 'capitalize' },
  details: { backgroundColor: '#FFF', padding: 20, marginHorizontal: 20, borderRadius: 8, marginBottom: 20 },
  detailItem: { flexDirection: 'row', alignItems: 'center', marginVertical: 10 },
  detailText: { marginLeft: 10, fontSize: 16 },
  alertsContainer: { backgroundColor: '#FFF3CD', padding: 15, margin: 20, borderRadius: 8 },
  alertTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  alertText: { fontSize: 14, color: '#333', marginVertical: 5 }
});
