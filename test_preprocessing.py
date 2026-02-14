import pytest
import pandas as pd
import numpy as np
import os
import sys

# Add the backend directory to the Python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from preprocessing import DataPreprocessor, load_and_preprocess_data

class TestDataPreprocessor:
    """Test the data preprocessing pipeline"""
    
    @pytest.fixture
    def sample_data(self):
        """Create sample data for testing"""
        return pd.DataFrame({
            'age': [25, 35, 45],
            'gender': ['Male', 'Female', 'Other'],
            'location': ['Urban', 'Suburban', 'Rural'],
            'income_level': ['Low', 'Medium', 'High'],
            'education': ['High School', 'Bachelor', 'Master'],
            'marital_status': ['Single', 'Married', 'Divorced'],
            'occupation': ['Student', 'Employed', 'Self-employed'],
            'family_size': [1, 3, 4],
            'recency': [10.5, 25.0, 45.5],
            'frequency': [2, 5, 8],
            'monetary': [100.0, 500.0, 1000.0],
            'visits': [5, 15, 25],
            'duration': [120.0, 300.0, 600.0],
            'actions': [3, 8, 12],
            'avg_cart_value': [50.0, 150.0, 250.0],
            'cart_abandonment_rate': [0.1, 0.3, 0.5],
            'product_category_preference': ['Electronics', 'Clothing', 'Home'],
            'preferred_device': ['Mobile', 'Desktop', 'Tablet'],
            'preferred_time': ['Morning', 'Afternoon', 'Evening'],
            'email_engagement': [0.2, 0.5, 0.8],
            'social_media_engagement': [0.1, 0.4, 0.7],
            'loyalty_program_member': [0, 1, 1],
            'discount_usage': [0.1, 0.5, 0.9],
            'return_customer_rate': [0.3, 0.6, 0.9],
            'customer_support_tickets': [0, 1, 2],
            'avg_rating_given': [3.0, 4.0, 5.0],
            'wishlist_items': [2, 5, 8],
            'referral_count': [0, 1, 3],
            'account_age_days': [30, 180, 365],
            'customer_segment': ['New', 'Loyal', 'VIP']
        })
    
    @pytest.fixture
    def preprocessor(self):
        """Create a fresh preprocessor instance"""
        return DataPreprocessor()

    def test_initialization(self, preprocessor):
        """Test preprocessor initialization"""
        assert preprocessor.label_encoders == {}
        assert preprocessor.scaler is not None
        assert preprocessor.target_encoder is not None
        assert preprocessor.numerical_features == []
        assert preprocessor.categorical_features == []
        assert preprocessor.feature_names == []

    def test_feature_identification(self, preprocessor, sample_data):
        """Test that features are correctly identified as numerical or categorical"""
        X = sample_data.drop('customer_segment', axis=1)
        
        # Fit the preprocessor
        preprocessor.fit(X)
        
        # Check that features are correctly identified
        expected_numerical = [
            'age', 'family_size', 'recency', 'frequency', 'monetary', 'visits',
            'duration', 'actions', 'avg_cart_value', 'cart_abandonment_rate',
            'email_engagement', 'social_media_engagement', 'loyalty_program_member',
            'discount_usage', 'return_customer_rate', 'customer_support_tickets',
            'avg_rating_given', 'wishlist_items', 'referral_count', 'account_age_days'
        ]
        
        expected_categorical = [
            'gender', 'location', 'income_level', 'education', 'marital_status',
            'occupation', 'product_category_preference', 'preferred_device', 'preferred_time'
        ]
        
        assert set(preprocessor.numerical_features) == set(expected_numerical)
        assert set(preprocessor.categorical_features) == set(expected_categorical)
        assert len(preprocessor.feature_names) == 29

    def test_fit_transform(self, preprocessor, sample_data):
        """Test fitting and transforming data"""
        X = sample_data.drop('customer_segment', axis=1)
        y = sample_data['customer_segment']
        
        # Fit and transform
        X_processed, y_processed = preprocessor.fit_transform(X, y)
        
        # Check shapes
        assert X_processed.shape == (3, 29)
        assert len(y_processed) == 3
        
        # Check that numerical features are scaled (approximately zero mean, unit variance)
        numerical_data = X_processed[preprocessor.numerical_features]
        assert np.allclose(numerical_data.mean(), 0, atol=1e-10)
        assert np.allclose(numerical_data.std(), 1, atol=1e-10)
        
        # Check that categorical features are encoded as integers
        for feature in preprocessor.categorical_features:
            assert X_processed[feature].dtype in [np.int32, np.int64]
        
        # Check target encoding
        assert len(np.unique(y_processed)) == 3  # Three unique segments

    def test_transform_new_data(self, preprocessor, sample_data):
        """Test transforming new data with fitted preprocessor"""
        X = sample_data.drop('customer_segment', axis=1)
        y = sample_data['customer_segment']
        
        # Fit on training data
        preprocessor.fit(X, y)
        
        # Create new data
        new_data = pd.DataFrame({
            'age': [30, 40],
            'gender': ['Male', 'Female'],
            'location': ['Urban', 'Suburban'],
            'income_level': ['Medium', 'High'],
            'education': ['Bachelor', 'Master'],
            'marital_status': ['Single', 'Married'],
            'occupation': ['Employed', 'Self-employed'],
            'family_size': [2, 3],
            'recency': [15.0, 30.0],
            'frequency': [3, 6],
            'monetary': [200.0, 600.0],
            'visits': [8, 18],
            'duration': [200.0, 400.0],
            'actions': [5, 10],
            'avg_cart_value': [100.0, 200.0],
            'cart_abandonment_rate': [0.2, 0.4],
            'product_category_preference': ['Electronics', 'Clothing'],
            'preferred_device': ['Mobile', 'Desktop'],
            'preferred_time': ['Morning', 'Afternoon'],
            'email_engagement': [0.3, 0.6],
            'social_media_engagement': [0.2, 0.5],
            'loyalty_program_member': [0, 1],
            'discount_usage': [0.3, 0.7],
            'return_customer_rate': [0.4, 0.7],
            'customer_support_tickets': [0, 1],
            'avg_rating_given': [3.5, 4.5],
            'wishlist_items': [3, 6],
            'referral_count': [0, 2],
            'account_age_days': [60, 240]
        })
        
        # Transform new data
        X_transformed = preprocessor.transform(new_data)
        
        # Check shape
        assert X_transformed.shape == (2, 29)
        
        # Check that all columns are present
        assert set(X_transformed.columns) == set(preprocessor.feature_names)

    def test_transform_unseen_categories(self, preprocessor, sample_data):
        """Test handling of unseen categorical values"""
        X = sample_data.drop('customer_segment', axis=1)
        y = sample_data['customer_segment']
        
        # Fit on training data
        preprocessor.fit(X, y)
        
        # Create data with unseen categorical values
        new_data = pd.DataFrame({
            'age': [30],
            'gender': ['Unknown'],  # Unseen category
            'location': ['Urban'],
            'income_level': ['Medium'],
            'education': ['Bachelor'],
            'marital_status': ['Single'],
            'occupation': ['Employed'],
            'family_size': [2],
            'recency': [15.0],
            'frequency': [3],
            'monetary': [200.0],
            'visits': [8],
            'duration': [200.0],
            'actions': [5],
            'avg_cart_value': [100.0],
            'cart_abandonment_rate': [0.2],
            'product_category_preference': ['Unknown'],  # Unseen category
            'preferred_device': ['Mobile'],
            'preferred_time': ['Morning'],
            'email_engagement': [0.3],
            'social_media_engagement': [0.2],
            'loyalty_program_member': [0],
            'discount_usage': [0.3],
            'return_customer_rate': [0.4],
            'customer_support_tickets': [0],
            'avg_rating_given': [3.5],
            'wishlist_items': [3],
            'referral_count': [0],
            'account_age_days': [60]
        })
        
        # Transform should handle unseen categories gracefully
        X_transformed = preprocessor.transform(new_data)
        
        # Check shape
        assert X_transformed.shape == (1, 29)
        
        # Check that unseen categories are encoded as -1
        assert X_transformed['gender'].iloc[0] == -1
        assert X_transformed['product_category_preference'].iloc[0] == -1

    def test_inverse_transform_target(self, preprocessor, sample_data):
        """Test inverse transformation of target labels"""
        X = sample_data.drop('customer_segment', axis=1)
        y = sample_data['customer_segment']
        
        # Fit and transform
        X_processed, y_processed = preprocessor.fit_transform(X, y)
        
        # Inverse transform
        y_original = preprocessor.inverse_transform_target(y_processed)
        
        # Check that we get back the original labels
        assert list(y_original) == list(y)

    def test_save_load_preprocessors(self, preprocessor, sample_data, tmp_path):
        """Test saving and loading preprocessors"""
        X = sample_data.drop('customer_segment', axis=1)
        y = sample_data['customer_segment']
        
        # Fit preprocessor
        preprocessor.fit(X, y)
        
        # Save preprocessors
        save_dir = tmp_path / "models"
        preprocessor.save_preprocessors(str(save_dir))
        
        # Create new preprocessor and load
        new_preprocessor = DataPreprocessor()
        new_preprocessor.load_preprocessors(str(save_dir))
        
        # Check that loaded preprocessor has same properties
        assert new_preprocessor.numerical_features == preprocessor.numerical_features
        assert new_preprocessor.categorical_features == preprocessor.categorical_features
        assert new_preprocessor.feature_names == preprocessor.feature_names
        
        # Test that transformation gives same results
        X_transformed_1 = preprocessor.transform(X)
        X_transformed_2 = new_preprocessor.transform(X)
        
        pd.testing.assert_frame_equal(X_transformed_1, X_transformed_2)

