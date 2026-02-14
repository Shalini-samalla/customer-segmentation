# Performance Analysis & Optimization Guide

## Model Performance Metrics

### Current Performance
- **Accuracy**: 97.05%
- **Precision**: 97.05%
- **Recall**: 97.05%
- **Loss**: 0.0691
- **F1-Score**: 97.02%

### Per-Class Performance Analysis

Based on the confusion matrix and classification report:

#### VIP Customers
- **Precision**: 88%
- **Recall**: 56%
- **F1-Score**: 68%
- **Analysis**: Lower recall indicates the model struggles to identify all VIP customers, possibly due to class imbalance (only 136 VIP samples in training data).

#### Loyal Customers
- **Precision**: 96%
- **Recall**: 98%
- **F1-Score**: 97%
- **Analysis**: Excellent performance with good balance between precision and recall.

#### Regular Customers
- **Precision**: 99%
- **Recall**: 97%
- **F1-Score**: 98%
- **Analysis**: Best performance due to largest class representation (5124 samples).

#### New Customers
- **Precision**: 92%
- **Recall**: 95%
- **F1-Score**: 94%
- **Analysis**: Good performance despite smaller class size (308 samples).

## Performance Bottlenecks

### 1. Class Imbalance
**Issue**: VIP customers represent only 1.36% of the dataset (136/10,000 samples).

**Impact**: Model is biased toward majority classes, leading to poor VIP recall.

**Solutions**:
```python
# Option 1: Class weighting
class_weights = {
    0: 1.0,    # Loyal
    1: 3.0,    # New (underrepresented)
    2: 1.0,    # Regular
    3: 10.0    # VIP (severely underrepresented)
}

model.fit(X_train, y_train, class_weight=class_weights)

# Option 2: Oversampling minority classes
from imblearn.over_sampling import SMOTE
smote = SMOTE(random_state=42)
X_resampled, y_resampled = smote.fit_resample(X_train, y_train)

# Option 3: Focal loss for imbalanced classification
import tensorflow as tf
def focal_loss(gamma=2., alpha=.25):
    def focal_loss_fixed(y_true, y_pred):
        pt_1 = tf.where(tf.equal(y_true, 1), y_pred, tf.ones_like(y_pred))
        pt_0 = tf.where(tf.equal(y_true, 0), y_pred, tf.zeros_like(y_pred))
        return -K.mean(alpha * K.pow(1. - pt_1, gamma) * K.log(pt_1 + K.epsilon())) - \
               K.mean((1 - alpha) * K.pow(pt_0, gamma) * K.log(1. - pt_0 + K.epsilon()))
    return focal_loss_fixed
```

### 2. Model Architecture Optimization

**Current Architecture Analysis**:
- Input: 29 features
- Hidden Layer 1: 128 neurons (ReLU)
- Hidden Layer 2: 128 neurons (Sigmoid)
- Output: 4 neurons (Softmax)

**Optimization Strategies**:

#### Architecture Improvements
```python
def build_optimized_model(input_shape=29, num_classes=4):
    model = Sequential([
        # Input layer with batch normalization
        Dense(128, activation='relu', input_shape=(input_shape,)),
        BatchNormalization(),
        Dropout(0.3),
        
        # First hidden layer
        Dense(128, activation='relu'),
        BatchNormalization(),
        Dropout(0.3),
        
        # Second hidden layer with different activation
        Dense(64, activation='elu'),  # Reduced size, ELU activation
        BatchNormalization(),
        Dropout(0.2),
        
        # Additional hidden layer for better representation
        Dense(32, activation='relu'),
        BatchNormalization(),
        Dropout(0.1),
        
        # Output layer
        Dense(num_classes, activation='softmax')
    ])
    
    # Use Adam with learning rate scheduling
    optimizer = Adam(learning_rate=0.001)
    
    model.compile(
        optimizer=optimizer,
        loss='categorical_crossentropy',
        metrics=['accuracy', 'precision', 'recall']
    )
    
    return model
```

