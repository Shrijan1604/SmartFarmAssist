import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra || {};

export const API_BASE_URL = extra.API_BASE_URL || 'https://api.smartfarmassist.com';
export const WEATHER_API_KEY = extra.WEATHER_API_KEY;
