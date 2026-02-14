// Customer Segmentation PWA JavaScript - Enhanced Version

// Global variables
let deferredPrompt;
let isOnline = navigator.onLine;
let predictionHistory = [];
let currentStep = 1;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    setupServiceWorker();
    setupInstallPrompt();
});

// Initialize app
function initializeApp() {
    updateOnlineStatus();
    loadPredictionHistory();
    initializeCharts();
    showWelcomeSection();
}

// Show welcome section
function showWelcomeSection() {
    const welcomeSection = document.getElementById('welcomeSection');
    const mainTabs = document.getElementById('mainTabs');
    
    if (welcomeSection && mainTabs) {
        welcomeSection.style.display = 'block';
        mainTabs.style.display = 'none';
    }
}

// Welcome section navigation functions
function startQuickPrediction() {
    hideWelcomeSection();
    switchTab('single');
    resetFormToStep(1);
}

function startBatchAnalysis() {
    hideWelcomeSection();
    switchTab('batch');
}

function viewAnalytics() {
    hideWelcomeSection();
    switchTab('analytics');
    loadAnalytics();
}

function hideWelcomeSection() {
    const welcomeSection = document.getElementById('welcomeSection');
    const mainTabs = document.getElementById('mainTabs');
    
    if (welcomeSection && mainTabs) {
        welcomeSection.style.display = 'none';
        mainTabs.style.display = 'flex';
    }
}

// Form step navigation
function nextStep() {
    if (validateCurrentStep()) {
        if (currentStep < 4) {
            // Mark current step as completed
            document.getElementById(`step${currentStep}`).classList.add('completed');
            document.getElementById(`step${currentStep}`).classList.remove('active');
            
            // Move to next step
            currentStep++;
            showStep(currentStep);
            
            // If moving to review step, populate review content
            if (currentStep === 4) {
                populateReviewContent();
            }
        }
    }
}

function previousStep() {
    if (currentStep > 1) {
        // Remove active from current step
        document.getElementById(`step${currentStep}`).classList.remove('active');
        
        // Move to previous step
        currentStep--;
        showStep(currentStep);
        
        // Remove completed class from previous step
        document.getElementById(`step${currentStep}`).classList.remove('completed');
        document.getElementById(`step${currentStep}`).classList.add('active');
    }
}

function showStep(stepNumber) {
    // Hide all form steps
    document.querySelectorAll('.form-step').forEach(step => {
        step.classList.remove('active');
    });
    
    // Show current step
    document.getElementById(`formStep${stepNumber}`).classList.add('active');
    
    // Update progress indicator
    document.querySelectorAll('.step').forEach((step, index) => {
        step.classList.remove('active');
        if (index + 1 === stepNumber) {
            step.classList.add('active');
        }
    });
}

function resetFormToStep(stepNumber) {
    currentStep = stepNumber;
    
    // Reset progress indicator
    document.querySelectorAll('.step').forEach((step, index) => {
        step.classList.remove('active', 'completed');
        if (index + 1 === stepNumber) {
            step.classList.add('active');
        }
    });
    
    // Show only specified step
    document.querySelectorAll('.form-step').forEach(step => {
        step.classList.remove('active');
    });
    document.getElementById(`formStep${stepNumber}`).classList.add('active');
}

function validateCurrentStep() {
    const currentFormStep = document.getElementById(`formStep${currentStep}`);
    const requiredFields = currentFormStep.querySelectorAll('[required]');
    
    for (let field of requiredFields) {
        if (!field.value) {
            field.focus();
            showToast(`Please fill in ${field.previousElementSibling.textContent.replace('?', '').trim()}`, 'warning');
            return false;
        }
        
        // Additional validation for specific fields
        if (field.type === 'number') {
            const value = parseFloat(field.value);
            const min = parseFloat(field.min);
            const max = parseFloat(field.max);
            
            if (value < min || value > max) {
                field.focus();
                showToast(`${field.previousElementSibling.textContent.replace('?', '').trim()} must be between ${min} and ${max}`, 'warning');
                return false;
            }
        }
    }
    
    return true;
}

function populateReviewContent() {
    const form = document.getElementById('predictionForm');
    const formData = new FormData(form);
    const reviewContent = document.getElementById('reviewContent');
    
    let reviewHTML = '';
    
    // Group fields by category
    const fieldGroups = {
        'Basic Information': ['age', 'gender', 'location', 'income_level', 'education', 'marital_status', 'occupation', 'family_size'],
        'RFMVDA Metrics': ['recency', 'frequency', 'monetary', 'visits', 'duration', 'actions'],
        'Behavioral Patterns': ['avg_cart_value', 'cart_abandonment_rate', 'product_category_preference', 'preferred_device', 'preferred_time', 'email_engagement', 'social_media_engagement', 'loyalty_program_member', 'discount_usage', 'return_customer_rate', 'customer_support_tickets', 'avg_rating_given', 'wishlist_items', 'referral_count', 'account_age_days']
    };
    
    for (const [groupName, fields] of Object.entries(fieldGroups)) {
        reviewHTML += `<div class="review-group">
            <h5>${groupName}</h5>
            <div class="review-items">`;
        
        fields.forEach(fieldName => {
            const value = formData.get(fieldName);
            const label = document.querySelector(`[name="${fieldName}"]`).previousElementSibling.textContent.replace('?', '').trim();
            
            reviewHTML += `
                <div class="review-item">
                    <span class="review-label">${label}:</span>
                    <span class="review-value">${formatReviewValue(fieldName, value)}</span>
                </div>
            `;
        });
        
        reviewHTML += `</div></div>`;
    }
    
    reviewContent.innerHTML = reviewHTML;
}

