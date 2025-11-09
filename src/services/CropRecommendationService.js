// CropRecommendationService.js
// Service for loading and running TensorFlow.js crop recommendation model

import * as tf from '@tensorflow/tfjs';
import { bundleResourceIO } from '@tensorflow/tfjs-react-native';
import { getWeatherData } from './WeatherService';

// Import model files from assets
let modelJSON = null;
let modelWeights = null;
let cropLabels = null;

try {
  modelJSON = require('../assets/recommendations/model.json');
  modelWeights = require('../assets/recommendations/group1-shard1of1.bin');
  cropLabels = require('../assets/recommendations/label_classes.json');
} catch (error) {
  console.error('Failed to load crop recommendation model files:', error);
}

class CropRecommendationService {
  constructor() {
    this.model = null;
    this.isModelLoaded = false;
    this.labels = cropLabels || [];
    
    // Default agricultural parameters as fallback when weather data is unavailable
    // Format: [N, P, K, temperature, humidity, pH, rainfall]
    this.fallbackDefaults = [85, 42, 45, 27.0, 75.0, 6.5, 1000.0];
    
    // Regional soil composition data for N, P, K, pH estimates
    this.regionalSoilData = {
      // Soil nutrient ranges for different climatic zones
      'tropical': { N: [70, 90], P: [30, 45], K: [50, 70], pH: [5.5, 6.5] },
      'subtropical': { N: [80, 110], P: [35, 50], K: [40, 60], pH: [6.0, 7.0] },
      'arid': { N: [90, 130], P: [45, 65], K: [35, 50], pH: [7.0, 8.0] },
      'temperate': { N: [95, 120], P: [50, 70], K: [30, 45], pH: [6.5, 7.5] },
      'coastal': { N: [60, 85], P: [25, 40], K: [55, 75], pH: [5.0, 6.0] }
    };
  }

  /**
   * Initialize TensorFlow and load the crop recommendation model
   * @returns {Promise<boolean>} Returns true if model loaded successfully
   */
  async initializeTensorFlow() {
    try {
      await tf.ready();
      
      // Try to set backend for better performance
      try {
        if (tf.setBackend) {
          const ok = await tf.setBackend('rn-webgl');
          console.log('tf.setBackend rn-webgl ->', ok);
        }
      } catch (be) {
        console.warn('Could not set rn-webgl backend, using default:', be.message || be);
      }

      console.log('TensorFlow.js ready for crop recommendations');
      return true;
    } catch (error) {
      console.error('Error initializing TensorFlow:', error);
      throw error;
    }
  }

  /**
   * Load the crop recommendation model from bundled assets
   * @returns {Promise<void>}
   */
  async loadModel() {
    try {
      if (this.isModelLoaded) {
        console.log('Crop recommendation model already loaded');
        return;
      }

      console.log('Loading crop recommendation model from assets...');
      
      if (!modelJSON || !modelWeights) {
        throw new Error('Crop model files not found. Check src/assets/recommendations/');
      }

      this.model = await tf.loadLayersModel(bundleResourceIO(modelJSON, modelWeights));
      
      // Verify model input shape (should be [null, 7])
      const inputShape = this.model.inputs && this.model.inputs[0] && this.model.inputs[0].shape;
      if (inputShape && inputShape.length >= 2) {
        this.expectedInputSize = inputShape[1] || 7;
        console.log('Model expected input shape:', inputShape, '=> using', this.expectedInputSize, 'features');
      } else {
        this.expectedInputSize = 7;
      }

      // Verify output classes match labels
      const outputShape = this.model.outputs && this.model.outputs[0] && this.model.outputs[0].shape;
      if (outputShape && outputShape.length >= 2) {
        this.numClasses = outputShape[1] || this.labels.length;
        console.log('Model output shape:', outputShape, '=> numClasses =', this.numClasses);
        
        if (this.labels.length !== this.numClasses) {
          console.warn(`Label count (${this.labels.length}) does not match model output classes (${this.numClasses})`);
        }
      }

      this.isModelLoaded = true;
      console.log('Crop recommendation model loaded successfully');
      console.log('Available crops:', this.labels.length);
    } catch (error) {
      console.error('Error loading crop recommendation model:', error);
      this.isModelLoaded = false;
      throw error;
    }
  }

