// Simplified Customer Segmentation System - No Batch Analysis

// Global variables
let currentStep = 1;
let predictionHistory = [];

// DOM Elements
const predictionForm = document.getElementById('predictionForm');
const loadingOverlay = document.getElementById('loadingOverlay');
const toastContainer = document.getElementById('toastContainer');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    console.log('Customer Segmentation System loaded');
    initializeApp();
});

function initializeApp() {
    // Load prediction history from localStorage
    loadPredictionHistory();
    
    // Set up form submission
    if (predictionForm) {
        predictionForm.addEventListener('submit', handlePrediction);
    }
}

// Navigation functions
function startQuickPrediction() {
    document.getElementById('welcomeSection').style.display = 'none';
    document.getElementById('predictionSection').style.display = 'block';
    currentStep = 1;
    updateStepIndicator();
}

function viewAnalytics() {
    document.getElementById('welcomeSection').style.display = 'none';
    document.getElementById('analyticsSection').style.display = 'block';
    loadAnalytics();
}

function backToWelcome() {
    document.getElementById('predictionSection').style.display = 'none';
    document.getElementById('analyticsSection').style.display = 'none';
    document.getElementById('welcomeSection').style.display = 'block';
}

// Step navigation
function nextStep() {
    if (currentStep < 4) {
        if (validateCurrentStep()) {
            currentStep++;
            updateStepIndicator();
            if (currentStep === 4) {
                generateSummary();
            }
        }
    }
}

function previousStep() {
    if (currentStep > 1) {
        currentStep--;
        updateStepIndicator();
    }
}

function updateStepIndicator() {
    // Hide all steps
    for (let i = 1; i <= 4; i++) {
        const stepElement = document.getElementById(`step${i}`);
        if (stepElement) {
            stepElement.style.display = 'none';
        }
    }
    
    // Show current step
    const currentStepElement = document.getElementById(`step${currentStep}`);
    if (currentStepElement) {
        currentStepElement.style.display = 'block';
    }
    
    // Update step indicators
    const indicators = document.querySelectorAll('.step-indicator span');
    indicators.forEach((indicator, index) => {
        if (index < currentStep) {
            indicator.classList.add('completed');
            indicator.classList.remove('active');
        } else if (index === currentStep - 1) {
            indicator.classList.add('active');
            indicator.classList.remove('completed');
        } else {
            indicator.classList.remove('active', 'completed');
        }
    });
}

function validateCurrentStep() {
    const currentStepElement = document.getElementById(`step${currentStep}`);
    const requiredFields = currentStepElement.querySelectorAll('[required]');
    
    for (let field of requiredFields) {
        if (!field.value.trim()) {
            showToast(`Please fill in ${field.previousElementSibling.textContent.trim()}`, 'error');
            field.focus();
            return false;
        }
    }
    
    return true;
}