function formatReviewValue(fieldName, value) {
    // Format values for better readability
    switch (fieldName) {
        case 'monetary':
        case 'avg_cart_value':
            return `$${parseFloat(value).toFixed(2)}`;
        case 'recency':
            return `${value} days`;
        case 'frequency':
            return `${value} purchases`;
        case 'visits':
            return `${value} visits`;
        case 'duration':
            return `${Math.round(value)} seconds`;
        case 'actions':
            return `${value} actions/session`;
        case 'cart_abandonment_rate':
        case 'email_engagement':
        case 'social_media_engagement':
        case 'discount_usage':
        case 'return_customer_rate':
            return `${(parseFloat(value) * 100).toFixed(1)}%`;
        case 'account_age_days':
            return `${value} days`;
        case 'loyalty_program_member':
            return value === '1' ? 'Yes' : 'No';
        default:
            return value;
    }
}

// Help system
function showHelp(fieldName) {
    const helpContent = getHelpContent(fieldName);
    if (helpContent) {
        showHelpModal(helpContent);
    }
}

function getHelpContent(fieldName) {
    const helpTexts = {
        'age': {
            title: 'Customer Age',
            content: `
                <p>The customer's age in years. This helps understand their life stage and purchasing patterns.</p>
                <h4>Typical ranges:</h4>
                <ul>
                    <li>18-25: Young adults, students</li>
                    <li>26-35: Early career professionals</li>
                    <li>36-50: Established professionals</li>
                    <li>51-65: Mature customers</li>
                    <li>66-80: Retirees</li>
                </ul>
            `
        },
        'gender': {
            title: 'Gender',
            content: `
                <p>Customer's gender identity. This helps in understanding purchasing preferences and behavior patterns.</p>
                <h4>Why it matters:</h4>
                <ul>
                    <li>Different product preferences</li>
                    <li>Varying shopping behaviors</li>
                    <li>Response to marketing messages</li>
                </ul>
            `
        },
        'location': {
            title: 'Location Type',
            content: `
                <p>The type of area where customer lives.</p>
                <h4>Location types:</h4>
                <ul>
                    <li><strong>Urban:</strong> City dwellers, often tech-savvy</li>
                    <li><strong>Suburban:</strong> Family-oriented, stable</li>
                    <li><strong>Rural:</strong> Community-focused, traditional</li>
                </ul>
            `
        },
        'income_level': {
            title: 'Income Level',
            content: `
                <p>Customer's income category affects purchasing power and product preferences.</p>
                <h4>Income categories:</h4>
                <ul>
                    <li><strong>Low:</strong> Budget-conscious shoppers</li>
                    <li><strong>Medium:</strong> Balanced spending habits</li>
                    <li><strong>High:</strong> Premium product buyers</li>
                    <li><strong>Very High:</strong> Luxury segment</li>
                </ul>
            `
        },
        'recency': {
            title: 'Recency',
            content: `
                <p>Days since customer's last purchase. Lower values indicate more recent activity.</p>
                <h4>Recency ranges:</h4>
                <ul>
                    <li><strong>0-7 days:</strong> Very active</li>
                    <li><strong>8-30 days:</strong> Recently active</li>
                    <li><strong>31-90 days:</strong> Moderately active</li>
                    <li><strong>90+ days:</strong> At risk of churn</li>
                </ul>
            `
        },
        'frequency': {
            title: 'Purchase Frequency',
            content: `
                <p>Number of purchases in the last 6 months. Higher values indicate loyal customers.</p>
                <h4>Frequency levels:</h4>
                <ul>
                    <li><strong>1-2:</strong> Occasional buyers</li>
                    <li><strong>3-5:</strong> Regular customers</li>
                    <li><strong>6-10:</strong> Frequent buyers</li>
                    <li><strong>10+:</strong> Very loyal customers</li>
                </ul>
            `
        },
        'monetary': {
            title: 'Monetary Value',
            content: `
                <p>Total amount spent by the customer. This indicates their value to your business.</p>
                <h4>Monetary segments:</h4>
                <ul>
                    <li><strong>Under $100:</strong> Low value</li>
                    <li><strong>$100-$500:</strong> Medium value</li>
                    <li><strong>$500-$1000:</strong> High value</li>
                    <li><strong>Over $1000:</strong> Very high value</li>
                </ul>
            `
        },
        'visits': {
            title: 'Website Visits',
            content: `
                <p>Total number of website visits. Shows engagement level beyond purchases.</p>
                <h4>Visit patterns:</h4>
                <ul>
                    <li><strong>1-5:</strong> Low engagement</li>
                    <li><strong>6-15:</strong> Moderate engagement</li>
                    <li><strong>16-30:</strong> High engagement</li>
                    <li><strong>30+:</strong> Very high engagement</li>
                </ul>
            `
        },
        'duration': {
            title: 'Session Duration',
            content: `
                <p>Average time spent per website visit in seconds. Longer sessions indicate higher interest.</p>
                <h4>Duration categories:</h4>
                <ul>
                    <li><strong>Under 60s:</strong> Quick browsing</li>
                    <li><strong>60-180s:</strong> Normal browsing</li>
                    <li><strong>180-600s:</strong> Engaged browsing</li>
                    <li><strong>600s+:</strong> Deep engagement</li>
                </ul>
            `
        },
        'actions': {
            title: 'Actions per Session',
            content: `
                <p>Average number of actions (clicks, searches, etc.) per visit.</p>
                <h4>Action levels:</h4>
                <ul>
                    <li><strong>1-3:</strong> Minimal interaction</li>
                    <li><strong>4-8:</strong> Normal interaction</li>
                    <li><strong>9-15:</strong> High interaction</li>
                    <li><strong>15+:</strong> Very high interaction</li>
                </ul>
            `
        }
    };
    
    return helpTexts[fieldName] || {
        title: 'Field Information',
        content: '<p>This field helps us better understand customer behavior and preferences for more accurate segmentation.</p>'
    };
}

