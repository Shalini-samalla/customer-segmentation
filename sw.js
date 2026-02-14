// Service Worker for Customer Segmentation PWA

const CACHE_NAME = 'customer-segmentation-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/style.css',
    '/script.js',
    '/manifest.json',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// Install event - cache resources
self.addEventListener('install', function(event) {
    console.log('Service Worker: Installing...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(function(cache) {
                console.log('Service Worker: Caching app shell');
                return cache.addAll(urlsToCache);
            })
            .then(function() {
                console.log('Service Worker: Skip waiting');
                return self.skipWaiting();
            })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', function(event) {
    console.log('Service Worker: Activating...');
    
    event.waitUntil(
        caches.keys().then(function(cacheNames) {
            return Promise.all(
                cacheNames.map(function(cacheName) {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Service Worker: Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(function() {
            console.log('Service Worker: Claiming clients');
            return self.clients.claim();
        })
    );
});

// Fetch event - serve from cache when offline
self.addEventListener('fetch', function(event) {
    console.log('Service Worker: Fetching ', event.request.url);
    
    // Skip cross-origin requests
    if (event.request.url.startsWith(self.location.origin)) {
        event.respondWith(
            caches.match(event.request)
                .then(function(response) {
                    // Cache hit - return response
                    if (response) {
                        console.log('Service Worker: Serving from cache:', event.request.url);
                        return response;
                    }
                    
                    // Network request
                    console.log('Service Worker: Fetching from network:', event.request.url);
                    return fetch(event.request).then(function(response) {
                        // Check if valid response
                        if (!response || response.status !== 200 || response.type !== 'basic') {
                            return response;
                        }
                        
                        // Clone the response
                        var responseToCache = response.clone();
                        
                        // Add to cache for future use
                        caches.open(CACHE_NAME)
                            .then(function(cache) {
                                cache.put(event.request, responseToCache);
                            });
                        
                        return response;
                    }).catch(function(error) {
                        console.log('Service Worker: Network request failed:', error);
                        
                        // Return offline page for HTML requests
                        if (event.request.headers.get('accept').includes('text/html')) {
                            return caches.match('/index.html');
                        }
                        
                        // Return error for other requests
                        return new Response('Offline', {
                            status: 503,
                            statusText: 'Service Unavailable'
                        });
                    });
                })
        );
    } else {
        // For API requests, try network first, then serve cached response if available
        if (event.request.url.includes('/api/')) {
            event.respondWith(
                fetch(event.request)
                    .then(function(response) {
                        // Cache successful API responses
                        if (response.ok) {
                            var responseToCache = response.clone();
                            caches.open(CACHE_NAME)
                                .then(function(cache) {
                                    cache.put(event.request, responseToCache);
                                });
                        }
                        return response;
                    })
                    .catch(function(error) {
                        console.log('Service Worker: API request failed, trying cache:', error);
                        
                        // Try to serve from cache
                        return caches.match(event.request)
                            .then(function(cachedResponse) {
                                if (cachedResponse) {
                                    console.log('Service Worker: Serving API response from cache');
                                    return cachedResponse;
                                }
                                
                                // Return offline error for API requests
                                return new Response(JSON.stringify({
                                    error: 'Offline - No cached data available'
                                }), {
                                    status: 503,
                                    statusText: 'Service Unavailable',
                                    headers: {
                                        'Content-Type': 'application/json'
                                    }
                                });
                            });
                    })
            );
        } else {
            // For other cross-origin requests (like Font Awesome), just fetch
            event.respondWith(fetch(event.request));
        }
    }
});

// Background sync for offline actions
self.addEventListener('sync', function(event) {
    console.log('Service Worker: Background sync triggered:', event.tag);
    
    if (event.tag === 'background-sync-predictions') {
        event.waitUntil(syncPredictions());
    }
});

// Sync pending predictions when back online
function syncPredictions() {
    return getAllPendingPredictions()
        .then(function(pendingPredictions) {
            if (pendingPredictions.length === 0) {
                console.log('Service Worker: No pending predictions to sync');
                return;
            }
            
            console.log('Service Worker: Syncing', pendingPredictions.length, 'pending predictions');
            
            // Process each pending prediction
            const syncPromises = pendingPredictions.map(function(prediction) {
                return fetch('/api/predict', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(prediction.data)
                })
                .then(function(response) {
                    if (response.ok) {
                        // Remove from pending predictions
                        return removePendingPrediction(prediction.id);
                    }
                    throw new Error('Sync failed');
                })
                .catch(function(error) {
                    console.error('Service Worker: Failed to sync prediction:', error);
                    // Keep in pending predictions for next sync
                });
            });
            
            return Promise.all(syncPromises);
        });
}

// IndexedDB helpers for offline storage
function openDB() {
    return new Promise(function(resolve, reject) {
        const request = indexedDB.open('CustomerSegmentationDB', 1);
        
        request.onerror = function() {
            reject(request.error);
        };
        
        request.onsuccess = function() {
            resolve(request.result);
        };
        
        request.onupgradeneeded = function(event) {
            const db = event.target.result;
            
            // Create object store for pending predictions
            if (!db.objectStoreNames.contains('pendingPredictions')) {
                const store = db.createObjectStore('pendingPredictions', { keyPath: 'id', autoIncrement: true });
                store.createIndex('timestamp', 'timestamp', { unique: false });
            }
        };
    });
}

function getAllPendingPredictions() {
    return openDB().then(function(db) {
        return new Promise(function(resolve, reject) {
            const transaction = db.transaction(['pendingPredictions'], 'readonly');
            const store = transaction.objectStore('pendingPredictions');
            const request = store.getAll();
            
            request.onsuccess = function() {
                resolve(request.result);
            };
            
            request.onerror = function() {
                reject(request.error);
            };
        });
    });
}

function removePendingPrediction(id) {
    return openDB().then(function(db) {
        return new Promise(function(resolve, reject) {
            const transaction = db.transaction(['pendingPredictions'], 'readwrite');
            const store = transaction.objectStore('pendingPredictions');
            const request = store.delete(id);
            
            request.onsuccess = function() {
                resolve();
            };
            
            request.onerror = function() {
                reject(request.error);
            };
        });
    });
}

// Push notification handling
self.addEventListener('push', function(event) {
    console.log('Service Worker: Push notification received');
    
    const options = {
        body: event.data ? event.data.text() : 'New notification',
        icon: '/icon-192x192.png',
        badge: '/icon-96x96.png',
        vibrate: [100, 50, 100],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        },
        actions: [
            {
                action: 'explore',
                title: 'Explore',
                icon: '/icon-96x96.png'
            },
            {
                action: 'close',
                title: 'Close',
                icon: '/icon-96x96.png'
            }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification('Customer Segmentation', options)
    );
});

// Notification click handling
self.addEventListener('notificationclick', function(event) {
    console.log('Service Worker: Notification click received');
    
    event.notification.close();
    
    if (event.action === 'explore') {
        // Open or focus the app
        event.waitUntil(
            clients.openWindow('/')
        );
    }
});

// Message handling from main app
self.addEventListener('message', function(event) {
    console.log('Service Worker: Message received:', event.data);
    
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'CACHE_URLS') {
        event.waitUntil(
            caches.open(CACHE_NAME)
                .then(function(cache) {
                    return cache.addAll(event.data.urls);
                })
        );
    }
});

// Cleanup on unload
self.addEventListener('beforeunload', function() {
    console.log('Service Worker: Before unload');
});

// Error handling
self.addEventListener('error', function(event) {
    console.error('Service Worker: Error:', event.error);
});

self.addEventListener('unhandledrejection', function(event) {
    console.error('Service Worker: Unhandled promise rejection:', event.reason);
});
