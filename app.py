from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS
import tensorflow as tf
import numpy as np
import pandas as pd
import joblib
import os
from preprocessing import DataPreprocessor
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Global variables for model and preprocessor
model = None
preprocessor = None
target_encoder = None
kaggle_data = None

def load_model_and_preprocessors():
    """
    Load the trained model and preprocessors
    """
    global model, preprocessor, target_encoder
    
    try:
        # Load the trained model
        model_path = '../models/customer_segmentation_model.h5'
        if os.path.exists(model_path):
            model = tf.keras.models.load_model(model_path)
            logger.info("Model loaded successfully")
        else:
            logger.error(f"Model file not found at {model_path}")
            return False
        
        # Load preprocessors
        preprocessor = DataPreprocessor()
        preprocessor.load_preprocessors('../models')
        
        # Load target encoder separately
        target_encoder = joblib.load('../models/target_encoder.pkl')
        
        logger.info("Preprocessors loaded successfully")
        return True
        
    except Exception as e:
        logger.error(f"Error loading model and preprocessors: {str(e)}")
        return False

def load_kaggle_dataset():
    """
    Load Kaggle RFMVDA dataset
    """
    global kaggle_data
    
    try:
        # Try to load datasets in priority order
        dataset_paths = [
            '../data/rfmvda_data.csv',
            '../data/ecommerce_customers_clean.csv',
            '../data/retail_segmentation_clean.csv',
            '../data/rectified_batch_data.csv',
            '../data/customer_data.csv'
        ]
        
        for dataset_path in dataset_paths:
            if os.path.exists(dataset_path):
                kaggle_data = pd.read_csv(dataset_path)
                logger.info(f"Loaded dataset from {dataset_path}: {len(kaggle_data)} records")
                return True
        
        logger.error("No dataset file found. Please place rfmvda_data.csv or customer_data.csv in data folder.")
        return False
        
    except Exception as e:
        logger.error(f"Error loading dataset: {str(e)}")
        return False

def validate_input_data(data):
    """
    Validate input data structure and required fields
    """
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
    
    missing_fields = []
    for field in required_fields:
        if field not in data:
            missing_fields.append(field)
    
    if missing_fields:
        logger.error(f"Missing required fields: {missing_fields}")
        logger.error(f"Available fields: {list(data.keys())}")
        return False, f"Missing required fields: {missing_fields}"
    
    # Additional validation for data types and ranges
    try:
        # Validate numeric fields
        numeric_fields = ['age', 'family_size', 'recency', 'frequency', 'monetary', 
                       'visits', 'duration', 'actions', 'avg_cart_value', 
                       'cart_abandonment_rate', 'email_engagement', 
                       'social_media_engagement', 'discount_usage', 'return_customer_rate',
                       'customer_support_tickets', 'avg_rating_given', 'wishlist_items', 
                       'referral_count', 'account_age_days']
        
        for field in numeric_fields:
            if field in data:
                try:
                    float(data[field])
                except (ValueError, TypeError):
                    logger.error(f"Invalid numeric value for {field}: {data[field]}")
                    return False, f"Invalid numeric value for {field}: {data[field]}"
        
        # Validate categorical fields
        categorical_fields = ['gender', 'location', 'income_level', 'education', 
                          'marital_status', 'occupation', 'product_category_preference',
                          'preferred_device', 'preferred_time']
        
        valid_values = {
            'gender': ['Male', 'Female', 'Other'],
            'location': ['Urban', 'Suburban', 'Rural'],
            'income_level': ['Low', 'Medium', 'High'],
            'education': ['High School', 'Bachelor', 'Master', 'PhD', 'Other'],
            'marital_status': ['Single', 'Married', 'Divorced', 'Widowed'],
            'occupation': ['Employed', 'Unemployed', 'Student', 'Business', 'Retired'],
            'product_category_preference': ['Electronics', 'Clothing', 'Home', 'Books', 'Sports', 'Beauty', 'Toys', 'Food'],
            'preferred_device': ['Mobile', 'Desktop', 'Tablet', 'Smart TV'],
            'preferred_time': ['Morning', 'Afternoon', 'Evening', 'Night']
        }
        
        for field in categorical_fields:
            if field in data and field in valid_values:
                if data[field] not in valid_values[field]:
                    logger.error(f"Invalid value for {field}: {data[field]}. Valid: {valid_values[field]}")
                    return False, f"Invalid value for {field}: {data[field]}"
        
    except Exception as e:
        logger.error(f"Validation error: {str(e)}")
        return False, f"Validation error: {str(e)}"
    
    logger.info("Data validation successful")
    return True, "Validation successful"

@app.route('/')
def index():
    """
    Serve main PWA frontend (clean version - no batch analysis)
    """
    return send_from_directory('../frontend', 'index_clean.html')