function showHelpModal(helpContent) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('helpModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'helpModal';
        modal.className = 'help-modal';
        modal.innerHTML = `
            <div class="help-content">
                <div class="help-header">
                    <h3 id="helpTitle">Help</h3>
                    <button class="help-close" onclick="closeHelpModal()">&times;</button>
                </div>
                <div class="help-body" id="helpBody">
                    Help content will appear here
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    
    // Update content
    document.getElementById('helpTitle').textContent = helpContent.title;
    document.getElementById('helpBody').innerHTML = helpContent.content;
    
    // Show modal
    modal.classList.add('active');
    
    // Close on outside click
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeHelpModal();
        }
    });
}

function closeHelpModal() {
    const modal = document.getElementById('helpModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

// Handle prediction form submission
async function handlePrediction(e) {
    e.preventDefault();
    
    if (!isOnline) {
        showToast('You are offline. Please check your internet connection.', 'error');
        return;
    }

    showLoading(true);

    try {
        const formData = new FormData(e.target);
        const customerData = {};
        
        // Convert form data to object
        for (let [key, value] of formData.entries()) {
            // Convert numeric values
            if (['age', 'family_size', 'recency', 'frequency', 'monetary', 'visits', 
                 'duration', 'actions', 'avg_cart_value', 'cart_abandonment_rate',
                 'email_engagement', 'social_media_engagement', 'loyalty_program_member',
                 'discount_usage', 'return_customer_rate', 'customer_support_tickets',
                 'avg_rating_given', 'wishlist_items', 'referral_count', 'account_age_days'].includes(key)) {
                customerData[key] = parseFloat(value);
            } else {
                customerData[key] = value;
            }
        }

        // Make API call
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(customerData)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        // Display results
        displayPredictionResult(result);
        
        // Add to history
        addToHistory(customerData, result);
        
        // Move to results step
        document.getElementById(`step${currentStep}`).classList.add('completed');
        document.getElementById(`step${currentStep}`).classList.remove('active');
        currentStep = 4;
        showStep(4);
        
        showToast('Prediction completed successfully!', 'success');
        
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
    const segmentBadge = document.getElementById('segmentBadge');
    const confidenceValue = document.getElementById('confidenceValue');
    const confidenceBar = document.getElementById('confidenceBar');
    const probabilitiesChart = document.getElementById('probabilitiesChart');
    const segmentInsights = document.getElementById('segmentInsights');

    if (!resultDiv || !segmentBadge || !confidenceValue) {
        console.error('Result display elements not found');
        showToast('Error displaying results', 'error');
        return;
    }

    // Set segment badge
    segmentBadge.textContent = result.predicted_segment;
    segmentBadge.className = 'segment-badge';
    
    // Set confidence
    const confidencePercent = Math.round(result.confidence * 100);
    confidenceValue.textContent = `${confidencePercent}%`;
    if (confidenceBar) {
        confidenceBar.style.width = `${confidencePercent}%`;
    }

    // Display probabilities
    if (probabilitiesChart) {
        probabilitiesChart.innerHTML = '';
        Object.entries(result.class_probabilities).forEach(([segment, probability]) => {
            const probPercent = Math.round(probability * 100);
            const probabilityItem = document.createElement('div');
            probabilityItem.className = 'probability-item';
            probabilityItem.innerHTML = `
                <div class="probability-label">${segment}</div>
                <div class="probability-bar">
                    <div class="probability-fill" style="width: ${probPercent}%"></div>
                </div>
                <div class="probability-value">${probPercent}%</div>
            `;
            probabilitiesChart.appendChild(probabilityItem);
        });
    }

    // Display segment insights
    if (segmentInsights) {
        segmentInsights.innerHTML = getSegmentInsights(result.predicted_segment);
    }

    // Show result section
    resultDiv.style.display = 'block';
    resultDiv.scrollIntoView({ behavior: 'smooth' });
}

// Get segment insights
function getSegmentInsights(segment) {
    const insights = {
        'VIP': [
            { icon: 'fas fa-star', text: 'High-value customer with exceptional loyalty' },
            { icon: 'fas fa-gift', text: 'Offer exclusive VIP benefits and personalized services' },
            { icon: 'fas fa-phone', text: 'Provide priority customer support' },
            { icon: 'fas fa-chart-line', text: 'Focus on retention and upselling opportunities' }
        ],
        'Loyal': [
            { icon: 'fas fa-heart', text: 'Consistent customer with good purchase frequency' },
            { icon: 'fas fa-percentage', text: 'Reward with loyalty programs and special discounts' },
            { icon: 'fas fa-bell', text: 'Keep engaged with personalized recommendations' },
            { icon: 'fas fa-users', text: 'Encourage referrals and community participation' }
        ],
        'Regular': [
            { icon: 'fas fa-user', text: 'Standard customer with average engagement' },
            { icon: 'fas fa-bullhorn', text: 'Target with marketing campaigns to increase frequency' },
            { icon: 'fas fa-tag', text: 'Offer seasonal promotions and product recommendations' },
            { icon: 'fas fa-envelope', text: 'Maintain regular communication through newsletters' }
        ],
        'New': [
            { icon: 'fas fa-sparkles', text: 'Recently acquired customer' },
            { icon: 'fas fa-graduation-cap', text: 'Provide onboarding and educational content' },
            { icon: 'fas fa-gift', text: 'Offer welcome bonuses and first-purchase incentives' },
            { icon: 'fas fa-compass', text: 'Guide through product discovery and features' }
        ],
        'At-Risk': [
            { icon: 'fas fa-exclamation-triangle', text: 'Customer showing signs of disengagement' },
            { icon: 'fas fa-life-ring', text: 'Implement re-engagement campaigns' },
            { icon: 'fas fa-percentage', text: 'Offer special discounts and incentives' },
            { icon: 'fas fa-comments', text: 'Reach out for feedback and support' }
        ],
        'Churned': [
            { icon: 'fas fa-user-times', text: 'Inactive customer who has stopped purchasing' },
            { icon: 'fas fa-redo', text: 'Launch win-back campaigns with compelling offers' },
            { icon: 'fas fa-question-circle', text: 'Survey to understand reasons for leaving' },
            { icon: 'fas fa-rocket', text: 'Highlight new products and improvements' }
        ]
    };

    const segmentInsights = insights[segment] || insights['Regular'];
    
    return segmentInsights.map(insight => `
        <div class="insight-item">
            <i class="${insight.icon}"></i>
            <span>${insight.text}</span>
        </div>
    `).join('');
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
            // Load first sample into form
            const sample = data.samples[0];
            const form = document.getElementById('predictionForm');
            
            // Fill form fields with sample data
            Object.keys(sample).forEach(key => {
                const field = form.querySelector(`[name="${key}"]`);
                if (field) {
                    field.value = sample[key];
                }
            });
            
            // Show dataset info
            if (data.dataset_info) {
                showToast(`Loaded sample from ${data.dataset_info.source} (${data.dataset_info.total_records} records available)`, 'success');
            } else {
                showToast('Sample data loaded successfully', 'success');
            }
        }
    } catch (error) {
        console.error('Error loading sample data:', error);
        showToast('Failed to load sample data', 'error');
    } finally {
        showLoading(false);
    }
}

// Load dataset sample for batch processing
async function loadDatasetSample() {
    try {
        showLoading(true);
        
        const response = await fetch('/api/dataset_sample?size=50');
        const data = await response.json();
        
        if (data.error) {
            showToast(data.error, 'error');
            return;
        }
        
        if (data.samples && data.samples.length > 0) {
            const jsonTextarea = document.getElementById('jsonTextarea');
            if (jsonTextarea) {
                jsonTextarea.value = JSON.stringify(data.samples, null, 2);
                switchInputMethod('json');
                showToast(`Loaded ${data.sample_size} samples from dataset (${data.total_available} total available)`, 'success');
            }
        }
    } catch (error) {
        console.error('Error loading dataset sample:', error);
        showToast('Failed to load dataset sample', 'error');
    } finally {
        showLoading(false);
    }
}

// Show dataset information
async function showDatasetInfo() {
    try {
        const response = await fetch('/api/dataset_info');
        const data = await response.json();
        
        if (data.error) {
            showToast(data.error, 'error');
            return;
        }
        
        const info = data.dataset_info;
        const message = `
            Dataset: ${info.source}
            Records: ${info.total_records}
            Columns: ${info.columns.length}
            Segments: ${Object.keys(info.segment_distribution || {}).length}
        `;
        
        showToast(message.trim(), 'success');
    } catch (error) {
        console.error('Error getting dataset info:', error);
        showToast('Failed to get dataset info', 'error');
    }
}

// Batch processing functions
function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove('dragover');
}

function handleFileDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

function handleFile(file) {
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        showToast('Please upload a CSV file', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        const csvData = e.target.result;
        parseCSVData(csvData);
    };
    reader.readAsText(file);
}

function parseCSVData(csvData) {
    try {
        const lines = csvData.split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        const customers = [];
        for (let i = 1; i < lines.length; i++) {
            if (lines[i].trim()) {
                const values = lines[i].split(',').map(v => v.trim());
                const customer = {};
                
                headers.forEach((header, index) => {
                    customer[header] = values[index];
                });
                
                customers.push(customer);
            }
        }
        
        const jsonTextarea = document.getElementById('jsonTextarea');
        if (jsonTextarea) {
            jsonTextarea.value = JSON.stringify(customers, null, 2);
            switchInputMethod('json');
            showToast(`Loaded ${customers.length} customers from CSV`, 'success');
        }
        
    } catch (error) {
        showToast('Failed to parse CSV file: ' + error.message, 'error');
    }
}

async function processBatch() {
    const jsonTextarea = document.getElementById('jsonTextarea');
    if (!jsonTextarea) {
        showToast('Batch input area not found', 'error');
        return;
    }
    
    const jsonText = jsonTextarea.value.trim();
    
    if (!jsonText) {
        showToast('Please enter customer data', 'error');
        return;
    }

    try {
        const customers = JSON.parse(jsonText);
        
        if (!Array.isArray(customers)) {
            throw new Error('Data must be an array of customer objects');
        }

        showLoading(true);

        const response = await fetch('/api/batch_predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ customers })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        displayBatchResults(result);
        
        showToast(`Processed ${result.total_customers} customers`, 'success');
        
    } catch (error) {
        showToast('Batch processing failed: ' + error.message, 'error');
    } finally {
        showLoading(false);
    }
}

function displayBatchResults(result) {
    const resultsDiv = document.getElementById('batchResults');
    const totalCustomers = document.getElementById('totalCustomers');
    const successfulPredictions = document.getElementById('successfulPredictions');
    const failedPredictions = document.getElementById('failedPredictions');
    const resultsTable = document.getElementById('resultsTable');

    if (!resultsDiv || !resultsTable) {
        console.error('Batch results elements not found');
        showToast('Error displaying batch results', 'error');
        return;
    }

    // Update summary
    if (totalCustomers) totalCustomers.textContent = result.total_customers;
    if (successfulPredictions) successfulPredictions.textContent = result.successful_predictions;
    if (failedPredictions) failedPredictions.textContent = result.total_customers - result.successful_predictions;

    // Clear and populate table
    const tbody = resultsTable.getElementsByTagName('tbody')[0];
    if (tbody) {
        tbody.innerHTML = '';
        
        result.results.forEach(item => {
            const row = tbody.insertRow();
            
            if (item.error) {
                row.innerHTML = `
                    <td>${item.index}</td>
                    <td>-</td>
                    <td>-</td>
                    <td><span class="status-badge error">Error</span></td>
                `;
            } else {
                const confidencePercent = Math.round(item.confidence * 100);
                row.innerHTML = `
                    <td>${item.index}</td>
                    <td>${item.predicted_segment}</td>
                    <td>${confidencePercent}%</td>
                    <td><span class="status-badge success">Success</span></td>
                `;
            }
        });
    }

    // Store results for download
    window.batchResults = result;
    
    // Show results section
    resultsDiv.style.display = 'block';
    resultsDiv.scrollIntoView({ behavior: 'smooth' });
}

function downloadSampleCSV() {
    const sampleData = {
        age: 35,
        gender: "Male",
        location: "Urban",
        income_level: "Medium",
        education: "Bachelor",
        marital_status: "Married",
        occupation: "Employed",
        family_size: 3,
        recency: 15.5,
        frequency: 4,
        monetary: 1250.75,
        visits: 20,
        duration: 450.2,
        actions: 8.5,
        avg_cart_value: 312.69,
        cart_abandonment_rate: 0.25,
        product_category_preference: "Electronics",
        preferred_device: "Mobile",
        preferred_time: "Evening",
        email_engagement: 0.75,
        social_media_engagement: 0.6,
        loyalty_program_member: 1,
        discount_usage: 0.8,
        return_customer_rate: 0.9,
        customer_support_tickets: 0.5,
        avg_rating_given: 4.2,
        wishlist_items: 5,
        referral_count: 2,
        account_age_days: 365
    };

    const headers = Object.keys(sampleData).join(',');
    const values = Object.values(sampleData).join(',');
    const csvContent = `${headers}\n${values}`;

    downloadFile(csvContent, 'sample_customer_data.csv', 'text/csv');
}

function downloadResults() {
    if (!window.batchResults) {
        showToast('No results to download', 'error');
        return;
    }

    const results = window.batchResults.results;
    let csvContent = 'Index,Predicted Segment,Confidence,Status\n';
    
    results.forEach(item => {
        if (item.error) {
            csvContent += `${item.index},Error,-,Error\n`;
        } else {
            csvContent += `${item.index},${item.predicted_segment},${item.confidence},Success\n`;
        }
    });

    downloadFile(csvContent, 'batch_prediction_results.csv', 'text/csv');
}

function downloadFile(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

// Analytics functions
function loadAnalytics() {
    // Load analytics data from prediction history
    updateAnalyticsMetrics();
    displaySegmentDistribution();
    displayRFMVDAAnalysis();
    displayPredictionTrends();
    updateTopSegments();
    updateDetailedStatistics();
}

function updateAnalyticsMetrics() {
    const totalPredictionsEl = document.getElementById('totalPredictions');
    const avgConfidenceEl = document.getElementById('avgConfidence');
    
    if (totalPredictionsEl) {
        totalPredictionsEl.textContent = predictionHistory.length;
    }
    
    if (avgConfidenceEl && predictionHistory.length > 0) {
        const avgConfidence = predictionHistory.reduce((sum, item) => 
            sum + item.result.confidence, 0) / predictionHistory.length;
        avgConfidenceEl.textContent = Math.round(avgConfidence * 100) + '%';
    }
}

function displaySegmentDistribution() {
    const container = document.getElementById('segmentDistributionChart');
    if (!container) return;
    
    // Calculate segment distribution from history
    const segmentCounts = {};
    predictionHistory.forEach(item => {
        const segment = item.result.predicted_segment;
        segmentCounts[segment] = (segmentCounts[segment] || 0) + 1;
    });
    
    // Create pie chart using canvas
    const canvas = document.getElementById('segmentPieChart');
    if (canvas && Object.keys(segmentCounts).length > 0) {
        drawPieChart(canvas, segmentCounts);
        updateSegmentLegend(segmentCounts);
    } else {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <i class="fas fa-chart-pie" style="font-size: 3rem; color: var(--primary-color); margin-bottom: 1rem;"></i>
                <p>No prediction data available</p>
                <p style="color: var(--text-secondary); font-size: 0.875rem;">
                    Make some predictions to see segment distribution
                </p>
            </div>
        `;
    }
}

