import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint, ReduceLROnPlateau
from tensorflow.keras.utils import to_categorical
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import classification_report, confusion_matrix
import os
from preprocessing import load_and_preprocess_data

class CustomerSegmentationModel:
    def __init__(self, input_shape=29, num_classes=4):
        """
        Initialize the deep learning model with specified architecture
        """
        self.input_shape = input_shape
        self.num_classes = num_classes
        self.model = None
        self.history = None
        
    def build_model(self):
        """
        Build the deep learning model with the specified architecture:
        - Input Layer: Accepts 29 behavioral and demographic parameters
        - Hidden Layer 1: 128 neurons with ReLU activation
        - Hidden Layer 2: 128 neurons with Sigmoid activation
        - Output Layer: Dense layer with Softmax activation for multi-class classification
        """
        self.model = Sequential([
            # Input Layer
            Dense(128, activation='relu', input_shape=(self.input_shape,), name='dense_input'),
            Dropout(0.3, name='dropout_1'),
            
            # Hidden Layer 1: 128 neurons with ReLU activation
            Dense(128, activation='relu', name='hidden_layer_1_relu'),
            Dropout(0.3, name='dropout_2'),
            
            # Hidden Layer 2: 128 neurons with Sigmoid activation
            Dense(128, activation='sigmoid', name='hidden_layer_2_sigmoid'),
            Dropout(0.2, name='dropout_3'),
            
            # Output Layer: Dense layer with Softmax activation
            Dense(self.num_classes, activation='softmax', name='output_layer')
        ])
        
        # Compile the model
        self.model.compile(
            optimizer=Adam(learning_rate=0.001),
            loss='categorical_crossentropy',
            metrics=['accuracy', 'precision', 'recall']
        )
        
        # Print model summary
        print("Model Architecture:")
        print("=" * 50)
        self.model.summary()
        print("=" * 50)
        
        return self.model
    
    def train(self, X_train, y_train, X_val, y_val, epochs=100, batch_size=32):
        """
        Train the model with callbacks
        """
        # Convert labels to categorical
        y_train_cat = to_categorical(y_train, num_classes=self.num_classes)
        y_val_cat = to_categorical(y_val, num_classes=self.num_classes)
        
        # Define callbacks
        callbacks = [
            EarlyStopping(
                monitor='val_loss',
                patience=15,
                restore_best_weights=True,
                verbose=1
            ),
            ModelCheckpoint(
                '../models/customer_segmentation_model.h5',
                monitor='val_accuracy',
                save_best_only=True,
                verbose=1
            ),
            ReduceLROnPlateau(
                monitor='val_loss',
                factor=0.2,
                patience=5,
                min_lr=0.00001,
                verbose=1
            )
        ]
        
        # Train the model
        print("Starting model training...")
        self.history = self.model.fit(
            X_train, y_train_cat,
            validation_data=(X_val, y_val_cat),
            epochs=epochs,
            batch_size=batch_size,
            callbacks=callbacks,
            verbose=1
        )
        
        return self.history
    
    def evaluate(self, X_test, y_test):
        """
        Evaluate the model on test data
        """
        # Convert labels to categorical
        y_test_cat = to_categorical(y_test, num_classes=self.num_classes)
        
        # Evaluate the model
        test_loss, test_accuracy, test_precision, test_recall = self.model.evaluate(
            X_test, y_test_cat, verbose=0
        )
        
        print(f"Test Loss: {test_loss:.4f}")
        print(f"Test Accuracy: {test_accuracy:.4f}")
        print(f"Test Precision: {test_precision:.4f}")
        print(f"Test Recall: {test_recall:.4f}")
        
        # Make predictions
        y_pred_probs = self.model.predict(X_test)
        y_pred = np.argmax(y_pred_probs, axis=1)
        
        # Load target encoder for class names
        import joblib
        target_encoder = joblib.load('../models/target_encoder.pkl')
        class_names = target_encoder.classes_
        
        # Print classification report
        print("\nClassification Report:")
        print("=" * 50)
        print(classification_report(y_test, y_pred, target_names=class_names))
        
        # Plot confusion matrix
        self.plot_confusion_matrix(y_test, y_pred, class_names)
        
        return {
            'test_loss': test_loss,
            'test_accuracy': test_accuracy,
            'test_precision': test_precision,
            'test_recall': test_recall,
            'classification_report': classification_report(y_test, y_pred, target_names=class_names)
        }
    
    def plot_confusion_matrix(self, y_true, y_pred, class_names):
        """
        Plot confusion matrix
        """
        cm = confusion_matrix(y_true, y_pred)
        
        plt.figure(figsize=(10, 8))
        sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
                   xticklabels=class_names, yticklabels=class_names)
        plt.title('Confusion Matrix')
        plt.xlabel('Predicted Label')
        plt.ylabel('True Label')
        plt.tight_layout()
        plt.savefig('../models/confusion_matrix.png', dpi=300, bbox_inches='tight')
        plt.show()
    
    def plot_training_history(self):
        """
        Plot training history
        """
        if self.history is None:
            print("No training history available. Please train the model first.")
            return
        
        # Create subplots
        fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 5))
        
        # Plot training & validation accuracy
        ax1.plot(self.history.history['accuracy'], label='Training Accuracy')
        ax1.plot(self.history.history['val_accuracy'], label='Validation Accuracy')
        ax1.set_title('Model Accuracy')
        ax1.set_xlabel('Epoch')
        ax1.set_ylabel('Accuracy')
        ax1.legend()
        ax1.grid(True)
        
        # Plot training & validation loss
        ax2.plot(self.history.history['loss'], label='Training Loss')
        ax2.plot(self.history.history['val_loss'], label='Validation Loss')
        ax2.set_title('Model Loss')
        ax2.set_xlabel('Epoch')
        ax2.set_ylabel('Loss')
        ax2.legend()
        ax2.grid(True)
        
        plt.tight_layout()
        plt.savefig('../models/training_history.png', dpi=300, bbox_inches='tight')
        plt.show()
    
    def save_model(self, model_path='../models/customer_segmentation_model.h5'):
        """
        Save the trained model
        """
        if self.model is not None:
            self.model.save(model_path)
            print(f"Model saved to {model_path}")
        else:
            print("No model to save. Please build and train the model first.")
    
    def load_model(self, model_path='../models/customer_segmentation_model.h5'):
        """
        Load a pre-trained model
        """
        if os.path.exists(model_path):
            self.model = tf.keras.models.load_model(model_path)
            print(f"Model loaded from {model_path}")
            return self.model
        else:
            print(f"Model file not found at {model_path}")
            return None

