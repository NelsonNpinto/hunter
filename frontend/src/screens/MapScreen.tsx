import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Platform,
  ActivityIndicator,
  Modal,
  SafeAreaView,
  PermissionsAndroid,
} from 'react-native';
import {WebView} from 'react-native-webview';
import Geolocation from '@react-native-community/geolocation';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';

const {width: SCREEN_WIDTH} = Dimensions.get('window');

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  gold: '#db8310',
  goldLight: '#f8d57c',
  goldBg: '#fdf4e3',
  white: '#ffffff',
  bg: '#f2f2f2',
  text: '#525252',
  textMid: '#737373',
  textSub: '#a3a3a3',
  border: '#e9e9e9',
  success: '#22c55e',
};

// ─── Icons ────────────────────────────────────────────────────────────────────
const LocateIcon = ({color = C.gold}: {color?: string}) => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="2.2" fill="none"/>
    <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke={color} strokeWidth="2.2" strokeLinecap="round"/>
    <Circle cx="12" cy="12" r="7" stroke={color} strokeWidth="1.5" strokeDasharray="2 2" fill="none" opacity="0.5"/>
  </Svg>
);

const BuildingIcon = ({color = C.gold}: {color?: string}) => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 21h18M9 8h1m-1 4h1m-1 4h1m4-8h1m-1 4h1m-1 4h1M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const CheckIcon = ({color = C.success}: {color?: string}) => (
  <Svg width="15" height="15" viewBox="0 0 24 24" fill="none">
    <Path d="M20 6L9 17l-5-5" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const NavIcon = ({color = C.gold}: {color?: string}) => (
  <Svg width="17" height="17" viewBox="0 0 24 24" fill="none">
    <Path d="M3 11l19-9-9 19-2-8-8-2z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const ChevronRightIcon = ({color = '#fff'}: {color?: string}) => (
  <Svg width="15" height="15" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const CloseIcon = ({color = C.textSub}: {color?: string}) => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth="2" strokeLinecap="round"/>
  </Svg>
);

const QrIcon = () => (
  <Svg width="15" height="15" viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14v3M14 19h3M19 19v2M17 19h2"
      stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const MapPinIcon = ({color = C.textSub}: {color?: string}) => (
  <Svg width="12" height="12" viewBox="0 0 24 24" fill="none">
    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke={color} strokeWidth="2" fill="none"/>
    <Circle cx="12" cy="10" r="3" stroke={color} strokeWidth="2" fill="none"/>
  </Svg>
);

// ─── Data ─────────────────────────────────────────────────────────────────────
const DEFAULT_LOCATION = {lat: 28.6139, lng: 77.2090};

const MOCK_STORES = [
  {id: '1', name: 'Ambika Jewellers',         address: '14 MG Road, Connaught Place',    lat: 28.6328, lng: 77.2197, status: 'Visited', distance: 1.9},
  {id: '2', name: 'Ghanshyam Stones',         address: '7 Janpath Lane, New Delhi',      lat: 28.6273, lng: 77.2189, status: 'Pending', distance: 2.2},
  {id: '3', name: 'Mohan Gems',               address: '32 Karol Bagh Market',           lat: 28.6514, lng: 77.1907, status: 'Pending', distance: 3.0},
  {id: '4', name: 'Saraswati Jewelers',       address: '8 Lajpat Nagar Central Market',  lat: 28.5665, lng: 77.2431, status: 'Visited', distance: 4.1},
  {id: '5', name: 'Krishna Precious Metals',  address: '22 Chandni Chowk Bazaar',        lat: 28.6506, lng: 77.2303, status: 'Pending', distance: 5.5},
];

// ─── Leaflet HTML — static, all updates via postMessage ──────────────────────
const MAP_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body, #map { width:100%; height:100%; }
    .leaflet-control-attribution { display:none; }
    .leaflet-control-zoom { display:none; }
  </style>
</head>
<body>
<div id="map"></div>
<script>
  var STORES = ${JSON.stringify(MOCK_STORES)};

  var map = L.map('map', { zoomControl: false }).setView([28.6139, 77.2090], 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

  // User location markers (moveable)
  var userPulse = L.circleMarker([28.6139, 77.2090], {
    radius: 20, fillColor: '#db8310', color: '#db8310', weight: 1, fillOpacity: 0.15,
  }).addTo(map);
  var userDot = L.circleMarker([28.6139, 77.2090], {
    radius: 10, fillColor: '#db8310', color: '#fff', weight: 2.5, fillOpacity: 1,
  }).addTo(map);

  var routeLine = null;
  var storeMarkers = {};
  var currentUserLat = 28.6139;
  var currentUserLng = 77.2090;
  var selectedId = null;

  // Draw all store markers once
  STORES.forEach(function(s) {
    var color = s.status === 'Visited' ? '#22c55e' : '#f59e0b';
    var marker = L.circleMarker([s.lat, s.lng], {
      radius: 14, fillColor: color, color: '#fff', weight: 2.5, fillOpacity: 1,
    }).addTo(map);
    marker.on('click', function() {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'selectStore', id: s.id }));
    });
    storeMarkers[s.id] = marker;
  });

  function updateRoute() {
    if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
    if (!selectedId) return;
    var s = STORES.find(function(x) { return x.id === selectedId; });
    if (!s) return;
    routeLine = L.polyline(
      [[currentUserLat, currentUserLng], [s.lat, s.lng]],
      { color: '#db8310', weight: 2.5, dashArray: '8,5', opacity: 0.9 }
    ).addTo(map);
  }

  function updateMarkerSizes() {
    STORES.forEach(function(s) {
      var m = storeMarkers[s.id];
      if (!m) return;
      var isSelected = s.id === selectedId;
      var color = s.status === 'Visited' ? '#22c55e' : isSelected ? '#db8310' : '#f59e0b';
      m.setRadius(isSelected ? 18 : 14);
      m.setStyle({ fillColor: color });
    });
  }

  // Listen for messages from React Native
  document.addEventListener('message', function(e) {
    try {
      var msg = JSON.parse(e.data);

      if (msg.type === 'updateUserLocation') {
        currentUserLat = msg.lat;
        currentUserLng = msg.lng;
        var latlng = [msg.lat, msg.lng];
        userPulse.setLatLng(latlng);
        userDot.setLatLng(latlng);
        map.setView(latlng, 14, { animate: true });
        updateRoute();
      }

      if (msg.type === 'selectStore') {
        selectedId = msg.id;
        updateMarkerSizes();
        updateRoute();
        var s = STORES.find(function(x) { return x.id === msg.id; });
        if (s) map.setView([s.lat, s.lng], 15, { animate: true });
      }

      if (msg.type === 'deselectStore') {
        selectedId = null;
        updateMarkerSizes();
        updateRoute();
      }

      if (msg.type === 'flyTo') {
        map.setView([msg.lat, msg.lng], 15, { animate: true });
      }

      if (msg.type === 'recenter') {
        map.setView([currentUserLat, currentUserLng], 13, { animate: true });
      }
    } catch(err) {}
  });
