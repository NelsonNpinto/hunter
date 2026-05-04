import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  AppState,
  ActivityIndicator,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import MapView, {Marker, PROVIDER_DEFAULT} from 'react-native-maps';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {openNativeNavigation} from '../utils/openMaps';
import {startTracking, stopTracking, sendArrival, updateLocationFromMap} from '../services/LocationService';

// ── Icons ─────────────────────────────────────────────────────────────────

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const BellIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CartIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ChevronRightIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CalendarIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CloseIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6l12 12" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);
const DiamondIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M12 2l5 7H7l5-7zM7 9l5 13L2 9h5zM17 9l-5 13 10-13h-5z" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const GoldIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke="#ef9121" strokeWidth="1.8" />
    <Path d="M8 12h8M12 8v8" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);
const NavigateIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M3 11l19-9-9 19-2-8-8-2z" stroke="#ef9121" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// ── Modals ────────────────────────────────────────────────────────────────

function MarkIncompleteModal({visible, onClose, onSelect}: {visible: boolean; onClose: () => void; onSelect: (reason: string) => void}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.card}>
          <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
            <LinearGradient colors={['#db8310', '#f8d57c']} style={modalStyles.closeBtnGrad}>
              <CloseIcon />
            </LinearGradient>
          </TouchableOpacity>
          <Text style={modalStyles.emoji}>🏪</Text>
          <Text style={modalStyles.title}>Mark Incomplete?</Text>
          <Text style={modalStyles.subtitle}>Select the reasons to mark incomplete</Text>
          {["Didn't Make It", 'Store Closed', 'Other Reasons'].map(r => (
            <TouchableOpacity key={r} style={modalStyles.optionBtn} onPress={() => onSelect(r)}>
              <Text style={modalStyles.optionText}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );
}

function MarkCompleteModal({visible, onClose, onConfirm}: {visible: boolean; onClose: () => void; onConfirm: () => void}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.card}>
          <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
            <LinearGradient colors={['#db8310', '#f8d57c']} style={modalStyles.closeBtnGrad}>
              <CloseIcon />
            </LinearGradient>
          </TouchableOpacity>
          <Text style={modalStyles.emoji}>🏪</Text>
          <Text style={modalStyles.title}>Mark Complete?</Text>
          <Text style={modalStyles.subtitle}>Select the reasons to mark complete</Text>
          <TouchableOpacity style={modalStyles.optionBtn} onPress={onConfirm}>
            <Text style={modalStyles.optionText}>Yes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={modalStyles.outlineBtn} onPress={onClose}>
            <Text style={modalStyles.outlineText}>No</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function DidTheyOrderModal({visible, onClose, onYes, onNo}: {visible: boolean; onClose: () => void; onYes: () => void; onNo: () => void}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.card}>
          <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
            <LinearGradient colors={['#db8310', '#f8d57c']} style={modalStyles.closeBtnGrad}>
              <CloseIcon />
            </LinearGradient>
          </TouchableOpacity>
          <Text style={modalStyles.emoji}>🛍️</Text>
          <Text style={modalStyles.title}>Did They Place Order?</Text>
          <Text style={modalStyles.subtitle}>Select the below answers to mark complete</Text>
          <TouchableOpacity style={modalStyles.optionBtn} onPress={onYes}>
            <Text style={modalStyles.optionText}>Yes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={modalStyles.outlineBtn} onPress={onNo}>
            <Text style={modalStyles.outlineText}>No</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function InputRecordedModal({visible, onClose}: {visible: boolean; onClose: () => void}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.card}>
          <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
            <LinearGradient colors={['#db8310', '#f8d57c']} style={modalStyles.closeBtnGrad}>
              <CloseIcon />
            </LinearGradient>
          </TouchableOpacity>
          <View style={modalStyles.successIcon}>
            <Text style={modalStyles.checkmark}>✓</Text>
          </View>
          <Text style={modalStyles.title}>Input Recorded</Text>
          <Text style={modalStyles.subtitle}>
            The unvisited reason has been successfully recorded and saved in the history.
          </Text>
          <TouchableOpacity style={modalStyles.optionBtn} onPress={onClose}>
            <Text style={modalStyles.optionText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────

// Default store (Mumbai) used as fallback when navigating directly to this screen
const DEFAULT_STORE = {
  id: '1',
  name: 'Ambika Jewellers',
  address: 'Kajuapada, Pipe Line Rd, Kurla West, Mumbai, Maharashtra 400072',
  distance: '1.9km away',
  latitude: 19.0728,
  longitude: 72.8826,
};

interface StoreParam {
  id: string;
  customer_code?: string;
  name: string;
  address: string;
  distance: string;
  latitude: number;
  longitude: number;
}

export default function StoreDetailScreen({navigate, goBack, params}: {navigate: (screen: string, params?: Record<string, unknown>) => void; goBack: () => void; params?: {store?: StoreParam; [key: string]: unknown}}) {
  const store: StoreParam = (params?.store ?? DEFAULT_STORE) as StoreParam;
  const mapRef = useRef(null);

  // Visit status
  const [status, setStatus] = useState('none'); // 'none' | 'unvisited' | 'visited'

  // Navigation / tracking state
  const [isNavigating, setIsNavigating] = useState(false);
  const [hasReturnedFromMaps, setHasReturnedFromMaps] = useState(false);
  const [isArrived, setIsArrived] = useState(false);
  const [arrivedLocation, setArrivedLocation] = useState<{latitude: number; longitude: number} | null>(null);
  const [checkingLocation, setCheckingLocation] = useState(false);
  const appState = useRef(AppState.currentState);

  // Modal visibility
  const [incompleteModal, setIncompleteModal] = useState(false);
  const [completeModal, setCompleteModal] = useState(false);
  const [didOrderModal, setDidOrderModal] = useState(false);
  const [recordedModal, setRecordedModal] = useState(false);

  // Stop tracking when leaving screen
  useEffect(() => {
    return () => stopTracking();
  }, []);

  // Detect when user returns to app from Google Maps
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active' &&
        isNavigating &&
        !isArrived
      ) {
        // User returned to app while navigating - show "I've Arrived" button
        setHasReturnedFromMaps(true);
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [isNavigating, isArrived]);

  const storeRegion = {
    latitude: store.latitude ?? DEFAULT_STORE.latitude,
    longitude: store.longitude ?? DEFAULT_STORE.longitude,
    latitudeDelta: 0.018,
    longitudeDelta: 0.018,
  };

  // ── Navigation handlers ──

  const handleNavigate = () => {
    // Check if store has valid coordinates
    if (!store.latitude || !store.longitude) {
      Alert.alert(
        'Location Not Available',
        'This store does not have location coordinates. Please contact support to add the store location.',
        [{text: 'OK'}]
      );
      return;
    }
    openNativeNavigation(store);
    startTracking(store.id);
    setIsNavigating(true);
    setHasReturnedFromMaps(false);
  };

  const handleArrived = async () => {
    // Validate store has coordinates
    if (!store.latitude || !store.longitude) {
      Alert.alert(
        'Location Not Available',
        'Cannot verify arrival - store location is not set.',
        [{text: 'OK'}]
      );
      return;
    }

    setCheckingLocation(true);
    const result = await sendArrival(store.id, store.latitude, store.longitude);
    setCheckingLocation(false);
    
    if (!result.success) {
      // User is too far or location unavailable
      Alert.alert(
        'Cannot Mark Arrival',
        result.error || 'Unable to verify your location.',
        [{text: 'OK'}]
      );
      return;
    }

    // Success - user is within 150m
    setIsNavigating(false);
    setHasReturnedFromMaps(false);
    setIsArrived(true);
    setArrivedLocation(result.location as {latitude: number; longitude: number} | null);

    const lat = result.location?.latitude?.toFixed(5) ?? '—';
    const lng = result.location?.longitude?.toFixed(5) ?? '—';
    const dist = result.distance?.toFixed(0) ?? '—';
    Alert.alert(
      'Arrived! ✓',
      `Location recorded successfully.\nDistance: ${dist}m\nLat: ${lat}, Lng: ${lng}`,
      [{text: 'OK'}],
    );
  };

  // ── Visit status handlers ──

  const handleIncomplete = (_reason: string) => {
    setIncompleteModal(false);
    setStatus('unvisited');
    setTimeout(() => setRecordedModal(true), 300);
  };

  const handleComplete = () => {
    setCompleteModal(false);
    setDidOrderModal(true);
  };

  const handleDidOrder = () => {
    setDidOrderModal(false);
    setStatus('visited');
  };

  // ── Render status buttons ──

  const renderButtons = () => {
    if (status === 'none') {
      return (
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.btnIncomplete} onPress={() => setIncompleteModal(true)}>
            <Text style={styles.btnIncompleteText}>Incomplete</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnComplete} onPress={() => setCompleteModal(true)}>
            <Text style={styles.btnCompleteText}>Complete</Text>
          </TouchableOpacity>
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.btnTakeOrder}>
            <TouchableOpacity onPress={() => navigate('productList', {store})}>
              <Text style={styles.btnTakeOrderText}>Take Order</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      );
    }
    if (status === 'unvisited') {
      return (
        <View style={styles.btnRow}>
          <TouchableOpacity style={[styles.btnIncomplete, styles.btnActive]}>
            <Text style={styles.btnIncompleteText}>Unvisited</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnComplete}>
            <Text style={styles.btnCompleteText}>Visited</Text>
          </TouchableOpacity>
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.btnTakeOrder}>
            <TouchableOpacity onPress={() => navigate('productList', {store})}>
              <Text style={styles.btnTakeOrderText}>Take Order</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      );
    }
    if (status === 'visited') {
      return (
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.btnEditVisit}>
            <Text style={styles.btnEditText}>Edit Visit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnMarkedUnvisited}>
            <Text style={styles.btnMarkedText}>Marked Unvisited</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      {/* ── Map area ── */}
      <View style={styles.mapArea}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          provider={PROVIDER_DEFAULT}
          initialRegion={storeRegion}
          showsUserLocation
          showsMyLocationButton={false}
          onUserLocationChange={event => {
            updateLocationFromMap(event.nativeEvent.coordinate);
          }}>
          {/* Store marker */}
          <Marker
            coordinate={{latitude: storeRegion.latitude, longitude: storeRegion.longitude}}
            tracksViewChanges={false}>
            <View style={styles.storePin}>
              <Text style={styles.pinText}>
                {store.name}{'\n'}{store.distance || '1.6 Km'}
              </Text>
              <View style={styles.pinPointer} />
            </View>
          </Marker>
        </MapView>

        {/* Back button */}
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>

        {/* Bell + Cart */}
        <View style={styles.rightBtns}>
          <TouchableOpacity style={styles.mapBtn}><BellIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.mapBtn}><CartIcon /></TouchableOpacity>
        </View>

        {/* Removed floating button from map - now in drawer */}
      </View>

      {/* ── Bottom sheet ── */}
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>

          {/* Store header */}
          <View style={styles.storeHeader}>
            <View style={{flex: 1}}>
              <Text style={styles.storeName}>{store.name}</Text>
              <Text style={styles.storeAddr}>{store.address}</Text>
              <Text style={styles.storeDist}>{store.distance || '1.9km away'}</Text>
            </View>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigate('addStore', {store})}>
              <Text style={styles.addBtnText}>Add +</Text>
            </TouchableOpacity>
          </View>

          {/* ── Navigate button / arrived banner ── */}
          {isArrived ? (
            <View style={styles.arrivedBanner}>
              <Text style={styles.arrivedBannerIcon}>✓</Text>
              <View>
                <Text style={styles.arrivedBannerTitle}>Arrived & Location Recorded</Text>
                {arrivedLocation && (
                  <Text style={styles.arrivedBannerCoords}>
                    {arrivedLocation.latitude.toFixed(5)}, {arrivedLocation.longitude.toFixed(5)}
                  </Text>
                )}
              </View>
            </View>
          ) : !store.latitude || !store.longitude ? (
            <View style={styles.noLocationBanner}>
              <Text style={styles.noLocationIcon}>📍</Text>
              <View style={{flex: 1}}>
                <Text style={styles.noLocationTitle}>Location Not Available</Text>
                <Text style={styles.noLocationText}>This store doesn't have coordinates yet</Text>
              </View>
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={[styles.navigateBtn, isNavigating && styles.navigateBtnActive]}
                onPress={handleNavigate}
                activeOpacity={0.8}>
                <NavigateIcon />
                <Text style={[styles.navigateBtnText, isNavigating && styles.navigateBtnTextActive]}>
                  {isNavigating ? 'Navigating in Google Maps...' : 'Navigate to Store'}
                </Text>
              </TouchableOpacity>

              {/* I've Arrived button - shown in drawer after returning from maps */}
              {isNavigating && hasReturnedFromMaps && (
                <LinearGradient
                  colors={['#db8310', '#f8d57c']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}
                  style={styles.arrivedButton}>
                  <TouchableOpacity
                    onPress={handleArrived}
                    activeOpacity={0.85}
                    disabled={checkingLocation}>
                    {checkingLocation ? (
                      <View style={styles.arrivedButtonContent}>
                        <ActivityIndicator size="small" color="white" />
                        <Text style={styles.arrivedButtonText}>Checking Location...</Text>
                      </View>
                    ) : (
                      <Text style={styles.arrivedButtonText}>✓  I've Arrived</Text>
                    )}
                  </TouchableOpacity>
                </LinearGradient>
              )}
            </>
          )}

          {/* Status buttons */}
          {renderButtons()}

          {/* Past Buying / No Information */}
          {status === 'visited' ? (
            <>
              <TouchableOpacity style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>Past Buying</Text>
                <ChevronRightIcon />
              </TouchableOpacity>
              <View style={styles.pastBuyingCard}>
                <View style={styles.pastBuyingHeader}>
                  <View style={styles.calendarIcon}><CalendarIcon /></View>
                  <View>
                    <Text style={styles.pastDate}>1st September 2026</Text>
                    <Text style={styles.pastTime}>1:00 PM</Text>
                  </View>
                </View>
                <Text style={styles.ordersLabel}>Orders:</Text>
                <View style={styles.orderImages}>
                  {[1, 2, 3].map(i => (
                    <View key={i} style={styles.orderThumb}>
                      <View style={styles.thumbPlaceholder} />
                    </View>
                  ))}
                  <View style={[styles.orderThumb, styles.orderThumbDark]}>
                    <Text style={styles.orderThumbMore}>+1</Text>
                  </View>
                </View>
                <TouchableOpacity style={styles.viewOrdersBtn} onPress={() => navigate('customerOrders', {customerId: store.id, storeName: store.name})}>
                  <Text style={styles.viewOrdersText}>View Orders</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>Past Buying Rate</Text>
                <ChevronRightIcon />
              </TouchableOpacity>
              <View style={styles.rateCard}>
                <View style={styles.rateIcon}><DiamondIcon /></View>
                <View style={{flex: 1}}>
                  <Text style={styles.rateName}>Diamond</Text>
                  <Text style={styles.ratePrice}>₹50,000/Carat</Text>
                </View>
              </View>
              <View style={[styles.rateCard, {marginBottom: 0}]}>
                <View style={styles.rateIcon}><GoldIcon /></View>
                <View style={{flex: 1}}>
                  <Text style={styles.rateName}>Gold</Text>
                  <Text style={styles.ratePrice}>₹14,330.98/gram</Text>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.noInfoCard}>
              <Text style={styles.noInfoEmoji}>🏪</Text>
              <Text style={styles.noInfoTitle}>No Information</Text>
              <Text style={styles.noInfoSubtitle}>
                We are currently unable to locate information regarding this vendor; it may be a new addition to our database.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>

      {/* ── Modals ── */}
      <MarkIncompleteModal
        visible={incompleteModal}
        onClose={() => setIncompleteModal(false)}
        onSelect={handleIncomplete}
      />
      <MarkCompleteModal
        visible={completeModal}
        onClose={() => setCompleteModal(false)}
        onConfirm={handleComplete}
      />
      <DidTheyOrderModal
        visible={didOrderModal}
        onClose={() => setDidOrderModal(false)}
        onYes={() => handleDidOrder()}
        onNo={() => handleDidOrder()}
      />
      <InputRecordedModal
        visible={recordedModal}
        onClose={() => setRecordedModal(false)}
      />
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {flex: 1},

  // Map
  mapArea: {flex: isTablet ? 1.1 : 1, position: 'relative'},
  storePin: {
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: '#ef9121',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
    minWidth: 100,
  },
  pinText: {fontSize: 10, color: '#ef9121', fontWeight: '700', textAlign: 'center', lineHeight: 14},
  pinPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#ef9121',
    marginTop: 2,
  },

  // Map overlay buttons
  backBtn: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: 100,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  rightBtns: {position: 'absolute', top: 12, right: isTablet ? 20 : 16, flexDirection: 'row', gap: 8},
  mapBtn: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: 100,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },

  // "I've Arrived" button in drawer
  arrivedButton: {
    borderRadius: 100,
    marginBottom: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrivedButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: 'white',
    paddingVertical: 10,
  },
  arrivedButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },

  // Bottom sheet
  sheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: isTablet ? '58%' : '62%',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -3},
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 8,
    paddingTop: 12,
  },
  handle: {width: isTablet ? 48 : 36, height: 4, borderRadius: 2, backgroundColor: '#e9e9e9', alignSelf: 'center', marginBottom: 16},
  sheetContent: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 24},

  // Store header
  storeHeader: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14},
  storeName: {fontSize: rf(22), fontWeight: '700', color: '#525252', marginBottom: 4},
  storeAddr: {fontSize: rf(13), color: '#a3a3a3', marginBottom: 4, lineHeight: isTablet ? 22 : 18},
  storeDist: {fontSize: rf(13), color: '#a3a3a3'},
  addBtn: {paddingHorizontal: isTablet ? 16 : 12, paddingVertical: isTablet ? 8 : 6, borderRadius: 20, borderWidth: 1.5, borderColor: '#ef9121'},
  addBtnText: {fontSize: rf(13), color: '#ef9121', fontWeight: '600'},

  // Navigate button
  navigateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: isTablet ? 14 : 12,
    paddingHorizontal: isTablet ? 20 : 16,
    borderRadius: 12,
    backgroundColor: '#fdf4e3',
    borderWidth: 1.5,
    borderColor: '#f0d29a',
    marginBottom: 14,
  },
  navigateBtnActive: {
    backgroundColor: '#fff9ed',
    borderColor: '#ef9121',
  },
  navigateBtnText: {fontSize: rf(14), fontWeight: '700', color: '#ef9121'},
  navigateBtnTextActive: {color: '#db8310'},

  // Arrived banner (in sheet)
  arrivedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#eafaf1',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#a9dfbf',
  },
  arrivedBannerIcon: {fontSize: 20, color: '#27ae60'},
  arrivedBannerTitle: {fontSize: 14, fontWeight: '700', color: '#1e8449'},
  arrivedBannerCoords: {fontSize: 11, color: '#27ae60', marginTop: 2},

  // No location banner
  noLocationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff9ed',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#f0d29a',
  },
  noLocationIcon: {fontSize: 20},
  noLocationTitle: {fontSize: 14, fontWeight: '700', color: '#525252', marginBottom: 2},
  noLocationText: {fontSize: 12, color: '#a3a3a3'},

  // Status buttons
  btnRow: {flexDirection: 'row', gap: isTablet ? 12 : 8, marginBottom: 20},
  btnIncomplete: {flex: 1, paddingVertical: isTablet ? 14 : 10, borderRadius: 100, backgroundColor: '#ffe5e5', alignItems: 'center'},
  btnActive: {backgroundColor: '#ffe5e5'},
  btnIncompleteText: {fontSize: rf(13), fontWeight: '700', color: '#f64f59'},
  btnComplete: {flex: 1, paddingVertical: isTablet ? 14 : 10, borderRadius: 100, backgroundColor: '#fdf4e3', alignItems: 'center'},
  btnCompleteText: {fontSize: rf(13), fontWeight: '700', color: '#ef9121'},
  btnTakeOrder: {flex: 1.2, borderRadius: 100, alignItems: 'center', justifyContent: 'center'},
  btnTakeOrderText: {fontSize: rf(13), fontWeight: '700', color: 'white', paddingVertical: isTablet ? 14 : 10},
  btnEditVisit: {flex: 1, paddingVertical: isTablet ? 14 : 10, borderRadius: 100, backgroundColor: '#fdf4e3', alignItems: 'center'},
  btnEditText: {fontSize: rf(13), fontWeight: '700', color: '#ef9121'},
  btnMarkedUnvisited: {flex: 1, paddingVertical: isTablet ? 14 : 10, borderRadius: 100, backgroundColor: '#f2f2f2', alignItems: 'center'},
  btnMarkedText: {fontSize: rf(13), fontWeight: '700', color: '#525252'},

  // Past Buying
  sectionRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
  sectionTitle: {fontSize: rf(16), fontWeight: '700', color: '#525252'},
  pastBuyingCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 20 : 16,
    padding: isTablet ? 18 : 14,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  pastBuyingHeader: {flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10},
  calendarIcon: {width: isTablet ? 44 : 36, height: isTablet ? 44 : 36, borderRadius: 8, backgroundColor: '#fdf4e3', alignItems: 'center', justifyContent: 'center'},
  pastDate: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  pastTime: {fontSize: rf(12), color: '#a3a3a3'},
  ordersLabel: {fontSize: rf(12), color: '#a3a3a3', fontWeight: '500', marginBottom: 8},
  orderImages: {flexDirection: 'row', gap: 6, marginBottom: 12},
  orderThumb: {flex: 1, aspectRatio: 1, borderRadius: 6, backgroundColor: '#f2f2f2', overflow: 'hidden'},
  thumbPlaceholder: {flex: 1, backgroundColor: '#e0d0b0'},
  orderThumbDark: {backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center'},
  orderThumbMore: {color: 'white', fontWeight: '700', fontSize: rf(14)},
  viewOrdersBtn: {paddingVertical: isTablet ? 13 : 10, borderRadius: 100, backgroundColor: '#f2f2f2', alignItems: 'center'},
  viewOrdersText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},

  // Rates
  rateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  rateIcon: {width: 36, height: 36, borderRadius: 8, backgroundColor: '#fdf4e3', alignItems: 'center', justifyContent: 'center'},
  rateName: {fontSize: 14, fontWeight: '700', color: '#525252'},
  ratePrice: {fontSize: 12, color: '#a3a3a3'},

  // No Information
  noInfoCard: {backgroundColor: '#f7f7f7', borderRadius: 20, padding: isTablet ? 32 : 24, alignItems: 'center', marginTop: 4},
  noInfoEmoji: {fontSize: isTablet ? 80 : 64, marginBottom: 12},
  noInfoTitle: {fontSize: rf(20), fontWeight: '700', color: '#525252', marginBottom: 8},
  noInfoSubtitle: {fontSize: rf(13), color: '#a3a3a3', textAlign: 'center', lineHeight: isTablet ? 24 : 20},
});