function drawPieChart(canvas, data) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 20;
    
    const colors = {
        'VIP': '#FF6B6B',
        'Loyal': '#4ECDC4', 
        'Regular': '#45B7D1',
        'New': '#96CEB4',
        'At-Risk': '#FFEAA7',
        'Churned': '#DFE6E9'
    };
    
    const total = Object.values(data).reduce((sum, count) => sum + count, 0);
    let currentAngle = -Math.PI / 2;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw pie slices
    Object.entries(data).forEach(([segment, count]) => {
        const sliceAngle = (count / total) * 2 * Math.PI;
        
        // Draw slice
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
        ctx.lineTo(centerX, centerY);
        ctx.fillStyle = colors[segment] || '#95A5A6';
        ctx.fill();
        
        // Draw border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        currentAngle += sliceAngle;
    });
    
    // Draw center circle for donut effect
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.3, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
}

function updateSegmentLegend(data) {
    const legendContainer = document.getElementById('segmentLegend');
    if (!legendContainer) return;
    
    const colors = {
        'VIP': '#FF6B6B',
        'Loyal': '#4ECDC4', 
        'Regular': '#45B7D1',
        'New': '#96CEB4',
        'At-Risk': '#FFEAA7',
        'Churned': '#DFE6E9'
    };
    
    const total = Object.values(data).reduce((sum, count) => sum + count, 0);
    
    legendContainer.innerHTML = Object.entries(data).map(([segment, count]) => {
        const percentage = Math.round((count / total) * 100);
        return `
            <div class="legend-item">
                <div class="legend-color" style="background: ${colors[segment] || '#95A5A6'}"></div>
                <span>${segment} (${percentage}%)</span>
            </div>
        `;
    }).join('');
}

