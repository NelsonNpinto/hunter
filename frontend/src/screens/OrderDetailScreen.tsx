import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {ordersApi, Order} from '../services/api';

const ChevronLeftIcon = () => (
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

const CheckCircleIcon = ({color = '#22c55e'}: {color?: string}) => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
    <Path d="M8 12l3 3 5-5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ClockIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#f59e0b" strokeWidth="2" />
    <Path d="M12 6v6l4 2" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OrderDetailScreen({goBack, params}: NavProps) {
  const order: Order = params?.order as Order;
  const storeName: string = (params?.storeName as string) ?? order?.customer_id ?? 'Customer';

  const [status, setStatus] = useState(order?.status ?? 'pending');
  const [updating, setUpdating] = useState(false);

  const handleUpdateStatus = (newStatus: string) => {
    const label = newStatus === 'completed' ? 'Mark as Completed' : 'Move to Pending';
    const message =
      newStatus === 'completed'
        ? 'Are you sure you want to mark this order as completed?'
        : 'Move this order back to pending?';
    Alert.alert(label, message, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Confirm',
        onPress: async () => {
          setUpdating(true);
          try {
            await ordersApi.updateStatus(order.id, newStatus);
            setStatus(newStatus);
          } catch {
            Alert.alert('Error', 'Failed to update order status');
          } finally {
            setUpdating(false);
          }
        },
      },
    ]);
  };

  if (!order) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={goBack}>
            <ChevronLeftIcon />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Order not found</Text>
        </View>
      </View>
    );
  }

  const isCompleted = status === 'completed';
  const totalQty = order.items.reduce((s, i) => s + i.qty, 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Status card */}
        <View style={styles.statusCard}>
          <View style={styles.cardTop}>
            <View style={styles.iconWrap}>
              <PackageIcon />
            </View>
            <View style={{flex: 1}}>
              <Text style={styles.storeName}>{storeName}</Text>
              <Text style={styles.orderMeta}>
                {order.items.length} product{order.items.length !== 1 ? 's' : ''} · {totalQty} unit{totalQty !== 1 ? 's' : ''}
              </Text>
              <Text style={styles.orderDate}>{formatDateTime(order.created_at)}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, isCompleted ? styles.badgeCompleted : styles.badgePending]}>
            {isCompleted ? <CheckCircleIcon /> : <ClockIcon />}
            <Text style={[styles.statusText, isCompleted ? styles.textCompleted : styles.textPending]}>
              {isCompleted ? 'Completed' : 'Pending'}
            </Text>
          </View>
        </View>

        {/* Notes */}
        {!!order.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Notes</Text>
            <View style={styles.notesCard}>
              <Text style={styles.notesText}>{order.notes}</Text>
            </View>
          </View>
        )}

        {/* Items */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Order Items</Text>
          {order.items.map((item, idx) => (
            <View key={item.id} style={[styles.itemCard, idx === order.items.length - 1 && styles.itemCardLast]}>
              <View style={styles.itemIndex}>
                <Text style={styles.itemIndexText}>{idx + 1}</Text>
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.product_name}</Text>
                <View style={styles.tagRow}>
                  <View style={styles.tag}><Text style={styles.tagText}>{item.metal}</Text></View>
                  <View style={styles.tag}><Text style={styles.tagText}>{item.quality}</Text></View>
                  <View style={styles.tag}><Text style={styles.tagText}>{item.weight}</Text></View>
                </View>
              </View>
              <View style={styles.qtyWrap}>
                <Text style={styles.qtyLabel}>Qty</Text>
                <Text style={styles.qtyValue}>{item.qty}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Action */}
        <View style={styles.actionSection}>
          {updating ? (
            <ActivityIndicator color="#ef9121" size="large" />
          ) : isCompleted ? (
            <TouchableOpacity style={styles.pendingBtn} onPress={() => handleUpdateStatus('pending')}>
              <Text style={styles.pendingBtnText}>Move to Pending</Text>
            </TouchableOpacity>
          ) : (
            <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.completeBtn}>
              <TouchableOpacity style={styles.completeBtnInner} onPress={() => handleUpdateStatus('completed')}>
                <CheckCircleIcon color="white" />
                <Text style={styles.completeBtnText}>Mark as Completed</Text>
              </TouchableOpacity>
            </LinearGradient>
          )}
        </View>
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
  headerTitle: {fontSize: rf(28), fontWeight: '700', color: '#525252', letterSpacing: -1},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 40},
  statusCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 24 : 20,
    padding: isTablet ? 20 : 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  cardTop: {flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12},
  iconWrap: {
    width: isTablet ? 52 : 40,
    height: isTablet ? 52 : 40,
    borderRadius: 10,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeName: {fontSize: rf(16), fontWeight: '700', color: '#525252', marginBottom: 2},
  orderMeta: {fontSize: rf(12), color: '#a3a3a3', marginBottom: 2},
  orderDate: {fontSize: rf(12), color: '#a3a3a3'},
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
  },
  badgeCompleted: {backgroundColor: '#f0fdf4'},
  badgePending: {backgroundColor: '#fffbeb'},
  statusText: {fontSize: rf(13), fontWeight: '700'},
  textCompleted: {color: '#22c55e'},
  textPending: {color: '#f59e0b'},
  section: {marginBottom: 20},
  sectionLabel: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#a3a3a3',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  notesCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 20 : 16,
    padding: isTablet ? 18 : 14,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  notesText: {fontSize: rf(14), color: '#525252', lineHeight: 22},
  itemCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 20 : 16,
    padding: isTablet ? 18 : 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  itemCardLast: {marginBottom: 0},
  itemIndex: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIndexText: {fontSize: rf(13), fontWeight: '700', color: '#ef9121'},
  itemInfo: {flex: 1},
  itemName: {fontSize: rf(14), fontWeight: '700', color: '#525252', marginBottom: 6},
  tagRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 4},
  tag: {backgroundColor: '#f2f2f2', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3},
  tagText: {fontSize: rf(11), color: '#525252', fontWeight: '500'},
  qtyWrap: {alignItems: 'center'},
  qtyLabel: {fontSize: rf(10), color: '#a3a3a3', fontWeight: '600', marginBottom: 2},
  qtyValue: {fontSize: rf(18), fontWeight: '800', color: '#525252'},
  actionSection: {marginTop: 4},
  completeBtn: {borderRadius: 100},
  completeBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: isTablet ? 16 : 14,
  },
  completeBtnText: {fontSize: rf(15), fontWeight: '700', color: 'white'},
  pendingBtn: {
    paddingVertical: isTablet ? 16 : 14,
    borderRadius: 100,
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
  },
  pendingBtnText: {fontSize: rf(15), fontWeight: '700', color: '#525252'},
  emptyWrap: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  emptyText: {fontSize: rf(16), color: '#a3a3a3'},
});
