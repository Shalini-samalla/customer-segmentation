import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split
import joblib
import os

class DataPreprocessor:
    def __init__(self):
        self.label_encoders = {}
        self.scaler = StandardScaler()
        self.target_encoder = LabelEncoder()
        self.numerical_features = []
        self.categorical_features = []
        self.feature_names = []
        
    def fit(self, X, y=None):
        """
        Fit the preprocessor on the training data
        """
        # Identify numerical and categorical features
        self.numerical_features = X.select_dtypes(include=[np.number]).columns.tolist()
        self.categorical_features = X.select_dtypes(include=['object']).columns.tolist()
        self.feature_names = X.columns.tolist()
        
        # Fit label encoders for categorical features
        for feature in self.categorical_features:
            le = LabelEncoder()
            X[feature] = le.fit_transform(X[feature].astype(str))
            self.label_encoders[feature] = le
        
        # Fit standard scaler for numerical features
        X[self.numerical_features] = self.scaler.fit_transform(X[self.numerical_features])
        
        # Fit target encoder if y is provided
        if y is not None:
            y_encoded = self.target_encoder.fit_transform(y)
            return X, y_encoded
        
        return X
    
    def transform(self, X):
        """
        Transform new data using fitted encoders
        """
        X_transformed = X.copy()
        
        # Transform categorical features
        for feature in self.categorical_features:
            if feature in self.label_encoders:
                # Handle unseen categories by mapping them to -1
                le = self.label_encoders[feature]
                try:
                    X_transformed[feature] = le.transform(X_transformed[feature].astype(str))
                except ValueError:
                    # Handle unseen labels
                    unique_labels = set(le.classes_)
                    transformed = []
                    for val in X_transformed[feature].astype(str):
                        if val in unique_labels:
                            transformed.append(le.transform([val])[0])
                        else:
                            transformed.append(-1)  # Unknown category
                    X_transformed[feature] = transformed
        
        # Transform numerical features
        if self.numerical_features:
            X_transformed[self.numerical_features] = self.scaler.transform(X_transformed[self.numerical_features])
        
        return X_transformed
    
    def fit_transform(self, X, y=None):
        """
        Fit and transform in one step
        """
        return self.fit(X, y)
    
    def inverse_transform_target(self, y_encoded):
        """
        Convert encoded target back to original labels
        """
        return self.target_encoder.inverse_transform(y_encoded)
    
    def save_preprocessors(self, save_dir='../models'):
        """
        Save all fitted preprocessors
        """
        os.makedirs(save_dir, exist_ok=True)
        
        # Save label encoders
        joblib.dump(self.label_encoders, os.path.join(save_dir, 'label_encoders.pkl'))
        
        # Save scaler
        joblib.dump(self.scaler, os.path.join(save_dir, 'scaler.pkl'))
        
        # Save target encoder
        joblib.dump(self.target_encoder, os.path.join(save_dir, 'target_encoder.pkl'))
        
        # Save feature names
        joblib.dump({
            'numerical_features': self.numerical_features,
            'categorical_features': self.categorical_features,
            'feature_names': self.feature_names
        }, os.path.join(save_dir, 'feature_info.pkl'))
        
        print(f"Preprocessors saved to {save_dir}")
    
    def load_preprocessors(self, load_dir='../models'):
        """
        Load fitted preprocessors
        """
        # Load label encoders
        self.label_encoders = joblib.load(os.path.join(load_dir, 'label_encoders.pkl'))
        
        # Load scaler
        self.scaler = joblib.load(os.path.join(load_dir, 'scaler.pkl'))
        
        # Load target encoder
        self.target_encoder = joblib.load(os.path.join(load_dir, 'target_encoder.pkl'))
        
        # Load feature names
        feature_info = joblib.load(os.path.join(load_dir, 'feature_info.pkl'))
        self.numerical_features = feature_info['numerical_features']
        self.categorical_features = feature_info['categorical_features']
        self.feature_names = feature_info['feature_names']
        
        print(f"Preprocessors loaded from {load_dir}")

def load_and_preprocess_data(data_path='../data/customer_data.csv', test_size=0.2, random_state=42):
    """
    Load and preprocess the customer data
    """
    # Load data
    data = pd.read_csv(data_path)
    print(f"Loaded data with shape: {data.shape}")
    
    # Separate features and target
    X = data.drop('customer_segment', axis=1)
    y = data['customer_segment']
    
    # Initialize preprocessor
    preprocessor = DataPreprocessor()
    
    # Split data first to avoid data leakage
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )
    
    # Fit and transform training data
    X_train_processed, y_train_encoded = preprocessor.fit_transform(X_train, y_train)
    
    # Transform test data
    X_test_processed = preprocessor.transform(X_test)
    y_test_encoded = preprocessor.target_encoder.transform(y_test)
    
    # Save preprocessors
    preprocessor.save_preprocessors()
    
    # Print information
    print(f"Training data shape: {X_train_processed.shape}")
    print(f"Test data shape: {X_test_processed.shape}")
    print(f"Number of classes: {len(preprocessor.target_encoder.classes_)}")
    print(f"Class names: {list(preprocessor.target_encoder.classes_)}")
    print(f"Numerical features ({len(preprocessor.numerical_features)}): {preprocessor.numerical_features}")
    print(f"Categorical features ({len(preprocessor.categorical_features)}): {preprocessor.categorical_features}")
    
    return X_train_processed, X_test_processed, y_train_encoded, y_test_encoded, preprocessor

if __name__ == "__main__":
    # Test the preprocessing pipeline
    X_train, X_test, y_train, y_test, preprocessor = load_and_preprocess_data()
    
    # Test inverse transform with valid class indices
    sample_predictions = [0, 1, 2, 3]  # Only use valid class indices
    original_labels = preprocessor.inverse_transform_target(sample_predictions)
    print(f"Sample encoded predictions: {sample_predictions}")
    print(f"Decoded labels: {original_labels}")
