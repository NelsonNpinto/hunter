import React, {useState, useEffect, useMemo} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path, Circle, Polyline} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {selectCartItems, clearCart} from '../store/slices/cartSlice';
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

// ── Icons ─────────────────────────────────────────────────────────────────

const BackIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CheckIcon = () => (
  <Svg width="32" height="32" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#22c55e" strokeWidth="2" />
    <Path d="M8 12l3 3 5-5" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const DiamondIcon = () => (
  <Svg width="12" height="12" viewBox="0 0 24 24" fill="none">
    <Path d="M6 3h12l4 6-10 13L2 9l4-6z" stroke="#a855f7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M2 9h20" stroke="#a855f7" strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);

const GoldIcon = () => (
  <Svg width="12" height="12" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="8" stroke="#f59e0b" strokeWidth="1.8" />
    <Path d="M12 8v4l3 3" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);

// ── Helpers ───────────────────────────────────────────────────────────────

function fmt(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN', {maximumFractionDigits: 2});
}

// ── Success View ──────────────────────────────────────────────────────────

function SuccessView({soId, onDone}: {soId: string; onDone: () => void}) {
  return (
    <View style={successStyles.container}>
      <CheckIcon />
      <Text style={successStyles.title}>Order Placed!</Text>
      <Text style={successStyles.soId}>Order ID: {soId}</Text>
      <Text style={successStyles.sub}>Your order has been submitted successfully and is pending manager approval.</Text>
      <TouchableOpacity style={successStyles.doneBtn} onPress={onDone}>
        <Text style={successStyles.doneBtnText}>Done</Text>
      </TouchableOpacity>
    </View>
  );
}

const successStyles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32},
  title: {fontSize: rf(28), fontWeight: '800', color: '#525252', marginTop: 20, marginBottom: 8},
  soId: {fontSize: rf(13), fontWeight: '700', color: '#ef9121', marginBottom: 12, letterSpacing: 0.5},
  sub: {fontSize: rf(14), color: '#a3a3a3', textAlign: 'center', lineHeight: 22, marginBottom: 40},
  doneBtn: {
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 100,
    backgroundColor: '#525252',
  },
  doneBtnText: {fontSize: rf(15), fontWeight: '700', color: 'white'},
});

// ── Payment Method Pill ───────────────────────────────────────────────────

type PayMethod = 'cash' | 'card' | 'credit';

const PAY_METHODS: {key: PayMethod; label: string}[] = [
  {key: 'cash', label: 'Cash'},
  {key: 'card', label: 'Card'},
  {key: 'credit', label: 'Credit'},
];

const CREDIT_DAY_PRESETS = [30, 60, 90];

// ── Main Screen ───────────────────────────────────────────────────────────

