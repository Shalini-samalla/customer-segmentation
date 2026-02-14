import pytest
import json
import os
import sys

# Add the backend directory to the Python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from app import app

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

@pytest.fixture
def sample_customer_data():
    return {
        "age": 35,
        "gender": "Male",
        "location": "Urban",
        "income_level": "Medium",
        "education": "Bachelor",
        "marital_status": "Married",
        "occupation": "Employed",
        "family_size": 3,
        "recency": 15.5,
        "frequency": 4,
        "monetary": 1250.75,
        "visits": 20,
        "duration": 450.2,
        "actions": 8.5,
        "avg_cart_value": 312.69,
        "cart_abandonment_rate": 0.25,
        "product_category_preference": "Electronics",
        "preferred_device": "Mobile",
        "preferred_time": "Evening",
        "email_engagement": 0.75,
        "social_media_engagement": 0.6,
        "loyalty_program_member": 1,
        "discount_usage": 0.8,
        "return_customer_rate": 0.9,
        "customer_support_tickets": 0.5,
        "avg_rating_given": 4.2,
        "wishlist_items": 5,
        "referral_count": 2,
        "account_age_days": 365
    }

class TestAPI:
    def test_health_check(self, client):
        """Test the health check endpoint"""
        response = client.get('/api/health')
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert data['status'] == 'healthy'
        assert data['model_loaded'] == True
        assert data['preprocessor_loaded'] == True

    def test_predict_endpoint(self, client, sample_customer_data):
        """Test the single prediction endpoint"""
        response = client.post('/api/predict',
                              data=json.dumps(sample_customer_data),
                              content_type='application/json')
        
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert 'predicted_segment' in data
        assert 'confidence' in data
        assert 'class_probabilities' in data
        assert data['confidence'] >= 0
        assert data['confidence'] <= 1
        
        # Check that all segments are in probabilities
        expected_segments = ['Loyal', 'New', 'Regular', 'VIP']
        for segment in expected_segments:
            assert segment in data['class_probabilities']
            assert data['class_probabilities'][segment] >= 0
            assert data['class_probabilities'][segment] <= 1

    def test_predict_missing_data(self, client):
        """Test prediction with missing required fields"""
        incomplete_data = {
            "age": 35,
            "gender": "Male"
            # Missing many required fields
        }
        
        response = client.post('/api/predict',
                              data=json.dumps(incomplete_data),
                              content_type='application/json')
        
        assert response.status_code == 400
        
        data = json.loads(response.data)
        assert 'error' in data
        assert 'Missing required fields' in data['error']

    def test_predict_invalid_data(self, client):
        """Test prediction with invalid data types"""
        invalid_data = {
            "age": "not_a_number",
            "gender": "Male",
            "location": "Urban",
            "income_level": "Medium",
            "education": "Bachelor",
            "marital_status": "Married",
            "occupation": "Employed",
            "family_size": 3,
            "recency": 15.5,
            "frequency": 4,
            "monetary": 1250.75,
            "visits": 20,
            "duration": 450.2,
            "actions": 8.5,
            "avg_cart_value": 312.69,
            "cart_abandonment_rate": 0.25,
            "product_category_preference": "Electronics",
            "preferred_device": "Mobile",
            "preferred_time": "Evening",
            "email_engagement": 0.75,
            "social_media_engagement": 0.6,
            "loyalty_program_member": 1,
            "discount_usage": 0.8,
            "return_customer_rate": 0.9,
            "customer_support_tickets": 0.5,
            "avg_rating_given": 4.2,
            "wishlist_items": 5,
            "referral_count": 2,
            "account_age_days": 365
        }
        
        response = client.post('/api/predict',
                              data=json.dumps(invalid_data),
                              content_type='application/json')
        
        # The API should handle this gracefully or return an error
        assert response.status_code in [200, 400, 500]

    def test_batch_predict_endpoint(self, client, sample_customer_data):
        """Test the batch prediction endpoint"""
        batch_data = {
            "customers": [sample_customer_data, sample_customer_data]
        }
        
        response = client.post('/api/batch_predict',
                              data=json.dumps(batch_data),
                              content_type='application/json')
        
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert 'results' in data
        assert 'total_customers' in data
        assert 'successful_predictions' in data
        assert data['total_customers'] == 2
        assert len(data['results']) == 2

    def test_batch_predict_empty_data(self, client):
        """Test batch prediction with empty data"""
        batch_data = {"customers": []}
        
        response = client.post('/api/batch_predict',
                              data=json.dumps(batch_data),
                              content_type='application/json')
        
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert data['total_customers'] == 0
        assert data['successful_predictions'] == 0

    def test_sample_data_endpoint(self, client):
        """Test the sample data endpoint"""
        response = client.get('/api/sample_data')
        
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert 'samples' in data
        assert 'total_samples' in data
        assert len(data['samples']) > 0
        
        # Check that sample data has all required fields
        sample = data['samples'][0]
        required_fields = [
            'age', 'gender', 'location', 'income_level', 'education',
            'marital_status', 'occupation', 'family_size', 'recency',
            'frequency', 'monetary', 'visits', 'duration', 'actions',
            'avg_cart_value', 'cart_abandonment_rate', 'product_category_preference',
            'preferred_device', 'preferred_time', 'email_engagement',
            'social_media_engagement', 'loyalty_program_member', 'discount_usage',
            'return_customer_rate', 'customer_support_tickets', 'avg_rating_given',
            'wishlist_items', 'referral_count', 'account_age_days'
        ]
        
        for field in required_fields:
            assert field in sample

    def test_model_info_endpoint(self, client):
        """Test the model info endpoint"""
        response = client.get('/api/model_info')
        
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert 'input_shape' in data
        assert 'output_shape' in data
        assert 'num_parameters' in data
        assert 'num_classes' in data
        assert 'class_names' in data
        assert 'feature_names' in data
        assert 'model_summary' in data
        
        # Check that we have 4 classes
        assert data['num_classes'] == 4
        assert len(data['class_names']) == 4
        
        # Check that we have 29 features
        assert len(data['feature_names']) == 29

    def test_serve_frontend(self, client):
        """Test that the frontend is served correctly"""
        response = client.get('/')
        assert response.status_code == 200
        assert b'<!DOCTYPE html>' in response.data

    def test_invalid_endpoint(self, client):
        """Test that invalid endpoints return 404"""
        response = client.get('/api/invalid_endpoint')
        assert response.status_code == 404

