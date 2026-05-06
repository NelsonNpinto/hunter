import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  ActivityIndicator,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, SCREEN_W, rf} from '../utils/responsive';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {selectCartItems, removeFromCart, clearCart} from '../store/slices/cartSlice';
import {useAuth} from '../context/AuthContext';
import {
  productsApi,
  salesOrderApi,
  PlaceOrderPayload,
  SalesOrderItemPayload,
  SalesOrderLineDiamondItem,
  SalesOrderLineGoldItem,
  SalesOrderLinePricingItem,
} from '../services/api';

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

const CheckCircleIcon = () => (
  <Svg width="48" height="48" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#22c55e" strokeWidth="2" />
    <Path d="M8 12l3 3 5-5" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

interface Props extends NavProps {}

export default function CartScreen({navigate, goBack, params}: Props) {
  const dispatch = useAppDispatch();
  const {user} = useAuth();
  const cartItems = useAppSelector(selectCartItems);

  const [placing, setPlacing] = useState(false);
  const [displayPrices, setDisplayPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    const skus = new Set<string>();
    cartItems.forEach(item => item.variants.forEach(v => { if (v.variantSku) skus.add(v.variantSku); }));
    if (skus.size === 0) {return;}
    Promise.all(Array.from(skus).map(async sku => {
      try {
        const res = await productsApi.getVariantBySku(sku);
        return {sku, price: (res.data?.final_variant_price ?? res.data?.price ?? 0) as number};
      } catch { return {sku, price: 0}; }
    })).then(results => {
      const map: Record<string, number> = {};
      results.forEach(r => { map[r.sku] = r.price; });
      setDisplayPrices(map);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(cartItems.flatMap(i => i.variants.map(v => v.variantSku)))]);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [discardVisible, setDiscardVisible] = useState(false);
  const [submitVisible, setSubmitVisible] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successSoId, setSuccessSoId] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    dispatch(removeFromCart(id));
    setDeleteTarget(null);
  };

  const handleDiscard = () => {
    dispatch(clearCart());
    setDiscardVisible(false);
    goBack();
  };

  const handleSubmitOrder = async () => {
    setSubmitVisible(false);
    const customerId =
      (params?.store as any)?.id ??
      params?.customerId ??
      (params?.customer as any)?.customer_id ??
      '';
    if (!customerId) {
      setSubmitError('No store selected. Please go back and select a store.');
      return;
    }
    const hunterId = user?.linked_entity_id ?? '';
    if (!hunterId) {
      setSubmitError('Hunter profile not found. Please log out and back in.');
      return;
    }
    if (cartItems.length === 0) {
      setSubmitError('Cart is empty.');
      return;
    }
    setPlacing(true);
    setSubmitError(null);
    try {
      const skus = new Set<string>();
      cartItems.forEach(item => item.variants.forEach(v => skus.add(v.variantSku)));
      const variantDetails: Record<string, any> = {};
      await Promise.all(
        Array.from(skus).map(async sku => {
          try {
            const res = await productsApi.getVariantBySku(sku);
            variantDetails[sku] = res.data;
          } catch {
            variantDetails[sku] = null;
          }
        }),
      );
      const orderLines = cartItems.flatMap(item =>
        item.variants.map(v => {
          const vd = variantDetails[v.variantSku];
          const unitPrice = (vd?.final_variant_price as number) ?? 0;
          const lineTotal = unitPrice * v.qty;
          const diamondLines = (vd?.diamond_line ?? []) as any[];
          const diamondAmount = diamondLines.reduce((sum: number, dl: any) => {
            const vsd = dl?.variant_sku_diamond ?? {};
            return sum + (Number(vsd.diamond_amount) || 0);
          }, 0);
          return {
            productId: String(item.productId),
            variantSku: v.variantSku,
            qty: v.qty,
            unitPrice,
            lineTotal,
            labourCharge: (vd?.labour_charge as number) ?? 0,
            diamondAmount,
            goldAmount: (vd?.selling_price as number) ?? 0,
            sellingPrice: (vd?.selling_price as number) ?? 0,
            diamondLines,
            variantData: vd,
          };
        }),
      );
      const totalAmount = orderLines.reduce((s, l) => s + l.lineTotal, 0);
      const now = new Date().toISOString();
      const items: SalesOrderItemPayload[] = orderLines.map(line => {
        const vd = line.variantData ?? {};
        const diamonds: SalesOrderLineDiamondItem[] = line.diamondLines.map((dl: any, idx: number) => {
          const vsd: any = dl?.variant_sku_diamond ?? {};
          return {
            diamondLineNo: idx + 1,
            diamondId: vsd.diamond_id != null ? String(vsd.diamond_id) : undefined,
            piecesPerUnit: vsd.pieces_per_unit ?? undefined,
            caratsPerUnit: vsd.carats_per_unit ?? undefined,
            diamondAmountPerUnit: vsd.diamond_amount ?? undefined,
            pointer: vsd.pointer ?? undefined,
            ratePerCarat: vsd.rate_per_carat ?? undefined,
            shape: vsd.shape ?? undefined,
            quality: vsd.quality ?? undefined,
            sizeMm: vsd.size_mm ?? undefined,
          };
        });
        let gold: SalesOrderLineGoldItem | undefined;
        const hasGold = vd.gold_kt || vd.metal || vd.gross_weight || vd.metal_weight;
        if (hasGold) {
          gold = {
            goldKt: vd.gold_kt ?? vd.metal ?? undefined,
            metalWeightPerUnit: vd.metal_weight ?? undefined,
            grossWeightPerUnit: vd.gross_weight ?? undefined,
            goldColour: vd.gold_colour ?? undefined,
            grossWeight: vd.gross_weight ?? undefined,
          };
        }
        const pricing: SalesOrderLinePricingItem = {
          variantSku: line.variantSku,
          productId: line.productId,
          quantity: line.qty,
          sellingPricePerUnit: line.sellingPrice || undefined,
          makingChargesPerUnit: line.labourCharge || undefined,
          diamondAmountPerUnit: line.diamondAmount || undefined,
          goldAmountPerUnit: line.goldAmount || undefined,
          finalAmount: line.unitPrice || undefined,
          lineTotal: line.lineTotal,
        };
        return {
          line: {
            variantSku: line.variantSku,
            productId: line.productId,
            quantity: line.qty,
            itemStatus: 'pending',
          },
          diamonds,
          gold,
          pricing,
        };
      });
      console.log('[CartScreen] === ORDER SUBMISSION ===');
      console.log('[CartScreen] hunterId:', hunterId);
      console.log('[CartScreen] customerId:', customerId);
      console.log('[CartScreen] totalAmount:', totalAmount);
      console.log('[CartScreen] items count:', items.length);
      items.forEach((item, i) => {
        console.log(`[CartScreen] item[${i}] variantSku=${item.line.variantSku} qty=${item.line.quantity} diamonds=${item.diamonds.length} hasGold=${!!item.gold}`);
        console.log(`[CartScreen] item[${i}] pricing: selling=${item.pricing?.sellingPricePerUnit} labour=${item.pricing?.makingChargesPerUnit} diamond=${item.pricing?.diamondAmountPerUnit} total=${item.pricing?.lineTotal}`);
      });
      const payload: PlaceOrderPayload = {
        salesOrder: {
          customerId,
          orderDate: now,
          orderType: 'regular',
          totalAmount,
          hunterId,
          partyId: customerId,
          status: 'pending',
          manager_status: 'pending',
          submittedAt: now,
        },
        items,
        payments: {
          paymentStatus: 'pending',
          paymentDueAmount: totalAmount,
          paymentMethod: 'cash',
        },
      };
      console.log('[CartScreen] Sending payload:', JSON.stringify(payload, null, 2));
      const res = await salesOrderApi.place(payload);
      console.log('[CartScreen] ✅ Order placed successfully! soId:', res.data.soId);
      console.log('[CartScreen] Response:', JSON.stringify(res.data, null, 2));
      dispatch(clearCart());
      setSuccessSoId(res.data.soId);
    } catch (e: any) {
      console.log('[CartScreen] ❌ Order failed!');
      console.log('[CartScreen] Status:', (e as any)?.response?.status);
      console.log('[CartScreen] Error detail:', JSON.stringify((e as any)?.response?.data ?? (e as any)?.message, null, 2));
      const detail = e?.response?.data?.detail ?? e?.message ?? 'Failed to place order';
      setSubmitError(typeof detail === 'string' ? detail : JSON.stringify(detail));
    } finally {
      setPlacing(false);
    }
  };

  const totalVariants = cartItems.reduce((s, i) => s + i.variants.length, 0);
  const displayTotal = cartItems.reduce((sum, item) =>
    sum + item.variants.reduce((s, v) => s + (displayPrices[v.variantSku] ?? 0) * v.qty, 0), 0);

  if (successSoId) {
    return (
      <View style={styles.successContainer}>
        <CheckCircleIcon />
        <Text style={styles.successTitle}>Order Placed!</Text>
        <Text style={styles.successSoId}>Order ID: {successSoId}</Text>
        <Text style={styles.successSub}>Your order has been submitted and is pending manager approval.</Text>
        <TouchableOpacity style={styles.doneBtn} onPress={goBack}>
          <Text style={styles.doneBtnText}>Done</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (placing) {
    return (
      <View style={styles.successContainer}>
        <ActivityIndicator size="large" color="#ef9121" />
        <Text style={styles.placingText}>Placing order…</Text>
      </View>
    );
  }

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
                {item.productImage
                  ? <Image source={{uri: item.productImage}} style={styles.productThumb} resizeMode="cover" />
                  : <View style={[styles.productThumb, {backgroundColor: item.productColor}]} />}
                <Text style={styles.productName}>{item.productName}</Text>
              </View>

              {/* Variant table */}
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.thCell, {flex: 3}]}>Variant</Text>
                  <Text style={[styles.thCell, {flex: 0.8, textAlign: 'center'}]}>Qty</Text>
                </View>
                {item.variants.map((v, i) => (
                  <View key={v.id} style={[styles.tableRow, i === item.variants.length - 1 && {borderBottomWidth: 0}]}>
                    <Text style={[styles.tdCell, {flex: 3}]}>
                      {(v.metal && v.metal !== 'N/A') || (v.quality && v.quality !== 'N/A')
                        ? `${v.metal !== 'N/A' ? v.metal : ''} ${v.quality !== 'N/A' ? v.quality : ''}`.trim()
                        : v.variantSku || '—'}
                    </Text>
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

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Fixed total + action bar */}
      {cartItems.length > 0 && (
        <View style={styles.fixedBottom}>
          <View style={styles.totalCard}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Variants</Text>
              <Text style={styles.totalValue}>{totalVariants}</Text>
            </View>
            {displayTotal > 0 && (
              <View style={[styles.totalRow, {marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f5f5f5'}]}>
                <Text style={styles.totalLabel}>Estimated Total</Text>
                <Text style={[styles.totalValue, {color: '#ef9121'}]}>₹{displayTotal.toLocaleString('en-IN', {maximumFractionDigits: 0})}</Text>
              </View>
            )}
          </View>
          <View style={styles.actionBar}>
          <TouchableOpacity style={styles.discardBtn} onPress={() => setDiscardVisible(true)}>
            <Text style={styles.discardText}>Discard Order</Text>
          </TouchableOpacity>
          <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.submitBtn}>
            <TouchableOpacity style={styles.submitBtnInner} onPress={() => setSubmitVisible(true)} disabled={placing}>
              <Text style={styles.submitText}>{placing ? 'Submitting…' : 'Submit Order'}</Text>
            </TouchableOpacity>
          </LinearGradient>
          </View>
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
        onConfirm={handleSubmitOrder}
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
  totalRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  totalCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 20 : 16, padding: isTablet ? 20 : 16,
    flexDirection: 'column',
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
  bottomSpacer: {height: 200},
  fixedBottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'white',
    borderTopWidth: 1, borderTopColor: '#f5f5f5',
    shadowColor: '#000', shadowOffset: {width: 0, height: -4}, shadowOpacity: 0.06, shadowRadius: 12, elevation: 8,
  },
  actionBar: {
    flexDirection: 'row', gap: 12,
    padding: isTablet ? 20 : 16,
    paddingBottom: isTablet ? 28 : 24,
  },
  discardBtn: {
    flex: 1, paddingVertical: isTablet ? 16 : 14, borderRadius: 100,
    backgroundColor: '#f2f2f2', alignItems: 'center',
  },
  discardText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  submitBtn: {flex: 2, borderRadius: 100},
  submitBtnInner: {paddingVertical: isTablet ? 16 : 14, alignItems: 'center'},
  submitText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
  successContainer: {flex: 1, backgroundColor: '#f2f2f2', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32},
  successTitle: {fontSize: rf(28), fontWeight: '800', color: '#525252', marginTop: 20, marginBottom: 8},
  successSoId: {fontSize: rf(13), fontWeight: '700', color: '#ef9121', marginBottom: 12, letterSpacing: 0.5},
  successSub: {fontSize: rf(14), color: '#a3a3a3', textAlign: 'center', lineHeight: 22, marginBottom: 40},
  doneBtn: {paddingVertical: 14, paddingHorizontal: 48, borderRadius: 100, backgroundColor: '#525252'},
  doneBtnText: {fontSize: rf(15), fontWeight: '700', color: 'white'},
  placingText: {marginTop: 16, fontSize: rf(15), color: '#a3a3a3', fontWeight: '600'},
});
