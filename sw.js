const CACHE_NAME = 'rsi-calculator-v1.0.0';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json'
];

// Install event - cache resources
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('RSI Calculator: Cache opened');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('RSI Calculator: Resources cached successfully');
        // Force activation of new service worker
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('RSI Calculator: Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('RSI Calculator: Service worker activated');
      // Take control of all clients immediately
      return self.clients.claim();
    })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Return cached response if found
        if (response) {
          console.log('RSI Calculator: Serving from cache:', event.request.url);
          return response;
        }

        // Otherwise fetch from network
        console.log('RSI Calculator: Fetching from network:', event.request.url);
        return fetch(event.request)
          .then(response => {
            // Don't cache non-successful responses
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone the response since it can only be consumed once
            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });

            return response;
          })
          .catch(error => {
            console.error('RSI Calculator: Network request failed:', error);
            
            // If network fails and we don't have cache, return offline page
            if (event.request.destination === 'document') {
              return new Response(`
                <!DOCTYPE html>
                <html>
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <title>RSI Calculator - Offline</title>
                  <style>
                    body {
                      font-family: Arial, sans-serif;
                      background: #1a1a2e;
                      color: #ffffff;
                      display: flex;
                      flex-direction: column;
                      justify-content: center;
                      align-items: center;
                      height: 100vh;
                      margin: 0;
                      text-align: center;
                      padding: 20px;
                    }
                    .icon {
                      font-size: 64px;
                      margin-bottom: 20px;
                    }
                    .title {
                      font-size: 24px;
                      color: #00ff88;
                      margin-bottom: 10px;
                    }
                    .message {
                      font-size: 16px;
                      color: #cccccc;
                      margin-bottom: 20px;
                    }
                    .retry-btn {
                      background: #00ff88;
                      color: #1a1a2e;
                      border: none;
                      padding: 12px 24px;
                      border-radius: 6px;
                      cursor: pointer;
                      font-size: 16px;
                      font-weight: bold;
                    }
                  </style>
                </head>
                <body>
                  <div class="icon">🏥</div>
                  <div class="title">RSI Calculator</div>
                  <div class="message">You're offline. Please check your internet connection.</div>
                  <button class="retry-btn" onclick="window.location.reload()">Retry</button>
                </body>
                </html>
              `, {
                headers: { 'Content-Type': 'text/html' }
              });
            }
            
            throw error;
          });
      })
  );
});

// Handle background sync for future offline features
self.addEventListener('sync', event => {
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

function doBackgroundSync() {
  // Placeholder for future offline sync features
  // Could sync calculation logs, preferences, etc.
  return Promise.resolve();
}

// Handle push notifications for future features
self.addEventListener('push', event => {
  const options = {
    body: event.data ? event.data.text() : 'RSI Calculator notification',
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    tag: 'rsi-notification',
    requireInteraction: true
  };

  event.waitUntil(
    self.registration.showNotification('RSI Calculator', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  event.notification.close();

  event.waitUntil(
    clients.openWindow('/')
  );
});

console.log('RSI Calculator Service Worker loaded successfully');