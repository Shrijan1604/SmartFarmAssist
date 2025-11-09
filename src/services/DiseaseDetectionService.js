// DiseaseDetectionService.js
// Service for loading and running TensorFlow.js model predictions

import * as tf from '@tensorflow/tfjs';
import { bundleResourceIO, decodeJpeg } from '@tensorflow/tfjs-react-native';
import * as FileSystem from 'expo-file-system';

// Import model files from assets (preferred) or converted model folder as fallback
let modelJSON = null;
let modelWeights = null;
// Try assets/models first (this is the normal place for bundled assets)
modelJSON = require('../assets/models/model.json');
modelWeights = require('../assets/models/combined.bin');
// Optional labels file: try to load a labels.json (an array of human-friendly labels)
let modelLabels = null;
try {
  modelLabels = require('../assets/models/labels.json');
  if (modelLabels && modelLabels.default) modelLabels = modelLabels.default;
  if (!Array.isArray(modelLabels)) {
    console.warn('labels.json found but is not an array; ignoring.');
    modelLabels = null;
  }
} catch (e) {
  modelLabels = null;
}

class DiseaseDetectionService {
  constructor() {
    this.model = null;
    this.isModelLoaded = false;
    // Load any bundled labels (optional). This is filled from the top-level modelLabels if present.
    this.labels = modelLabels || null;
  }

  /**
   * Initialize TensorFlow and load the model
   * @returns {Promise<boolean>} Returns true if model loaded successfully
   */
  async initializeTensorFlow() {
    try {
      await tf.ready();
      // Try to set the rn-webgl backend for better performance on native devices.
      // Fall back silently if not available.
      try {
        if (tf.setBackend) {
          // setBackend may return a promise in some builds
          const ok = await tf.setBackend('rn-webgl');
          console.log('tf.setBackend rn-webgl ->', ok);
        }
      } catch (be) {
        console.warn('Could not set rn-webgl backend, continuing with default backend.', be.message || be);
      }

      console.log('TensorFlow.js ready');
      return true;
    } catch (error) {
      console.error('Error initializing TensorFlow:', error);
      throw error;
    }
  }

  /**
   * Load the disease detection model from bundled assets
   * @returns {Promise<void>}
   */
  async loadModel() {
    try {
      if (this.isModelLoaded) {
        console.log('Model already loaded');
        return;
      }

      console.log('Loading model from assets...');
      if (!modelJSON || !modelWeights) {
        throw new Error('Model files not found. Put model.json and weight .bin into src/assets/models or src/ml-model/converts');
      }
      
      // Load the model with proper error handling
      try {
        console.log('Loading TensorFlow.js layers model...');
        this.model = await tf.loadLayersModel(bundleResourceIO(modelJSON, modelWeights));
        console.log('Layers model loaded successfully');
      } catch (layersError) {
        console.warn('Failed to load as layers model:', layersError.message);
        console.log('Attempting to load as graph model...');
        
        try {
          this.model = await tf.loadGraphModel(bundleResourceIO(modelJSON, modelWeights));
          console.log('Graph model loaded successfully');
        } catch (graphError) {
          console.error('Both layers and graph model loading failed');
          console.error('Layers model error:', layersError.message);
          console.error('Graph model error:', graphError.message);
          throw new Error(`Failed to load model. Layers error: ${layersError.message}, Graph error: ${graphError.message}`);
        }
      }
      
      // Validate model structure
      if (!this.model) {
        throw new Error('Model is null after loading');
      }
      
      console.log('Model loaded and validated successfully');
      // Determine expected input shape from the model
      try {
        let inputShape = null;
        
        // Try to get input shape for both layers and graph models
        if (this.model.inputs && this.model.inputs[0]) {
          inputShape = this.model.inputs[0].shape;
        } else if (this.model.inputSpec && this.model.inputSpec[0]) {
          inputShape = this.model.inputSpec[0].shape;
        } else if (this.model.signature && this.model.signature.inputs) {
          // For graph models, try to get from signature
          const inputKey = Object.keys(this.model.signature.inputs)[0];
          if (inputKey) {
            inputShape = this.model.signature.inputs[inputKey].tensorShape.dim.map(d => d.size);
          }
        }
        
        console.log('Raw input shape from model:', inputShape);
        
        if (inputShape && inputShape.length >= 4) {
          // inputShape: [batch, height, width, channels]
          // Handle null/undefined values in shape (common in TensorFlow.js)
          this.expectedHeight = (inputShape[1] && inputShape[1] > 0) ? inputShape[1] : 224;
          this.expectedWidth = (inputShape[2] && inputShape[2] > 0) ? inputShape[2] : 224;
          this.expectedChannels = (inputShape[3] && inputShape[3] > 0) ? inputShape[3] : 3;
          console.log('Model expected input shape:', inputShape, '=> using', this.expectedHeight, 'x', this.expectedWidth, 'x', this.expectedChannels);
        } else {
          console.log('Could not determine input shape from model, using defaults (224x224x3)');
          this.expectedHeight = 224;
          this.expectedWidth = 224;
          this.expectedChannels = 3;
        }
      
        // determine number of output classes (if available)
        try {
          let outShape = null;
          
          // Try to get output shape for both layers and graph models
          if (this.model.outputs && this.model.outputs[0]) {
            outShape = this.model.outputs[0].shape;
          } else if (this.model.signature && this.model.signature.outputs) {
            // For graph models, try to get from signature
            const outputKey = Object.keys(this.model.signature.outputs)[0];
            if (outputKey) {
              outShape = this.model.signature.outputs[outputKey].tensorShape.dim.map(d => d.size);
            }
          }
          
          if (outShape && outShape.length >= 2) {
            this.numClasses = outShape[1] || 38; // Default to 38 for your model
            console.log('Model output shape:', outShape, '=> numClasses =', this.numClasses);
          } else {
            this.numClasses = 38; // Default to 38 classes for your disease model
            console.log('Could not determine output shape, defaulting to 38 classes');
          }
        } catch (e) {
          console.warn('Error determining output classes:', e.message);
          this.numClasses = 38; // Default to 38 classes
        }
      } catch (e) {
        this.expectedHeight = 224;
        this.expectedWidth = 224;
        this.expectedChannels = 3;
      }
      this.isModelLoaded = true;
      // If we have bundled labels, prefer them and warn if sizes mismatch
      if (this.labels && Array.isArray(this.labels)) {
        if (this.numClasses && this.labels.length !== this.numClasses) {
          console.warn('Number of labels in labels.json does not match model output classes. Using model output size but labels may be mismatched.');
        }
      }
      console.log('Model loaded successfully');
      console.log('Model summary:', this.model.summary());
    } catch (error) {
      console.error('Error loading model:', error);
      this.isModelLoaded = false;
      throw error;
    }
  }

