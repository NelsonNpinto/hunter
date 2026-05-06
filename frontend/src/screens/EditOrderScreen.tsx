import React, {useState, useEffect, useMemo} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppDispatch} from '../store/hooks';
import {updateVariants, CartVariant} from '../store/slices/cartSlice';
import {productsApi, ProductVariant} from '../services/api';

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const PlusIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke="#ef9121" strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);
const TrashIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

interface VariantRow {
  id: string;
  variantSku: string;
  metal: string;
  quality: string;
  weight: string;
  qty: string;
}

interface Props extends NavProps {}

export default function EditOrderScreen({goBack, params}: Props) {
  const dispatch = useAppDispatch();
  // CartScreen passes {cartItem} in params
  const cartItem = params?.cartItem;
  const order = cartItem
    ? {product: cartItem.productName, color: cartItem.productColor, image: cartItem.productImage}
    : {product: "Sun's Crown Ring", color: '#f0ebe5', image: undefined};

  const productId = cartItem?.productId ? String(cartItem.productId) : '';

  const initialVariants: VariantRow[] = cartItem?.variants?.map((v: CartVariant) => ({
    id: v.id,
    variantSku: v.variantSku,
    metal: v.metal ?? '',
    quality: v.quality,
    weight: v.weight,
    qty: String(v.qty),
  })) ?? [{id: '1', variantSku: '', metal: '', quality: '', weight: '', qty: '1'}];

  const [variants, setVariants] = useState<VariantRow[]>(initialVariants);
  const [variantData, setVariantData] = useState<Record<string, any>>({});
  const [productVariants, setProductVariants] = useState<ProductVariant[]>([]);
  const [variantsLoading, setVariantsLoading] = useState(false);

  useEffect(() => {
    if (!productId) {return;}
    setVariantsLoading(true);
    productsApi.getVariants(productId)
      .then(res => setProductVariants(res.data.items ?? []))
      .catch(() => {})
      .finally(() => setVariantsLoading(false));
  }, [productId]);

  useEffect(() => {
    const skus = [...new Set(
      initialVariants.map(v => v.variantSku).filter(Boolean),
    )];
    if (skus.length === 0) {return;}
    Promise.all(
      skus.map(async sku => {
        try {
          const res = await productsApi.getVariantBySku(sku);
          return {sku, data: res.data};
        } catch {
          return {sku, data: null};
        }
      }),
    ).then(results => {
      const map: Record<string, any> = {};
      results.forEach(r => { map[r.sku] = r.data; });
      setVariantData(map);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const orderTotal = useMemo(() => {
    return variants.reduce((sum, v) => {
      const vd = variantData[v.variantSku];
      const unitPrice = (vd?.final_variant_price as number) ?? 0;
      return sum + unitPrice * (parseInt(v.qty, 10) || 0);
    }, 0);
  }, [variants, variantData]);

  const updateVariant = (id: string, field: keyof VariantRow, value: string) => {
    setVariants(prev => {
      const next = prev.map(v => v.id === id ? {...v, [field]: value} : v);
      if (cartItem?.id) {
        dispatch(updateVariants({
          cartItemId: cartItem.id,
          variants: next.map(v => ({
            id: v.id,
            variantSku: v.variantSku,
            metal: v.metal || '',
            quality: v.quality || '',
            weight: v.weight || '',
            qty: parseInt(v.qty, 10) || 1,
          })),
        }));
      }
      return next;
    });
  };

  const removeVariant = (id: string) => {
    setVariants(prev => {
      const next = prev.filter(v => v.id !== id);
      if (cartItem?.id) {
        dispatch(updateVariants({
          cartItemId: cartItem.id,
          variants: next.map(v => ({
            id: v.id,
            variantSku: v.variantSku,
            metal: v.metal || '',
            quality: v.quality || '',
            weight: v.weight || '',
            qty: parseInt(v.qty, 10) || 1,
          })),
        }));
      }
      return next;
    });
  };

  const selectProductVariant = (rowId: string, pv: ProductVariant) => {
    setVariantData(prev => ({...prev, [pv.variant_sku]: pv}));
    setVariants(prev => {
      const next = prev.map(v => v.id === rowId ? {
        ...v,
        variantSku: pv.variant_sku,
        metal: pv.metal ?? '',
        quality: pv.quality ?? '',
        weight: pv.weight ?? '',
      } : v);
      if (cartItem?.id) {
        dispatch(updateVariants({
          cartItemId: cartItem.id,
          variants: next.map(v => ({
            id: v.id,
            variantSku: v.variantSku,
            metal: v.metal || '',
            quality: v.quality || '',
            weight: v.weight || '',
            qty: parseInt(v.qty, 10) || 1,
          })),
        }));
      }
      return next;
    });
  };

  const addVariant = () => {
    const newId = Date.now().toString();
    setVariants(prev => [...prev, {id: newId, variantSku: '', metal: '', quality: '', weight: '', qty: '1'}]);
  };

  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Edit Order</Text>
        <View style={styles.topRight} />
      </View>

      {/* Product header */}
      <View style={styles.productHeader}>
        {order.image
          ? <Image source={{uri: order.image}} style={styles.productThumb} resizeMode="cover" />
          : <View style={[styles.productThumb, {backgroundColor: order.color ?? '#f0ebe5'}]} />}
        <View>
          <Text style={styles.productName}>{order.product ?? "Sun's Crown Ring"}</Text>
          <Text style={styles.productSub}>Editing {variants.length} variant{variants.length !== 1 ? 's' : ''}</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {variants.map((variant, index) => (
          <View key={variant.id} style={styles.variantCard}>
            <View style={styles.variantHeader}>
              <Text style={styles.variantTitle}>Variant {index + 1}</Text>
              <TouchableOpacity onPress={() => removeVariant(variant.id)} style={styles.removeBtn}>
                <TrashIcon />
              </TouchableOpacity>
            </View>
            {productVariants.length > 0 && (
              <View style={styles.variantPickerSection}>
                <Text style={styles.variantPickerLabel}>Select Variant</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.variantPillsRow}>
                  {productVariants.map(pv => {
                    const label = [pv.metal, pv.quality, pv.weight].filter(Boolean).join(' · ') || pv.variant_sku;
                    const isActive = variant.variantSku === pv.variant_sku;
                    return (
                      <TouchableOpacity
                        key={pv.variant_sku}
                        onPress={() => selectProductVariant(variant.id, pv)}
                        style={[styles.variantPill, isActive && styles.variantPillActive]}>
                        <Text style={[styles.variantPillSku, isActive && styles.variantPillSkuActive]}>{pv.variant_sku}</Text>
                        <Text style={[styles.variantPillMeta, isActive && styles.variantPillMetaActive]} numberOfLines={1}>{label}</Text>
                        {(pv.final_variant_price ?? pv.price) != null && (
                          <Text style={[styles.variantPillPrice, isActive && styles.variantPillPriceActive]}>
                            ₹{(pv.final_variant_price ?? pv.price)!.toLocaleString('en-IN')}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}
            <View style={styles.qtyRow}>
              <Text style={styles.fieldLabel}>Quantity</Text>
              <View style={styles.qtyControls}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => {
                    const cur = parseInt(variant.qty, 10) || 1;
                    updateVariant(variant.id, 'qty', String(Math.max(1, cur - 1)));
                  }}>
                  <Text style={styles.qtyBtnText}>−</Text>
                </TouchableOpacity>
                <TextInput
                  style={styles.qtyInput}
                  value={variant.qty}
                  onChangeText={val => updateVariant(variant.id, 'qty', val.replace(/[^0-9]/g, '') || '1')}
                  keyboardType="number-pad"
                  textAlign="center"
                />
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => {
                    const cur = parseInt(variant.qty, 10) || 1;
                    updateVariant(variant.id, 'qty', String(cur + 1));
                  }}>
                  <Text style={styles.qtyBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}

        {/* Add variant */}
        <TouchableOpacity style={styles.addVariantBtn} onPress={addVariant}>
          <PlusIcon />
          <Text style={styles.addVariantText}>Add Variant</Text>
        </TouchableOpacity>

        {/* Grand total */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Order Total</Text>
          <Text style={styles.totalValue}>
            {orderTotal > 0
              ? '₹' + orderTotal.toLocaleString('en-IN', {maximumFractionDigits: 2})
              : '—'}
          </Text>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Bottom actions */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.discardBtn} onPress={goBack}>
          <Text style={styles.discardText}>Discard Order</Text>
        </TouchableOpacity>
        <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.saveBtn}>
          <TouchableOpacity style={styles.saveBtnInner} onPress={goBack}>
            <Text style={styles.saveText}>Save Changes</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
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
  productHeader: {
    flexDirection: 'row', alignItems: 'center', gap: isTablet ? 16 : 12,
    paddingHorizontal: HORIZONTAL_PADDING, paddingVertical: isTablet ? 16 : 12,
    backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#f5f5f5',
  },
  productThumb: {width: isTablet ? 60 : 48, height: isTablet ? 60 : 48, borderRadius: 12},
  productName: {fontSize: rf(16), fontWeight: '700', color: '#525252'},
  productSub: {fontSize: rf(12), color: '#a3a3a3', marginTop: 2},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingTop: 16, paddingBottom: 100, gap: 12},
  variantCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 24 : 20, padding: isTablet ? 20 : 16,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  variantHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
  variantTitle: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  removeBtn: {padding: 4},
  addVariantBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: isTablet ? 16 : 14, borderRadius: 16, borderWidth: 1.5, borderColor: '#ef9121',
    borderStyle: 'dashed', backgroundColor: '#fdf4e3',
  },
  addVariantText: {fontSize: rf(14), fontWeight: '700', color: '#ef9121'},
  totalCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 20 : 16, padding: isTablet ? 20 : 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  totalLabel: {fontSize: rf(16), fontWeight: '700', color: '#525252'},
  totalValue: {fontSize: rf(20), fontWeight: '800', color: '#ef9121'},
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
  saveBtn: {flex: 2, borderRadius: 100},
  saveBtnInner: {paddingVertical: isTablet ? 16 : 14, alignItems: 'center'},
  saveText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
  variantPickerSection: {marginBottom: 14},
  variantPickerLabel: {fontSize: rf(11), fontWeight: '600', color: '#a3a3a3', marginBottom: 8},
  variantPillsRow: {gap: 8, paddingRight: 4},
  variantPill: {
    paddingHorizontal: isTablet ? 14 : 12,
    paddingVertical: isTablet ? 10 : 8,
    borderRadius: 12,
    backgroundColor: '#f8f8f8',
    borderWidth: 1.5,
    borderColor: '#e8e8e8',
    alignItems: 'center',
    minWidth: isTablet ? 88 : 72,
  },
  variantPillActive: {backgroundColor: '#fdf4e3', borderColor: '#ef9121'},
  variantPillSku: {fontSize: rf(10), fontWeight: '700', color: '#a3a3a3', letterSpacing: 0.3},
  variantPillSkuActive: {color: '#ef9121'},
  variantPillMeta: {fontSize: rf(10), color: '#b0b0b0', marginTop: 2},
  variantPillMetaActive: {color: '#c97a1a'},
  variantPillPrice: {fontSize: rf(10), fontWeight: '700', color: '#a3a3a3', marginTop: 3},
  variantPillPriceActive: {color: '#ef9121'},
  fieldRow: {flexDirection: 'row', gap: 10, marginTop: 14},
  fieldCol: {flex: 1},
  fieldLabel: {fontSize: rf(11), fontWeight: '600', color: '#a3a3a3', marginBottom: 5},
  fieldInput: {
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ebebeb',
    paddingHorizontal: 10,
    paddingVertical: isTablet ? 11 : 9,
    fontSize: rf(13),
    fontWeight: '600',
    color: '#525252',
  },
  qtyRow: {marginTop: 14},
  qtyControls: {flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 5},
  qtyBtn: {
    width: isTablet ? 40 : 36,
    height: isTablet ? 40 : 36,
    borderRadius: 100,
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: '#e8e8e8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {fontSize: rf(18), fontWeight: '600', color: '#525252', lineHeight: isTablet ? 26 : 22},
  qtyInput: {
    width: isTablet ? 72 : 60,
    height: isTablet ? 40 : 36,
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#ef9121',
    fontSize: rf(15),
    fontWeight: '700',
    color: '#525252',
    textAlign: 'center',
  },
});
