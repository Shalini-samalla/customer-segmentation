# Production Deployment Guide

## Docker Deployment (Recommended)

### 1. Create Dockerfile
```dockerfile
FROM python:3.9-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port
EXPOSE 5000

# Set environment variables
ENV FLASK_APP=backend/app.py
ENV FLASK_ENV=production

# Run the application
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "4", "backend.app:app"]
```

### 2. Create docker-compose.yml
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - FLASK_ENV=production
      - PYTHONUNBUFFERED=1
    volumes:
      - ./data:/app/data
      - ./models:/app/models
    restart: unless-stopped
    
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped
```

### 3. Create nginx.conf
```nginx
events {
    worker_connections 1024;
}

http {
    upstream app {
        server app:5000;
    }

    server {
        listen 80;
        server_name your-domain.com;
        
        # Redirect HTTP to HTTPS
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name your-domain.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;

        location / {
            proxy_pass http://app;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Serve static files directly
        location /static/ {
            alias /app/frontend/;
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
}
```

### 4. Deploy with Docker
```bash
# Build and start containers
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

## Cloud Deployment Options

### AWS Deployment

#### 1. EC2 + Docker
```bash
# Launch EC2 instance (t3.medium recommended)
# Install Docker
sudo yum update -y
sudo yum install -y docker
sudo service docker start
sudo usermod -a -G docker ec2-user

# Clone repository and deploy
git clone <your-repo>
cd customer-segmentation-rfmvda
docker-compose up -d
```

#### 2. ECS (Elastic Container Service)
```json
{
  "family": "customer-segmentation",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "executionRoleArn": "arn:aws:iam::account:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "app",
      "image": "your-registry/customer-segmentation:latest",
      "portMappings": [
        {
          "containerPort": 5000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "FLASK_ENV",
          "value": "production"
        }
      ]
    }
  ]
}
```

#### 3. Lambda + API Gateway
```python
# lambda_handler.py
import json
import tensorflow as tf
import joblib
import pandas as pd
from preprocessing import DataPreprocessor

# Load model and preprocessors (outside handler for reuse)
model = tf.keras.models.load_model('/opt/models/customer_segmentation_model.h5')
preprocessor = DataPreprocessor()
preprocessor.load_preprocessors('/opt/models')

def lambda_handler(event, context):
    try:
        # Parse request body
        body = json.loads(event['body'])
        
        # Convert to DataFrame
        input_df = pd.DataFrame([body])
        
        # Preprocess
        input_processed = preprocessor.transform(input_df)
        
        # Predict
        prediction = model.predict(input_processed)
        predicted_class = int(tf.argmax(prediction[0]))
        confidence = float(tf.reduce_max(prediction[0]))
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'predicted_segment': preprocessor.target_encoder.inverse_transform([predicted_class])[0],
                'confidence': confidence
            })
        }
    except Exception as e:
        return {
            'statusCode': 500,
            'body': json.dumps({'error': str(e)})
        }
```

### Google Cloud Platform

#### 1. Cloud Run
```bash
# Build and deploy
gcloud builds submit --tag gcr.io/PROJECT-ID/customer-segmentation
gcloud run deploy --image gcr.io/PROJECT-ID/customer-segmentation --platform managed
```

#### 2. App Engine
```yaml
# app.yaml
runtime: python39

env_variables:
  FLASK_ENV: production

automatic_scaling:
  min_instances: 1
  max_instances: 10
  target_cpu_utilization: 0.65

handlers:
- url: /.*
  script: auto
```

### Azure Deployment

#### 1. Container Instances
```bash
# Create resource group
az group create --name customer-segmentation-rg --location eastus

# Deploy container
az container create \
  --resource-group customer-segmentation-rg \
  --name customer-segmentation-app \
  --image your-registry/customer-segmentation:latest \
  --ports 5000 \
  --environment-variables FLASK_ENV=production
```

#### 2. Azure Functions
```python
# function_app.py
import azure.functions as func
import json
import tensorflow as tf
import pandas as pd

app = func.FunctionApp()

@app.route(route="predict", methods=["POST"])
def predict(req: func.HttpRequest) -> func.HttpResponse:
    try:
        req_body = req.get_json()
        
        # Load model (consider using Application Insights for monitoring)
        model = tf.keras.models.load_models('models/customer_segmentation_model.h5')
        
        # Process prediction
        # ... (similar to Lambda implementation)
        
        return func.HttpResponse(
            json.dumps(result),
            status_code=200,
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e)}),
            status_code=500
        )
```

## Monitoring and Logging

### 1. Application Monitoring
```python
# monitoring.py
import logging
import time
from prometheus_client import Counter, Histogram, generate_latest

# Metrics
REQUEST_COUNT = Counter('requests_total', 'Total requests', ['method', 'endpoint'])
REQUEST_DURATION = Histogram('request_duration_seconds', 'Request duration')
PREDICTION_COUNT = Counter('predictions_total', 'Total predictions', ['segment'])

def setup_logging():
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
        handlers=[
            logging.FileHandler('/app/logs/app.log'),
            logging.StreamHandler()
        ]
    )

def log_prediction(segment, confidence):
    PREDICTION_COUNT.labels(segment=segment).inc()
    logging.info(f"Prediction: {segment} with confidence {confidence:.4f}")
```

### 2. Health Checks
```python
# health.py
def health_check():
    try:
        # Check model availability
        model_status = model is not None
        
        # Check preprocessors
        preprocessor_status = preprocessor is not None
        
        # Check memory usage
        import psutil
        memory_usage = psutil.virtual_memory().percent
        
        return {
            'status': 'healthy' if model_status and preprocessor_status else 'unhealthy',
            'model_loaded': model_status,
            'preprocessor_loaded': preprocessor_status,
            'memory_usage': memory_usage,
            'timestamp': time.time()
        }
    except Exception as e:
        return {
            'status': 'unhealthy',
            'error': str(e),
            'timestamp': time.time()
        }
```

## Security Considerations

### 1. API Security
```python
# security.py
from functools import wraps
import jwt
from flask import request, jsonify

def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        
        if not token:
            return jsonify({'error': 'Missing authorization token'}), 401
        
        try:
            jwt.decode(token.split(' ')[1], SECRET_KEY, algorithms=['HS256'])
        except:
            return jsonify({'error': 'Invalid token'}), 401
        
        return f(*args, **kwargs)
    
    return decorated

# Rate limiting
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

limiter = Limiter(
    app,
    key_func=get_remote_address,
    default_limits=["1000 per hour"]
)

@app.route('/api/predict', methods=['POST'])
@limiter.limit("100 per minute")
@require_auth
def predict():
    # Your prediction logic
    pass
```

### 2. Input Validation
```python
# validation.py
from cerberus import Validator

def validate_customer_data(data):
    schema = {
        'age': {'type': 'integer', 'min': 18, 'max': 100},
        'gender': {'type': 'string', 'allowed': ['Male', 'Female', 'Other']},
        'income_level': {'type': 'string', 'allowed': ['Low', 'Medium', 'High', 'Very High']},
        'recency': {'type': 'float', 'min': 0},
        'frequency': {'type': 'integer', 'min': 0},
        'monetary': {'type': 'float', 'min': 0},
        # ... add all other fields
    }
    
    v = Validator(schema)
    return v.validate(data), v.errors
```

## Performance Optimization

### 1. Model Optimization
```python
# optimization.py
import tensorflow as tf

def optimize_model():
    # Convert to TensorFlow Lite for mobile/edge
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    tflite_model = converter.convert()
    
    # Save optimized model
    with open('models/optimized_model.tflite', 'wb') as f:
        f.write(tflite_model)

# Model quantization
def quantize_model():
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    converter.target_spec.supported_types = [tf.float16]
    quantized_model = converter.convert()
    
    with open('models/quantized_model.tflite', 'wb') as f:
        f.write(quantized_model)
```

### 2. Caching Strategy
```python
# caching.py
from flask_caching import Cache
import hashlib

cache = Cache(app, config={'CACHE_TYPE': 'redis'})

def get_cache_key(data):
    return hashlib.md5(json.dumps(data, sort_keys=True).encode()).hexdigest()

@app.route('/api/predict', methods=['POST'])
@cache.cached(timeout=300, key_prefix=get_cache_key)
def predict():
    # Your prediction logic
    pass
```

## CI/CD Pipeline

### GitHub Actions
```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v2
    - name: Set up Python
      uses: actions/setup-python@v2
      with:
        python-version: 3.9
    - name: Install dependencies
      run: |
        pip install -r requirements.txt
    - name: Run tests
      run: |
        python -m pytest tests/

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v2
    - name: Deploy to production
      run: |
        # Your deployment script
        docker-compose up -d
```

This deployment guide provides comprehensive options for taking your Customer Segmentation system to production with proper monitoring, security, and scalability considerations.
