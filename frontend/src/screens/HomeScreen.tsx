import React, {useRef, useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  PanResponder,
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MapView, {Marker, PROVIDER_GOOGLE, PROVIDER_DEFAULT} from 'react-native-maps';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {updateLocationFromMap} from '../services/LocationService';
import {Customer} from '../services/api';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {fetchCustomers, selectCustomers, selectCustomersLoading} from '../store/slices/customersSlice';
import {selectCartCount} from '../store/slices/cartSlice';
import {useAuth} from '../context/AuthContext';
import type {StackScreenName} from '../../App';

const {height: SCREEN_HEIGHT} = Dimensions.get('window');
const DRAWER_CLOSED_HEIGHT = isTablet ? 88 : 78;
const DRAWER_HALF_HEIGHT = SCREEN_HEIGHT * (isTablet ? 0.44 : 0.48);
// DRAWER_FULL_HEIGHT and SNAP_POINTS are computed dynamically inside the component
// so the drawer can never overlap the logo/notification bar

interface StoreItem {
  id: string;
  name: string;
  address: string;
  city: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  raw: Customer;
}

function customerToStore(c: Customer): StoreItem {
  return {
    id: c.customer_id,
    name: c.customer_name ?? c.customer_code,
    address: c.address ?? '',
    city: c.city,
    phone: c.phone,
    latitude: c.lat ?? null,
    longitude: c.lng ?? null,
    raw: c,
  };
}

// Central Mumbai region — shows all stores in view
const MUMBAI_REGION = {
  latitude: 19.0176,
  longitude: 72.8662,
  latitudeDelta: 0.16,
  longitudeDelta: 0.16,
};

// ── Map Style (warm/cream matching Figma design) ─────────────────────────
const MAP_STYLE = [
  {elementType: 'geometry', stylers: [{color: '#f5efe3'}]},
  {elementType: 'labels.icon', stylers: [{visibility: 'off'}]},
  {elementType: 'labels.text.fill', stylers: [{color: '#7a7060'}]},
  {elementType: 'labels.text.stroke', stylers: [{color: '#f5efe3'}]},
  {featureType: 'road', elementType: 'geometry', stylers: [{color: '#ffffff'}]},
  {featureType: 'road', elementType: 'geometry.stroke', stylers: [{color: '#e0d8c8'}]},
  {featureType: 'road.highway', elementType: 'geometry', stylers: [{color: '#f8e9c8'}]},
  {featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{color: '#e0cca0'}]},
  {featureType: 'water', elementType: 'geometry', stylers: [{color: '#b8d4e8'}]},
  {featureType: 'poi', elementType: 'geometry', stylers: [{color: '#e8e0d0'}]},
  {featureType: 'poi.park', elementType: 'geometry', stylers: [{color: '#d4e8c8'}]},
  {featureType: 'landscape', elementType: 'geometry', stylers: [{color: '#f5efe3'}]},
  {featureType: 'transit', stylers: [{visibility: 'off'}]},
  {featureType: 'administrative', elementType: 'geometry', stylers: [{visibility: 'off'}]},
];

// ── Icons ─────────────────────────────────────────────────────────────────

const LocateIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3" stroke="#ef9121" strokeWidth="2" />
    <Path
      d="M12 2v3M12 19v3M2 12h3M19 12h3"
      stroke="#ef9121"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <Path
      d="M12 7a5 5 0 100 10A5 5 0 0012 7z"
      stroke="#ef9121"
      strokeWidth="1.5"
    />
  </Svg>
);

const BellIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
      stroke="#525252"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CartIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0"
      stroke="#525252"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ChevronRightIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 18l6-6-6-6"
      stroke="#a3a3a3"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const BuildingIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M9 21V12h6v9"
      stroke="#ef9121"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// ── Progress Ring ─────────────────────────────────────────────────────────