@app.route('/<path:filename>')
def serve_static(filename):
    """
    Serve static files for the PWA
    """
    return send_from_directory('../frontend', filename)

@app.route('/api/health', methods=['GET'])
def health_check():
    """
    Health check endpoint
    """
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None,
        'preprocessor_loaded': preprocessor is not None
    })

@app.route('/api/predict', methods=['POST'])
def predict():
    """
    Predict customer segment based on input data
    """
    try:
        # Check if model is loaded
        if model is None or preprocessor is None:
            return jsonify({
                'error': 'Model or preprocessor not loaded'
            }), 500
        
        # Get JSON data
        data = request.get_json()
        
        if not data:
            return jsonify({
                'error': 'No data provided'
            }), 400
        
        # Validate input data
        is_valid, message = validate_input_data(data)
        if not is_valid:
            return jsonify({
                'error': message
            }), 400
        
        # Convert to DataFrame
        input_df = pd.DataFrame([data])
        
        # Preprocess the input
        input_processed = preprocessor.transform(input_df)
        
        # Make prediction
        prediction_probs = model.predict(input_processed)
        predicted_class = np.argmax(prediction_probs, axis=1)[0]
        confidence = float(np.max(prediction_probs, axis=1)[0])
        
        # Convert class index to segment name
        predicted_segment = target_encoder.inverse_transform([predicted_class])[0]
        
        # Get all class probabilities
        class_probabilities = {}
        for i, class_name in enumerate(target_encoder.classes_):
            class_probabilities[class_name] = float(prediction_probs[0][i])
        
        # Prepare response
        response = {
            'predicted_segment': predicted_segment,
            'confidence': confidence,
            'class_probabilities': class_probabilities,
            'input_data': data
        }
        
        logger.info(f"Prediction made: {predicted_segment} with confidence {confidence:.4f}")
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Error during prediction: {str(e)}")
        return jsonify({
            'error': f'Prediction failed: {str(e)}'
        }), 500

@app.route('/api/batch_predict', methods=['POST'])
def batch_predict():
    """
    Predict customer segments for multiple customers
    """
    try:
        # Check if model is loaded
        if model is None or preprocessor is None:
            return jsonify({
                'error': 'Model or preprocessor not loaded'
            }), 500
        
        # Get JSON data
        data = request.get_json()
        
        if not data or 'customers' not in data:
            return jsonify({
                'error': 'No customer data provided'
            }), 400
        
        customers = data['customers']
        
        if not isinstance(customers, list):
            return jsonify({
                'error': 'Customers data must be a list'
            }), 400
        
        # Validate each customer data
        results = []
        for i, customer_data in enumerate(customers):
            try:
                logger.info(f"Processing customer {i+1}: {customer_data}")
                
                is_valid, message = validate_input_data(customer_data)
                if not is_valid:
                    logger.error(f"Validation failed for customer {i+1}: {message}")
                    results.append({
                        'index': i,
                        'error': message
                    })
                    continue
                
                # Convert to DataFrame
                input_df = pd.DataFrame([customer_data])
                logger.info(f"Created DataFrame with shape: {input_df.shape}")
                
                # Preprocess the input
                input_processed = preprocessor.transform(input_df)
                logger.info(f"Preprocessed data shape: {input_processed.shape}")
                
                # Make prediction
                prediction_probs = model.predict(input_processed)
                logger.info(f"Raw prediction shape: {prediction_probs.shape}")
                
                predicted_class = np.argmax(prediction_probs, axis=1)[0]
                confidence = float(np.max(prediction_probs, axis=1)[0])
                logger.info(f"Predicted class: {predicted_class}, confidence: {confidence}")
                
                # Convert class index to segment name
                predicted_segment = target_encoder.inverse_transform([predicted_class])[0]
                logger.info(f"Predicted segment: {predicted_segment}")
                
                # Get all class probabilities
                class_probabilities = {}
                for j, class_name in enumerate(target_encoder.classes_):
                    class_probabilities[class_name] = float(prediction_probs[0][j])
                
                results.append({
                    'index': i,
                    'predicted_segment': predicted_segment,
                    'confidence': confidence,
                    'class_probabilities': class_probabilities
                })
                
            except Exception as e:
                logger.error(f"Error processing customer {i+1}: {str(e)}")
                logger.error(f"Customer data: {customer_data}")
                results.append({
                    'index': i,
                    'error': str(e)
                })
        
        response = {
            'results': results,
            'total_customers': len(customers),
            'successful_predictions': len([r for r in results if 'error' not in r])
        }
        
        logger.info(f"Batch prediction completed for {len(customers)} customers")
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Error during batch prediction: {str(e)}")
        return jsonify({
            'error': f'Batch prediction failed: {str(e)}'
        }), 500

