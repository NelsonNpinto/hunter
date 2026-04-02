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
 * Calculate distance between two coordinates in meters using Haversine formula
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Mark the salesman as arrived at the store.
 * Gets fresh GPS location, validates proximity (must be within 150m), sends it to backend, and returns the location.
 * Returns { success: boolean, location: object, distance: number, error: string }
 */
export async function sendArrival(storeId, storeLatitude, storeLongitude) {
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
    return {
      success: false,
      location: null,
      distance: null,
      error: 'Location not available. Please enable GPS.',
    };
  }

  // Validate proximity - must be within 150 meters of store
  const distance = calculateDistance(
    location.latitude,
    location.longitude,
    storeLatitude,
    storeLongitude,
  );

  console.log(`[LocationService] Distance to store: ${distance.toFixed(1)}m`);

  if (distance > 150) {
    console.warn('[LocationService] User too far from store:', distance.toFixed(1), 'm');
    return {
      success: false,
      location,
      distance,
      error: `You are ${distance.toFixed(0)}m away from the store. Please move closer (within 150m).`,
    };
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

  return {
    success: true,
    location,
    distance,
    error: null,
  };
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
