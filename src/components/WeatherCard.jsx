import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const WeatherCard = ({ temperature, condition }) => {
  return (
    <View style={styles.card}>
      <Text style={styles.temperature}>{temperature}°C</Text>
      <Text style={styles.condition}>{condition}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 10,
    margin: 10,
    backgroundColor: '#e0f7fa',
    borderRadius: 5,
    alignItems: 'center',
  },
  temperature: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  condition: {
    fontSize: 16,
    color: '#00796b',
  },
});

export default WeatherCard;
