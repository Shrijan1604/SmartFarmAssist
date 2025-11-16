import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { WEATHER_API_KEY } from '@env';
import { useThemeNW } from '../context/ThemeContextNativeWind';
import { useTranslation } from 'react-i18next';

export default function WeatherScreen() {
  const { theme } = useThemeNW();
  const { t } = useTranslation();
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWeather();
  }, []);

  const fetchWeather = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        alert(t('screen.weather.locationDenied'));
        setLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});

      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${location.coords.latitude}&lon=${location.coords.longitude}&appid=${WEATHER_API_KEY}&units=metric`;

      const response = await fetch(url);
      if (!response.ok) throw new Error(`API error: ${response.status}`);

      const data = await response.json();

      // Map OpenWeatherMap data to your UI format
      const weatherData = {
        name: data.name,
        temp: data.main.temp,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
        description: data.weather[0].description,
        icon: mapIcon(data.weather[0].icon),
        alerts: data.alerts ? data.alerts.map(a => a.event) : [],
      };

      setWeather(weatherData);
    } catch (error) {
      console.error('Weather fetch error:', error);
      alert(t('screen.weather.failedFetch'));
    } finally {
      setLoading(false);
    }
  };

  // Map OpenWeatherMap icon codes to Ionicons names (basic example)
  const mapIcon = (iconCode) => {
    if (iconCode.startsWith('01')) return 'sunny';
    if (iconCode.startsWith('02')) return 'partly-sunny';
    if (iconCode.startsWith('03') || iconCode.startsWith('04')) return 'cloudy';
    if (iconCode.startsWith('09') || iconCode.startsWith('10')) return 'rainy';
    if (iconCode.startsWith('11')) return 'thunderstorm';
    if (iconCode.startsWith('13')) return 'snow';
    if (iconCode.startsWith('50')) return 'cloud-outline'; // mist/fog
    return 'partly-sunny';
  };

  if (loading) {
    return (
      <View style={[styles.centered, theme === 'dark' ? styles.darkBg : null]}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={[styles.loadingText, theme === 'dark' ? styles.darkText : null]}>{t('screen.weather.fetchingWeather')}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, theme === 'dark' ? styles.darkBg : null]}>
      {weather && (
        <>
          <View style={[styles.currentWeather, theme === 'dark' ? styles.darkCard : null]}>
            <Text style={[styles.city, theme === 'dark' ? styles.darkText : null]}>{weather.name}</Text>
            <Ionicons name={weather.icon} size={80} color="#4CAF50" />
            <Text style={[styles.temp, theme === 'dark' ? { color: '#FFF' } : null]}>{Math.round(weather.temp)}°C</Text>
            <Text style={[styles.description, theme === 'dark' ? styles.darkText : null]}>{weather.description}</Text>
          </View>

          <View style={[styles.details, theme === 'dark' ? styles.darkCard : null]}>
            <View style={styles.detailItem}>
              <Ionicons name="water-outline" size={24} color="#2196F3" />
              <Text style={[styles.detailText, theme === 'dark' ? styles.darkText : null]}>{t('screen.weather.humidity')}: {weather.humidity}%</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="speedometer-outline" size={24} color="#FF9800" />
              <Text style={[styles.detailText, theme === 'dark' ? styles.darkText : null]}>{t('screen.weather.wind')}: {weather.windSpeed} km/h</Text>
            </View>
          </View>

          {weather.alerts && weather.alerts.length > 0 && (
            <View style={[styles.alertsContainer, theme === 'dark' ? styles.darkAlertContainer : null]}>
              <Text style={[styles.alertTitle, theme === 'dark' ? styles.darkText : null]}>{t('screen.weather.weatherAlerts')}</Text>
              {weather.alerts.map((alert, index) => (
                <Text key={index} style={[styles.alertText, theme === 'dark' ? styles.darkAlertText : null]}>{t(alert)}</Text>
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
  alertText: { fontSize: 14, color: '#333', marginVertical: 5 },
  darkBg: { backgroundColor: '#121212' },
  darkCard: { backgroundColor: '#1E1E1E' },
  darkText: { color: '#FFF' },
  darkAlertContainer: { backgroundColor: '#332701' },
  darkAlertText: { color: '#FFF' },
});
