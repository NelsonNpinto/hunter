import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path, Circle} from 'react-native-svg';
import {NavProps} from '../../App';
import {ordersApi, Order} from '../services/api';

const BackIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const PackageIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CheckCircleIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#22c55e" strokeWidth="2" />
    <Path d="M8 12l3 3 5-5" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ClockIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#f59e0b" strokeWidth="2" />
    <Path d="M12 6v6l4 2" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

const ChevronRightIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {hour: '2-digit', minute: '2-digit'});
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'});
}

export default function CustomerOrdersScreen({navigate, goBack, params}: NavProps) {
  const customerId: string = params?.customerId as string;
  const storeName: string = (params?.storeName as string) ?? 'Store';

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await ordersApi.listForCustomer(customerId);
      setOrders(res.data);
    } catch {
      // silent fail - empty list shown
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <BackIcon />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle} numberOfLines={1}>{storeName}</Text>
          <Text style={styles.headerSub}>Order History</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#ef9121" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ef9121" colors={['#ef9121']} />
          }>
          {orders.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No Orders Yet</Text>
              <Text style={styles.emptySubtitle}>No orders have been placed for this store.</Text>
            </View>
          ) : (
            orders.map(order => {
              const isCompleted = order.status === 'completed';
              const totalQty = order.items.reduce((s, i) => s + i.qty, 0);
              return (
                <TouchableOpacity
                  key={order.id}
                  style={styles.orderCard}
                  activeOpacity={0.8}
                  onPress={() => navigate('orderDetail', {order, storeName})}>
                  <View style={styles.cardLeft}>
                    <View style={styles.iconWrap}>
                      <PackageIcon />
                    </View>
                    <View style={styles.cardInfo}>
                      <Text style={styles.dateText}>{formatDate(order.created_at)}</Text>
                      <Text style={styles.metaText}>
                        {order.items.length} product{order.items.length !== 1 ? 's' : ''} · {totalQty} unit{totalQty !== 1 ? 's' : ''}
                      </Text>
                      <Text style={styles.timeText}>{formatTime(order.created_at)}</Text>
                    </View>
                  </View>
                  <View style={styles.cardRight}>
                    <View style={[styles.statusBadge, isCompleted ? styles.badgeCompleted : styles.badgePending]}>
                      {isCompleted ? <CheckCircleIcon /> : <ClockIcon />}
                      <Text style={[styles.statusText, isCompleted ? styles.textCompleted : styles.textPending]}>
                        {isCompleted ? 'Completed' : 'Pending'}
                      </Text>
                    </View>
                    <ChevronRightIcon />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
          <View style={{height: 40}} />
        </ScrollView>
      )}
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
  backBtn: {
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
  headerTitle: {fontSize: rf(24), fontWeight: '700', color: '#525252', letterSpacing: -0.96},
  headerSub: {fontSize: rf(13), color: '#a3a3a3', marginTop: 2},
  loadingWrap: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING},
  emptyWrap: {paddingTop: 80, alignItems: 'center'},
  emptyTitle: {fontSize: rf(18), fontWeight: '700', color: '#525252', marginBottom: 8},
  emptySubtitle: {fontSize: rf(13), color: '#a3a3a3', textAlign: 'center'},
  orderCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 24 : 20,
    padding: isTablet ? 18 : 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardLeft: {flexDirection: 'row', alignItems: 'flex-start', gap: isTablet ? 16 : 12, flex: 1},
  iconWrap: {
    width: isTablet ? 52 : 40,
    height: isTablet ? 52 : 40,
    borderRadius: 10,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {flex: 1},
  dateText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  metaText: {fontSize: rf(11), color: '#a3a3a3', marginTop: 2, lineHeight: 16},
  timeText: {fontSize: rf(11), color: '#a3a3a3', marginTop: 4},
  cardRight: {alignItems: 'flex-end', gap: 4},
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: isTablet ? 10 : 8,
    paddingVertical: 4,
    borderRadius: 100,
  },
  badgeCompleted: {backgroundColor: '#f0fdf4'},
  badgePending: {backgroundColor: '#fffbeb'},
  statusText: {fontSize: rf(11), fontWeight: '700'},
  textCompleted: {color: '#22c55e'},
  textPending: {color: '#f59e0b'},
});