function displayRFMVDAAnalysis() {
    const container = document.getElementById('rfmvdaChart');
    if (!container) return;
    
    const canvas = document.getElementById('rfmvdaBarChart');
    if (canvas && predictionHistory.length > 0) {
        drawRFMVDAChart(canvas);
    } else {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <i class="fas fa-chart-bar" style="font-size: 3rem; color: var(--primary-color); margin-bottom: 1rem;"></i>
                <p>No data available for RFMVDA analysis</p>
            </div>
        `;
    }
}

function drawRFMVDAChart(canvas) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    const padding = 40;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;
    
    // Get RFMVDA averages from history
    const rfmvdaData = {
        recency: [],
        frequency: [],
        monetary: [],
        visits: [],
        duration: [],
        actions: []
    };
    
    predictionHistory.forEach(item => {
        const data = item.customerData;
        rfmvdaData.recency.push(data.recency);
        rfmvdaData.frequency.push(data.frequency);
        rfmvdaData.monetary.push(data.monetary);
        rfmvdaData.visits.push(data.visits);
        rfmvdaData.duration.push(data.duration);
        rfmvdaData.actions.push(data.actions);
    });
    
    // Calculate averages
    const averages = {};
    Object.keys(rfmvdaData).forEach(key => {
        const values = rfmvdaData[key];
        averages[key] = values.reduce((sum, val) => sum + val, 0) / values.length;
    });
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw axes
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();
    
    // Draw bars
    const metrics = Object.keys(averages);
    const barWidth = chartWidth / metrics.length * 0.6;
    const spacing = chartWidth / metrics.length;
    const maxValue = Math.max(...Object.values(averages));
    
    metrics.forEach((metric, index) => {
        const value = averages[metric];
        const barHeight = (value / maxValue) * chartHeight;
        const x = padding + spacing * index + (spacing - barWidth) / 2;
        const y = height - padding - barHeight;
        
        // Draw bar
        ctx.fillStyle = '#3498db';
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // Draw label
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(metric.substring(0, 3).toUpperCase(), x + barWidth / 2, height - padding + 20);
        
        // Draw value
        ctx.fillText(Math.round(value), x + barWidth / 2, y - 5);
    });
}

function displayPredictionTrends() {
    const container = document.getElementById('trendsChart');
    if (!container) return;
    
    const canvas = document.getElementById('predictionTrendsChart');
    if (canvas && predictionHistory.length > 0) {
        drawTrendsChart(canvas);
    } else {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <i class="fas fa-chart-line" style="font-size: 3rem; color: var(--primary-color); margin-bottom: 1rem;"></i>
                <p>No trend data available</p>
            </div>
        `;
    }
}