function ProgressRing({visited, total}: {visited: number; total: number}) {
  const size = 60;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const filled = (visited / total) * circ;
  return (
    <View style={{width: size, height: size}}>
      <Svg width={size} height={size} style={{position: 'absolute'}}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#e9e9e9" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#ef9121"
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${filled} ${circ - filled}`}
          strokeDashoffset={circ / 4}
          strokeLinecap="round"
        />
      </Svg>
      <View style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center'}}>
        <Text style={{fontSize: 13, fontWeight: '800', color: '#525252'}}>
          {visited}/{total}
        </Text>
      </View>
    </View>
  );
}

// ── Custom Map Marker ─────────────────────────────────────────────────────

function StoreMarker({store, selected}: {store: StoreItem; selected: boolean}) {
  return (
    <View style={[styles.marker, selected && styles.markerSelected]}>
      <Text style={[styles.markerName, selected && styles.markerNameSelected]} numberOfLines={1}>
        {store.name}
      </Text>
      <Text style={[styles.markerDist, selected && styles.markerDistSelected]}>
        {store.city ?? ''}
      </Text>
      <View style={[styles.markerPointer, selected && styles.markerPointerSelected]} />
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────

export default function HomeScreen({navigate, onDrawerStateChange}: {
  navigate: (name: StackScreenName, params?: Record<string, any>) => void;
  onDrawerStateChange?: (isOpen: boolean) => void;
}) {
  const mapRef = useRef<MapView>(null);
  const scrollRef = useRef<ScrollView>(null);
  const userLocationRef = useRef<{latitude: number; longitude: number} | null>(null);
  const drawerAnim = useRef(new Animated.Value(DRAWER_HALF_HEIGHT)).current;
  const mapCtrlBottom = useRef(Animated.add(new Animated.Value(16), drawerAnim)).current;
  const currentHeightRef = useRef(DRAWER_HALF_HEIGHT);
  const snapFnRef = useRef<((height: number) => void) | null>(null);

  const insets = useSafeAreaInsets();
  const safeTop = insets.top > 0 ? insets.top : (Platform.OS === 'ios' ? 54 : 28);

  // containerHeight is measured via onLayout so it reflects the actual rendered
  // height (excluding tab bar, nav chrome, etc.) — not the raw screen height.
  const [containerHeight, setContainerHeight] = useState(SCREEN_HEIGHT);
  const drawerFullHeightRef = useRef(SCREEN_HEIGHT * (isTablet ? 0.78 : 0.82));
  const snapPointsRef = useRef([DRAWER_CLOSED_HEIGHT, DRAWER_HALF_HEIGHT, drawerFullHeightRef.current]);

  useEffect(() => {
    // Logo top = safeTop, logo height ≈ 34px, gap = 14px
    // Drawer must stop at least that far from the container's top.
    const logoBottom = safeTop + 34 + 14;
    const newFull = containerHeight - logoBottom;
    drawerFullHeightRef.current = newFull;
    snapPointsRef.current = [DRAWER_CLOSED_HEIGHT, DRAWER_HALF_HEIGHT, newFull];
  }, [safeTop, containerHeight]);

  const dispatch = useAppDispatch();
  const {user} = useAuth();
  const customers = useAppSelector(selectCustomers);
  const loadingStores = useAppSelector(selectCustomersLoading);
  const cartCount = useAppSelector(selectCartCount);
  const stores = customers.map(customerToStore);

  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [isDrawerFull, setIsDrawerFull] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const hunterId = user?.linked_entity_id ?? '';

  useEffect(() => {
    // Only fetch if not already loaded
    if (customers.length === 0 && hunterId) {
      dispatch(fetchCustomers(hunterId));
    }
  }, [dispatch, customers.length, hunterId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await dispatch(fetchCustomers(hunterId)).unwrap();
    } catch (error) {
      console.error('Failed to refresh stores:', error);
    } finally {
      setRefreshing(false);
    }
  };

  snapFnRef.current = (height: number) => {
    currentHeightRef.current = height;
    const isOpen = height > DRAWER_CLOSED_HEIGHT;
    const isFull = height >= drawerFullHeightRef.current * 0.9;
    setIsDrawerOpen(isOpen);
    setIsDrawerFull(isFull);
    onDrawerStateChange?.(isOpen);
    Animated.spring(drawerAnim, {
      toValue: height,
      useNativeDriver: false,
      bounciness: 3,
      speed: 14,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dy) > 3,
      onPanResponderMove: (_, gs) => {
        const newH = Math.max(
          DRAWER_CLOSED_HEIGHT,
          Math.min(drawerFullHeightRef.current, currentHeightRef.current - gs.dy),
        );
        drawerAnim.setValue(newH);
      },
      onPanResponderRelease: (_, gs) => {
        const projected = currentHeightRef.current - gs.dy;
        let target: number;
        if (gs.vy < -0.5) {
          const higher = snapPointsRef.current.filter(h => h > currentHeightRef.current);
          target = higher.length > 0 ? higher[0] : drawerFullHeightRef.current;
        } else if (gs.vy > 0.5) {
          const lower = snapPointsRef.current.filter(h => h < currentHeightRef.current).reverse();
          target = lower.length > 0 ? lower[0] : DRAWER_CLOSED_HEIGHT;
        } else if (Math.abs(gs.dy) < 5) {
          target = currentHeightRef.current === DRAWER_CLOSED_HEIGHT
            ? DRAWER_HALF_HEIGHT
            : currentHeightRef.current;
        } else {
          target = snapPointsRef.current.reduce((prev, curr) =>
            Math.abs(curr - projected) < Math.abs(prev - projected) ? curr : prev,
          );
        }
        snapFnRef.current?.(target);
      },
    }),
  ).current;

  const handleMapPress = () => {
    snapFnRef.current?.(DRAWER_CLOSED_HEIGHT);
    setSelectedStoreId(null);
  };

  const handleMarkerPress = (store: StoreItem) => {
    setSelectedStoreId(store.id);
    snapFnRef.current?.(DRAWER_HALF_HEIGHT);

    const idx = stores.findIndex(s => s.id === store.id);
    if (idx >= 0 && scrollRef.current) {
      scrollRef.current.scrollTo({y: 140 + idx * 72, animated: true});
    }

    if (!store.latitude || !store.longitude) {return;}
    mapRef.current?.animateToRegion(
      {
        latitude: store.latitude,
        longitude: store.longitude,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      },
      600,
    );
  };

  const handleZoom = async (dir: 'in' | 'out') => {
    if (!mapRef.current) {return;}
    const camera = await mapRef.current.getCamera();
    const z = camera.zoom ?? 14;
    mapRef.current.animateCamera(
      {zoom: dir === 'in' ? Math.min(z + 1.5, 20) : Math.max(z - 1.5, 1)},
      {duration: 300},
    );
  };

  const animateToLocation = (latitude: number, longitude: number) => {
    mapRef.current?.animateCamera(
      {center: {latitude, longitude}, zoom: 16},
      {duration: 800},
    );
  };

  const fetchAndAnimate = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const geo = (navigator as any).geolocation;
    geo?.getCurrentPosition(
      (position: {coords: {latitude: number; longitude: number}}) => {
        const {latitude, longitude} = position.coords;
        userLocationRef.current = {latitude, longitude};
        animateToLocation(latitude, longitude);
      },
      () => {
        const loc = userLocationRef.current;
        if (loc) {animateToLocation(loc.latitude, loc.longitude);}
      },
      {enableHighAccuracy: false, timeout: 10000, maximumAge: 60000},
    );
  };

  const handleLocate = async () => {
    const cached = userLocationRef.current;
    if (cached) {
      animateToLocation(cached.latitude, cached.longitude);
      return;
    }
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'Hunter needs your location to find nearby stores.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        fetchAndAnimate();
      }
    } else {
      fetchAndAnimate();
    }
  };

  const handleStoreRowPress = (store: StoreItem) => {
    navigate('storeDetail', {store});
  };

  return (
    <View style={styles.container} onLayout={e => setContainerHeight(e.nativeEvent.layout.height)}>
      {/* ── Real Map ── */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        initialRegion={MUMBAI_REGION}
        customMapStyle={Platform.OS === 'android' ? MAP_STYLE : undefined}
        showsUserLocation
        showsMyLocationButton={false}
        onPress={handleMapPress}
        onUserLocationChange={event => {
          const coord = event.nativeEvent.coordinate;
          if (coord) {
            userLocationRef.current = {latitude: coord.latitude, longitude: coord.longitude};
            updateLocationFromMap(coord);
          }
        }}>
        {stores
          .filter(s => s.latitude != null && s.longitude != null)
          .map(store => (
            <Marker
              key={store.id}
              coordinate={{latitude: store.latitude!, longitude: store.longitude!}}
              onPress={() => handleMarkerPress(store)}
              tracksViewChanges={false}>
              <StoreMarker store={store} selected={selectedStoreId === store.id} />
            </Marker>
          ))}
      </MapView>

      {/* ── HUNTER Logo overlay ── */}
      <View style={[styles.logoBox, {top: safeTop}]}>
        <LinearGradient
          colors={['#db8310', '#f8d57c']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={[StyleSheet.absoluteFillObject, {borderRadius: 10}]}
        />
        <Text style={styles.logoText}>HUNTER</Text>
      </View>

      {/* ── Map controls (zoom + locate) — hidden when drawer is fully open ── */}
      {!isDrawerFull && <Animated.View style={[styles.mapCtrls, {bottom: mapCtrlBottom}]}>
        <TouchableOpacity style={styles.mapCtrlBtn} onPress={() => handleZoom('in')}>
          <Text style={styles.zoomText}>+</Text>
        </TouchableOpacity>
        <View style={styles.zoomDivider} />
        <TouchableOpacity style={styles.mapCtrlBtn} onPress={() => handleZoom('out')}>
          <Text style={styles.zoomText}>−</Text>
        </TouchableOpacity>
        <View style={{height: 8}} />
        <TouchableOpacity style={styles.mapCtrlBtn} onPress={handleLocate}>
          <LocateIcon />
        </TouchableOpacity>
      </Animated.View>}

      {/* ── Bell + Cart buttons ── */}
      <View style={[styles.mapBtns, {top: safeTop}]}>
        <TouchableOpacity style={styles.mapBtn}>
          <BellIcon />
        </TouchableOpacity>
        <TouchableOpacity style={styles.mapBtn} onPress={() => navigate('cart', {})}>
          <CartIcon />
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Animated Bottom Drawer ── */}
      <Animated.View style={[styles.sheet, {height: drawerAnim}]}>
        <View style={styles.handleArea} {...panResponder.panHandlers}>
          <View style={styles.handle} />
        </View>

        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.sheetScroll}
          scrollEnabled={isDrawerOpen}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#ef9121"
              colors={['#ef9121']}
            />
          }>
          {/* Progress card */}
          <View style={styles.progressCard}>
            <ProgressRing visited={5} total={11} />
            <View style={styles.progressText}>
              <Text style={styles.progressTitle}>Jewellery Stores Visited</Text>
              <Text style={styles.progressSub}>5 days 16 hours remaining</Text>
            </View>
          </View>

          {/* Nearest Stores list */}
          <Text style={styles.sectionHeader}>Stores</Text>
          {loadingStores ? (
            <ActivityIndicator color="#ef9121" style={{marginTop: 20}} />
          ) : stores.length === 0 ? (
            <Text style={styles.emptyText}>No stores found.</Text>
          ) : (
            stores.map(store => (
              <TouchableOpacity
                key={store.id}
                style={[
                  styles.storeRow,
                  selectedStoreId === store.id && styles.storeRowActive,
                ]}
                activeOpacity={0.7}
                onPress={() => handleStoreRowPress(store)}>
                <View style={[styles.storeIcon, selectedStoreId === store.id && styles.storeIconActive]}>
                  <BuildingIcon />
                </View>
                <View style={styles.storeDetails}>
                  <Text style={styles.storeName}>{store.name}</Text>
                  <Text style={styles.storeAddr}>
                    {[store.address, store.city].filter(Boolean).join(', ')}
                  </Text>
                </View>
                <ChevronRightIcon />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#e8e8e8'},

  logoBox: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingHorizontal: isTablet ? 16 : 12,
    paddingVertical: isTablet ? 9 : 7,
    borderRadius: 10,
    zIndex: 10,
    alignSelf: 'flex-start',
  },
  logoText: {color: 'white', fontWeight: '900', fontSize: rf(14), letterSpacing: 2, includeFontPadding: false},
  mapCtrls: {
    position: 'absolute',
    left: isTablet ? 20 : 16,
    alignItems: 'center',
    zIndex: 10,
  },
  mapCtrlBtn: {
    width: ICON_BTN_SIZE + 4,
    height: ICON_BTN_SIZE + 4,
    borderRadius: (ICON_BTN_SIZE + 4) / 2,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  zoomDivider: {
    width: 28,
    height: 1,
    backgroundColor: '#e8e8e8',
  },
  zoomText: {
    fontSize: rf(24),
    color: '#ef9121',
    fontWeight: '300',
    lineHeight: isTablet ? 32 : 28,
    includeFontPadding: false,
  },
  mapBtns: {
    position: 'absolute',
    top: 12,
    right: isTablet ? 20 : 16,
    flexDirection: 'row',
    gap: 8,
    zIndex: 10,
  },
  mapBtn: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: 100,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },

  marker: {
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: '#ef9121',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
    minWidth: 90,
  },
  markerSelected: {
    backgroundColor: '#ef9121',
    borderColor: '#db8310',
  },
  markerName: {fontSize: 10, color: '#ef9121', fontWeight: '700', textAlign: 'center'},
  markerNameSelected: {color: 'white'},
  markerDist: {fontSize: 9, color: '#ef9121', fontWeight: '500', textAlign: 'center'},
  markerDistSelected: {color: 'rgba(255,255,255,0.85)'},
  markerPointer: {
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
  markerPointerSelected: {borderTopColor: '#db8310'},

  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -3},
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 10,
    overflow: 'hidden',
  },
  handleArea: {alignItems: 'center', paddingTop: isTablet ? 14 : 12, paddingBottom: 8},
  handle: {width: isTablet ? 48 : 40, height: 4, borderRadius: 2, backgroundColor: '#d4d4d4'},

  sheetScroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 20},

  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: isTablet ? 20 : 16,
    backgroundColor: 'white',
    borderRadius: isTablet ? 20 : 16,
    padding: isTablet ? 20 : 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  progressText: {flex: 1},
  progressTitle: {fontSize: rf(15), fontWeight: '700', color: '#525252', marginBottom: 4},
  progressSub: {fontSize: rf(12), color: '#a3a3a3', fontWeight: '500'},

  sectionHeader: {fontSize: rf(20), fontWeight: '700', color: '#525252', marginBottom: 8},

  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: isTablet ? 16 : 12,
    paddingVertical: isTablet ? 16 : 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 4,
  },
  storeRowActive: {
    backgroundColor: '#fffbf3',
    borderBottomColor: '#fdebd0',
  },
  storeIcon: {
    width: isTablet ? 52 : 40,
    height: isTablet ? 52 : 40,
    borderRadius: isTablet ? 12 : 8,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeIconActive: {backgroundColor: '#f9e4c0'},
  storeDetails: {flex: 1},
  storeName: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  storeAddr: {fontSize: rf(12), color: '#a3a3a3', marginTop: 2},
  storeDist: {fontSize: rf(12), fontWeight: '600', color: '#a3a3a3', marginRight: 4},
  emptyText: {fontSize: rf(14), color: '#a3a3a3', textAlign: 'center', marginTop: 20},
  cartBadge: {
    position: 'absolute', top: -4, right: -4,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: '#ef9121', alignItems: 'center', justifyContent: 'center',
  },
  cartBadgeText: {fontSize: 9, fontWeight: '800', color: 'white'},
});
