import Constants from 'expo-constants'; 

import { API_BASE_URL as ENV_API_BASE_URL, WEATHER_API_KEY as ENV_WEATHER_API_KEY } from '@env';

export const API_BASE_URL = ENV_API_BASE_URL || 'https://api.smartfarmassist.com';
export const WEATHER_API_KEY = ENV_WEATHER_API_KEY;
