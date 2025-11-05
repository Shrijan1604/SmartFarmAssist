import tensorflowjs as tfjs
import tensorflow as tf
# Load Keras model
model = tf.keras.models.load_model('plant_disease_model.h5')
# Convert to TensorFlow.js format
tfjs.converters.save_keras_model(
model,
'tfjs_model',
quantization_dtype_map={
'uint8': ['*'], # Quantize to uint8 for smaller size
}
)
print("Model converted to TensorFlow.js format")
print("Files saved in 'tfjs_model' directory")