  /**
   * Get agricultural parameters from real-time weather data
   * @param {number} lat - Latitude coordinate
   * @param {number} lon - Longitude coordinate
   * @returns {Promise<number[]>} Array of 7 agricultural parameters [N, P, K, temp, humidity, pH, rainfall]
   */
  async getWeatherBasedParameters(lat, lon) {
    try {
      // Get current weather data
      const weatherData = await getWeatherData(lat, lon);
      console.log('Weather data received:', weatherData);

      // Determine climatic zone based on temperature and location
      const climaticZone = this.determineClimaticZone(weatherData.temp, lat);
      const soilData = this.regionalSoilData[climaticZone];

      // Extract weather parameters
      const temperature = weatherData.temp;
      const humidity = weatherData.humidity;

      // Estimate rainfall from weather conditions (simplified approach)
      const rainfall = this.estimateRainfall(weatherData.description, humidity);

      // Generate soil nutrient estimates based on climatic zone
      const N = this.randomInRange(soilData.N[0], soilData.N[1]);
      const P = this.randomInRange(soilData.P[0], soilData.P[1]);
      const K = this.randomInRange(soilData.K[0], soilData.K[1]);
      const pH = this.randomInRange(soilData.pH[0], soilData.pH[1]);

      const parameters = [N, P, K, temperature, humidity, pH, rainfall];
      console.log('Generated agricultural parameters:', parameters);
      
      return parameters;
    } catch (error) {
      console.error('Error fetching weather data, using fallback parameters:', error);
      return this.fallbackDefaults;
    }
  }

  /**
   * Determine climatic zone based on temperature and latitude
   * @param {number} temp - Temperature in Celsius
   * @param {number} lat - Latitude
   * @returns {string} Climatic zone
   */
  determineClimaticZone(temp, lat) {
    // Simplified climatic zone classification
    if (lat >= 8 && lat <= 37) { // India's latitude range
      if (temp >= 30) return 'tropical';
      if (temp >= 25) return 'subtropical';
      if (temp >= 15) return 'temperate';
      return 'temperate';
    }
    
    // For coastal areas (simplified)
    if (Math.abs(lat) < 23.5 && temp >= 25) return 'coastal';
    
    // Arid classification based on high temp and low humidity would need humidity data
    if (temp >= 35) return 'arid';
    
    return 'subtropical'; // Default fallback
  }

  /**
   * Estimate rainfall from weather description and humidity
   * @param {string} description - Weather description
   * @param {number} humidity - Humidity percentage
   * @returns {number} Estimated rainfall in mm
   */
  estimateRainfall(description, humidity) {
    const desc = description.toLowerCase();
    
    // Base rainfall estimate from humidity
    let rainfall = (humidity / 100) * 500; // Base range 0-500mm
    
    // Adjust based on weather conditions
    if (desc.includes('rain') || desc.includes('drizzle')) {
      rainfall += 200;
    } else if (desc.includes('thunderstorm') || desc.includes('storm')) {
      rainfall += 400;
    } else if (desc.includes('clear') || desc.includes('sunny')) {
      rainfall = Math.max(50, rainfall * 0.3);
    } else if (desc.includes('cloud')) {
      rainfall += 100;
    }
    
    // Seasonal adjustment (simplified - in real scenario, you'd use historical data)
    return Math.round(Math.max(50, Math.min(2500, rainfall)));
  }

  /**
   * Generate random number within range
   * @param {number} min - Minimum value
   * @param {number} max - Maximum value
   * @returns {number} Random number in range
   */
  randomInRange(min, max) {
    return Math.round(min + Math.random() * (max - min));
  }