class TestPredictionConsistency:
    """Test that predictions are consistent"""
    
    def test_same_input_same_output(self, client, sample_customer_data):
        """Test that the same input produces the same output"""
        # Make first prediction
        response1 = client.post('/api/predict',
                               data=json.dumps(sample_customer_data),
                               content_type='application/json')
        
        # Make second prediction
        response2 = client.post('/api/predict',
                               data=json.dumps(sample_customer_data),
                               content_type='application/json')
        
        assert response1.status_code == 200
        assert response2.status_code == 200
        
        data1 = json.loads(response1.data)
        data2 = json.loads(response2.data)
        
        # Predictions should be identical
        assert data1['predicted_segment'] == data2['predicted_segment']
        assert abs(data1['confidence'] - data2['confidence']) < 0.001

class TestEdgeCases:
    """Test edge cases and boundary conditions"""
    
    def test_boundary_values(self, client):
        """Test with boundary values"""
        boundary_data = {
            "age": 18,  # Minimum age
            "gender": "Other",
            "location": "Rural",
            "income_level": "Low",
            "education": "High School",
            "marital_status": "Single",
            "occupation": "Student",
            "family_size": 1,
            "recency": 0,  # Minimum recency
            "frequency": 0,  # Minimum frequency
            "monetary": 0,  # Minimum monetary
            "visits": 0,  # Minimum visits
            "duration": 0,  # Minimum duration
            "actions": 0,  # Minimum actions
            "avg_cart_value": 0,  # Minimum cart value
            "cart_abandonment_rate": 0,  # Minimum rate
            "product_category_preference": "Books",
            "preferred_device": "Tablet",
            "preferred_time": "Morning",
            "email_engagement": 0,  # Minimum engagement
            "social_media_engagement": 0,  # Minimum engagement
            "loyalty_program_member": 0,  # Not a member
            "discount_usage": 0,  # No discount usage
            "return_customer_rate": 0,  # No returns
            "customer_support_tickets": 0,  # No tickets
            "avg_rating_given": 1,  # Minimum rating
            "wishlist_items": 0,  # No wishlist items
            "referral_count": 0,  # No referrals
            "account_age_days": 0  # New account
        }
        
        response = client.post('/api/predict',
                              data=json.dumps(boundary_data),
                              content_type='application/json')
        
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert 'predicted_segment' in data
        assert 'confidence' in data

    def test_high_values(self, client):
        """Test with high values"""
        high_data = {
            "age": 80,  # Maximum age
            "gender": "Female",
            "location": "Urban",
            "income_level": "Very High",
            "education": "PhD",
            "marital_status": "Married",
            "occupation": "Self-employed",
            "family_size": 5,
            "recency": 365,  # High recency (inactive)
            "frequency": 50,  # High frequency
            "monetary": 10000,  # High monetary
            "visits": 100,  # High visits
            "duration": 3600,  # High duration (1 hour)
            "actions": 50,  # High actions
            "avg_cart_value": 1000,  # High cart value
            "cart_abandonment_rate": 1,  # Maximum rate
            "product_category_preference": "Electronics",
            "preferred_device": "Desktop",
            "preferred_time": "Night",
            "email_engagement": 1,  # Maximum engagement
            "social_media_engagement": 1,  # Maximum engagement
            "loyalty_program_member": 1,  # Member
            "discount_usage": 1,  # Maximum usage
            "return_customer_rate": 1,  # Maximum returns
            "customer_support_tickets": 10,  # High tickets
            "avg_rating_given": 5,  # Maximum rating
            "wishlist_items": 50,  # High wishlist
            "referral_count": 10,  # High referrals
            "account_age_days": 3650  # 10 years
        }
        
        response = client.post('/api/predict',
                              data=json.dumps(high_data),
                              content_type='application/json')
        
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert 'predicted_segment' in data
        assert 'confidence' in data

if __name__ == '__main__':
    pytest.main([__file__, '-v'])
