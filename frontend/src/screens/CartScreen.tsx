import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, SCREEN_W, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {selectCartItems, removeFromCart, clearCart} from '../store/slices/cartSlice';
import {submitOrder, selectOrderSubmitting} from '../store/slices/ordersSlice';

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const TrashIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const EditIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

function ConfirmModal({
  visible, title, message, confirmLabel, confirmColor, onConfirm, onCancel,
}: {
  visible: boolean; title: string; message: string;
  confirmLabel: string; confirmColor: string;
  onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.box}>
          <Text style={modalStyles.title}>{title}</Text>
          <Text style={modalStyles.message}>{message}</Text>
          <View style={modalStyles.row}>
            <TouchableOpacity style={modalStyles.cancelBtn} onPress={onCancel}>
              <Text style={modalStyles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[modalStyles.confirmBtn, {backgroundColor: confirmColor}]} onPress={onConfirm}>
              <Text style={modalStyles.confirmText}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center'},
  box: {backgroundColor: 'white', borderRadius: 24, padding: 24, margin: 24, width: isTablet ? 420 : 320},
  title: {fontSize: rf(18), fontWeight: '700', color: '#525252', marginBottom: 8},
  message: {fontSize: rf(14), color: '#a3a3a3', lineHeight: 20, marginBottom: 20},
  row: {flexDirection: 'row', gap: 12},
  cancelBtn: {flex: 1, paddingVertical: isTablet ? 14 : 12, borderRadius: 100, backgroundColor: '#f2f2f2', alignItems: 'center'},
  cancelText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  confirmBtn: {flex: 1, paddingVertical: isTablet ? 14 : 12, borderRadius: 100, alignItems: 'center'},
  confirmText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
});

interface Props extends NavProps {}