#### Hyperparameter Tuning
```python
from kerastuner.tuners import RandomSearch

def build_model(hp):
    model = Sequential()
    
    # Tune number of layers
    for i in range(hp.Int('num_layers', 2, 4)):
        model.add(Dense(
            units=hp.Int(f'units_{i}', min_value=32, max_value=256, step=32),
            activation=hp.Choice(f'activation_{i}', ['relu', 'elu', 'swish'])
        ))
        model.add(BatchNormalization())
        model.add(Dropout(hp.Float(f'dropout_{i}', 0.1, 0.5, step=0.1)))
    
    model.add(Dense(4, activation='softmax'))
    
    # Tune learning rate
    hp_learning_rate = hp.Choice('learning_rate', values=[1e-2, 1e-3, 1e-4])
    
    model.compile(
        optimizer=Adam(learning_rate=hp_learning_rate),
        loss='categorical_crossentropy',
        metrics=['accuracy']
    )
    
    return model

tuner = RandomSearch(
    build_model,
    objective='val_accuracy',
    max_trials=20,
    executions_per_trial=2,
    directory='tuning',
    project_name='customer_segmentation'
)
```

### 3. Training Optimization

#### Advanced Callbacks
```python
from tensorflow.keras.callbacks import (
    EarlyStopping,
    ModelCheckpoint,
    ReduceLROnPlateau,
    TensorBoard,
    CSVLogger
)

callbacks = [
    EarlyStopping(
        monitor='val_loss',
        patience=20,
        restore_best_weights=True,
        verbose=1
    ),
    ModelCheckpoint(
        '../models/best_model.h5',
        monitor='val_accuracy',
        save_best_only=True,
        verbose=1
    ),
    ReduceLROnPlateau(
        monitor='val_loss',
        factor=0.5,
        patience=10,
        min_lr=1e-7,
        verbose=1
    ),
    TensorBoard(
        log_dir='./logs',
        histogram_freq=1,
        write_graph=True,
        write_images=True
    ),
    CSVLogger('training_log.csv')
]
```

#### Data Augmentation for Tabular Data
```python
def augment_tabular_data(X, y, augmentation_factor=2):
    """Augment tabular data by adding noise to numerical features"""
    augmented_X = []
    augmented_y = []
    
    for _ in range(augmentation_factor):
        # Add Gaussian noise to numerical features
        noise = np.random.normal(0, 0.01, X.shape)
        X_noisy = X + noise
        
        # Clip values to reasonable ranges
        X_noisy = np.clip(X_noisy, X.min(), X.max())
        
        augmented_X.append(X_noisy)
        augmented_y.append(y)
    
    return np.vstack([X] + augmented_X), np.hstack([y] + augmented_y)
```

## API Performance Optimization

### 1. Response Time Optimization

#### Model Caching
```python
from flask_caching import Cache
import hashlib

cache = Cache(app, config={'CACHE_TYPE': 'redis'})

def get_cache_key(data):
    """Generate cache key based on input data"""
    data_str = json.dumps(data, sort_keys=True)
    return hashlib.md5(data_str.encode()).hexdigest()

@app.route('/api/predict', methods=['POST'])
@cache.cached(timeout=300, key_prefix=get_cache_key)
def predict():
    # Your prediction logic
    pass
```

#### Batch Processing Optimization
```python
import concurrent.futures
from multiprocessing import Pool

def predict_batch_optimized(customers, batch_size=32):
    """Optimized batch prediction using parallel processing"""
    results = []
    
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        # Process in batches
        for i in range(0, len(customers), batch_size):
            batch = customers[i:i+batch_size]
            batch_results = list(executor.map(predict_single, batch))
            results.extend(batch_results)
    
    return results
```

### 2. Memory Optimization

#### Model Quantization
```python
def quantize_model():
    """Quantize model for reduced memory usage"""
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    converter.target_spec.supported_types = [tf.float16]
    
    quantized_model = converter.convert()
    
    with open('models/quantized_model.tflite', 'wb') as f:
        f.write(quantized_model)
    
    return quantized_model
```

#### Lazy Loading
```python
class LazyModelLoader:
    def __init__(self, model_path):
        self.model_path = model_path
        self._model = None
    
    @property
    def model(self):
        if self._model is None:
            self._model = tf.keras.models.load_model(self.model_path)
        return self._model

# Usage
model_loader = LazyModelLoader('../models/customer_segmentation_model.h5')
```

## Scalability Analysis

### 1. Horizontal Scaling

#### Load Balancing Configuration
```nginx
upstream app_servers {
    server app1:5000 weight=3;
    server app2:5000 weight=2;
    server app3:5000 weight=1;
}

server {
    listen 80;
    location / {
        proxy_pass http://app_servers;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### Kubernetes Deployment
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: customer-segmentation
spec:
  replicas: 3
  selector:
    matchLabels:
      app: customer-segmentation
  template:
    metadata:
      labels:
        app: customer-segmentation
    spec:
      containers:
      - name: app
        image: customer-segmentation:latest
        ports:
        - containerPort: 5000
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /api/health
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/health
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 5
```

