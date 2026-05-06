import React, {useEffect} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path, G, Rect} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {fetchCustomers, selectCustomers, selectCustomersLoading} from '../store/slices/customersSlice';
import {useAuth} from '../context/AuthContext';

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

export default function StoresScreen({navigate, goBack}: NavProps) {
  const dispatch = useAppDispatch();
  const {user} = useAuth();
  const customers = useAppSelector(selectCustomers);
  const loading = useAppSelector(selectCustomersLoading);
  const hunterId = user?.linked_entity_id ?? '';

  useEffect(() => {
    if (customers.length === 0 && hunterId) {
      dispatch(fetchCustomers(hunterId));
    }
  }, [dispatch, customers.length, hunterId]);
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
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#db8310" />
            <Text style={styles.loadingText}>Loading stores...</Text>
          </View>
        ) : customers.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No stores assigned</Text>
          </View>
        ) : (
          customers.map(customer => (
            <View key={customer.customer_id} style={styles.storeCard}>
              <View style={styles.storeCardTop}>
                <View style={styles.storeIconWrap}>
                  <BuildingIcon />
                </View>
                <View style={styles.storeInfo}>
                  <Text style={styles.storeName}>{customer.customer_name || 'Unnamed Store'}</Text>
                  <View style={styles.distanceRow}>
                    <MapPinIcon />
                    <Text style={styles.storeAddress}>
                      {customer.address || 'No address'}
                      {customer.city ? `, ${customer.city}` : ''}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.storeCardActions}>
                <TouchableOpacity
                  onPress={() => navigate('storeDetail', {
                    store: {
                      id: customer.customer_id,
                      customer_code: customer.customer_code,
                      name: customer.customer_name || 'Unnamed Store',
                      address: customer.address || 'No address',
                      distance: '',
                      latitude: customer.lat,
                      longitude: customer.lng,
                    }
                  })}>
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
                  onPress={() => navigate('storeDetail', {
                    store: {
                      id: customer.customer_id,
                      customer_code: customer.customer_code,
                      name: customer.customer_name || 'Unnamed Store',
                      address: customer.address || 'No address',
                      distance: '',
                      latitude: customer.lat,
                      longitude: customer.lng,
                    }
                  })}>
                  <Text style={styles.orderButtonText}>View Store</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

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
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: isTablet ? 20 : 16,
    paddingBottom: 16,
    gap: 12,
  },
  backButton: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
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
    fontSize: rf(32),
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -1.28,
  },
  scrollContent: {paddingHorizontal: HORIZONTAL_PADDING, paddingTop: 8},
  storeCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 28 : 24,
    padding: isTablet ? 20 : 16,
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
    gap: isTablet ? 16 : 12,
    marginBottom: 16,
  },
  storeIconWrap: {
    backgroundColor: '#fdf4e3',
    padding: isTablet ? 13 : 10,
    borderRadius: 12,
  },
  storeInfo: {flex: 1, gap: 4},
  storeName: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.64,
  },
  distanceRow: {flexDirection: 'row', alignItems: 'center', gap: 4},
  storeAddress: {fontSize: rf(12), color: '#a3a3a3', flex: 1},
  storeDistance: {fontSize: rf(12), color: '#db8310', fontWeight: '600'},
  storeCardActions: {flexDirection: 'row', gap: 12},
  directionsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: isTablet ? 14 : 12,
    borderRadius: 100,
  },
  directionsButtonText: {fontSize: rf(14), fontWeight: '600', color: 'white'},
  orderButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: isTablet ? 14 : 12,
    borderRadius: 100,
    backgroundColor: '#f2f2f2',
  },
  orderButtonText: {fontSize: rf(14), fontWeight: '600', color: '#525252'},
  bottomPad: {height: 40},
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: rf(14),
    color: '#a3a3a3',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: rf(16),
    color: '#a3a3a3',
  },
});