export default function CartScreen({navigate, goBack, params}: Props) {
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector(selectCartItems);

  const submitting = useAppSelector(selectOrderSubmitting);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [discardVisible, setDiscardVisible] = useState(false);
  const [submitVisible, setSubmitVisible] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    dispatch(removeFromCart(id));
    setDeleteTarget(null);
  };

  const handleDiscard = () => {
    dispatch(clearCart());
    setDiscardVisible(false);
    goBack();
  };

  const totalVariants = cartItems.reduce((s, i) => s + i.variants.length, 0);

  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Order List</Text>
        <View style={styles.topRight} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {cartItems.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>Your cart is empty.</Text>
            <Text style={styles.emptySubText}>Add products from the catalogue to get started.</Text>
          </View>
        ) : (
          cartItems.map(item => (
            <View key={item.id} style={styles.orderCard}>
              {/* Card header */}
              <View style={styles.cardHeader}>
                <View style={[styles.productThumb, {backgroundColor: item.productColor}]} />
                <Text style={styles.productName}>{item.productName}</Text>
              </View>

              {/* Variant table */}
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.thCell, {flex: 2.5}]}>Variant</Text>
                  <Text style={[styles.thCell, {flex: 1}]}>Wt.</Text>
                  <Text style={[styles.thCell, {flex: 0.8, textAlign: 'center'}]}>Qty</Text>
                </View>
                {item.variants.map((v, i) => (
                  <View key={v.id} style={[styles.tableRow, i === item.variants.length - 1 && {borderBottomWidth: 0}]}>
                    <Text style={[styles.tdCell, {flex: 2.5}]}>{v.metal} {v.quality}</Text>
                    <Text style={[styles.tdCell, {flex: 1}]}>{v.weight}</Text>
                    <Text style={[styles.tdCell, {flex: 0.8, textAlign: 'center', fontWeight: '700', color: '#525252'}]}>{v.qty}</Text>
                  </View>
                ))}
              </View>

              {/* Card actions */}
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => setDeleteTarget(item.id)}>
                  <TrashIcon />
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.editBtn} onPress={() => navigate('editOrder', {cartItem: item})}>
                  <EditIcon />
                  <Text style={styles.editBtnText}>Edit Items</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* Submit error */}
        {submitError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{submitError}</Text>
          </View>
        ) : null}

        {/* Grand total */}
        {cartItems.length > 0 && (
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total Variants</Text>
            <Text style={styles.totalValue}>{totalVariants}</Text>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Bottom actions */}
      {cartItems.length > 0 && (
        <View style={styles.actionBar}>
          <TouchableOpacity style={styles.discardBtn} onPress={() => setDiscardVisible(true)}>
            <Text style={styles.discardText}>Discard Order</Text>
          </TouchableOpacity>
          <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.submitBtn}>
            <TouchableOpacity style={styles.submitBtnInner} onPress={() => setSubmitVisible(true)} disabled={submitting}>
              <Text style={styles.submitText}>{submitting ? 'Submitting…' : 'Submit Order'}</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      )}

      <ConfirmModal
        visible={deleteTarget !== null}
        title="Delete Order?"
        message="This item will be removed from your order list."
        confirmLabel="Delete"
        confirmColor="#ef4444"
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
      />
      <ConfirmModal
        visible={discardVisible}
        title="Discard Order?"
        message="All items in your order list will be discarded."
        confirmLabel="Discard"
        confirmColor="#ef4444"
        onConfirm={handleDiscard}
        onCancel={() => setDiscardVisible(false)}
      />
      <ConfirmModal
        visible={submitVisible}
        title="Submit Order?"
        message="Your order will be submitted to the store."
        confirmLabel="Submit"
        confirmColor="#ef9121"
        onConfirm={async () => {
          setSubmitError(null);
          const customerId = (params?.store as any)?.id ?? params?.customerId ?? (params?.customer as any)?.customer_id ?? '';
          if (!customerId) {
            setSubmitError('No store selected. Please go back and select a store.');
            setSubmitVisible(false);
            return;
          }
          const orderItems = cartItems.flatMap(item =>
            item.variants.map(v => ({
              product_id: item.productId,
              product_name: item.productName,
              metal: v.metal,
              quality: v.quality,
              weight: v.weight,
              qty: v.qty,
            }))
          );
          try {
            await dispatch(submitOrder({customer_id: customerId, items: orderItems})).unwrap();
            dispatch(clearCart());
            setSubmitVisible(false);
            goBack();
          } catch (e: any) {
            setSubmitError(e?.message ?? 'Failed to submit order');
            setSubmitVisible(false);
          }
        }}
        onCancel={() => setSubmitVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: HORIZONTAL_PADDING, paddingTop: isTablet ? 24 : 20, paddingBottom: 8,
  },
  backBtn: {
    width: ICON_BTN_SIZE, height: ICON_BTN_SIZE, borderRadius: 100, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  topTitle: {fontSize: rf(18), fontWeight: '700', color: '#525252'},
  topRight: {width: ICON_BTN_SIZE},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 100, paddingTop: 8, gap: 16},
  emptyWrap: {alignItems: 'center', paddingTop: 60},
  emptyText: {fontSize: rf(18), fontWeight: '700', color: '#525252', marginBottom: 8},
  emptySubText: {fontSize: rf(14), color: '#a3a3a3', textAlign: 'center'},
  orderCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 28 : 24, padding: isTablet ? 20 : 16,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  cardHeader: {flexDirection: 'row', alignItems: 'center', gap: isTablet ? 16 : 12, marginBottom: isTablet ? 20 : 16},
  productThumb: {width: isTablet ? 56 : 44, height: isTablet ? 56 : 44, borderRadius: 12},
  productName: {fontSize: rf(16), fontWeight: '700', color: '#525252', flex: 1},
  table: {borderRadius: 12, borderWidth: 1, borderColor: '#f0f0f0', overflow: 'hidden', marginBottom: 12},
  tableHeader: {
    flexDirection: 'row', backgroundColor: '#fafafa',
    paddingHorizontal: isTablet ? 16 : 12, paddingVertical: isTablet ? 10 : 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  thCell: {fontSize: rf(11), fontWeight: '600', color: '#a3a3a3'},
  tableRow: {
    flexDirection: 'row', paddingHorizontal: isTablet ? 16 : 12, paddingVertical: isTablet ? 12 : 10,
    borderBottomWidth: 1, borderBottomColor: '#f5f5f5',
  },
  tdCell: {fontSize: rf(12), color: '#525252'},
  cardActions: {flexDirection: 'row', gap: isTablet ? 12 : 8},
  deleteBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: isTablet ? 13 : 10, borderRadius: 100, backgroundColor: '#fff0f0',
  },
  deleteBtnText: {fontSize: rf(13), fontWeight: '700', color: '#ef4444'},
  editBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: isTablet ? 13 : 10, borderRadius: 100, backgroundColor: '#f2f2f2',
  },
  editBtnText: {fontSize: rf(13), fontWeight: '700', color: '#525252'},
  totalCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 20 : 16, padding: isTablet ? 20 : 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  totalLabel: {fontSize: rf(16), fontWeight: '700', color: '#525252'},
  totalValue: {fontSize: rf(20), fontWeight: '800', color: '#ef9121'},
  errorBanner: {
    backgroundColor: '#fff0f0',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  errorBannerText: {fontSize: rf(13), color: '#ef4444', fontWeight: '600'},
  bottomSpacer: {height: 8},
  actionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 12,
    padding: isTablet ? 20 : 16,
    paddingBottom: isTablet ? 28 : 24,
    backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#f5f5f5',
  },
  discardBtn: {
    flex: 1, paddingVertical: isTablet ? 16 : 14, borderRadius: 100,
    backgroundColor: '#f2f2f2', alignItems: 'center',
  },
  discardText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  submitBtn: {flex: 2, borderRadius: 100},
  submitBtnInner: {paddingVertical: isTablet ? 16 : 14, alignItems: 'center'},
  submitText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
});