</script>
</body>
</html>
`;

// ─── Callout Card ─────────────────────────────────────────────────────────────
const CalloutCard: React.FC<{
  store: typeof MOCK_STORES[0];
  onDismiss: () => void;
}> = ({store, onDismiss}) => {
  const isVisited = store.status === 'Visited';
  return (
    <View style={styles.callout}>
      <TouchableOpacity style={styles.calloutClose} onPress={onDismiss}>
        <CloseIcon/>
      </TouchableOpacity>
      <View style={styles.calloutTop}>
        <LinearGradient
          colors={isVisited ? ['#dcfce7', '#bbf7d0'] : [C.goldBg, '#fef3c7']}
          style={styles.calloutIconBox}>
          <BuildingIcon color={isVisited ? C.success : C.gold}/>
        </LinearGradient>
        <View style={{flex: 1}}>
          <Text style={styles.calloutName} numberOfLines={1}>{store.name}</Text>
          <Text style={styles.calloutAddr} numberOfLines={1}>{store.address}</Text>
        </View>
      </View>
      <View style={styles.calloutMeta}>
        <View style={styles.metaChip}>
          <MapPinIcon color={C.textMid}/>
          <Text style={styles.metaText}>{store.distance}km away</Text>
        </View>
        <View style={[styles.metaChip, {backgroundColor: isVisited ? '#dcfce7' : '#fef3c7'}]}>
          {isVisited && <CheckIcon/>}
          <Text style={[styles.metaText, {color: isVisited ? C.success : '#b45309'}]}>{store.status}</Text>
        </View>
      </View>
      <View style={styles.calloutActions}>
        <TouchableOpacity style={styles.navButton}>
          <NavIcon/>
          <Text style={styles.navButtonText}>Navigate</Text>
        </TouchableOpacity>
        {isVisited ? (
          <View style={[styles.checkInButton, {backgroundColor: C.success}]}>
            <CheckIcon color="#fff"/>
            <Text style={styles.checkInText}>Visited</Text>
          </View>
        ) : (
          <TouchableOpacity style={{flex: 1.4}} activeOpacity={0.85}>
            <LinearGradient
              colors={[C.gold, C.goldLight]}
              start={{x: 0, y: 0}} end={{x: 1, y: 1}}
              style={styles.checkInButton}>
              <QrIcon/>
              <Text style={styles.checkInText}>Check In</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

// ─── Stores Modal ─────────────────────────────────────────────────────────────
const StoresModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelectStore: (store: typeof MOCK_STORES[0]) => void;
}> = ({visible, onClose, onSelectStore}) => {
  const visited = MOCK_STORES.filter(s => s.status === 'Visited').length;
  const pct = Math.round((visited / MOCK_STORES.length) * 100);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <View>
            <Text style={styles.modalTitle}>Assigned Stores</Text>
            <Text style={styles.modalSub}>{visited} visited · {MOCK_STORES.length - visited} pending</Text>
          </View>
          <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose}>
            <CloseIcon/>
          </TouchableOpacity>
        </View>

        <View style={styles.progressWrap}>
          <View style={styles.progressTrack}>
            <LinearGradient
              colors={[C.gold, C.goldLight]}
              start={{x: 0, y: 0}} end={{x: 1, y: 0}}
              style={[styles.progressFill, {width: `${pct}%`}]}
            />
          </View>
          <Text style={styles.progressLabel}>{pct}% complete</Text>
        </View>

        <FlatList
          data={[...MOCK_STORES].sort((a, b) => a.distance - b.distance)}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.modalList}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => (
            <View style={{height: 1, backgroundColor: C.border, marginLeft: 64}}/>
          )}
          renderItem={({item}) => {
            const isVisited = item.status === 'Visited';
            return (
              <TouchableOpacity
                style={styles.modalRow}
                activeOpacity={0.75}
                onPress={() => { onSelectStore(item); onClose(); }}>
                <LinearGradient
                  colors={isVisited ? ['#dcfce7', '#bbf7d0'] : [C.goldBg, '#fef3c7']}
                  style={styles.modalRowIcon}>
                  <BuildingIcon color={isVisited ? C.success : C.gold}/>
                </LinearGradient>
                <View style={styles.modalRowInfo}>
                  <Text style={styles.modalRowName}>{item.name}</Text>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3}}>
                    <MapPinIcon/>
                    <Text style={styles.modalRowAddr} numberOfLines={1}>{item.address}</Text>
                  </View>
                </View>
                <View style={styles.modalRowRight}>
                  <Text style={[styles.modalRowDist, {color: C.gold}]}>{item.distance}km</Text>
                  <View style={[styles.pill, {backgroundColor: isVisited ? '#dcfce7' : '#fef3c7'}]}>
                    <Text style={[styles.pillText, {color: isVisited ? C.success : '#b45309'}]}>
                      {item.status}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </SafeAreaView>
    </Modal>
  );
};

// ─── Map Screen ───────────────────────────────────────────────────────────────
export default function MapScreen() {
  const webViewRef = useRef<WebView>(null);
  const watchIdRef = useRef<number | null>(null);
  const [selectedId, setSelectedId]     = useState<string | null>(null);
  const [mapReady, setMapReady]         = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [userLocation, setUserLocation] = useState(DEFAULT_LOCATION);
  const [locating, setLocating]         = useState(true);

  // Request permission + watch position
  useEffect(() => {
    const start = async () => {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'Hunter needs your location to show nearby stores.',
            buttonPositive: 'Allow',
            buttonNegative: 'Deny',
          },
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          setLocating(false);
          return;
        }
      }

      // watchPosition gives us the first fix + continuous updates
      watchIdRef.current = Geolocation.watchPosition(
        pos => {
          const loc = {lat: pos.coords.latitude, lng: pos.coords.longitude};
          setUserLocation(loc);
          setLocating(false);
          // Push live location into the WebView map
          webViewRef.current?.postMessage(
            JSON.stringify({type: 'updateUserLocation', lat: loc.lat, lng: loc.lng}),
          );
        },
        () => setLocating(false),
        {enableHighAccuracy: true, distanceFilter: 10},
      );
    };
    start();
    return () => {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // When map becomes ready, push the latest known location in immediately
  useEffect(() => {
    if (!mapReady) return;
    webViewRef.current?.postMessage(
      JSON.stringify({type: 'updateUserLocation', lat: userLocation.lat, lng: userLocation.lng}),
    );
  }, [mapReady]);

  const selectedStore = MOCK_STORES.find(s => s.id === selectedId) ?? null;
  const visited       = MOCK_STORES.filter(s => s.status === 'Visited').length;

  const handleSelectStore = (id: string) => {
    const next = selectedId === id ? null : id;
    setSelectedId(next);
    if (next) {
      webViewRef.current?.postMessage(JSON.stringify({type: 'selectStore', id: next}));
    } else {
      webViewRef.current?.postMessage(JSON.stringify({type: 'deselectStore'}));
    }
  };

  const handleRecenter = () => {
    webViewRef.current?.postMessage(JSON.stringify({type: 'recenter'}));
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'selectStore') {
        handleSelectStore(msg.id);
      }
    } catch {}
  };

  return (
    <View style={styles.container}>

      {/* ── Header card ──────────────────────────────────────────────────── */}
      <View style={styles.headerWrap}>
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Assigned Stores</Text>
              <Text style={styles.headerSub}>{visited} visited · {MOCK_STORES.length - visited} pending</Text>
            </View>
            <TouchableOpacity onPress={() => setModalVisible(true)} activeOpacity={0.85}>
              <LinearGradient
                colors={[C.gold, C.goldLight]}
                start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                style={styles.viewAllBtn}>
                <Text style={styles.viewAllText}>View All</Text>
                <ChevronRightIcon/>
              </LinearGradient>
            </TouchableOpacity>
          </View>
          <View style={styles.headerBottom}>
            <View style={styles.pillsRow}>
              {MOCK_STORES.map(s => (
                <View
                  key={s.id}
                  style={[styles.progressDot, {backgroundColor: s.status === 'Visited' ? C.gold : C.border}]}
                />
              ))}
            </View>
            {locating && (
              <View style={styles.locatingChip}>
                <ActivityIndicator size="small" color={C.gold} style={{transform: [{scale: 0.7}]}}/>
                <Text style={styles.locatingText}>Getting location…</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* ── Leaflet WebView ───────────────────────────────────────────────── */}
      <View style={styles.mapWrap}>
        <WebView
          ref={webViewRef}
          style={StyleSheet.absoluteFill}
          source={{html: MAP_HTML}}
          onMessage={handleWebViewMessage}
          onLoad={() => setMapReady(true)}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          mixedContentMode="always"
        />

        {/* Loading overlay */}
        {!mapReady && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={C.gold}/>
            <Text style={styles.loadingText}>Loading map…</Text>
          </View>
        )}

        {/* Recenter FAB */}
        <TouchableOpacity style={styles.fab} onPress={handleRecenter}>
          <LocateIcon color={C.gold}/>
        </TouchableOpacity>

        {/* Callout card */}
        {selectedStore && (
          <View style={styles.calloutWrapper}>
            <CalloutCard
              store={selectedStore}
              onDismiss={() => handleSelectStore(selectedStore.id)}
            />
          </View>
        )}
      </View>

      {/* ── Stores Modal ─────────────────────────────────────────────────── */}
      <StoresModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSelectStore={store => { handleSelectStore(store.id); }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: C.bg},

  headerWrap: {
    paddingTop: Platform.OS === 'ios' ? 54 : 40,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: C.bg,
  },
  headerCard: {
    backgroundColor: C.white,
    borderRadius: 28,
    padding: 18,
    flexDirection: 'column',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {},
  headerTitle: {fontSize: 18, fontWeight: '800', color: C.text, letterSpacing: -0.5},
  headerSub: {fontSize: 12, color: C.textSub, marginTop: 2, fontWeight: '500'},
  pillsRow: {flexDirection: 'row', gap: 4, alignItems: 'center'},
  progressDot: {width: 16, height: 6, borderRadius: 3},
  locatingChip: {flexDirection: 'row', alignItems: 'center', gap: 4},
  locatingText: {fontSize: 11, color: C.gold, fontWeight: '600'},
  viewAllBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8,
  },
  viewAllText: {fontSize: 13, fontWeight: '700', color: '#fff'},

  mapWrap: {flex: 1, position: 'relative'},

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center', justifyContent: 'center', gap: 12, zIndex: 99,
  },
  loadingText: {fontSize: 15, color: C.textSub, fontWeight: '500'},

  fab: {
    position: 'absolute', right: 16, bottom: 24,
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: C.white,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 5, zIndex: 10,
  },

  calloutWrapper: {
    position: 'absolute', bottom: 24, left: 16, right: 74, zIndex: 20,
  },
  callout: {
    backgroundColor: C.white, borderRadius: 24, padding: 16,
    shadowColor: '#000', shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.13, shadowRadius: 22, elevation: 12,
  },
  calloutClose: {position: 'absolute', top: 14, right: 14, padding: 4, zIndex: 1},
  calloutTop: {flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 10},
  calloutIconBox: {width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  calloutName: {fontSize: 14, fontWeight: '800', color: C.text, letterSpacing: -0.3, paddingRight: 24},
  calloutAddr: {fontSize: 11, color: C.textSub, marginTop: 1},
  calloutMeta: {flexDirection: 'row', gap: 8, marginBottom: 12},
  metaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: C.bg, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
  },
  metaText: {fontSize: 11, fontWeight: '600', color: C.textMid},
  calloutActions: {flexDirection: 'row', gap: 8},
  navButton: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1.5, borderColor: C.gold, borderRadius: 14, paddingVertical: 10,
  },
  navButtonText: {fontSize: 13, fontWeight: '700', color: C.gold},
  checkInButton: {
    flex: 1.4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderRadius: 14, paddingVertical: 10,
  },
  checkInText: {fontSize: 13, fontWeight: '700', color: '#fff'},

  modalContainer: {flex: 1, backgroundColor: C.bg},
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: 20, paddingBottom: 12,
  },
  modalTitle: {fontSize: 24, fontWeight: '800', color: C.text, letterSpacing: -0.96},
  modalSub: {fontSize: 14, color: C.textSub, marginTop: 3, fontWeight: '500'},
  modalCloseBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: C.white,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  progressWrap: {paddingHorizontal: 24, paddingBottom: 16, gap: 6},
  progressTrack: {height: 7, backgroundColor: C.border, borderRadius: 10, overflow: 'hidden'},
  progressFill: {height: '100%', borderRadius: 10},
  progressLabel: {fontSize: 12, color: C.textSub, fontWeight: '600'},
  modalList: {paddingHorizontal: 16, paddingBottom: 40},
  modalRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 4, gap: 12, borderRadius: 16,
  },
  modalRowIcon: {width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  modalRowInfo: {flex: 1, minWidth: 0},
  modalRowName: {fontSize: 15, fontWeight: '700', color: C.text, letterSpacing: -0.3},
  modalRowAddr: {fontSize: 11, color: C.textSub, flex: 1},
  modalRowRight: {alignItems: 'flex-end', gap: 5},
  modalRowDist: {fontSize: 13, fontWeight: '700'},
  pill: {borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3},
  pillText: {fontSize: 11, fontWeight: '700'},
});