export default function PaymentScreen({goBack, params}: NavProps) {
  const {user} = useAuth();
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector(selectCartItems);

  const customerId: string = (params?.customerId as string) ?? '';
  const storeName: string = (params?.storeName as string) ?? 'Store';
  const hunterId: string = user?.linked_entity_id ?? '';

  // Variant details fetched from backend (includes selling_price, labour_charge, diamond_line, final_variant_price)
  const [variantDetails, setVariantDetails] = useState<Record<string, any>>({});
  const [loadingVariants, setLoadingVariants] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  // Payment state
  const [payMethod, setPayMethod] = useState<PayMethod>('cash');
  const [creditDays, setCreditDays] = useState('30');

  // Order state
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [successSoId, setSuccessSoId] = useState<string | null>(null);

  // ── Fetch variant pricing on mount ───────────────────────────────────────

  useEffect(() => {
    fetchAllVariants();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAllVariants = async () => {
    setLoadingVariants(true);
    setFetchError(false);

    const skus = new Set<string>();
    cartItems.forEach(item => item.variants.forEach(v => skus.add(v.variantSku)));

    const results: Record<string, any> = {};
    const errs: string[] = [];

    await Promise.all(
      Array.from(skus).map(async sku => {
        try {
          const res = await productsApi.getVariantBySku(sku);
          results[sku] = res.data;
        } catch {
          errs.push(sku);
          results[sku] = null;
        }
      }),
    );

    setVariantDetails(results);
    setLoadingVariants(false);
    if (errs.length > 0) {
      setFetchError(true);
    }
  };

  // ── Compute order lines ───────────────────────────────────────────────────

  const orderLines = useMemo(() => {
    return cartItems.flatMap(item =>
      item.variants.map(v => {
        const vd = variantDetails[v.variantSku];
        const unitPrice = (vd?.final_variant_price as number) ?? 0;
        const lineTotal = unitPrice * v.qty;
        const diamondLines = (vd?.diamond_line ?? []) as any[];
        const diamondAmount = diamondLines.reduce((sum, dl) => {
          const vsd = dl?.variant_sku_diamond ?? {};
          return sum + (Number(vsd.diamond_amount) || 0);
        }, 0);
        return {
          productName: item.productName,
          productId: String(item.productId),
          variantSku: v.variantSku,
          metal: v.metal,
          quality: v.quality,
          weight: v.weight,
          qty: v.qty,
          unitPrice,
          lineTotal,
          labourCharge: (vd?.labour_charge as number) ?? 0,
          diamondAmount,
          goldAmount: (vd?.selling_price as number) ?? 0,
          metalWeight: (vd?.metal_weight as number) ?? 0,
          sellingPrice: (vd?.selling_price as number) ?? 0,
          diamondLines,
          variantData: vd,
        };
      }),
    );
  }, [cartItems, variantDetails]);

  const totalAmount = useMemo(
    () => orderLines.reduce((s, l) => s + l.lineTotal, 0),
    [orderLines],
  );

  // ── Build PlaceOrderPayload ───────────────────────────────────────────────

  const buildPayload = (): PlaceOrderPayload => {
    const now = new Date().toISOString();

    const items: SalesOrderItemPayload[] = orderLines.map(line => {
      const vd = line.variantData ?? {};

      // ── Diamonds
      const diamonds: SalesOrderLineDiamondItem[] = line.diamondLines.map(
        (dl: any, idx: number) => {
          const vsd: any = dl?.variant_sku_diamond ?? {};
          return {
            diamondLineNo: idx + 1,
            diamondId: vsd.diamond_id ?? undefined,
            piecesPerUnit: vsd.pieces_per_unit ?? undefined,
            caratsPerUnit: vsd.carats_per_unit ?? undefined,
            diamondAmountPerUnit: vsd.diamond_amount ?? undefined,
            pointer: vsd.pointer ?? undefined,
            ratePerCarat: vsd.rate_per_carat ?? undefined,
            shape: vsd.shape ?? undefined,
            quality: vsd.quality ?? undefined,
            sizeMm: vsd.size_mm ?? undefined,
          };
        },
      );

      // ── Gold
      let gold: SalesOrderLineGoldItem | undefined;
      const hasGold = vd.gold_kt || vd.metal || vd.gross_weight || vd.metal_weight;
      if (hasGold) {
        gold = {
          goldKt: vd.gold_kt ?? vd.metal ?? undefined,
          metalWeightPerUnit: vd.metal_weight ?? undefined,
          grossWeightPerUnit: vd.gross_weight ?? undefined,
          goldColour: vd.gold_colour ?? undefined,
          grossWeight: vd.gross_weight ?? undefined,
          goldRatePerGm: parseFloat(goldRate) || undefined,
        };
      }

      // ── Pricing
      const pricing: SalesOrderLinePricingItem = {
        variantSku: line.variantSku,
        productId: line.productId,
        quantity: line.qty,
        sellingPricePerUnit: line.sellingPrice || undefined,
        makingChargesPerUnit: line.labourCharge || undefined,
        diamondAmountPerUnit: line.diamondAmount || undefined,
        goldAmountPerUnit: line.goldAmount || undefined,
        basePricePerUnit: undefined,
        marginPct: undefined,
        finalAmount: line.unitPrice || undefined,
        lineTotal: line.lineTotal,
      };

      return {
        line: {
          variantSku: line.variantSku,
          productId: line.productId,
          quantity: line.qty,
          assignedVendorId: undefined,
          itemStatus: 'pending',
        },
        diamonds,
        gold,
        pricing,
      };
    });

    return {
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
        paymentStatus: payMethod === 'credit' ? 'pending' : 'paid',
        paymentDueAmount: totalAmount,
        paymentMethod: payMethod,
        creditDays: payMethod === 'credit' ? (parseInt(creditDays, 10) || 30) : undefined,
      },
    };
  };

  // ── Place order ───────────────────────────────────────────────────────────

  const handlePlaceOrder = async () => {
    if (!hunterId) {
      Alert.alert('Error', 'Hunter profile not found. Please log out and back in.');
      return;
    }
    if (!customerId) {
      Alert.alert('Error', 'No customer selected.');
      return;
    }
    if (orderLines.length === 0) {
      Alert.alert('Error', 'Cart is empty.');
      return;
    }

    setPlacing(true);
    setOrderError(null);
    try {
      const payload = buildPayload();
      const res = await salesOrderApi.place(payload);
      dispatch(clearCart());
      setSuccessSoId(res.data.soId);
    } catch (e: any) {
      const detail = e?.response?.data?.detail ?? e?.message ?? 'Failed to place order';
      setOrderError(typeof detail === 'string' ? detail : JSON.stringify(detail));
    } finally {
      setPlacing(false);
    }
  };

  // ── Render: success ───────────────────────────────────────────────────────

  if (successSoId) {
    return <SuccessView soId={successSoId} onDone={goBack} />;
  }

  // ── Render: loading variants ──────────────────────────────────────────────

  if (loadingVariants) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={goBack}>
            <BackIcon />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Payment Terms</Text>
        </View>
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color="#ef9121" />
          <Text style={styles.loadingText}>Loading pricing…</Text>
        </View>
      </View>
    );
  }

  // ── Render: main ──────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <BackIcon />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Payment Terms</Text>
          <Text style={styles.headerSub}>{storeName}</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Gold Rate Input ────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Today's Gold Rate</Text>
          <View style={styles.goldRateCard}>
            <View style={styles.goldRateLeft}>
              <GoldIcon />
              <Text style={styles.goldRateLabel}>Rate per gram (₹)</Text>
            </View>
            <TextInput
              style={styles.goldRateInput}
              value={goldRate}
              onChangeText={t => setGoldRate(t.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              placeholder="e.g. 6500"
              placeholderTextColor="#c0c0c0"
            />
          </View>
          {!goldRate && (
            <Text style={styles.goldRateHint}>Enter today's gold rate to calculate order totals</Text>
          )}
        </View>

        {/* ── Order Summary ──────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Order Summary</Text>

          {orderLines.map((line, idx) => {
            const hasDiamonds = line.diamondLines.length > 0;
            const hasGold = line.variantData?.gold_kt || line.variantData?.metal || line.variantData?.gross_weight;
            return (
              <View key={`${line.variantSku}-${idx}`} style={styles.lineCard}>
                {/* Product + variant */}
                <View style={styles.lineTop}>
                  <View style={styles.lineLeft}>
                    <Text style={styles.lineProduct}>{line.productName}</Text>
                    <Text style={styles.lineMeta}>{line.metal} · {line.quality} · {line.weight}</Text>
                    <Text style={styles.lineSku}>SKU: {line.variantSku}</Text>
                  </View>
                  <View style={styles.lineRight}>
                    <Text style={styles.lineQty}>×{line.qty}</Text>
                  </View>
                </View>

                {/* Price breakdown */}
                <View style={styles.pricingWrap}>
                  {line.sellingPrice > 0 && (
                    <View style={styles.priceRow}>
                      <Text style={styles.priceLabel}>Selling Price</Text>
                      <Text style={styles.priceVal}>{fmt(line.sellingPrice)}</Text>
                    </View>
                  )}
                  {line.labourCharge > 0 && (
                    <View style={styles.priceRow}>
                      <Text style={styles.priceLabel}>Making Charges</Text>
                      <Text style={styles.priceVal}>{fmt(line.labourCharge)}</Text>
                    </View>
                  )}
                  {hasDiamonds && line.diamondLines.map((dl: any, di: number) => {
                    const vsd = dl?.variant_sku_diamond ?? {};
                    const dAmt = (vsd.carats_per_unit ?? 0) * (vsd.rate_per_carat ?? 0);
                    if (dAmt <= 0 && !vsd.pieces_per_unit) return null;
                    return (
                      <View key={di} style={styles.priceRow}>
                        <View style={styles.priceIconLabel}>
                          <DiamondIcon />
                          <Text style={styles.priceLabel}>
                            Diamond {vsd.shape ? `(${vsd.shape})` : ''} ×{vsd.pieces_per_unit ?? '?'}
                          </Text>
                        </View>
                        <Text style={[styles.priceVal, {color: '#a855f7'}]}>{dAmt > 0 ? fmt(dAmt) : '—'}</Text>
                      </View>
                    );
                  })}
                  {hasGold && line.metalWeight > 0 && (
                    <View style={styles.priceRow}>
                      <View style={styles.priceIconLabel}>
                        <GoldIcon />
                        <Text style={styles.priceLabel}>
                          Gold {line.variantData?.gold_kt ?? line.variantData?.metal ?? ''} {line.metalWeight}g
                          {goldRate ? ` × ₹${goldRate}/g` : ''}
                        </Text>
                      </View>
                      <Text style={[styles.priceVal, {color: '#f59e0b'}]}>
                        {line.goldAmount > 0 ? fmt(line.goldAmount) : '—'}
                      </Text>
                    </View>
                  )}
                  <View style={[styles.priceRow, styles.priceRowTotal]}>
                    <Text style={styles.priceTotalLabel}>Unit Total</Text>
                    <Text style={styles.priceTotalVal}>{fmt(line.unitPrice)}</Text>
                  </View>
                  <View style={[styles.priceRow, {marginTop: 2}]}>
                    <Text style={styles.priceTotalLabel}>Line Total (×{line.qty})</Text>
                    <Text style={[styles.priceTotalVal, {color: '#ef9121'}]}>{fmt(line.lineTotal)}</Text>
                  </View>
                </View>
              </View>
            );
          })}

          {/* Grand Total */}
          <View style={styles.grandTotalCard}>
            <Text style={styles.grandTotalLabel}>Order Total</Text>
            <Text style={styles.grandTotalVal}>{fmt(totalAmount)}</Text>
          </View>
        </View>

        {/* ── Payment Method ─────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Payment Method</Text>
          <View style={styles.payMethodRow}>
            {PAY_METHODS.map(pm => (
              <TouchableOpacity
                key={pm.key}
                style={[styles.payMethodPill, payMethod === pm.key && styles.payMethodPillActive]}
                onPress={() => setPayMethod(pm.key)}>
                <Text style={[styles.payMethodText, payMethod === pm.key && styles.payMethodTextActive]}>
                  {pm.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Credit days picker (only for credit) */}
          {payMethod === 'credit' && (
            <View style={styles.creditDaysWrap}>
              <Text style={styles.creditDaysLabel}>Credit Days</Text>
              <View style={styles.creditPresets}>
                {CREDIT_DAY_PRESETS.map(d => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.creditPresetBtn, creditDays === String(d) && styles.creditPresetActive]}
                    onPress={() => setCreditDays(String(d))}>
                    <Text style={[styles.creditPresetText, creditDays === String(d) && styles.creditPresetTextActive]}>
                      {d}d
                    </Text>
                  </TouchableOpacity>
                ))}
                <TextInput
                  style={styles.creditDaysInput}
                  value={creditDays}
                  onChangeText={t => setCreditDays(t.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  placeholder="Custom"
                  placeholderTextColor="#c0c0c0"
                  maxLength={3}
                />
              </View>
            </View>
          )}
        </View>

        {/* Fetch error warning */}
        {fetchError && (
          <View style={styles.warnBanner}>
            <Text style={styles.warnText}>
              Some variant pricing could not be loaded. Prices may show as ₹0. Tap retry to try again.
            </Text>
            <TouchableOpacity onPress={fetchAllVariants} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Order error */}
        {orderError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{orderError}</Text>
          </View>
        ) : null}

        <View style={{height: 120}} />
      </ScrollView>

      {/* Place Order button */}
      <View style={styles.actionBar}>
        <View style={styles.totalRow}>
          <Text style={styles.totalBarLabel}>Total</Text>
          <Text style={styles.totalBarVal}>{fmt(totalAmount)}</Text>
        </View>
        <LinearGradient
          colors={['#db8310', '#f8d57c']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={styles.placeBtn}>
          <TouchableOpacity
            style={styles.placeBtnInner}
            onPress={handlePlaceOrder}
            disabled={placing}>
            {placing ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.placeBtnText}>Place Order</Text>
            )}
          </TouchableOpacity>
        </LinearGradient>
      </View>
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
  headerTitle: {fontSize: rf(24), fontWeight: '700', color: '#525252', letterSpacing: -0.96},
  headerSub: {fontSize: rf(13), color: '#a3a3a3', marginTop: 2},
  centerWrap: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12},
  loadingText: {fontSize: rf(14), color: '#a3a3a3'},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 24},

  section: {marginBottom: 24},
  sectionLabel: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#a3a3a3',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },

  // Gold rate input
  goldRateCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 16 : 12,
    padding: isTablet ? 16 : 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1.5,
    borderColor: '#f0d9a8',
  },
  goldRateLeft: {flexDirection: 'row', alignItems: 'center', gap: 8},
  goldRateLabel: {fontSize: rf(13), fontWeight: '600', color: '#525252'},
  goldRateInput: {
    backgroundColor: '#fdf4e3',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#f0d9a8',
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: rf(14),
    fontWeight: '700',
    color: '#525252',
    minWidth: 110,
    textAlign: 'right',
  },
  goldRateHint: {fontSize: rf(11), color: '#f59e0b', marginTop: 6, fontStyle: 'italic'},

  // Order line cards
  lineCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 20 : 16,
    padding: isTablet ? 18 : 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  lineTop: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12},
  lineLeft: {flex: 1},
  lineProduct: {fontSize: rf(14), fontWeight: '700', color: '#525252', marginBottom: 3},
  lineMeta: {fontSize: rf(12), color: '#a3a3a3', marginBottom: 2},
  lineSku: {fontSize: rf(11), color: '#c0c0c0'},
  lineRight: {alignItems: 'center', justifyContent: 'center'},
  lineQty: {fontSize: rf(18), fontWeight: '800', color: '#525252'},

  pricingWrap: {borderTopWidth: 1, borderTopColor: '#f5f5f5', paddingTop: 10, gap: 6},
  priceRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  priceIconLabel: {flexDirection: 'row', alignItems: 'center', gap: 5},
  priceLabel: {fontSize: rf(12), color: '#a3a3a3'},
  priceVal: {fontSize: rf(12), color: '#525252', fontWeight: '600'},
  priceRowTotal: {borderTopWidth: 1, borderTopColor: '#f0f0f0', marginTop: 4, paddingTop: 6},
  priceTotalLabel: {fontSize: rf(13), fontWeight: '700', color: '#525252'},
  priceTotalVal: {fontSize: rf(13), fontWeight: '800', color: '#525252'},

  grandTotalCard: {
    backgroundColor: '#fdf4e3',
    borderRadius: isTablet ? 20 : 16,
    padding: isTablet ? 18 : 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    borderWidth: 1.5,
    borderColor: '#f0d9a8',
  },
  grandTotalLabel: {fontSize: rf(16), fontWeight: '700', color: '#525252'},
  grandTotalVal: {fontSize: rf(20), fontWeight: '800', color: '#ef9121'},

  // Payment method
  payMethodRow: {flexDirection: 'row', gap: 10},
  payMethodPill: {
    flex: 1,
    paddingVertical: isTablet ? 12 : 10,
    borderRadius: 100,
    backgroundColor: 'white',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  payMethodPillActive: {backgroundColor: '#fdf4e3', borderColor: '#ef9121'},
  payMethodText: {fontSize: rf(14), fontWeight: '600', color: '#a3a3a3'},
  payMethodTextActive: {color: '#ef9121'},

  // Credit days
  creditDaysWrap: {marginTop: 16},
  creditDaysLabel: {fontSize: rf(13), fontWeight: '600', color: '#525252', marginBottom: 10},
  creditPresets: {flexDirection: 'row', gap: 8, alignItems: 'center'},
  creditPresetBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 100,
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: '#f0f0f0',
  },
  creditPresetActive: {backgroundColor: '#fdf4e3', borderColor: '#ef9121'},
  creditPresetText: {fontSize: rf(13), fontWeight: '600', color: '#a3a3a3'},
  creditPresetTextActive: {color: '#ef9121'},
  creditDaysInput: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: rf(13),
    color: '#525252',
    textAlign: 'center',
  },

  // Banners
  warnBanner: {
    backgroundColor: '#fffbeb',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fde68a',
    marginBottom: 12,
    gap: 8,
  },
  warnText: {fontSize: rf(12), color: '#92400e', lineHeight: 18},
  retryBtn: {alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 16, borderRadius: 100, backgroundColor: '#f59e0b'},
  retryText: {fontSize: rf(12), fontWeight: '700', color: 'white'},
  errorBanner: {
    backgroundColor: '#fff0f0',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fca5a5',
    marginBottom: 12,
  },
  errorText: {fontSize: rf(13), color: '#ef4444', fontWeight: '600'},

  // Bottom action bar
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: 12,
    paddingBottom: isTablet ? 28 : 24,
    gap: 10,
  },
  totalRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  totalBarLabel: {fontSize: rf(13), color: '#a3a3a3', fontWeight: '600'},
  totalBarVal: {fontSize: rf(18), fontWeight: '800', color: '#525252'},
  placeBtn: {borderRadius: 100},
  placeBtnInner: {
    paddingVertical: isTablet ? 16 : 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  placeBtnText: {fontSize: rf(16), fontWeight: '700', color: 'white'},
});