function drawTrendsChart(canvas) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = canvas.offsetHeight;
    const padding = 40;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;
    
    // Group predictions by day
    const dailyCounts = {};
    predictionHistory.forEach(item => {
        const date = new Date(item.timestamp).toLocaleDateString();
        dailyCounts[date] = (dailyCounts[date] || 0) + 1;
    });
    
    const dates = Object.keys(dailyCounts).slice(-7); // Last 7 days
    const counts = dates.map(date => dailyCounts[date]);
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw axes
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();
    
    // Draw line chart
    if (dates.length > 0) {
        const maxCount = Math.max(...counts);
        const stepX = chartWidth / (dates.length - 1 || 1);
        
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        dates.forEach((date, index) => {
            const x = padding + stepX * index;
            const y = height - padding - (counts[index] / maxCount) * chartHeight;
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
            
            // Draw point
            ctx.fillStyle = '#3498db';
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, 2 * Math.PI);
            ctx.fill();
            
            // Draw date label
            ctx.fillStyle = '#666';
            ctx.font = '10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(new Date(date).toLocaleDateString('en', { month: 'short', day: 'numeric' }), x, height - padding + 20);
        });
        
        ctx.stroke();
    }
}

function updateTopSegments() {
    const segmentCounts = {};
    predictionHistory.forEach(item => {
        const segment = item.result.predicted_segment;
        segmentCounts[segment] = (segmentCounts[segment] || 0) + 1;
    });
    
    const sortedSegments = Object.entries(segmentCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 4);
    
    const total = predictionHistory.length;
    
    sortedSegments.forEach(([segment, count], index) => {
        const segmentEl = document.getElementById(`topSegment${index + 1}`);
        if (segmentEl) {
            const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
            segmentEl.querySelector('.segment-name').textContent = segment;
            segmentEl.querySelector('.segment-count').textContent = `${count} customers`;
            segmentEl.querySelector('.segment-percentage').textContent = `${percentage}%`;
        }
    });
}

