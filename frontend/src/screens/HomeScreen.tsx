import React from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import StatusBar from '../components/StatusBar';
import {StackScreenName} from '../../App';

const BellIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const CartIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const BuildingIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M3 21h18M9 8h1m-1 4h1m-1 4h1m4-8h1m-1 4h1m-1 4h1M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" stroke="#db8310" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const ChevronIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);

const CoinsIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Circle cx="9" cy="9" r="6" stroke="#db8310" strokeWidth="2" fill="none"/>
    <Path d="M15 12c0 3.31 2.69 6 6 6" stroke="#db8310" strokeWidth="2" strokeLinecap="round" fill="none"/>
  </Svg>
);

const CryptoIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="8" stroke="#db8310" strokeWidth="2" fill="none"/>
    <Path d="M12 6v12M9 9h6M9 15h6" stroke="#db8310" strokeWidth="2" strokeLinecap="round"/>
  </Svg>
);

const DiamondIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M6 3h12l4 6-10 13L2 9l4-6z" stroke="#db8310" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <Path d="M2 9h20" stroke="#db8310" strokeWidth="2" strokeLinecap="round" fill="none"/>
  </Svg>
);

const TOTAL_DASHES = 18;
const VISITED = 10;
const CIRCLE_RADIUS = 110;
const DASH_WIDTH = 8;
const DASH_HEIGHT = 22;
const CONTAINER_SIZE = 280;

const CircularProgress = () => {
  const center = CONTAINER_SIZE / 2;
  return (
    <View style={styles.progressWrapper}>
      {Array.from({length: TOTAL_DASHES}).map((_, i) => {
        const angleDeg = (360 / TOTAL_DASHES) * i - 90;
        const angleRad = (angleDeg * Math.PI) / 180;
        const x = center + CIRCLE_RADIUS * Math.cos(angleRad) - DASH_WIDTH / 2;
        const y = center + CIRCLE_RADIUS * Math.sin(angleRad) - DASH_HEIGHT / 2;
        const isVisited = i < VISITED;
        return (
          <View
            key={i}
            style={[
              styles.dash,
              {
                left: x,
                top: y,
                backgroundColor: isVisited ? '#db8310' : '#e9e9e9',
                transform: [{rotate: `${angleDeg + 90}deg`}],
              },
            ]}
          />
        );
      })}
      <View style={styles.progressCenter}>
        <View style={styles.progressNumbers}>
          <Text style={styles.progressNumber}>10</Text>
          <Text style={styles.progressTotal}>/19</Text>
        </View>
        <Text style={styles.progressLabel}>Stores Visited</Text>
      </View>
    </View>
  );
};

const STORES = [
  {name: 'Ambika Jewellers', distance: '1.9km'},
  {name: 'Ghanshyam Stones', distance: '2.2km'},
  {name: 'Mohan Gems', distance: '3.0km'},
  {name: 'Saraswati Jewelers', distance: '4.1km'},
  {name: 'Krishna Precious Metals', distance: '5.5km'},
];

const PRICING = [
  {name: 'Gold', subtitle: '₹14,330.98/gram', Icon: CoinsIcon},
  {name: 'Silver', subtitle: '₹280/gram', Icon: CryptoIcon},
  {name: 'Diamond', subtitle: 'Calculate now', Icon: DiamondIcon},
];

export default function HomeScreen({navigate}: {navigate: (name: StackScreenName, params?: any) => void}) {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}>
      {/* <StatusBar /> */}

      <View style={styles.topBar}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>HUNTER</Text>
        </View>
        <View style={styles.topButtons}>
          <TouchableOpacity style={styles.iconButton}>
            <BellIcon />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton}>
            <CartIcon />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Jewellery Stores</Text>
        <Text style={styles.cardSubtitle}>Visit in 5 days 16 hours</Text>
        <CircularProgress />
        <TouchableOpacity onPress={() => navigate('stores')} activeOpacity={0.85}>
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.gradientButton}>
            <Text style={styles.gradientButtonText}>Go to Stores  ↗</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Nearest Stores</Text>
        <View style={styles.list}>
          {STORES.map((store, index) => (
            <TouchableOpacity key={index} style={styles.listRow} activeOpacity={0.7}>
              <View style={styles.iconBg}>
                <BuildingIcon />
              </View>
              <View style={styles.listInfo}>
                <Text style={styles.listName}>{store.name}</Text>
                <Text style={styles.listSub}>{store.distance} away</Text>
              </View>
              <ChevronIcon />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Offer Pricing</Text>
        <View style={styles.list}>
          {PRICING.map(({name, subtitle, Icon}, index) => (
            <TouchableOpacity key={index} style={styles.listRow} activeOpacity={0.7}>
              <View style={styles.iconBg}>
                <Icon />
              </View>
              <View style={styles.listInfo}>
                <Text style={styles.listName}>{name}</Text>
                <Text style={styles.listSub}>{subtitle}</Text>
              </View>
              <ChevronIcon />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  scrollContent: {paddingBottom: 120},
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },
  logo: {
    width: 40,
    height: 40,
    backgroundColor: '#db8310',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: 'white',
    fontSize: 7,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  topButtons: {flexDirection: 'row', gap: 8},
  iconButton: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 100,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 32,
    padding: 24,
    marginHorizontal: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.96,
    lineHeight: 32,
  },
  cardSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#a3a3a3',
    marginTop: 4,
    marginBottom: 8,
  },
  progressWrapper: {
    width: CONTAINER_SIZE,
    height: CONTAINER_SIZE,
    alignSelf: 'center',
    marginVertical: 8,
    position: 'relative',
  },
  dash: {
    position: 'absolute',
    width: DASH_WIDTH,
    height: DASH_HEIGHT,
    borderRadius: 4,
  },
  progressCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressNumbers: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  progressNumber: {
    fontSize: 56,
    fontWeight: '900',
    color: '#555555',
    letterSpacing: -2.24,
    lineHeight: 60,
  },
  progressTotal: {
    fontSize: 28,
    fontWeight: '900',
    color: '#a3a3a3',
    letterSpacing: -1.12,
    lineHeight: 42,
  },
  progressLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#a3a3a3',
    marginTop: 4,
  },
  gradientButton: {
    height: 44,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  gradientButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
  list: {marginTop: 16, gap: 4},
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  iconBg: {
    backgroundColor: '#fdf4e3',
    padding: 8,
    borderRadius: 8,
  },
  listInfo: {flex: 1},
  listName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.64,
    lineHeight: 24,
  },
  listSub: {
    fontSize: 12,
    color: '#a3a3a3',
    lineHeight: 16,
  },
});