  /**
   * Recommend crops based on location coordinates (uses real-time weather data)
   * @param {number} lat - Latitude coordinate
   * @param {number} lon - Longitude coordinate
   * @param {Object} options - Configuration options
   * @param {number} options.topK - Number of top recommendations to return (default 5)
   * @param {number} options.confidenceThreshold - Minimum confidence threshold (default 0.01)
   * @returns {Promise<Object>} Prediction results with crop recommendations
   */
  async recommendCropsForLocation(lat, lon, options = {}) {
    const { topK = 5, confidenceThreshold = 0.01 } = options;

    try {
      if (!this.isModelLoaded) {
        throw new Error('Crop recommendation model not loaded. Call loadModel() first.');
      }

      if (typeof lat !== 'number' || typeof lon !== 'number') {
        throw new Error('Valid latitude and longitude coordinates are required');
      }

      console.log('Getting crop recommendations for location:', lat, lon);

      // Get agricultural parameters from real-time weather data
      const parameters = await this.getWeatherBasedParameters(lat, lon);
      console.log('Using weather-based parameters:', parameters);

      // Convert parameters to tensor
      const inputTensor = tf.tensor2d([parameters], [1, this.expectedInputSize]);

      // Run prediction
      const outputTensor = tf.tidy(() => {
        return this.model.predict(inputTensor);
      });

      const predictions = await outputTensor.data();

      // Clean up tensors
      outputTensor.dispose();
      inputTensor.dispose();

      // Process predictions
      const result = this.processPredictions(
        Array.from(predictions),
        `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
        topK,
        confidenceThreshold
      );

      console.log('Crop recommendation result:', result);
      return result;
    } catch (error) {
      console.error('Error during crop recommendation:', error);
      throw error;
    }
  }

  /**
   * Recommend crops based on region name (fallback method)
   * @param {string} region - Region name
   * @param {Object} options - Configuration options
   * @returns {Promise<Object>} Prediction results with crop recommendations
   */
  async recommendCropsByRegion(region, options = {}) {
    try {
      console.log('Using fallback region-based recommendation for:', region);
      
      // Use fallback parameters when no location data is available
      const parameters = this.fallbackDefaults;
      console.log('Using fallback parameters:', parameters);

      const inputTensor = tf.tensor2d([parameters], [1, this.expectedInputSize]);
      const outputTensor = tf.tidy(() => {
        return this.model.predict(inputTensor);
      });

      const predictions = await outputTensor.data();
      outputTensor.dispose();
      inputTensor.dispose();

      const result = this.processPredictions(
        Array.from(predictions),
        region,
        options.topK || 5,
        options.confidenceThreshold || 0.01
      );

      return result;
    } catch (error) {
      console.error('Error during region-based crop recommendation:', error);
      throw error;
    }
  }

  /**
   * Process raw model predictions into crop recommendations
   * @param {number[]} predictions - Raw prediction array from model
   * @param {string} region - Original region input
   * @param {number} topK - Number of top recommendations
   * @param {number} confidenceThreshold - Minimum confidence threshold
   * @returns {Object} Processed recommendations with crop names and confidence
   */
  processPredictions(predictions, region, topK = 5, confidenceThreshold = 0.01) {
    try {
      // Create array of [crop, confidence] pairs
      const cropPredictions = predictions.map((confidence, index) => ({
        crop: this.getCropLabel(index),
        confidence: parseFloat((confidence * 100).toFixed(2)),
        index
      }));

      // Filter by confidence threshold and sort by confidence descending
      const filteredPredictions = cropPredictions
        .filter(pred => pred.confidence >= (confidenceThreshold * 100))
        .sort((a, b) => b.confidence - a.confidence);

      // Get top K recommendations
      const topRecommendations = filteredPredictions.slice(0, topK);

      // Get the best recommendation
      const bestRecommendation = topRecommendations[0] || {
        crop: 'No suitable crop found',
        confidence: 0
      };

      return {
        region: region,
        bestCrop: bestRecommendation.crop,
        confidence: bestRecommendation.confidence,
        isConfident: bestRecommendation.confidence >= 10, // 10% threshold for "confident"
        recommendations: topRecommendations,
        allPredictions: cropPredictions.sort((a, b) => b.confidence - a.confidence)
      };
    } catch (error) {
      console.error('Error processing crop predictions:', error);
      throw error;
    }
  }

  /**
   * Map prediction index to crop label
   * @param {number} index - Prediction index
   * @returns {string} Crop name
   */
  getCropLabel(index) {
    try {
      if (this.labels && Array.isArray(this.labels) && this.labels[index]) {
        return this.labels[index];
      }
      return `Crop ${index + 1}`;
    } catch (e) {
      return 'Unknown crop';
    }
  }

  /**
   * Get list of all supported crops
   * @returns {string[]} Array of crop names
   */
  getSupportedCrops() {
    return this.labels && Array.isArray(this.labels) ? [...this.labels] : [];
  }

  /**
   * Get list of supported climatic zones
   * @returns {string[]} Array of climatic zone names
   */
  getSupportedClimaticZones() {
    return Object.keys(this.regionalSoilData);
  }

  /**
   * Dispose loaded model and free memory
   */
  disposeModel() {
    try {
      if (this.model) {
        if (typeof this.model.dispose === 'function') {
          this.model.dispose();
        }
        this.model = null;
      }
      this.isModelLoaded = false;
      
      // Clean up TensorFlow variables
      try {
        if (tf && tf.engine && typeof tf.engine().disposeVariables === 'function') {
          tf.engine().disposeVariables();
        }
      } catch (e) {
        // ignore cleanup errors
      }
      
      console.log('Crop recommendation model disposed');
    } catch (err) {
      console.warn('Error disposing crop recommendation model:', err);
    }
  }
}

// Export singleton instance
export default new CropRecommendationService();