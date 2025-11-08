import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import { bundleResourceIO } from '@tensorflow/tfjs-react-native';
import { decodeJpeg } from '@tensorflow/tfjs-react-native';
import * as FileSystem from 'expo-file-system';

let model = null;

// Load model
export const loadDiseaseModel = async () => {
  if (model) return model;
  
  try {
    await tf.ready();
    const modelJson = require('../ml-model/converts/model.json');
    const modelWeights = require('../ml-model/converts/group1-shard1of1.bin');
    model = await tf.loadLayersModel(bundleResourceIO(modelJson, modelWeights));
    console.log('Model loaded successfully');
    return model;
  } catch (error) {
    console.error('Error loading model:', error);
    throw error;
  }
};

// Preprocess image to tensor
export const preprocessImage = async (imageUri) => {
  try {
    const imgB64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const imgBuffer = tf.util.encodeString(imgB64, 'base64').buffer;
    const raw = new Uint8Array(imgBuffer);
    let imgTensor = decodeJpeg(raw);
    
    // Resize to 28x28 (model expects this size based on model.json)
    imgTensor = tf.image.resizeBilinear(imgTensor, [28, 28]);
    imgTensor = imgTensor.div(255.0).expandDims(0);
    return imgTensor;
  } catch (error) {
    console.error('Error preprocessing image:', error);
    throw error;
  }
};

// Predict disease
export const predictDisease = async (model, imageTensor) => {
  try {
    const prediction = model.predict(imageTensor);
    const predictionArray = await prediction.data();
    const predictedIndex = predictionArray.indexOf(Math.max(...predictionArray));
    const confidence = Math.max(...predictionArray) * 100;
    
    // Clean up tensors
    prediction.dispose();
    imageTensor.dispose();
    
    return { predictedIndex, confidence };
  } catch (error) {
    console.error('Error predicting disease:', error);
    throw error;
  }
};