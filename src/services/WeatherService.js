import { WEATHER_API_KEY } from '../config/constants';

const BASE_URL = 'https://api.openweathermap.org/data/2.5';

export const getWeatherData = async (lat, lon) => {
  try {
    const response = await fetch(
      `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`
    );
    const data = await response.json();

    // Extract rainfall (mm) if available (1h preferred, then 3h); fall back to heuristic
    let rainfall = null;
    if (data.rain) {
      rainfall = data.rain['1h'] ?? data.rain['3h'] ?? null;
    }
    if (rainfall == null) {
      // Heuristic: scale humidity to a nominal rainfall band (0-50mm) for lack of data
      rainfall = Math.round((data.main.humidity / 100) * 50);
    }

    return {
      name: data.name,
      temp: data.main.temp,
      description: data.weather[0].description,
      humidity: data.main.humidity,
      rainfall,
      windSpeed: data.wind.speed,
      icon: getWeatherIcon(data.weather[0].main),
      alerts: checkAlerts(data)
    };
  } catch (error) {
    throw new Error('Failed to fetch weather data');
  }
};

const getWeatherIcon = (condition) => {
  const icons = {
    Clear: 'sunny-outline',
    Clouds: 'cloud-outline',
    Rain: 'rainy-outline',
    Thunderstorm: 'thunderstorm-outline',
    Snow: 'snow-outline'
  };
  return icons[condition] || 'cloud-outline';
};

const checkAlerts = (data) => {
  const alerts = [];
  // Push translation keys so UI can localize alerts
  if (data.main.temp > 40) alerts.push('weather.alerts.extremeHeat');
  if (data.main.temp < 5) alerts.push('weather.alerts.coldWave');
  if (data.wind.speed > 30) alerts.push('weather.alerts.highWind');
  return alerts;
};
