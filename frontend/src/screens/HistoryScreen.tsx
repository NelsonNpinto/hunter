import React, {useState, useEffect, useMemo} from 'react';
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
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {fetchMyOrders, selectOrders, selectOrdersLoading} from '../store/slices/ordersSlice';
import {selectCustomers} from '../store/slices/customersSlice';
import {Order} from '../services/api';

const SearchIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" stroke="#525252" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);
const BellIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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

const FILTERS = ['All', 'Pending', 'Completed'];

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'});
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {hour: '2-digit', minute: '2-digit'});
}

interface Props {
  navigate: NavProps['navigate'];
}

export default function HistoryScreen({navigate}: Props) {
  const dispatch = useAppDispatch();
  const orders = useAppSelector(selectOrders);
  const loading = useAppSelector(selectOrdersLoading);
  const customers = useAppSelector(selectCustomers);
  const [activeFilter, setActiveFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    dispatch(fetchMyOrders());
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchMyOrders());
    setRefreshing(false);
  };

  const customerMap = useMemo(() => {
    const map: Record<string, string> = {};
    customers.forEach(c => {
      map[c.customer_id] = c.customer_name ?? c.customer_code;
    });
    return map;
  }, [customers]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (activeFilter === 'All') return true;
      if (activeFilter === 'Pending') return o.status === 'pending';
      if (activeFilter === 'Completed') return o.status === 'completed';
      return true;
    });
  }, [orders, activeFilter]);

  const grouped = useMemo(() => {
    const map: Record<string, Order[]> = {};
    filteredOrders.forEach(o => {
      const label = formatDate(o.created_at);
      if (!map[label]) map[label] = [];
      map[label].push(o);
    });
    return Object.entries(map);
  }, [filteredOrders]);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.pageTitle}>Order History</Text>
        <View style={styles.topRight}>
          <TouchableOpacity style={styles.iconBtn}><SearchIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}><BellIcon /></TouchableOpacity>
        </View>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterPill, activeFilter === f && styles.filterPillActive]}
            onPress={() => setActiveFilter(f)}>
            <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && orders.length === 0 ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#ef9121" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ef9121" />}>
          {grouped.map(([section, sectionOrders]) => (
            <View key={section} style={styles.section}>
              <Text style={styles.sectionTitle}>{section}</Text>
              {sectionOrders.map(order => {
                const storeName = customerMap[order.customer_id] ?? order.customer_id;
                const isCompleted = order.status === 'completed';
                const totalQty = order.items.reduce((s, i) => s + i.qty, 0);
                return (
                  <TouchableOpacity
                    key={order.id}
                    style={styles.visitCard}
                    activeOpacity={0.8}
                    onPress={() => navigate('orderDetail', {order, storeName: customerMap[order.customer_id] ?? order.customer_id})}>
                    <View style={styles.cardLeft}>
                      <View style={styles.storeIcon}>
                        <PackageIcon />
                      </View>
                      <View style={styles.cardInfo}>
                        <Text style={styles.storeName}>{storeName}</Text>
                        <Text style={styles.storeAddr}>
                          {order.items.length} product{order.items.length !== 1 ? 's' : ''} · {totalQty} unit{totalQty !== 1 ? 's' : ''}
                        </Text>
                        <Text style={styles.visitTime}>{formatTime(order.created_at)}</Text>
                      </View>
                    </View>
                    <View style={styles.cardRight}>
                      <View style={[styles.statusBadge, isCompleted ? styles.statusCompleted : styles.statusPending]}>
                        {isCompleted ? <CheckCircleIcon /> : <ClockIcon />}
                        <Text style={[styles.statusText, isCompleted ? styles.statusTextCompleted : styles.statusTextPending]}>
                          {isCompleted ? 'Completed' : 'Pending'}
                        </Text>
                      </View>
                      <ChevronRightIcon />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
          {grouped.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No orders found</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: HORIZONTAL_PADDING, paddingTop: isTablet ? 24 : 20, paddingBottom: 8,
  },
  pageTitle: {fontSize: rf(28), fontWeight: '700', color: '#525252', letterSpacing: -0.5},
  topRight: {flexDirection: 'row', gap: 8},
  iconBtn: {
    width: ICON_BTN_SIZE, height: ICON_BTN_SIZE, borderRadius: 100, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  filterRow: {flexDirection: 'row', gap: 8, paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 12},
  filterPill: {
    paddingHorizontal: isTablet ? 20 : 16, paddingVertical: isTablet ? 10 : 8, borderRadius: 100,
    backgroundColor: 'white', borderWidth: 1.5, borderColor: '#e8e8e8',
  },
  filterPillActive: {backgroundColor: '#fdf4e3', borderColor: '#ef9121'},
  filterText: {fontSize: rf(13), fontWeight: '600', color: '#a3a3a3'},
  filterTextActive: {color: '#ef9121'},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 24},
  section: {marginBottom: 20},
  sectionTitle: {fontSize: rf(14), fontWeight: '700', color: '#a3a3a3', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5},
  visitCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 24 : 20, padding: isTablet ? 18 : 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  cardLeft: {flexDirection: 'row', alignItems: 'flex-start', gap: isTablet ? 16 : 12, flex: 1},
  storeIcon: {
    width: isTablet ? 52 : 40, height: isTablet ? 52 : 40, borderRadius: 10, backgroundColor: '#fdf4e3',
    alignItems: 'center', justifyContent: 'center',
  },
  cardInfo: {flex: 1},
  storeName: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  storeAddr: {fontSize: rf(11), color: '#a3a3a3', marginTop: 2, lineHeight: 16},
  visitTime: {fontSize: rf(11), color: '#a3a3a3', marginTop: 4},
  cardRight: {alignItems: 'flex-end', gap: 4},
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: isTablet ? 10 : 8, paddingVertical: 4, borderRadius: 100,
  },
  statusCompleted: {backgroundColor: '#f0fdf4'},
  statusPending: {backgroundColor: '#fffbeb'},
  statusText: {fontSize: rf(11), fontWeight: '700'},
  statusTextCompleted: {color: '#22c55e'},
  statusTextPending: {color: '#f59e0b'},
  loadingWrap: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  emptyState: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60},
  emptyText: {fontSize: rf(16), color: '#a3a3a3'},
});
