import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

const STORES = [
  {id: '1', name: 'Ambika Jewellers', distance: '1.6 Km', address: 'Kajuapada, Kurla West, Mumbai'},
  {id: '2', name: 'Tattava Gemstone', distance: '2.1 Km', address: 'Tilak Road, Mumbai'},
  {id: '3', name: 'Ghanshyam Stones', distance: '2.2 Km', address: 'Ratlial Mehta Marg, Mumbai'},
  {id: '4', name: 'Mohan Gems', distance: '3.0 Km', address: 'Khokhan Lane, Mumbai'},
  {id: '5', name: 'Madhav & Sons Jewellers', distance: '3.5 Km', address: 'Chembur East, Mumbai'},
];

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

const BuildingIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M9 21V12h6v9" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ProgressRing = ({visited, total}: {visited: number; total: number}) => {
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
      <View style={{position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center'}}>
        <Text style={{fontSize: 13, fontWeight: '800', color: '#525252'}}>{visited}/{total}</Text>
      </View>
    </View>
  );
};

interface Props {
  navigate: NavProps['navigate'];
}

export default function HomeScreen({navigate}: Props) {
  return (
    <View style={styles.container}>
      {/* Simulated map */}
      <View style={styles.mapArea}>
        {/* Road grid */}
        <View style={[styles.road, {top: '28%', left: 0, right: 0, height: 10}]} />
        <View style={[styles.road, {top: '52%', left: 0, right: 0, height: 8}]} />
        <View style={[styles.road, {top: '70%', left: '18%', right: 0, height: 6}]} />
        <View style={[styles.road, {top: 0, bottom: 0, left: '28%', width: 10}]} />
        <View style={[styles.road, {top: 0, bottom: 0, left: '62%', width: 8}]} />
        <View style={[styles.road, {top: '12%', left: '28%', right: 0, height: 6}]} />
        {/* Blocks */}
        <View style={[styles.block, {top: '3%', left: '3%', width: '22%', height: '20%'}]} />
        <View style={[styles.block, {top: '3%', left: '33%', width: '25%', height: '7%'}]} />
        <View style={[styles.block, {top: '3%', left: '67%', width: '30%', height: '22%'}]} />
        <View style={[styles.block, {top: '35%', left: '3%', width: '21%', height: '13%'}]} />
        <View style={[styles.block, {top: '35%', left: '33%', width: '25%', height: '13%'}]} />
        <View style={[styles.block, {top: '35%', left: '67%', width: '30%', height: '13%'}]} />
        <View style={[styles.block, {top: '58%', left: '3%', width: '12%', height: '10%'}]} />
        <View style={[styles.block, {top: '58%', left: '33%', width: '25%', height: '10%'}]} />

        {/* HUNTER logo */}
        <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={styles.logoBox}>
          <Text style={styles.logoText}>HUNTER</Text>
        </LinearGradient>

        {/* Map buttons */}
        <View style={styles.mapBtns}>
          <TouchableOpacity style={styles.mapBtn}><BellIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.mapBtn}><CartIcon /></TouchableOpacity>
        </View>

        {/* Store pins */}
        <View style={[styles.storePin, {top: '18%', left: '32%'}]}>
          <Text style={styles.pinText}>Ambika Jewellers{'\n'}1.6 Km</Text>
        </View>
        <View style={[styles.storePin, {top: '38%', left: '5%'}]}>
          <Text style={styles.pinText}>Mohan Gems{'\n'}3.0 Km</Text>
        </View>
        <View style={[styles.storePin, {top: '32%', right: '3%'}]}>
          <Text style={styles.pinText}>Ghanshyam Sto...{'\n'}2.2 Km</Text>
        </View>

        {/* User dot */}
        <View style={styles.userDotOuter}>
          <View style={styles.userDotInner} />
        </View>
      </View>

      {/* Bottom sheet */}
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScroll}>
          {/* Progress card */}
          <View style={styles.progressCard}>
            <ProgressRing visited={5} total={11} />
            <View style={styles.progressText}>
              <Text style={styles.progressTitle}>Jewellery Stores Visited</Text>
              <Text style={styles.progressSub}>5 days 16 hours remaining</Text>
            </View>
          </View>

          {/* Nearest Stores */}
          <Text style={styles.sectionHeader}>Nearest Stores</Text>
          {STORES.map(store => (
            <TouchableOpacity
              key={store.id}
              style={styles.storeRow}
              activeOpacity={0.7}
              onPress={() => navigate('storeDetail', {store})}>
              <View style={styles.storeIcon}>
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  mapArea: {flex: 1, backgroundColor: '#e8e8e8', position: 'relative'},
  road: {position: 'absolute', backgroundColor: '#ccc'},
  block: {position: 'absolute', backgroundColor: '#d4d4d4', borderRadius: 4},
  logoBox: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoText: {color: 'white', fontWeight: '900', fontSize: 11, letterSpacing: 1.5},
  mapBtns: {position: 'absolute', top: 12, right: 16, flexDirection: 'row', gap: 8},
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
  storePin: {
    position: 'absolute',
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: '#ef9121',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  pinText: {fontSize: 10, color: '#ef9121', fontWeight: '700', textAlign: 'center', lineHeight: 14},
  userDotOuter: {
    position: 'absolute',
    top: '43%',
    left: '46%',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(239,145,33,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDotInner: {width: 13, height: 13, borderRadius: 7, backgroundColor: '#ef9121', borderWidth: 2, borderColor: 'white'},
  sheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '52%',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -3},
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 8,
    paddingTop: 12,
  },
  handle: {width: 36, height: 4, borderRadius: 2, backgroundColor: '#e9e9e9', alignSelf: 'center', marginBottom: 16},
  sheetScroll: {paddingHorizontal: 20, paddingBottom: 16},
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
  progressTitle: {fontSize: 16, fontWeight: '700', color: '#525252', marginBottom: 4},
  progressSub: {fontSize: 12, color: '#a3a3a3', fontWeight: '500'},
  sectionHeader: {fontSize: 20, fontWeight: '700', color: '#525252', marginBottom: 8},
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  storeIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeDetails: {flex: 1},
  storeName: {fontSize: 14, fontWeight: '700', color: '#525252'},
  storeAddr: {fontSize: 12, color: '#a3a3a3', marginTop: 2},
  storeDist: {fontSize: 12, fontWeight: '600', color: '#a3a3a3', marginRight: 4},
});
