import {Linking, Platform, Alert} from 'react-native';

/**
 * Opens the native maps app (Apple Maps on iOS, Google Maps on Android)
 * with turn-by-turn navigation to the given store.
 *
 * Falls back to Google Maps in the browser if the native app isn't available.
 *
 * @param {Object} store - Must have { latitude, longitude, name }
 */
export function openNativeNavigation(store) {
  const {latitude, longitude, name} = store;

  if (!latitude || !longitude) {
    Alert.alert('Error', 'Store location coordinates are not available.');
    return;
  }

  const label = encodeURIComponent(name || 'Store');

  // Apple Maps on iOS, Google Maps navigation intent on Android
  const nativeUrl = Platform.select({
    ios: `maps:0,0?q=${label}@${latitude},${longitude}`,
    android: `google.navigation:q=${latitude},${longitude}&mode=d`,
  });

  // Universal web fallback
  const webFallback = `https://maps.google.com/?daddr=${latitude},${longitude}&travelmode=driving`;

  Linking.canOpenURL(nativeUrl)
    .then(supported => {
      if (supported) {
        return Linking.openURL(nativeUrl);
      }
      // Native app not available — open in browser
      return Linking.openURL(webFallback);
    })
    .catch(() => {
      Alert.alert('Error', 'Could not open maps. Please install Google Maps or Apple Maps.');
    });
}
