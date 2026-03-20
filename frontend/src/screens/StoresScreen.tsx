import React from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import Svg, {Path, G, Rect} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

const BackIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const BuildingIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M3 21h18M9 8h1m-1 4h1m-1 4h1m4-8h1m-1 4h1m-1 4h1M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" stroke="#db8310" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const NavigationIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M3 11l19-9-9 19-2-8-8-2z" stroke="#db8310" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ArrowIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M7 17L17 7M17 7H7M17 7v10" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const MapPinIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 10m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0" stroke="#a3a3a3" strokeWidth="2" />
  </Svg>
);

const stores = [
  {id: '1', name: 'Ambika Jewellers', address: '12 MG Road, Near Bus Stand', distance: '1.9km', visited: true},
  {id: '2', name: 'Ghanshyam Stones', address: '45 Jewellery Market, 2nd Floor', distance: '2.2km', visited: false},
  {id: '3', name: 'Mohan Gems & Jewels', address: '7 Gold Lane, Opp. Temple', distance: '3.0km', visited: false},
  {id: '4', name: 'Saraswati Jewelers', address: '23 Silver Street, Main Market', distance: '4.1km', visited: false},
  {id: '5', name: 'Krishna Precious Metals', address: '89 Diamond Plaza, Ground Floor', distance: '5.6km', visited: true},
  {id: '6', name: 'Raj Gold & Diamonds', address: '56 Commerce Road, Shop 4', distance: '6.2km', visited: false},
  {id: '7', name: 'Shree Ornaments', address: '14 Pearl Arcade, Near Park', distance: '7.4km', visited: false},
];

export default function StoresScreen({navigate, goBack}: NavProps) {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backButton}>
          <BackIcon />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Stores</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {stores.map(store => (
          <View key={store.id} style={styles.storeCard}>
            <View style={styles.storeCardTop}>
              <View style={styles.storeIconWrap}>
                <BuildingIcon />
              </View>
              <View style={styles.storeInfo}>
                <Text style={styles.storeName}>{store.name}</Text>
                <View style={styles.distanceRow}>
                  <MapPinIcon />
                  <Text style={styles.storeAddress}>{store.address}</Text>
                </View>
                <Text style={styles.storeDistance}>{store.distance} away</Text>
              </View>
            </View>

            <View style={styles.storeCardActions}>
              <TouchableOpacity onPress={() => {}}>
                <LinearGradient
                  colors={['#db8310', '#f8d57c']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={styles.directionsButton}>
                  <NavigationIcon />
                  <Text style={styles.directionsButtonText}>Get Directions</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.orderButton}
                onPress={() => navigate('categorySelect', {storeName: store.name, storeId: store.id})}>
                <Text style={styles.orderButtonText}>Take Order</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        <View style={styles.bottomPad} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    backgroundColor: 'white',
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  headerText: {flex: 1},
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -1.28,
  },
  scrollContent: {paddingHorizontal: 24, paddingTop: 8},
  storeCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  storeCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  storeIconWrap: {
    backgroundColor: '#fdf4e3',
    padding: 10,
    borderRadius: 12,
  },
  storeInfo: {flex: 1, gap: 4},
  storeName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.64,
  },
  distanceRow: {flexDirection: 'row', alignItems: 'center', gap: 4},
  storeAddress: {fontSize: 12, color: '#a3a3a3', flex: 1},
  storeDistance: {fontSize: 12, color: '#db8310', fontWeight: '600'},
  storeCardActions: {flexDirection: 'row', gap: 12},
  directionsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 100,
  },
  directionsButtonText: {fontSize: 14, fontWeight: '600', color: 'white'},
  orderButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 100,
    backgroundColor: '#f2f2f2',
  },
  orderButtonText: {fontSize: 14, fontWeight: '600', color: '#525252'},
  bottomPad: {height: 40},
});
