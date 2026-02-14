import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random

def generate_customer_data(n_samples=10000):
    """
    Generate synthetic e-commerce customer data with RFMVDA features
    and additional behavioral/demographic parameters (total 29 features)
    """
    np.random.seed(42)
    random.seed(42)
    
    # Customer demographics (8 features)
    age = np.random.normal(35, 12, n_samples).astype(int)
    age = np.clip(age, 18, 80)
    
    gender = np.random.choice(['Male', 'Female', 'Other'], n_samples, p=[0.48, 0.48, 0.04])
    location = np.random.choice(['Urban', 'Suburban', 'Rural'], n_samples, p=[0.5, 0.35, 0.15])
    income_level = np.random.choice(['Low', 'Medium', 'High', 'Very High'], n_samples, p=[0.25, 0.4, 0.25, 0.1])
    education = np.random.choice(['High School', 'Bachelor', 'Master', 'PhD'], n_samples, p=[0.3, 0.4, 0.2, 0.1])
    marital_status = np.random.choice(['Single', 'Married', 'Divorced'], n_samples, p=[0.4, 0.5, 0.1])
    occupation = np.random.choice(['Student', 'Employed', 'Self-employed', 'Unemployed', 'Retired'], n_samples, p=[0.1, 0.6, 0.15, 0.05, 0.1])
    family_size = np.random.choice([1, 2, 3, 4, 5], n_samples, p=[0.2, 0.3, 0.25, 0.15, 0.1])
    
    # RFMVDA Features (6 features)
    recency = np.random.exponential(30, n_samples)  # Days since last purchase
    frequency = np.random.poisson(3, n_samples)  # Number of purchases in 6 months
    monetary = np.random.lognormal(4, 1, n_samples) * 100  # Total spending
    visits = np.random.poisson(15, n_samples)  # Website visits
    duration = np.random.exponential(300, n_samples)  # Average session duration in seconds
    actions = np.random.poisson(8, n_samples)  # Actions per session
    
    # Additional Behavioral Features (15 features)
    avg_cart_value = np.random.lognormal(3.5, 0.8, n_samples) * 50
    cart_abandonment_rate = np.random.beta(2, 3, n_samples)
    product_category_preference = np.random.choice(['Electronics', 'Clothing', 'Home', 'Books', 'Sports'], n_samples)
    preferred_device = np.random.choice(['Mobile', 'Desktop', 'Tablet'], n_samples, p=[0.6, 0.3, 0.1])
    preferred_time = np.random.choice(['Morning', 'Afternoon', 'Evening', 'Night'], n_samples, p=[0.2, 0.3, 0.35, 0.15])
    email_engagement = np.random.beta(3, 2, n_samples)
    social_media_engagement = np.random.beta(2, 3, n_samples)
    loyalty_program_member = np.random.choice([0, 1], n_samples, p=[0.3, 0.7])
    discount_usage = np.random.beta(2, 2, n_samples)
    return_customer_rate = np.random.beta(3, 2, n_samples)
    customer_support_tickets = np.random.poisson(0.5, n_samples)
    avg_rating_given = np.random.uniform(3, 5, n_samples)
    wishlist_items = np.random.poisson(5, n_samples)
    referral_count = np.random.poisson(0.3, n_samples)
    account_age_days = np.random.exponential(365, n_samples)
    
    # Create customer segments based on RFMVDA patterns
    segments = []
    for i in range(n_samples):
        r, f, m, v, d, a = recency[i], frequency[i], monetary[i], visits[i], duration[i], actions[i]
        
        # VIP Customer: High frequency, high monetary, recent activity
        if f >= 5 and m >= 500 and r <= 30 and v >= 20:
            segments.append('VIP')
        # Loyal Customer: Medium-high frequency, good monetary, recent activity
        elif f >= 3 and m >= 200 and r <= 60 and v >= 10:
            segments.append('Loyal')
        # Regular Customer: Average metrics
        elif f >= 1 and m >= 50 and r <= 90:
            segments.append('Regular')
        # At-Risk Customer: Low frequency, low monetary, high recency
        elif f <= 2 and m <= 150 and r > 60:
            segments.append('At-Risk')
        # New Customer: Very recent, low frequency but good engagement
        elif r <= 30 and f <= 2 and v >= 5:
            segments.append('New')
        # Churned Customer: Very high recency, low engagement
        elif r > 120 and f <= 1 and v <= 5:
            segments.append('Churned')
        else:
            segments.append('Regular')
    
    # Create DataFrame
    data = pd.DataFrame({
        # Demographics
        'age': age,
        'gender': gender,
        'location': location,
        'income_level': income_level,
        'education': education,
        'marital_status': marital_status,
        'occupation': occupation,
        'family_size': family_size,
        
        # RFMVDA Features
        'recency': recency,
        'frequency': frequency,
        'monetary': monetary,
        'visits': visits,
        'duration': duration,
        'actions': actions,
        
        # Additional Behavioral Features
        'avg_cart_value': avg_cart_value,
        'cart_abandonment_rate': cart_abandonment_rate,
        'product_category_preference': product_category_preference,
        'preferred_device': preferred_device,
        'preferred_time': preferred_time,
        'email_engagement': email_engagement,
        'social_media_engagement': social_media_engagement,
        'loyalty_program_member': loyalty_program_member,
        'discount_usage': discount_usage,
        'return_customer_rate': return_customer_rate,
        'customer_support_tickets': customer_support_tickets,
        'avg_rating_given': avg_rating_given,
        'wishlist_items': wishlist_items,
        'referral_count': referral_count,
        'account_age_days': account_age_days,
        
        # Target
        'customer_segment': segments
    })
    
    return data

if __name__ == "__main__":
    # Generate dataset
    customer_data = generate_customer_data(10000)
    
    # Save to CSV
    customer_data.to_csv('../data/customer_data.csv', index=False)
    print(f"Generated dataset with {len(customer_data)} samples")
    print(f"Features: {len(customer_data.columns) - 1} (excluding target)")
    print(f"Customer segments distribution:")
    print(customer_data['customer_segment'].value_counts())
    print(f"\nDataset saved to '../data/customer_data.csv'")