  /**
   * Convert image URI to base64 string
   * @param {string} imageUri - URI of the image from ImagePicker
   * @returns {Promise<string>} Base64 encoded image string
   */
  async imageUriToBase64(imageUri) {
    try {
      // If caller passed an asset object that already contains base64, use it
      if (imageUri && typeof imageUri === 'object' && imageUri.base64) {
        return imageUri.base64;
      }

      // Try to read directly from the URI
      try {
        const base64String = await FileSystem.readAsStringAsync(imageUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        return base64String;
      } catch (readError) {
        // Some URIs (content:// on Android) cannot be read directly. Download to cache then read.
        try {
          const destPath = `${FileSystem.cacheDirectory}image_to_convert.jpg`;
          await FileSystem.downloadAsync(imageUri, destPath);
          const base64String = await FileSystem.readAsStringAsync(destPath, {
            encoding: FileSystem.EncodingType.Base64,
          });
          return base64String;
        } catch (downloadError) {
          console.error('Error downloading then converting image to base64:', downloadError);
          throw downloadError;
        }
      }
    } catch (error) {
      console.error('Error converting image to base64:', error);
      throw error;
    }
  }

  /**
   * Convert base64 image to tensor
   * @param {string} base64Image - Base64 encoded image string
   * @param {number} targetHeight - Target image height (default 28)
   * @param {number} targetWidth - Target image width (default 28)
   * @returns {tf.Tensor3D|tf.Tensor4D} Image tensor
   */
  base64ToTensor(base64Image, targetHeight = 224, targetWidth = 224) {
    try {
      const raw = tf.util.encodeString(base64Image, 'base64');

      // Decode JPEG data into a tensor [height, width, channels]
      const imageTensor = decodeJpeg(new Uint8Array(raw), 3);

      // Resize to model input size (use targetHeight x targetWidth)
      const resizedTensor = tf.image.resizeBilinear(imageTensor, [targetHeight, targetWidth]);

      // Normalize pixel values to [0, 1] range and ensure float32
      const normalizedTensor = resizedTensor.toFloat().div(tf.scalar(255.0));

      // Add batch dimension -> [1, height, width, channels]
      const batchTensor = normalizedTensor.expandDims(0);

      // Debug: log tensor shape
      try {
        console.log('preprocessed tensor shape:', batchTensor.shape);
      } catch (e) {
        // ignore logging errors
      }
      // Dispose intermediate tensors we no longer need
      imageTensor.dispose();
      resizedTensor.dispose();

      return batchTensor;
    } catch (error) {
      console.error('Error converting base64 to tensor:', error);
      throw error;
    }
  }

  /**
   * Predict disease from image URI
   * @param {string} imageUri - URI of the image from ImagePicker
   * @param {Object} options - Configuration options
   * @param {number} options.imageWidth - Input image width (default 224)
   * @param {number} options.imageHeight - Input image height (default 224)
   * @param {number} options.confidenceThreshold - Minimum confidence threshold (default 0.5)
   * @returns {Promise<Object>} Prediction results with disease type and confidence
   */
  async predictDisease(imageUri, options = {}) {
    const { confidenceThreshold = 0.5 } = options;

    // Use model's expected size if available, otherwise fall back to provided options or 224
    const targetHeight = this.expectedHeight || options.imageHeight || 224;
    const targetWidth = this.expectedWidth || options.imageWidth || 224;

    try {
      if (!this.isModelLoaded) {
        throw new Error('Model not loaded. Call loadModel() first.');
      }

      if (!imageUri) {
        throw new Error('Image URI is required');
      }

      console.log('Starting disease prediction for image:', imageUri);

      // If caller passed an asset object with base64, use it directly; otherwise convert URI to base64
      let base64Image;
      if (imageUri && typeof imageUri === 'object' && imageUri.base64) {
        base64Image = imageUri.base64;
      } else {
        base64Image = await this.imageUriToBase64(imageUri);
      }

  // Convert base64 to tensor using model's expected dimensions
  const imageTensor = this.base64ToTensor(base64Image, targetHeight, targetWidth);

      // Run prediction inside tidy to free intermediate tensors, but keep the output until we read it
      const outputTensor = tf.tidy(() => {
        return this.model.predict(imageTensor);
      });

      const predictions = await outputTensor.data();

      // Clean up tensors
      outputTensor.dispose();
      imageTensor.dispose();

      // Process predictions
      const result = this.processPredictions(
        Array.from(predictions),
        confidenceThreshold
      );

      console.log('Prediction result:', result);
      return result;
    } catch (error) {
      console.error('Error during prediction:', error);
      throw error;
    }
  }

  /**
   * Process raw model predictions
   * @param {number[]} predictions - Raw prediction array from model
   * @param {number} confidenceThreshold - Minimum confidence threshold
   * @returns {Object} Processed prediction with disease name and confidence
   */
  processPredictions(predictions, confidenceThreshold = 0.5) {
    try {
      // Get the index of maximum prediction
      const maxIndex = predictions.indexOf(Math.max(...predictions));
      const maxConfidence = predictions[maxIndex];

      // Get disease label (you should map these based on your model's classes)
      const diseaseLabel = this.getDiseaseLabel(maxIndex);

      // Check if confidence meets threshold
      const isConfident = maxConfidence >= confidenceThreshold;

      return {
        disease: diseaseLabel,
        confidence: parseFloat((maxConfidence * 100).toFixed(2)),
        isConfident,
        allPredictions: predictions.map((prob, idx) => ({
          disease: this.getDiseaseLabel(idx),
          confidence: parseFloat((prob * 100).toFixed(2)),
        })),
      };
    } catch (error) {
      console.error('Error processing predictions:', error);
      throw error;
    }
  }
  
  /**
   * Map prediction index to disease label. We don't use external classes file per your request;
   * return generic labels 'Class 0', 'Class 1', ...
   */
  getDiseaseLabel(index) {
    // Prefer human-friendly labels if available
    try {
      if (this.labels && Array.isArray(this.labels) && this.labels[index]) {
        return this.labels[index];
      }
      // If labels not available, fall back to a neutral "Disease N" label (1-based)
      if (this.numClasses && Number.isInteger(this.numClasses) && this.numClasses > 0) {
        return `Disease ${index + 1}`;
      }
    } catch (e) {
      // ignore and fallback
    }
    // Last-resort fallback without exposing internal class numbering
    return 'Unknown disease';
  }

  /**
   * Return an array of supported disease labels according to detected number of classes.
   */
  getSupportedDiseases() {
    const n = this.numClasses && Number.isInteger(this.numClasses) ? this.numClasses : (this.labels ? this.labels.length : 5);
    const arr = [];
    for (let i = 0; i < n; i++) arr.push(this.getDiseaseLabel(i));
    return arr;
  }

  /**
   * Dispose loaded model and free memory
   */
  disposeModel() {
    try {
      if (this.model) {
        // Some tfjs models expose dispose, and we can call dispose on weights
        if (typeof this.model.dispose === 'function') {
          this.model.dispose();
        }
        this.model = null;
      }
      this.isModelLoaded = false;
      // Also try to call tf.engine().disposeVariables() if available to free tensors
      try {
        if (tf && tf.engine && typeof tf.engine().disposeVariables === 'function') {
          tf.engine().disposeVariables();
        }
      } catch (e) {
        // ignore
      }
      console.log('Model disposed');
    } catch (err) {
      console.warn('Error disposing model:', err);
    }
  }
 
}

// Export singleton instance
export default new DiseaseDetectionService();