def main():
    """
    Main function to run the complete training pipeline
    """
    print("Customer Segmentation Model Training Pipeline")
    print("=" * 50)
    
    # Load and preprocess data
    print("Loading and preprocessing data...")
    X_train, X_test, y_train, y_test, preprocessor = load_and_preprocess_data()
    
    # Split training data into train and validation
    from sklearn.model_selection import train_test_split
    X_train, X_val, y_train, y_val = train_test_split(
        X_train, y_train, test_size=0.2, random_state=42, stratify=y_train
    )
    
    print(f"Training set: {X_train.shape}")
    print(f"Validation set: {X_val.shape}")
    print(f"Test set: {X_test.shape}")
    
    # Initialize and build model
    print("\nBuilding model...")
    model_builder = CustomerSegmentationModel(
        input_shape=X_train.shape[1], 
        num_classes=len(np.unique(y_train))
    )
    model = model_builder.build_model()
    
    # Train model
    print("\nTraining model...")
    history = model_builder.train(
        X_train, y_train, X_val, y_val, 
        epochs=100, batch_size=32
    )
    
    # Plot training history
    print("\nPlotting training history...")
    model_builder.plot_training_history()
    
    # Evaluate model
    print("\nEvaluating model...")
    results = model_builder.evaluate(X_test, y_test)
    
    # Save model
    print("\nSaving model...")
    model_builder.save_model()
    
    print("\nTraining pipeline completed successfully!")
    print(f"Final test accuracy: {results['test_accuracy']:.4f}")

if __name__ == "__main__":
    main()