class TestLoadAndPreprocess:
    """Test the load_and_preprocess_data function"""
    
    def test_load_and_preprocess_data(self):
        """Test loading and preprocessing the actual dataset"""
        # This test requires the actual dataset to exist
        data_path = '../data/customer_data.csv'
        
        if os.path.exists(data_path):
            X_train, X_test, y_train, y_test, preprocessor = load_and_preprocess_data(
                data_path=data_path, test_size=0.2, random_state=42
            )
            
            # Check shapes
            assert X_train.shape[1] == 29  # 29 features
            assert X_test.shape[1] == 29
            assert len(y_train) == X_train.shape[0]
            assert len(y_test) == X_test.shape[0]
            
            # Check that we have the expected number of classes
            assert len(np.unique(y_train)) <= 4  # Max 4 segments
            assert len(np.unique(y_test)) <= 4
            
            # Check that preprocessors are saved
            assert os.path.exists('../models/label_encoders.pkl')
            assert os.path.exists('../models/scaler.pkl')
            assert os.path.exists('../models/target_encoder.pkl')
            assert os.path.exists('../models/feature_info.pkl')
        else:
            pytest.skip("Dataset file not found")

class TestEdgeCases:
    """Test edge cases and error handling"""
    
    def test_empty_dataframe(self):
        """Test handling of empty dataframe"""
        preprocessor = DataPreprocessor()
        
        # Create empty dataframe with correct columns
        empty_df = pd.DataFrame(columns=[
            'age', 'gender', 'location', 'income_level', 'education',
            'marital_status', 'occupation', 'family_size', 'recency',
            'frequency', 'monetary', 'visits', 'duration', 'actions',
            'avg_cart_value', 'cart_abandonment_rate', 'product_category_preference',
            'preferred_device', 'preferred_time', 'email_engagement',
            'social_media_engagement', 'loyalty_program_member', 'discount_usage',
            'return_customer_rate', 'customer_support_tickets', 'avg_rating_given',
            'wishlist_items', 'referral_count', 'account_age_days'
        ])
        
        # Should handle empty dataframe gracefully
        try:
            preprocessor.fit(empty_df)
            # If no error, check that features are identified correctly
            assert len(preprocessor.feature_names) == 29
        except Exception as e:
            # Some preprocessing steps might fail with empty data
            assert "empty" in str(e).lower() or "zero" in str(e).lower()

    def test_single_row_dataframe(self):
        """Test handling of dataframe with single row"""
        preprocessor = DataPreprocessor()
        
        # Create single row dataframe
        single_df = pd.DataFrame({
            'age': [25],
            'gender': ['Male'],
            'location': ['Urban'],
            'income_level': ['Medium'],
            'education': ['Bachelor'],
            'marital_status': ['Single'],
            'occupation': ['Employed'],
            'family_size': [1],
            'recency': [10.0],
            'frequency': [2],
            'monetary': [100.0],
            'visits': [5],
            'duration': [120.0],
            'actions': [3],
            'avg_cart_value': [50.0],
            'cart_abandonment_rate': [0.2],
            'product_category_preference': ['Electronics'],
            'preferred_device': ['Mobile'],
            'preferred_time': ['Morning'],
            'email_engagement': [0.5],
            'social_media_engagement': [0.3],
            'loyalty_program_member': [0],
            'discount_usage': [0.4],
            'return_customer_rate': [0.6],
            'customer_support_tickets': [0],
            'avg_rating_given': [4.0],
            'wishlist_items': [2],
            'referral_count': [0],
            'account_age_days': [30]
        })
        
        # Should handle single row dataframe
        X_processed = preprocessor.fit_transform(single_df)
        
        assert X_processed.shape == (1, 29)
        assert len(preprocessor.feature_names) == 29

if __name__ == '__main__':
    pytest.main([__file__, '-v'])