@app.route('/api/model_info', methods=['GET'])
def model_info():
    """
    Get information about the loaded model
    """
    try:
        if model is None:
            return jsonify({
                'error': 'Model not loaded'
            }), 500
        
        # Get model architecture info
        model_info = {
            'model_summary': [],
            'input_shape': model.input_shape,
            'output_shape': model.output_shape,
            'num_parameters': model.count_params(),
            'num_classes': len(target_encoder.classes_),
            'class_names': list(target_encoder.classes_),
            'feature_names': preprocessor.feature_names
        }
        
        # Add layer information
        for layer in model.layers:
            layer_info = {
                'name': layer.name,
                'type': layer.__class__.__name__,
                'output_shape': str(layer.output_shape),
                'parameters': layer.count_params()
            }
            model_info['model_summary'].append(layer_info)
        
        return jsonify(model_info)
        
    except Exception as e:
        logger.error(f"Error getting model info: {str(e)}")
        return jsonify({
            'error': f'Failed to get model info: {str(e)}'
        }), 500

@app.route('/api/sample_data', methods=['GET'])
def get_sample_data():
    """
    Get sample customer data from Kaggle dataset
    """
    try:
        global kaggle_data
        
        if kaggle_data is not None:
            # Get a few random samples from the loaded dataset
            samples = kaggle_data.sample(min(5, len(kaggle_data))).to_dict('records')
            
            # Remove target column from samples if it exists
            for sample in samples:
                sample.pop('customer_segment', None)
                sample.pop('customer_segment_label', None)
            
            return jsonify({
                'samples': samples,
                'total_samples': len(samples),
                'dataset_info': {
                    'total_records': len(kaggle_data),
                    'columns': list(kaggle_data.columns),
                    'source': 'Kaggle RFMVDA Dataset'
                }
            })
        else:
            return jsonify({
                'error': 'Dataset not loaded. Please ensure rfmvda_data.csv is in the data folder.'
            }), 404
            
    except Exception as e:
        logger.error(f"Error getting sample data: {str(e)}")
        return jsonify({
            'error': f'Failed to get sample data: {str(e)}'
        }), 500

@app.route('/api/dataset_info', methods=['GET'])
def get_dataset_info():
    """
    Get information about the loaded dataset
    """
    try:
        global kaggle_data
        
        if kaggle_data is not None:
            # Get basic statistics
            segment_counts = kaggle_data['customer_segment'].value_counts().to_dict() if 'customer_segment' in kaggle_data.columns else {}
            
            return jsonify({
                'dataset_info': {
                    'total_records': len(kaggle_data),
                    'columns': list(kaggle_data.columns),
                    'source': 'Kaggle RFMVDA Dataset',
                    'shape': kaggle_data.shape,
                    'segment_distribution': segment_counts,
                    'numeric_columns': list(kaggle_data.select_dtypes(include=[np.number]).columns),
                    'categorical_columns': list(kaggle_data.select_dtypes(include=['object']).columns)
                }
            })
        else:
            return jsonify({
                'error': 'Dataset not loaded'
            }), 404
            
    except Exception as e:
        logger.error(f"Error getting dataset info: {str(e)}")
        return jsonify({
            'error': f'Failed to get dataset info: {str(e)}'
        }), 500

@app.route('/api/dataset_sample', methods=['GET'])
def get_dataset_sample():
    """
    Get a larger sample of the dataset for batch processing
    """
    try:
        global kaggle_data
        
        if kaggle_data is not None:
            # Get sample size from query parameter (default 20)
            sample_size = int(request.args.get('size', 20))
            sample_size = min(sample_size, len(kaggle_data))
            
            # Get random samples
            samples = kaggle_data.sample(sample_size).to_dict('records')
            
            # Remove target column
            for sample in samples:
                sample.pop('customer_segment', None)
                sample.pop('customer_segment_label', None)
            
            return jsonify({
                'samples': samples,
                'sample_size': len(samples),
                'total_available': len(kaggle_data)
            })
        else:
            return jsonify({
                'error': 'Dataset not loaded'
            }), 404
            
    except Exception as e:
        logger.error(f"Error getting dataset sample: {str(e)}")
        return jsonify({
            'error': f'Failed to get dataset sample: {str(e)}'
        }), 500

if __name__ == '__main__':
    # Load model and preprocessors
    if load_model_and_preprocessors():
        # Load Kaggle dataset
        if load_kaggle_dataset():
            logger.info("Starting Flask server with Kaggle dataset...")
            app.run(debug=True, host='0.0.0.0', port=5000)
        else:
            logger.warning("Kaggle dataset not loaded. Server will run with limited functionality.")
            app.run(debug=True, host='0.0.0.0', port=5000)
    else:
        logger.error("Failed to load model and preprocessors. Exiting...")
        exit(1)
