# Kaggle Dataset Integration Guide

## 📁 Where to Place Your Dataset

Please place your `rfmvda_data.csv` file in the following location:

```
customer-segmentation-rfmvda/
└── data/
    ├── rfmvda_data.csv          ← Place your Kaggle dataset here
    └── customer_data.csv         ← Existing dataset (will be used as fallback)
```

## 🚀 How to Use Your Kaggle Dataset

### 1. **Place Your Dataset**
- Copy your `rfmvda_data.csv` file to the `data/` folder
- The system will automatically detect and load it

### 2. **Start the Application**
```bash
cd backend
python app.py
```

### 3. **Use Your Dataset in the App**

#### **For Single Predictions:**
1. Go to "Quick Prediction" 
2. Click "Load Sample Data" - this will load a random sample from your Kaggle dataset
3. The form will be populated with real data from your dataset

#### **For Batch Processing:**
1. Go to "Batch Analysis"
2. Click "Load Kaggle Sample" - loads 50 random samples from your dataset
3. Click "Dataset Info" - shows information about your dataset
4. Click "Process Batch" to get predictions for all samples

## 📊 Expected Dataset Format

Your dataset should have these columns (the system already supports this format):

### **Required Columns:**
- `age` - Customer age
- `gender` - Customer gender
- `location` - Customer location
- `income_level` - Income level
- `education` - Education level
- `marital_status` - Marital status
- `occupation` - Occupation
- `family_size` - Family size

### **RFMVDA Features:**
- `recency` - Days since last purchase
- `frequency` - Purchase frequency
- `monetary` - Total monetary value
- `visits` - Number of visits
- `duration` - Average session duration
- `actions` - Number of actions

### **Behavioral Features:**
- `avg_cart_value` - Average cart value
- `cart_abandonment_rate` - Cart abandonment rate
- `product_category_preference` - Preferred category
- `preferred_device` - Preferred device
- `preferred_time` - Preferred shopping time
- `email_engagement` - Email engagement rate
- `social_media_engagement` - Social media engagement
- `loyalty_program_member` - Loyalty membership (0/1)
- `discount_usage` - Discount usage rate
- `return_customer_rate` - Return rate
- `customer_support_tickets` - Support tickets
- `avg_rating_given` - Average rating given
- `wishlist_items` - Number of wishlist items
- `referral_count` - Referral count
- `account_age_days` - Account age in days

### **Target Column (Optional):**
- `customer_segment` - The segment label (if available)

## 🎯 New Features Added

### **Enhanced Sample Data Loading:**
- Loads real samples from your Kaggle dataset
- Shows dataset source and record count
- Automatically populates all form fields

### **Batch Processing with Kaggle Data:**
- "Load Kaggle Sample" button loads 50 random samples
- "Dataset Info" button shows dataset statistics
- Real-time processing of your actual data

### **Analytics Integration:**
- Charts will use your actual prediction results
- Segment distribution based on your data
- RFMVDA analysis with real metrics

## 🔧 Troubleshooting

### **If Dataset Not Found:**
1. Ensure `rfmvda_data.csv` is in the `data/` folder
2. Check file permissions
3. Verify CSV format

### **If Columns Don't Match:**
1. Check that your dataset has the required columns
2. The system will use the existing `customer_data.csv` as fallback
3. You can rename columns to match the expected format

### **Server Logs:**
The server will log:
- Dataset loading status
- Number of records loaded
- Column information
- Any errors encountered

## 📈 Benefits of Using Your Kaggle Dataset

1. **Real Data**: Test with actual customer data
2. **Better Insights**: Analytics based on your specific dataset
3. **Accurate Predictions**: Model trained on similar data patterns
4. **Custom Analysis**: Segment distribution specific to your data

---

**Ready!** Place your `rfmvda_data.csv` in the `data/` folder and restart the application to use your Kaggle dataset! 🚀
