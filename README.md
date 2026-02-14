# Customer Segmentation using Deep Learning (RFMVDA) with PWA

## Project Overview
Real-time customer classification system that segments e-commerce users into categories (VIP, Regular, At-Risk, etc.) based on both transactional and behavioral data.

## RFMVDA Features
- **R**ecency: Days since last purchase
- **F**requency: Number of purchases in last 6 months
- **M**onetary: Total spending amount
- **V**isits: Number of website visits
- **D**uration: Average session duration
- **A**ctions: Number of actions per session

## Architecture
- **Input Layer**: 29 behavioral and demographic parameters
- **Hidden Layer 1**: 128 neurons with ReLU activation
- **Hidden Layer 2**: 128 neurons with Sigmoid activation
- **Output Layer**: Dense layer with Softmax activation for multi-class classification

## Project Structure
```
customer-segmentation-rfmvda/
├── requirements.txt
├── data/
│   └── customer_data.csv
├── models/
│   └── customer_segmentation_model.h5
├── backend/
│   ├── app.py
│   ├── model_training.py
│   └── preprocessing.py
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── manifest.json
│   └── sw.js
└── README.md
```

## Setup and Installation
1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the training script:
```bash
python backend/model_training.py
```

3. Start the Flask API:
```bash
python backend/app.py
```

4. Open the PWA frontend in your browser or serve it with a web server.

## Features
- Real-time customer segmentation
- Progressive Web App with offline support
- RESTful API for predictions
- Comprehensive data preprocessing pipeline
- Interactive dashboard for customer insights
