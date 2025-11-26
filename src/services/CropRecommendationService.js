// Remote CropRecommendationService.js
// Calls Flask backend (/predict) via ngrok. No on-device TFJS.

import { getWeatherData } from './WeatherService';

// Leave empty for you to paste the https ngrok URL
export const NGROK_BASE_URL = 'https://ml-model-crop-recommendations-for-farmer.onrender.com';

const FEATURES = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'];

class CropRecommendationService {
  constructor() {
    this.labels = [];
    this.fallbackDefaults = [85, 42, 45, 27.0, 75.0, 6.5, 1000.0];
    // Popular Indian soil types with illustrative average values (N,P,K in kg/ha equivalent; pH approximate)
    // These are fixed representative midpoints for demo purposes.
    this.regionalSoilData = {
      alluvial: { N: 65.0, P: 30.0, K: 55.0, pH: 6.8 },
      black:    { N: 80.0, P: 40.0, K: 70.0, pH: 7.5 },
      red:      { N: 55.0, P: 25.0, K: 45.0, pH: 6.0 },
      laterite: { N: 50.0, P: 20.0, K: 40.0, pH: 5.5 },
      desert:   { N: 40.0, P: 15.0, K: 30.0, pH: 8.0 },
    };
  }

  // Stubs to keep current screen lifecycle unchanged
  async initializeTensorFlow() {
    console.log('Using remote backend for crop recommendations (no TFJS).');
    return true;
  }

