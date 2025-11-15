import { API_BASE_URL as ENV_API_BASE_URL, WEATHER_API_KEY as ENV_WEATHER_API_KEY } from '@env';

// Fallback if API_BASE_URL is not defined in .env
export const API_BASE_URL = ENV_API_BASE_URL || 'https://api.smartfarmassist.com';
export const WEATHER_API_KEY = ENV_WEATHER_API_KEY;

// Helper to assert required Firebase env vars (optional use elsewhere)
export const requireEnv = (key: string, value: string | undefined) => {
  if (!value) {
    console.warn(`[env] Missing required environment variable: ${key}`);
  }
  return value;
};