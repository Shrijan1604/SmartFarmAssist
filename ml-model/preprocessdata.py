import tensorflow as tf
from tensorflow import keras
import os
import numpy as np
from sklearn.model_selection import train_test_split

# Configuration
IMG_SIZE = 224
BATCH_SIZE = 32
DATASET_PATH = './PlantVillage/color'

def load_dataset(data_dir):
    """Load images and labels from directory structure"""
    images = []
    labels = []
    class_names = sorted(os.listdir(data_dir))
    for idx, class_name in enumerate(class_names):
        class_path = os.path.join(data_dir, class_name)
        if not os.path.isdir(class_path):
            continue
        for img_name in os.listdir(class_path):
            img_path = os.path.join(class_path, img_name)
            try:
                # Read and preprocess image
                img = keras.preprocessing.image.load_img(
                    img_path,
                    target_size=(IMG_SIZE, IMG_SIZE)
                )
                img_array = keras.preprocessing.image.img_to_array(img)
                images.append(img_array)
                labels.append(idx)
            except Exception as e:
                print(f"Error loading {img_path}: {e}")
    return np.array(images), np.array(labels), class_names

# Load data
print("Loading dataset...")
X, y, class_names = load_dataset(DATASET_PATH)

# Data Preprocessing
print(f"Total images: {len(X)}")
print(f"Number of classes: {len(class_names)}")
print(f"Image shape: {X[0].shape}")

# Split into train, validation, and test sets
X_train, X_temp, y_train, y_temp = train_test_split(
    X, y, test_size=0.3, random_state=42, stratify=y
)
X_val, X_test, y_val, y_test = train_test_split(
    X_temp, y_temp, test_size=0.5, random_state=42, stratify=y_temp
)
print(f"Training samples: {len(X_train)}")
print(f"Validation samples: {len(X_val)}")
print(f"Test samples: {len(X_test)}")

# Normalize pixel values
X_train = X_train / 255.0
X_val = X_val / 255.0
X_test = X_test / 255.0

# Save preprocessed data
np.save('X_train.npy', X_train)
np.save('y_train.npy', y_train)
np.save('X_val.npy', X_val)
np.save('y_val.npy', y_val)
np.save('X_test.npy', X_test)
np.save('y_test.npy', y_test)

# Save class names
with open('class_names.txt', 'w') as f:
    for name in class_names:
        f.write(f"{name}\n")
print("Preprocessing complete!")