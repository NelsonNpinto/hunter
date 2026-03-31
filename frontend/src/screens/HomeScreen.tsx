import React, {useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import MapView, {Marker, PROVIDER_DEFAULT} from 'react-native-maps';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {updateLocationFromMap} from '../services/LocationService';

const {height: SCREEN_HEIGHT} = Dimensions.get('window');
const DRAWER_OPEN_HEIGHT = SCREEN_HEIGHT * 0.48;
const DRAWER_CLOSED_HEIGHT = 78;

// Mock Mumbai store data — replace with backend response when ready
const STORES = [
  {
    id: '1',
    name: 'Ambika Jewellers',
    distance: '1.6 Km',
    address: 'Kajuapada, Kurla West, Mumbai',
    latitude: 19.0728,
    longitude: 72.8826,
  },
  {
    id: '2',
    name: 'Tattava Gemstone',
    distance: '2.1 Km',
    address: 'Tilak Road, Dadar, Mumbai',
    latitude: 19.0186,
    longitude: 72.8436,
  },
  {
    id: '3',
    name: 'Ghanshyam Stones',
    distance: '2.2 Km',
    address: 'Zaveri Bazaar, Mumbai',
    latitude: 18.9478,
    longitude: 72.8328,
  },
  {
    id: '4',
    name: 'Mohan Gems',
    distance: '3.0 Km',
    address: 'Linking Road, Bandra, Mumbai',
    latitude: 19.0567,
    longitude: 72.8320,
  },
  {
    id: '5',
    name: 'Madhav & Sons Jewellers',
    distance: '3.5 Km',
    address: 'Chembur East, Mumbai',
    latitude: 19.0596,
    longitude: 72.9070,
  },
];

// Central Mumbai region — shows all stores in view
const MUMBAI_REGION = {
  latitude: 19.0176,
  longitude: 72.8662,
  latitudeDelta: 0.16,
  longitudeDelta: 0.16,
};

// ── Icons ─────────────────────────────────────────────────────────────────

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

const ChevronUpIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 15l-6-6-6 6"
      stroke="#a3a3a3"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ChevronDownIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 9l6 6 6-6"
      stroke="#a3a3a3"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// ── Progress Ring ─────────────────────────────────────────────────────────

function ProgressRing({visited, total}) {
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

function StoreMarker({store, selected}) {
  return (
    <View style={[styles.marker, selected && styles.markerSelected]}>
      <Text style={[styles.markerName, selected && styles.markerNameSelected]} numberOfLines={1}>
        {store.name}
      </Text>
      <Text style={[styles.markerDist, selected && styles.markerDistSelected]}>
        {store.distance}
      </Text>
      {/* Small downward triangle pointer */}
      <View style={[styles.markerPointer, selected && styles.markerPointerSelected]} />
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────

export default function HomeScreen({navigate}) {
  const mapRef = useRef(null);
  const scrollRef = useRef(null);
  const drawerAnim = useRef(new Animated.Value(DRAWER_OPEN_HEIGHT)).current;

  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [selectedStoreId, setSelectedStoreId] = useState(null);

  const animateDrawer = (toValue, open) => {
    setIsDrawerOpen(open);
    Animated.spring(drawerAnim, {
      toValue,
      useNativeDriver: false,
      bounciness: 3,
      speed: 14,
    }).start();
  };

  const openDrawer = () => animateDrawer(DRAWER_OPEN_HEIGHT, true);
  const closeDrawer = () => animateDrawer(DRAWER_CLOSED_HEIGHT, false);

  const handleMapPress = () => {
    // Tapping the map collapses the drawer so the map is fully visible
    if (isDrawerOpen) {
      closeDrawer();
    }
    setSelectedStoreId(null);
  };

  const handleMarkerPress = store => {
    setSelectedStoreId(store.id);

    // Expand drawer if collapsed
    if (!isDrawerOpen) {
      openDrawer();
    }

    // Scroll the list to the tapped store
    const idx = STORES.findIndex(s => s.id === store.id);
    if (idx >= 0 && scrollRef.current) {
      // Each storeRow is ~72px tall; progressCard + header ≈ 140px
      scrollRef.current.scrollTo({y: 140 + idx * 72, animated: true});
    }

    // Fly map camera to the store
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

  const handleStoreRowPress = store => {
    navigate('storeDetail', {store});
  };

  return (
    <View style={styles.container}>
      {/* ── Real Map ── */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        provider={PROVIDER_DEFAULT}
        initialRegion={MUMBAI_REGION}
        showsUserLocation
        showsMyLocationButton={false}
        onPress={handleMapPress}
        onUserLocationChange={event => {
          // Keep LocationService in sync without extra GPS calls
          updateLocationFromMap(event.nativeEvent.coordinate);
        }}>
        {STORES.map(store => (
          <Marker
            key={store.id}
            coordinate={{latitude: store.latitude, longitude: store.longitude}}
            onPress={() => handleMarkerPress(store)}
            tracksViewChanges={false}>
            <StoreMarker store={store} selected={selectedStoreId === store.id} />
          </Marker>
        ))}
      </MapView>

      {/* ── HUNTER Logo overlay ── */}
      <LinearGradient
        colors={['#db8310', '#f8d57c']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.logoBox}>
        <Text style={styles.logoText}>HUNTER</Text>
      </LinearGradient>

      {/* ── Bell + Cart buttons ── */}
      <View style={styles.mapBtns}>
        <TouchableOpacity style={styles.mapBtn}>
          <BellIcon />
        </TouchableOpacity>
        <TouchableOpacity style={styles.mapBtn}>
          <CartIcon />
        </TouchableOpacity>
      </View>

      {/* ── Animated Bottom Drawer ── */}
      <Animated.View style={[styles.sheet, {height: drawerAnim}]}>
        {/* Drag handle — tap to toggle */}
        <TouchableOpacity
          onPress={isDrawerOpen ? closeDrawer : openDrawer}
          activeOpacity={0.7}
          style={styles.handleArea}>
          <View style={styles.handle} />
          <View style={styles.handleChevron}>
            {isDrawerOpen ? <ChevronDownIcon /> : <ChevronUpIcon />}
          </View>
        </TouchableOpacity>

        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.sheetScroll}
          scrollEnabled={isDrawerOpen}>
          {/* Progress card */}
          <View style={styles.progressCard}>
            <ProgressRing visited={5} total={11} />
            <View style={styles.progressText}>
              <Text style={styles.progressTitle}>Jewellery Stores Visited</Text>
              <Text style={styles.progressSub}>5 days 16 hours remaining</Text>
            </View>
          </View>

          {/* Nearest Stores list */}
          <Text style={styles.sectionHeader}>Nearest Stores</Text>
          {STORES.map(store => (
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
                <Text style={styles.storeAddr}>{store.address}</Text>
              </View>
              <Text style={styles.storeDist}>{store.distance}</Text>
              <ChevronRightIcon />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#e8e8e8'},

  // Map overlays
  logoBox: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    zIndex: 10,
  },
  logoText: {color: 'white', fontWeight: '900', fontSize: 11, letterSpacing: 1.5},
  mapBtns: {
    position: 'absolute',
    top: 12,
    right: 16,
    flexDirection: 'row',
    gap: 8,
    zIndex: 10,
  },
  mapBtn: {
    width: 40,
    height: 40,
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

  // Custom marker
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

  // Bottom drawer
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
  handleArea: {alignItems: 'center', paddingTop: 10, paddingBottom: 4},
  handle: {width: 36, height: 4, borderRadius: 2, backgroundColor: '#e9e9e9'},
  handleChevron: {marginTop: 2},

  sheetScroll: {paddingHorizontal: 20, paddingBottom: 20},

  // Progress card
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  progressText: {flex: 1},
  progressTitle: {fontSize: 15, fontWeight: '700', color: '#525252', marginBottom: 4},
  progressSub: {fontSize: 12, color: '#a3a3a3', fontWeight: '500'},

  // Section header
  sectionHeader: {fontSize: 20, fontWeight: '700', color: '#525252', marginBottom: 8},

  // Store row
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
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
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeIconActive: {backgroundColor: '#f9e4c0'},
  storeDetails: {flex: 1},
  storeName: {fontSize: 14, fontWeight: '700', color: '#525252'},
  storeAddr: {fontSize: 12, color: '#a3a3a3', marginTop: 2},
  storeDist: {fontSize: 12, fontWeight: '600', color: '#a3a3a3', marginRight: 4},
});