// Form submission
async function handlePrediction(e) {
    e.preventDefault();
    
    if (!validateCurrentStep()) {
        return;
    }
    
    const formData = new FormData(predictionForm);
    const data = {};
    
    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }
    
    try {
        showLoading(true);
        
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.error) {
            showToast(result.error, 'error');
        } else {
            displayPredictionResult(result);
            saveToHistory(data, result);
            showToast('Prediction completed successfully!', 'success');
        }
        
    } catch (error) {
        console.error('Prediction error:', error);
        showToast('Prediction failed: ' + error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// Display prediction result
function displayPredictionResult(result) {
    const resultDiv = document.getElementById('predictionResult');
    const predictedSegment = document.getElementById('predictedSegment');
    const confidenceScore = document.getElementById('confidenceScore');
    const classProbabilities = document.getElementById('classProbabilities');
    const segmentInsights = document.getElementById('segmentInsights');
    
    // Display predicted segment
    if (predictedSegment) {
        predictedSegment.textContent = result.predicted_segment;
        predictedSegment.className = `segment-name segment-${result.predicted_segment.toLowerCase()}`;
    }
    
    // Display confidence
    if (confidenceScore) {
        confidenceScore.textContent = `${(result.confidence * 100).toFixed(1)}%`;
    }
    
    // Display class probabilities
    if (classProbabilities && result.class_probabilities) {
        classProbabilities.innerHTML = '';
        Object.entries(result.class_probabilities).forEach(([segment, probability]) => {
            const probDiv = document.createElement('div');
            probDiv.className = 'probability-item';
            probDiv.innerHTML = `
                <span class="segment-label">${segment}</span>
                <div class="probability-bar">
                    <div class="probability-fill" style="width: ${probability * 100}%"></div>
                </div>
                <span class="probability-value">${(probability * 100).toFixed(1)}%</span>
            `;
            classProbabilities.appendChild(probDiv);
        });
    }
    
    // Display segment insights
    if (segmentInsights) {
        const insights = getSegmentInsights(result.predicted_segment);
        segmentInsights.innerHTML = insights.map(insight => `
            <div class="insight-item">
                <i class="${insight.icon}"></i>
                <span>${insight.text}</span>
            </div>
        `).join('');
    }
    
    // Show result section
    document.getElementById('predictionSection').style.display = 'none';
    resultDiv.style.display = 'block';
}

// Get segment insights
function getSegmentInsights(segment) {
    const insights = {
        'VIP': [
            { icon: 'fas fa-crown', text: 'High-value customer with frequent purchases' },
            { icon: 'fas fa-dollar-sign', text: 'Above average spending patterns' },
            { icon: 'fas fa-star', text: 'Strong brand loyalty and engagement' }
        ],
        'Loyal': [
            { icon: 'fas fa-heart', text: 'Consistent purchasing behavior' },
            { icon: 'fas fa-redo', text: 'Regular repeat customer' },
            { icon: 'fas fa-thumbs-up', text: 'Positive engagement metrics' }
        ],
        'Regular': [
            { icon: 'fas fa-user', text: 'Average shopping patterns' },
            { icon: 'fas fa-shopping-cart', text: 'Standard purchase frequency' },
            { icon: 'fas fa-chart-line', text: 'Moderate engagement levels' }
        ],
        'New': [
            { icon: 'fas fa-sparkles', text: 'Recently acquired customer' },
            { icon: 'fas fa-clock', text: 'Limited purchase history' },
            { icon: 'fas fa-seedling', text: 'Potential for growth' }
        ],
        'At-Risk': [
            { icon: 'fas fa-exclamation-triangle', text: 'Decreasing engagement' },
            { icon: 'fas fa-chart-line', text: 'Declining purchase frequency' },
            { icon: 'fas fa-user-clock', text: 'Long time since last interaction' }
        ]
    };
    
    return insights[segment] || [
        { icon: 'fas fa-info-circle', text: 'Customer segment information' }
    ];
}

// Load sample data
async function loadSampleData() {
    try {
        showLoading(true);
        
        const response = await fetch('/api/sample_data');
        const data = await response.json();
        
        if (data.error) {
            showToast(data.error, 'error');
            return;
        }
        
        if (data.samples && data.samples.length > 0) {
            const sample = data.samples[0];
            
            // Fill form fields with sample data
            Object.keys(sample).forEach(key => {
                const field = predictionForm.querySelector(`[name="${key}"]`);
                if (field) {
                    field.value = sample[key];
                }
            });
            
            showToast('Sample data loaded successfully', 'success');
        }
    } catch (error) {
        console.error('Error loading sample data:', error);
        showToast('Failed to load sample data', 'error');
    } finally {
        showLoading(false);
    }
}

// Generate summary
function generateSummary() {
    const summaryContent = document.getElementById('summaryContent');
    const formData = new FormData(predictionForm);
    const data = {};
    
    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }
    
    const summary = `
        <div class="summary-item">
            <strong>Age:</strong> ${data.age} years
        </div>
        <div class="summary-item">
            <strong>Gender:</strong> ${data.gender}
        </div>
        <div class="summary-item">
            <strong>Location:</strong> ${data.location}
        </div>
        <div class="summary-item">
            <strong>Income:</strong> ${data.income_level}
        </div>
        <div class="summary-item">
            <strong>Recency:</strong> ${data.recency} days
        </div>
        <div class="summary-item">
            <strong>Frequency:</strong> ${data.frequency} purchases
        </div>
        <div class="summary-item">
            <strong>Monetary:</strong> $${parseFloat(data.monetary).toFixed(2)}
        </div>
    `;
    
    summaryContent.innerHTML = summary;
}

// Reset form
function resetForm() {
    predictionForm.reset();
    currentStep = 1;
    updateStepIndicator();
    
    document.getElementById('predictionResult').style.display = 'none';
    document.getElementById('predictionSection').style.display = 'block';
}

// Analytics functions
function loadAnalytics() {
    // Load prediction history
    const history = JSON.parse(localStorage.getItem('predictionHistory') || '[]');
    
    // Update metrics
    updateMetrics(history);
    
    // Draw charts
    drawSegmentChart(history);
    drawRFMVDAChart(history);
    drawTrendsChart(history);
}

function updateMetrics(history) {
    const avgConfidence = document.getElementById('avgConfidence');
    const totalPredictions = document.getElementById('totalPredictions');
    
    if (history.length > 0) {
        const avgConf = history.reduce((sum, item) => sum + item.result.confidence, 0) / history.length;
        avgConfidence.textContent = `${(avgConf * 100).toFixed(1)}%`;
        totalPredictions.textContent = history.length;
    } else {
        avgConfidence.textContent = '0%';
        totalPredictions.textContent = '0';
    }
}

function drawSegmentChart(history) {
    const canvas = document.getElementById('segmentChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const segmentCounts = {};
    
    history.forEach(item => {
        const segment = item.result.predicted_segment;
        segmentCounts[segment] = (segmentCounts[segment] || 0) + 1;
    });
    
    // Simple pie chart
    const total = history.length;
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'];
    let currentAngle = 0;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    Object.entries(segmentCounts).forEach(([segment, count], index) => {
        const percentage = count / total;
        const angle = percentage * 2 * Math.PI;
        
        ctx.beginPath();
        ctx.arc(150, 100, 80, currentAngle, currentAngle + angle);
        ctx.lineTo(150, 100);
        ctx.fillStyle = colors[index % colors.length];
        ctx.fill();
        
        currentAngle += angle;
    });
}

function drawRFMVDAChart(history) {
    const canvas = document.getElementById('rfmvdaChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Simple bar chart for RFMVDA metrics
    const metrics = ['recency', 'frequency', 'monetary', 'visits', 'duration', 'actions'];
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];
    
    metrics.forEach((metric, index) => {
        const values = history.map(item => item.data[metric] || 0);
        const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
        const barHeight = (avg / 100) * 150; // Scale to fit canvas
        
        ctx.fillStyle = colors[index];
        ctx.fillRect(index * 50 + 10, 200 - barHeight, 40, barHeight);
        
        // Label
        ctx.fillStyle = '#333';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(metric.substring(0, 3).toUpperCase(), index * 50 + 30, 220);
    });
}

function drawTrendsChart(history) {
    const canvas = document.getElementById('trendsChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Simple line chart for prediction trends
    const recentHistory = history.slice(-10); // Last 10 predictions
    const confidenceValues = recentHistory.map(item => item.result.confidence);
    
    if (confidenceValues.length < 2) return;
    
    ctx.strokeStyle = '#45B7D1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    confidenceValues.forEach((confidence, index) => {
        const x = (index / (confidenceValues.length - 1)) * 280 + 10;
        const y = 200 - (confidence * 180);
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.stroke();
}

// History management
function saveToHistory(data, result) {
    const historyItem = {
        timestamp: new Date().toISOString(),
        data: data,
        result: result
    };
    
    predictionHistory.push(historyItem);
    
    // Keep only last 50 predictions
    if (predictionHistory.length > 50) {
        predictionHistory = predictionHistory.slice(-50);
    }
    
    localStorage.setItem('predictionHistory', JSON.stringify(predictionHistory));
}

function loadPredictionHistory() {
    const saved = localStorage.getItem('predictionHistory');
    if (saved) {
        predictionHistory = JSON.parse(saved);
    }
}

// UI Helper functions
function showLoading(show) {
    if (loadingOverlay) {
        loadingOverlay.style.display = show ? 'flex' : 'none';
    }
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Help functions
function showHelp() {
    document.getElementById('helpModal').style.display = 'flex';
}

function closeHelp() {
    document.getElementById('helpModal').style.display = 'none';
}

function showFieldHelp(fieldName) {
    const helpText = {
        age: 'Customer age in years (18-100)',
        gender: 'Customer gender identity',
        location: 'Geographic location type',
        income_level: 'Customer income category',
        education: 'Highest education level completed',
        marital_status: 'Current marital status',
        occupation: 'Primary occupation type',
        family_size: 'Number of family members',
        recency: 'Days since last purchase',
        frequency: 'Number of purchases in time period',
        monetary: 'Total amount spent',
        visits: 'Number of website/app visits',
        duration: 'Average session duration in minutes',
        actions: 'Number of actions per session',
        avg_cart_value: 'Average shopping cart value',
        cart_abandonment_rate: 'Rate of abandoned carts (0-1)',
        product_category_preference: 'Preferred product category',
        preferred_device: 'Primary device used',
        preferred_time: 'Preferred shopping time',
        email_engagement: 'Email engagement rate (0-1)',
        social_media_engagement: 'Social media engagement (0-1)',
        loyalty_program_member: 'Loyalty program membership (0/1)',
        discount_usage: 'Discount usage rate (0-1)',
        return_customer_rate: 'Product return rate (0-1)',
        customer_support_tickets: 'Number of support tickets',
        avg_rating_given: 'Average rating given',
        wishlist_items: 'Number of wishlist items',
        referral_count: 'Number of referrals made',
        account_age_days: 'Account age in days'
    };
    
    showToast(helpText[fieldName] || 'Field information not available', 'info');
}

// Export functions for testing
window.CustomerSegmentationApp = {
    handlePrediction,
    displayPredictionResult,
    showToast,
    nextStep,
    previousStep,
    showHelp,
    startQuickPrediction,
    viewAnalytics,
    loadSampleData
};