const modalStyles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', padding: 24},
  card: {backgroundColor: 'white', borderRadius: 24, padding: 20, width: '100%', maxWidth: isTablet ? 420 : 320, alignItems: 'center', gap: 12},
  closeBtn: {alignSelf: 'flex-end'},
  closeBtnGrad: {width: 32, height: 32, borderRadius: 100, alignItems: 'center', justifyContent: 'center'},
  emoji: {fontSize: 60, marginVertical: 4},
  successIcon: {width: 80, height: 80, borderRadius: 40, backgroundColor: '#34c759', alignItems: 'center', justifyContent: 'center', marginVertical: 8},
  checkmark: {fontSize: 40, color: 'white', fontWeight: '700'},
  title: {fontSize: 22, fontWeight: '700', color: '#525252', textAlign: 'center'},
  subtitle: {fontSize: 13, color: '#a3a3a3', textAlign: 'center', lineHeight: 18},
  optionBtn: {width: '100%', paddingVertical: 12, borderRadius: 100, backgroundColor: '#fdf4e3', alignItems: 'center', marginTop: 4},
  optionText: {fontSize: 14, fontWeight: '700', color: '#ef9121'},
  outlineBtn: {width: '100%', paddingVertical: 12, borderRadius: 100, borderWidth: 1, borderColor: '#e9e9e9', alignItems: 'center'},
  outlineText: {fontSize: 14, fontWeight: '700', color: '#525252'},
});