function updateDetailedStatistics() {
    // Update with calculated or mock data
    const stats = calculateDetailedStats();
    
    Object.entries(stats).forEach(([key, value]) => {
        const element = document.getElementById(key);
        if (element) {
            element.textContent = value;
        }
    });
}

function calculateDetailedStats() {
    if (predictionHistory.length === 0) {
        return {
            mostActiveHour: '2:00 PM',
            avgSessionDuration: '4m 32s',
            conversionRate: '3.2%',
            customerRetention: '87.5%',
            peakDay: 'Tuesday',
            avgOrderValue: '$285.40'
        };
    }
    
    // Calculate real statistics from history
    const sessions = predictionHistory.map(item => item.customerData.visits || 0);
    const durations = predictionHistory.map(item => item.customerData.duration || 0);
    const monetary = predictionHistory.map(item => item.customerData.monetary || 0);
    
    const avgSessionDuration = durations.length > 0 
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
        : 0;
    
    const avgOrderValue = monetary.length > 0
        ? Math.round(monetary.reduce((a, b) => a + b, 0) / monetary.length)
        : 0;
    
    return {
        mostActiveHour: '2:00 PM',
        avgSessionDuration: `${Math.floor(avgSessionDuration / 60)}m ${avgSessionDuration % 60}s`,
        conversionRate: '3.2%',
        customerRetention: '87.5%',
        peakDay: 'Tuesday',
        avgOrderValue: `$${avgOrderValue.toFixed(2)}`
    };
}

// Chart refresh functions
function refreshSegmentChart() {
    displaySegmentDistribution();
    showToast('Segment chart refreshed', 'success');
}

function refreshTrendsChart() {
    displayPredictionTrends();
    showToast('Trends chart refreshed', 'success');
}

// History management
function addToHistory(customerData, result) {
    const historyItem = {
        timestamp: new Date().toISOString(),
        customerData,
        result
    };
    
    predictionHistory.unshift(historyItem);
    
    // Keep only last 50 items
    if (predictionHistory.length > 50) {
        predictionHistory = predictionHistory.slice(0, 50);
    }
    
    // Save to localStorage
    localStorage.setItem('predictionHistory', JSON.stringify(predictionHistory));
}

