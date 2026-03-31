import Geolocation from '@react-native-community/geolocation';

// TODO: Replace with your real backend URL
const BACKEND_URL = 'https://your-api.com';

// Tracking interval in milliseconds (60 seconds)
const TRACKING_INTERVAL_MS = 60000;

let _trackingInterval = null;
let _currentLocation = null;
let _currentStoreId = null;

/**
 * Get the device's current GPS location (one-time).
 * Returns a Promise resolving to { latitude, longitude }.
 */
export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      position => {
        _currentLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        resolve(_currentLocation);
      },
      error => {
        console.warn('[LocationService] getCurrentLocation error:', error);
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      },
    );
  });
}

/**
 * Returns the last known location without making a new GPS request.
 */
export function getLastKnownLocation() {
  return _currentLocation;
}

/**
 * Called from MapView's onUserLocationChange to keep location fresh
 * without an extra GPS call.
 */
export function updateLocationFromMap(coordinate) {
  if (coordinate && coordinate.latitude && coordinate.longitude) {
    _currentLocation = {
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
    };
  }
}

/**
 * Start sending location to the backend every 60 seconds for a given store visit.
 * Safe to call multiple times — won't start a second interval if one is running.
 */
export function startTracking(storeId) {
  if (_trackingInterval) {
    return; // already tracking
  }
  _currentStoreId = storeId;

  // Send immediately on start
  _sendLocationToBackend(storeId);

  _trackingInterval = setInterval(() => {
    _sendLocationToBackend(storeId);
  }, TRACKING_INTERVAL_MS);

  console.log('[LocationService] tracking started for store:', storeId);
}

/**
 * Stop the 60-second tracking interval.
 */
export function stopTracking() {
  if (_trackingInterval) {
    clearInterval(_trackingInterval);
    _trackingInterval = null;
    _currentStoreId = null;
    console.log('[LocationService] tracking stopped');
  }
}

/**
 * Mark the salesman as arrived at the store.
 * Gets fresh GPS location, sends it to backend, and returns the location.
 */
export async function sendArrival(storeId) {
  stopTracking();

  let location = _currentLocation;
  try {
    // Try to get a fresh location for accuracy
    location = await getCurrentLocation();
  } catch (e) {
    console.warn('[LocationService] Could not refresh location for arrival, using last known');
  }

  if (!location) {
    console.warn('[LocationService] No location available for arrival');
    return null;
  }

  try {
    await fetch(`${BACKEND_URL}/api/salesman/arrived`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        store_id: storeId,
        latitude: location.latitude,
        longitude: location.longitude,
        arrived_at: new Date().toISOString(),
      }),
    });
    console.log('[LocationService] arrival sent for store:', storeId, location);
  } catch (e) {
    console.warn('[LocationService] sendArrival network error:', e);
  }

  return location;
}

// ── Internal ────────────────────────────────────────────────────────────────

async function _sendLocationToBackend(storeId) {
  try {
    // If we don't have a location yet, try to get one
    if (!_currentLocation) {
      _currentLocation = await getCurrentLocation();
    }

    await fetch(`${BACKEND_URL}/api/salesman/location`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        store_id: storeId,
        latitude: _currentLocation.latitude,
        longitude: _currentLocation.longitude,
        timestamp: new Date().toISOString(),
      }),
    });

    console.log(
      '[LocationService] location update sent →',
      _currentLocation.latitude.toFixed(5),
      _currentLocation.longitude.toFixed(5),
    );
  } catch (e) {
    // Network errors during tracking are non-fatal; just log and continue
    console.warn('[LocationService] _sendLocationToBackend error:', e);
  }
}