  async loadModel() {
    // Try loading labels for nicer UI (optional)
    try {
      const base = this._getBase();
      const res = await fetch(`${base}/labels`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.labels)) this.labels = data.labels;
      }
    } catch (e) {
      // ignore label fetch errors
    }
    return true;
  }

  _getBase() {
    const base = (NGROK_BASE_URL || '').trim();
    if (!base || !base.startsWith('https://')) {
      throw new Error('Please set NGROK_BASE_URL to your https ngrok URL');
    }
    return base;
  }

  // Returns base URL or empty string (no throw) for UI hints
  getBaseUrl() {
    return (NGROK_BASE_URL || '').trim();
  }

  async health() {
    const base = this._getBase();
    const res = await fetch(`${base}/health`);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Health check failed ${res.status}: ${text}`);
    }
    return res.json();
  }

  async _predictWithFeatures(features, topK = 4) {
    const base = this._getBase();
    const payload = {};
    // Accept array [N,P,K,temp,humidity,ph,rainfall] or object with keys
    if (Array.isArray(features)) {
      if (features.length !== 7) throw new Error('features array must have 7 elements');
      FEATURES.forEach((k, i) => (payload[k] = features[i]));
    } else if (typeof features === 'object' && features) {
      FEATURES.forEach((k) => {
        if (features[k] == null) throw new Error(`Missing feature ${k}`);
        payload[k] = features[k];
      });
    } else {
      throw new Error('features must be an array of 7 numbers or an object');
    }

    payload.top_k = Math.min(Math.max(parseInt(topK || 3, 10), 1), 4);

    // Debug: log outbound request details
    console.log('Crop /predict request →', { base, payload, topK: payload.top_k });

    const resp = await fetch(`${base}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`Server error ${resp.status}: ${text}`);
    }
    const json = await resp.json();
    // Debug: log inbound response
    console.log('Crop /predict response ←', json);
    return json;
  }

  async getWeatherBasedParameters(lat, lon) {
    try {
      const weatherData = await getWeatherData(lat, lon);
      const climaticZone = this.determineClimaticZone(weatherData.temp, lat);
      const soilData = this.regionalSoilData[climaticZone];
      const temperature = weatherData.temp;
      const humidity = weatherData.humidity;
      const rainfall = this.estimateRainfall(weatherData.description, humidity);
      const { N, P, K, pH } = soilData;
      return [N, P, K, temperature, humidity, pH, rainfall];
    } catch (error) {
      console.error('Weather fetch failed, using fallback parameters:', error);
      return this.fallbackDefaults;
    }
  }

  determineClimaticZone(temp, lat) {
    if (lat >= 8 && lat <= 37) {
      if (temp >= 30) return 'tropical';
      if (temp >= 25) return 'subtropical';
      if (temp >= 15) return 'temperate';
      return 'temperate';
    }
    if (Math.abs(lat) < 23.5 && temp >= 25) return 'coastal';
    if (temp >= 35) return 'arid';
    return 'subtropical';
  }

  estimateRainfall(description, humidity) {
    const desc = (description || '').toLowerCase();
    let rainfall = (humidity / 100) * 500;
    if (desc.includes('rain') || desc.includes('drizzle')) rainfall += 200;
    else if (desc.includes('thunderstorm') || desc.includes('storm')) rainfall += 400;
    else if (desc.includes('clear') || desc.includes('sunny')) rainfall = Math.max(50, rainfall * 0.3);
    else if (desc.includes('cloud')) rainfall += 100;
    return Math.round(Math.max(50, Math.min(2500, rainfall)));
  }

  randomInRange(min, max) {
    return Math.round(min + Math.random() * (max - min));
  }

  /**
   * Recommend crops using selected soil type and location weather for temp/humidity/rainfall.
   * region: one of alluvial|black|red|laterite|desert
   */
  async recommendCrops(region, lat, lon, options = {}) {
    const { topK = 5, confidenceThreshold = 0.01 } = options;
    if (!region || !this.regionalSoilData[region]) {
      throw new Error('Please select a valid region');
    }
    if (typeof lat !== 'number' || typeof lon !== 'number') {
      throw new Error('Valid latitude and longitude required for weather parameters');
    }
    // Fetch weather
    const weather = await getWeatherData(lat, lon);
    const soil = this.regionalSoilData[region];
    // Deterministic soil values (midpoints already stored)
    const { N, P, K, pH } = soil;
    const temperature = weather.temp;
    const humidity = weather.humidity;
    const rainfall = weather.rainfall; // already derived in WeatherService
    const parameters = [N, P, K, temperature, humidity, pH, rainfall];
    // Debug: log parameters going to API
    console.log('recommendCrops parameters →', { region, lat, lon, parameters, topK });
    const data = await this._predictWithFeatures(parameters, topK);
    // Debug: log raw API data for UI mapping
    console.log('recommendCrops apiData ←', data);
    const result = this._toScreenResult(data, `${region}:${lat.toFixed(2)},${lon.toFixed(2)}`, confidenceThreshold);
    return { ...result, parameters: { N, P, K, pH, temperature, humidity, rainfall } };
  }

  _toScreenResult(apiData, region, confidenceThreshold = 0.01) {
    // Pass-through behavior: do not invent results or filter them out.
    // Handle two shapes: structured {recommendations:[{label,probability}]} or array of strings.

    let recs = [];
    if (apiData && Array.isArray(apiData.recommendations)) {
      recs = apiData.recommendations.map((r) => ({
        crop: r.label,
        confidence: typeof r.probability === 'number'
          ? parseFloat((r.probability * 100).toFixed(2))
          : undefined,
      }));
      // If confidences exist, keep order as provided (already top-k) without filtering.
    } else if (Array.isArray(apiData)) {
      // Backend returned ["pomegranate","mango",...]
      recs = apiData.map((label) => ({ crop: String(label), confidence: undefined }));
    }

    const hasConfidence = recs.some((r) => typeof r.confidence === 'number' && !Number.isNaN(r.confidence));
    // Do not filter; preserve incoming order. Sort only if confidences exist and are meaningful.
    const ordered = hasConfidence ? [...recs].sort((a, b) => (b.confidence || 0) - (a.confidence || 0)) : recs;
    const best = ordered[0] || { crop: '', confidence: undefined };

    return {
      region,
      bestCrop: best.crop,
      confidence: best.confidence,
      isConfident: hasConfidence ? (best.confidence || 0) >= 10 : true,
      recommendations: ordered,
    };
  }

  async getSupportedCrops() {
    try {
      const base = this._getBase();
      const res = await fetch(`${base}/labels`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.labels)) this.labels = data.labels;
      }
    } catch (e) {
      // ignore
    }
    return Array.isArray(this.labels) ? [...this.labels] : [];
  }

  disposeModel() {
    // no-op for remote backend
  }
}

export default new CropRecommendationService();