function loadPredictionHistory() {
    const saved = localStorage.getItem('predictionHistory');
    if (saved) {
        try {
            predictionHistory = JSON.parse(saved);
        } catch (error) {
            predictionHistory = [];
        }
    }
}

// Utility functions
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = show ? 'flex' : 'none';
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    if (!toast || !toastMessage) {
        console.error('Toast elements not found');
        return;
    }
    
    toast.className = 'toast ' + type;
    toastMessage.textContent = message;
    toast.style.display = 'block';
    
    // Update icon based on type
    const icon = toast.querySelector('i');
    if (icon) {
        icon.className = type === 'success' ? 'fas fa-check-circle' : 
                       type === 'error' ? 'fas fa-exclamation-circle' : 
                       'fas fa-info-circle';
    }
    
    // Auto hide after 3 seconds
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

// Initialize charts (placeholder for future implementation)
function initializeCharts() {
    // Chart initialization would go here
    // This is a placeholder for future chart library integration
}

// Export functions for testing
window.CustomerSegmentationApp = {
    handlePrediction,
    processBatch,
    displayPredictionResult,
    showToast,
    nextStep,
    previousStep,
    showHelp,
    startQuickPrediction,
    startBatchAnalysis,
    viewAnalytics,
    loadSampleData,
    loadDatasetSample,
    showDatasetInfo
};

// Service Worker setup
function setupServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registration successful');
            })
            .catch(error => {
                console.log('ServiceWorker registration failed:', error);
            });
    }
}

// Install prompt setup
function setupInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        const installBtn = document.getElementById('installBtn');
        if (installBtn) {
            installBtn.style.display = 'inline-flex';
        }
    });

    const installBtn = document.getElementById('installBtn');
    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                deferredPrompt = null;
                installBtn.style.display = 'none';
            }
        });
    }
}

// Tab switching
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const activeTabBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (activeTabBtn) {
        activeTabBtn.classList.add('active');
    }

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    const activeTabContent = document.getElementById(`${tabName}-tab`);
    if (activeTabContent) {
        activeTabContent.classList.add('active');
    }

    // Load analytics when switching to analytics tab
    if (tabName === 'analytics') {
        loadAnalytics();
    }
}

// Input method switching for batch processing
function switchInputMethod(method) {
    // Update input method buttons
    document.querySelectorAll('.input-tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const activeInputBtn = document.querySelector(`[data-input="${method}"]`);
    if (activeInputBtn) {
        activeInputBtn.classList.add('active');
    }

    // Update input content
    document.querySelectorAll('.input-content').forEach(content => {
        content.classList.remove('active');
    });
    const activeInputContent = document.getElementById(`${method}-input`);
    if (activeInputContent) {
        activeInputContent.classList.add('active');
    }
}

// Update online status
function updateOnlineStatus() {
    isOnline = navigator.onLine;
    const statusBtn = document.getElementById('offlineStatus');
    
    if (statusBtn) {
        if (isOnline) {
            statusBtn.innerHTML = '<i class="fas fa-wifi"></i> Online';
            statusBtn.className = 'btn btn-outline';
        } else {
            statusBtn.innerHTML = '<i class="fas fa-wifi-slash"></i> Offline';
            statusBtn.className = 'btn btn-secondary';
        }
    }
}

// Setup event listeners
function setupEventListeners() {
    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            switchTab(this.dataset.tab);
        });
    });

    // Input method tabs for batch processing
    document.querySelectorAll('.input-tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            switchInputMethod(this.dataset.input);
        });
    });

    // Form submission
    const predictionForm = document.getElementById('predictionForm');
    if (predictionForm) {
        predictionForm.addEventListener('submit', handlePrediction);
    }

    // Button actions
    const loadSampleBtn = document.getElementById('loadSampleBtn');
    if (loadSampleBtn) {
        loadSampleBtn.addEventListener('click', loadSampleData);
    }
    
    const processBatchBtn = document.getElementById('processBatchBtn');
    if (processBatchBtn) {
        processBatchBtn.addEventListener('click', processBatch);
    }
    
    const downloadSampleBtn = document.getElementById('downloadSampleBtn');
    if (downloadSampleBtn) {
        downloadSampleBtn.addEventListener('click', downloadSampleCSV);
    }
    
    const downloadResultsBtn = document.getElementById('downloadResultsBtn');
    if (downloadResultsBtn) {
        downloadResultsBtn.addEventListener('click', downloadResults);
    }

    // File upload
    const csvFile = document.getElementById('csvFile');
    const fileDropZone = document.getElementById('fileDropZone');
    
    if (csvFile) {
        csvFile.addEventListener('change', handleFileSelect);
    }
    
    if (fileDropZone) {
        // Drag and drop
        fileDropZone.addEventListener('dragover', handleDragOver);
        fileDropZone.addEventListener('dragleave', handleDragLeave);
        fileDropZone.addEventListener('drop', handleFileDrop);
        fileDropZone.addEventListener('click', () => csvFile.click());
    }

    // Online/offline status
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    
    // Keyboard navigation
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeHelpModal();
        }
    });
}
