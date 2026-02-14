// Clean Customer Segmentation System - No Batch Analysis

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
    let history = JSON.parse(localStorage.getItem('predictionHistory') || '[]');
    
    // Add sample data if no history exists
    if (history.length === 0) {
        history = generateSampleData();
    }
    
    // Update metrics
    updateMetrics(history);
    
    // Draw charts
    drawSegmentChart(history);
    drawRFMVDAChart(history);
    drawTrendsChart(history);
}

function generateSampleData() {
    const segments = ['VIP', 'Loyal', 'Regular', 'New', 'At-Risk'];
    const sampleHistory = [];
    
    // Generate 10 sample predictions
    for (let i = 0; i < 10; i++) {
        const segment = segments[Math.floor(Math.random() * segments.length)];
        const sampleData = {
            age: 25 + Math.floor(Math.random() * 30),
            gender: ['Male', 'Female'][Math.floor(Math.random() * 2)],
            location: ['Urban', 'Suburban', 'Rural'][Math.floor(Math.random() * 3)],
            income_level: ['Low', 'Medium', 'High'][Math.floor(Math.random() * 3)],
            education: ['High School', 'Bachelor', 'Master'][Math.floor(Math.random() * 3)],
            marital_status: ['Single', 'Married'][Math.floor(Math.random() * 2)],
            occupation: ['Employed', 'Student', 'Business'][Math.floor(Math.random() * 3)],
            family_size: 1 + Math.floor(Math.random() * 5),
            recency: Math.random() * 50,
            frequency: 1 + Math.random() * 20,
            monetary: 1000 + Math.random() * 20000,
            visits: 5 + Math.random() * 50,
            duration: 10 + Math.random() * 200,
            actions: 5 + Math.random() * 50,
            avg_cart_value: 50 + Math.random() * 500,
            cart_abandonment_rate: Math.random(),
            product_category_preference: ['Electronics', 'Clothing', 'Home'][Math.floor(Math.random() * 3)],
            preferred_device: ['Mobile', 'Desktop', 'Tablet'][Math.floor(Math.random() * 3)],
            preferred_time: ['Morning', 'Afternoon', 'Evening'][Math.floor(Math.random() * 3)],
            email_engagement: Math.random(),
            social_media_engagement: Math.random(),
            loyalty_program_member: Math.random() > 0.5 ? 1 : 0,
            discount_usage: Math.random(),
            return_customer_rate: Math.random(),
            customer_support_tickets: Math.floor(Math.random() * 5),
            avg_rating_given: 3 + Math.random() * 2,
            wishlist_items: Math.floor(Math.random() * 20),
            referral_count: Math.floor(Math.random() * 5),
            account_age_days: 30 + Math.random() * 365
        };
        
        sampleHistory.push({
            timestamp: new Date(Date.now() - (9 - i) * 24 * 60 * 60 * 1000).toISOString(),
            data: sampleData,
            result: {
                predicted_segment: segment,
                confidence: 0.7 + Math.random() * 0.3,
                class_probabilities: {
                    'VIP': segment === 'VIP' ? 0.8 + Math.random() * 0.2 : Math.random() * 0.2,
                    'Loyal': segment === 'Loyal' ? 0.8 + Math.random() * 0.2 : Math.random() * 0.2,
                    'Regular': segment === 'Regular' ? 0.8 + Math.random() * 0.2 : Math.random() * 0.2,
                    'New': segment === 'New' ? 0.8 + Math.random() * 0.2 : Math.random() * 0.2,
                    'At-Risk': segment === 'At-Risk' ? 0.8 + Math.random() * 0.2 : Math.random() * 0.2
                }
            }
        });
    }
    
    return sampleHistory;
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
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // If no history, show placeholder
    if (history.length === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No prediction data available', canvas.width / 2, canvas.height / 2);
        return;
    }
    
    // Simple pie chart
    const total = history.length;
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'];
    let currentAngle = 0;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 80;
    
    Object.entries(segmentCounts).forEach(([segment, count], index) => {
        const percentage = count / total;
        const angle = percentage * 2 * Math.PI;
        
        // Draw pie slice
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + angle);
        ctx.closePath();
        ctx.fillStyle = colors[index % colors.length];
        ctx.fill();
        
        // Draw label
        const labelAngle = currentAngle + angle / 2;
        const labelX = centerX + Math.cos(labelAngle) * (radius + 20);
        const labelY = centerY + Math.sin(labelAngle) * (radius + 20);
        
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${segment} (${count})`, labelX, labelY);
        
        currentAngle += angle;
    });
}

function drawRFMVDAChart(history) {
    const canvas = document.getElementById('rfmvdaChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // If no history, show placeholder
    if (history.length === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No prediction data available', canvas.width / 2, canvas.height / 2);
        return;
    }
    
    // Simple bar chart for RFMVDA metrics
    const metrics = ['recency', 'frequency', 'monetary', 'visits', 'duration', 'actions'];
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];
    const barWidth = 40;
    const barSpacing = 50;
    const maxHeight = 150;
    const startX = 20;
    const startY = canvas.height - 30;
    
    metrics.forEach((metric, index) => {
        const values = history.map(item => item.data[metric] || 0);
        const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
        
        // Scale the value to fit in canvas
        const maxValue = Math.max(...values);
        const scaledHeight = (avg / maxValue) * maxHeight;
        
        // Draw bar
        const x = startX + index * barSpacing;
        const y = startY - scaledHeight;
        
        ctx.fillStyle = colors[index % colors.length];
        ctx.fillRect(x, y, barWidth, scaledHeight);
        
        // Draw value on top of bar
        ctx.fillStyle = '#333';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(avg.toFixed(1), x + barWidth / 2, y - 5);
        
        // Draw label
        ctx.fillText(metric.substring(0, 3).toUpperCase(), x + barWidth / 2, startY + 15);
    });
}

function drawTrendsChart(history) {
    const canvas = document.getElementById('trendsChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // If no history, show placeholder
    if (history.length === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No prediction data available', canvas.width / 2, canvas.height / 2);
        return;
    }
    
    // Simple line chart for prediction trends
    const recentHistory = history.slice(-10); // Last 10 predictions
    const confidenceValues = recentHistory.map(item => item.result.confidence);
    
    if (confidenceValues.length < 2) {
        ctx.fillStyle = '#999';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Need at least 2 predictions for trends', canvas.width / 2, canvas.height / 2);
        return;
    }
    
    // Draw axes
    const padding = 20;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, canvas.height - padding);
    ctx.stroke();
    
    // Draw line chart
    ctx.strokeStyle = '#45B7D1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    confidenceValues.forEach((confidence, index) => {
        const x = padding + (index / (confidenceValues.length - 1)) * chartWidth;
        const y = canvas.height - padding - (confidence * chartHeight);
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
        
        // Draw point
        ctx.fillStyle = '#45B7D1';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, 2 * Math.PI);
        ctx.fill();
    });
    
    ctx.stroke();
    
    // Draw labels
    ctx.fillStyle = '#333';
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Prediction #', canvas.width / 2, canvas.height - 5);
    
    ctx.save();
    ctx.translate(10, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Confidence', 0, 0);
    ctx.restore();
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