### 2. Database Scaling

#### Redis Caching Strategy
```python
import redis
from datetime import timedelta

redis_client = redis.Redis(host='redis', port=6379, db=0)

class PredictionCache:
    def __init__(self, redis_client):
        self.redis = redis_client
        self.default_ttl = timedelta(minutes=30)
    
    def get(self, key):
        cached = self.redis.get(key)
        return json.loads(cached) if cached else None
    
    def set(self, key, value, ttl=None):
        ttl = ttl or self.default_ttl
        self.redis.setex(key, ttl, json.dumps(value))
    
    def invalidate_pattern(self, pattern):
        keys = self.redis.keys(pattern)
        if keys:
            self.redis.delete(*keys)
```

## Monitoring & Performance Metrics

### 1. Application Performance Monitoring (APM)

#### Custom Metrics
```python
from prometheus_client import Counter, Histogram, Gauge, generate_latest

# Define metrics
REQUEST_COUNT = Counter('requests_total', 'Total requests', ['method', 'endpoint'])
REQUEST_DURATION = Histogram('request_duration_seconds', 'Request duration')
PREDICTION_COUNT = Counter('predictions_total', 'Total predictions', ['segment'])
MODEL_INFERENCE_TIME = Histogram('model_inference_seconds', 'Model inference time')
ACTIVE_CONNECTIONS = Gauge('active_connections', 'Active connections')

@app.before_request
def before_request():
    request.start_time = time.time()
    ACTIVE_CONNECTIONS.inc()

@app.after_request
def after_request(response):
    request_duration = time.time() - request.start_time
    REQUEST_DURATION.observe(request_duration)
    REQUEST_COUNT.labels(method=request.method, endpoint=request.endpoint).inc()
    ACTIVE_CONNECTIONS.dec()
    return response
```

#### Performance Dashboard
```python
@app.route('/metrics')
def metrics():
    """Prometheus metrics endpoint"""
    return generate_latest()

@app.route('/performance')
def performance_dashboard():
    """Performance dashboard"""
    metrics_data = {
        'total_requests': REQUEST_COUNT._value.get(),
        'avg_response_time': REQUEST_DURATION.observe()[0],
        'total_predictions': PREDICTION_COUNT._value.get(),
        'active_connections': ACTIVE_CONNECTIONS._value.get()
    }
    return render_template('performance.html', metrics=metrics_data)
```

### 2. Model Performance Monitoring

#### Drift Detection
```python
class ModelDriftDetector:
    def __init__(self, reference_data):
        self.reference_stats = self.calculate_stats(reference_data)
    
    def calculate_stats(self, data):
        return {
            'mean': data.mean(),
            'std': data.std(),
            'min': data.min(),
            'max': data.max()
        }
    
    def detect_drift(self, current_data, threshold=0.1):
        current_stats = self.calculate_stats(current_data)
        drift_score = 0
        
        for feature in self.reference_stats:
            mean_diff = abs(self.reference_stats[feature]['mean'] - current_stats[feature]['mean'])
            std_ratio = current_stats[feature]['std'] / self.reference_stats[feature]['std']
            
            if mean_diff > threshold or std_ratio > 2 or std_ratio < 0.5:
                drift_score += 1
        
        return drift_score / len(self.reference_stats)
```

## Performance Benchmarks

### Expected Performance Metrics

| Metric | Target | Current | Status |
|--------|--------|---------|--------|
| API Response Time | < 100ms | ~150ms | ⚠️ Needs Optimization |
| Model Inference Time | < 50ms | ~80ms | ⚠️ Needs Optimization |
| Memory Usage | < 512MB | ~400MB | ✅ Good |
| CPU Usage | < 50% | ~30% | ✅ Good |
| Accuracy | > 95% | 97.05% | ✅ Excellent |
| VIP Class Recall | > 70% | 56% | ⚠️ Needs Improvement |

### Optimization Roadmap

1. **Short Term (1-2 weeks)**
   - Implement model caching
   - Add class weighting for VIP customers
   - Optimize API response time

2. **Medium Term (1-2 months)**
   - Implement model quantization
   - Add hyperparameter tuning
   - Deploy monitoring dashboard

3. **Long Term (3-6 months)**
   - Implement ensemble methods
   - Add real-time retraining
   - Deploy to Kubernetes cluster

This performance analysis provides a comprehensive roadmap for optimizing the Customer Segmentation system for production use.
