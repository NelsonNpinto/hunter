import React, {useState, useEffect, useMemo} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Image,
  TextInput,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, SCREEN_W, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {addToCart, selectCartCount} from '../store/slices/cartSlice';
import {fetchProductVariants, selectProductVariants, selectVariantsLoading} from '../store/slices/productsSlice';

const {width} = Dimensions.get('window');
const PRODUCT_IMG_WIDTH = isTablet ? Math.min(SCREEN_W * 0.45, 380) : width - 48;
const PRODUCT_IMG_HEIGHT = isTablet ? 320 : 280;

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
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

const FALLBACK_METALS = ['Gold', 'Rose Gold', 'Silver', 'Platinum'];

interface Props extends NavProps {}

export default function ProductDetailScreen({navigate, goBack, params}: Props) {
  const product = params?.product ?? {id: '', name: "Sun's Crown Ring", sub: 'Jewellery', color: '#f0ebe5'};
  const store = params?.store ?? null;

  const dispatch = useAppDispatch();
  const cartCount = useAppSelector(selectCartCount);
  const productId = String(product.id ?? '');
  const variantsSelector = useMemo(() => selectProductVariants(productId), [productId]);
  const variants = useAppSelector(variantsSelector);
  const variantsLoading = useAppSelector(selectVariantsLoading);

  useEffect(() => {
    if (productId && variants.length === 0) {
      dispatch(fetchProductVariants(productId));
    }
  }, [productId]);

  useEffect(() => {
    if (variants.length > 0) {
      console.log('[ProductDetail] variants loaded:', variants.length);
      variants.forEach(v => {
        console.log(`[ProductDetail] SKU=${v.variant_sku} price=${v.price} selling_price=${v.selling_price} final_variant_price=${v.final_variant_price} labour_charge=${v.labour_charge}`);
        console.log(`[ProductDetail] SKU=${v.variant_sku} desc=${v.product_description} gross_weight_gm=${v.gross_weight_gm} net_weight=${v.net_weight} metal_weight_gm=${v.metal_weight_gm} karat=${v.karat} metal_type=${v.metal_type} diamond_quality=${v.diamond_quality} total_carats=${v.total_carats} certification=${v.certification}`);
      });
    }
  }, [variants]);

  const metals = useMemo(() => {
    if (variants.length > 0) {
      return [...new Set(variants.map(v => v.metal_type ?? v.metal).filter(Boolean))] as string[];
    }
    return FALLBACK_METALS;
  }, [variants]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariantSku, setSelectedVariantSku] = useState('');
  const [selectedMetal, setSelectedMetal] = useState('');
  const [selectedQuality, setSelectedQuality] = useState('');
  const [qty, setQty] = useState('1');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (variants.length > 0 && !selectedVariantSku) {
      const first = variants[0];
      setSelectedVariantSku(first.variant_sku);
      setSelectedMetal(first.metal ?? '');
      setSelectedQuality(first.quality ?? '');
    }
  }, [variants]);

  useEffect(() => {
    if (variants.length === 0 && metals.length > 0 && !selectedMetal) {
      setSelectedMetal(metals[0]);
    }
  }, [metals]);

  const qualitiesForMetal = useMemo(() => {
    if (variants.length > 0) {
      return [...new Set(
        variants.filter(v => (v.metal_type ?? v.metal) === selectedMetal).map(v => v.quality).filter(Boolean),
      )] as string[];
    }
    return [];
  }, [variants, selectedMetal]);

  useEffect(() => {
    if (qualitiesForMetal.length > 0) {
      setSelectedQuality(qualitiesForMetal[0]);
    }
  }, [qualitiesForMetal]);

  const selectedVariant = useMemo(
    () => {
      if (selectedVariantSku) {
        const bySkU = variants.find(v => v.variant_sku === selectedVariantSku);
        if (bySkU) {return bySkU;}
      }
      if (selectedMetal || selectedQuality) {
        return variants.find(v => (v.metal_type ?? v.metal) === selectedMetal && v.quality === selectedQuality);
      }
      return variants[0];
    },
    [variants, selectedVariantSku, selectedMetal, selectedQuality],
  );

  const handleVariantSelect = (v: import('../services/api').ProductVariant) => {
    setSelectedVariantSku(v.variant_sku);
    setSelectedMetal(v.metal_type ?? v.metal ?? '');
    setSelectedQuality(v.quality ?? '');
    setAdded(false);
  };

  const handleMetalSelect = (metal: string) => {
    setSelectedMetal(metal);
    setSelectedVariantSku('');
    setAdded(false);
  };

  const handleQtyStep = (delta: number) => {
    const current = parseInt(qty, 10) || 1;
    const next = Math.max(1, current + delta);
    setQty(String(next));
    setAdded(false);
  };

  const handleReset = () => {
    const first = variants[0];
    if (first) {
      setSelectedVariantSku(first.variant_sku);
      setSelectedMetal(first.metal_type ?? first.metal ?? '');
      setSelectedQuality(first.quality ?? '');
    } else {
      setSelectedVariantSku('');
      setSelectedMetal(metals[0] ?? '');
      setSelectedQuality(qualitiesForMetal[0] ?? '');
    }
    setQty('1');
    setAdded(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>
        <View style={styles.rightBtns}>
          <TouchableOpacity style={styles.iconBtn}><SearchIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}><BellIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.cartBtn} onPress={() => navigate('cart', {store})}>
            <View style={styles.cartBtnInner}>
              <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              {cartCount > 0 && <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{cartCount}</Text></View>}
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {(() => {
          const isValidUri = (uri: any): uri is string =>
            typeof uri === 'string' && uri.trim().length > 0 && (uri.startsWith('http') || uri.startsWith('file') || uri.startsWith('/'));
          const images: string[] = [
            ...(product.images ?? []),
            ...(product.imageUri ? [product.imageUri] : []),
            ...(product.image_url ? [product.image_url] : []),
          ].filter(isValidUri);
          const uniqueImages = [...new Set(images)];
          return (
            <View>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                style={styles.imageScrollView}
                onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / PRODUCT_IMG_WIDTH);
                  setActiveImageIndex(idx);
                }}
                scrollEventThrottle={16}>
                {uniqueImages.length > 0 ? (
                  uniqueImages.map((uri, i) => (
                    <Image key={i} source={{uri}} style={styles.productImg} resizeMode="cover" />
                  ))
                ) : (
                  <View style={[styles.productImg, {backgroundColor: product.color ?? '#f0ebe5'}]} />
                )}
              </ScrollView>
              {uniqueImages.length > 1 && (
                <View style={styles.dotsRow}>
                  {uniqueImages.map((_, i) => (
                    <View key={i} style={[styles.dot, i === activeImageIndex && styles.dotActive]} />
                  ))}
                </View>
              )}
            </View>
          );
        })()}

        <View style={styles.infoBlock}>
          <Text style={styles.productName}>{product.name}</Text>
          {(selectedVariant?.final_variant_price ?? selectedVariant?.price) != null && (
            <Text style={styles.productPrice}>
              ₹{(selectedVariant!.final_variant_price ?? selectedVariant!.price)!.toLocaleString('en-IN')}
            </Text>
          )}
          <Text style={styles.productDesc}>
            {selectedVariant?.product_description ?? product.description ?? 'A beautifully crafted piece featuring premium quality materials and intricate design details, perfect for special occasions.'}
          </Text>
        </View>

        {variantsLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color="#ef9121" />
          </View>
        ) : (
          <>
            {variants.length > 0 && (
              <View style={styles.selectorBlock}>
                <Text style={styles.selectorLabel}>Variant</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
                  {variants.map(v => {
                    const label = [v.metal_type ?? v.metal, v.quality, v.weight ? `${v.weight}` : null].filter(Boolean).join(' · ') || v.variant_sku;
                    const isActive = selectedVariantSku === v.variant_sku;
                    return (
                      <TouchableOpacity
                        key={v.variant_sku}
                        onPress={() => handleVariantSelect(v)}
                        style={[styles.variantPill, isActive && styles.variantPillActive]}>
                        <Text style={[styles.variantPillSku, isActive && styles.variantPillSkuActive]}>{v.variant_sku}</Text>
                        <Text style={[styles.variantPillLabel, isActive && styles.variantPillLabelActive]} numberOfLines={1}>{label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <View style={styles.selectorBlock}>
              <Text style={styles.selectorLabel}>Metal</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
                {metals.map(metal => (
                  <TouchableOpacity
                    key={metal}
                    onPress={() => handleMetalSelect(metal)}
                    style={[styles.pill, selectedMetal === metal && styles.pillActive]}>
                    <Text style={[styles.pillText, selectedMetal === metal && styles.pillTextActive]}>{metal}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {qualitiesForMetal.length > 0 && (
              <View style={styles.selectorBlock}>
                <Text style={styles.selectorLabel}>Quality</Text>
                <View style={styles.pillsWrap}>
                  {qualitiesForMetal.map(q => (
                    <TouchableOpacity
                      key={q}
                      onPress={() => { setSelectedQuality(q); setAdded(false); }}
                      style={[styles.pill, selectedQuality === q && styles.pillActive]}>
                      <Text style={[styles.pillText, selectedQuality === q && styles.pillTextActive]}>{q}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {selectedVariant && (
              <View style={styles.specsCard}>
                <Text style={styles.specsTitle}>Specifications</Text>
                <View style={styles.specsGrid}>
                  {selectedVariant.product_description ? (
                    <View style={styles.specRowFull}>
                      <Text style={styles.specLabel}>Description</Text>
                      <Text style={styles.specValueFull}>{selectedVariant.product_description}</Text>
                    </View>
                  ) : null}
                  {[
                    {label: 'Gross Weight', value: (selectedVariant.gross_weight_gm ?? selectedVariant.gross_weight) != null ? `${selectedVariant.gross_weight_gm ?? selectedVariant.gross_weight} g` : null},
                    {label: 'Net Weight', value: (selectedVariant.net_weight_gm ?? selectedVariant.net_weight) != null ? `${selectedVariant.net_weight_gm ?? selectedVariant.net_weight} g` : null},
                    {label: 'Metal Weight', value: (selectedVariant.metal_weight_gm ?? selectedVariant.metal_weight) != null ? `${selectedVariant.metal_weight_gm ?? selectedVariant.metal_weight} g` : null},
                    {label: 'Karat', value: selectedVariant.karat ?? selectedVariant.gold_kt ?? null},
                    {label: 'Metal Type', value: selectedVariant.metal_type ?? selectedVariant.gold_colour ?? selectedVariant.metal ?? null},
                    {label: 'Diamond Quality', value: selectedVariant.diamond_quality ?? null},
                    {label: 'Total Carats', value: selectedVariant.total_carats != null ? `${selectedVariant.total_carats} ct` : null},
                    {label: 'Diamond Weight', value: selectedVariant.diamond_weight != null ? `${selectedVariant.diamond_weight} g` : null},
                    {label: 'Certification', value: selectedVariant.certification ?? null},
                  ].filter(row => row.value != null).map(row => (
                    <View key={row.label} style={styles.specRow}>
                      <Text style={styles.specLabel}>{row.label}</Text>
                      <Text style={styles.specValue}>{row.value}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}

        <View style={styles.selectorBlock}>
          <Text style={styles.selectorLabel}>Qty</Text>
          <View style={styles.qtyRow}>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => handleQtyStep(-1)}>
              <Text style={styles.qtyBtnText}>−</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.qtyInput}
              value={qty}
              onChangeText={t => { setQty(t.replace(/[^0-9]/g, '') || '1'); setAdded(false); }}
              keyboardType="number-pad"
              textAlign="center"
            />
            <TouchableOpacity style={styles.qtyBtn} onPress={() => handleQtyStep(1)}>
              <Text style={styles.qtyBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
          <Text style={styles.resetText}>Reset</Text>
        </TouchableOpacity>
        {!added ? (
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.addBtn}>
            <TouchableOpacity
              style={styles.addBtnInner}
              onPress={() => {
                dispatch(addToCart({
                  productId: String(product.id ?? product.name),
                  productName: product.name,
                  productColor: product.color ?? '#f0ebe5',
                  productImage: product.imageUri ?? product.images?.[0] ?? product.image_url ?? undefined,
                  variantSku: selectedVariantSku || selectedVariant?.variant_sku || '',
                  metal: selectedMetal || selectedVariant?.metal_type || selectedVariant?.metal || 'N/A',
                  quality: selectedQuality || 'N/A',
                  weight: selectedVariant?.weight || 'N/A',
                  qty: parseInt(qty, 10) || 1,
                }));
                setAdded(true);
              }}>
              <Text style={styles.addBtnText}>Add Item</Text>
            </TouchableOpacity>
          </LinearGradient>
        ) : (
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.addBtn}>
            <TouchableOpacity style={styles.addBtnInner} onPress={() => navigate('cart', {store})}>
              <Text style={styles.addBtnText}>View Cart</Text>
            </TouchableOpacity>
          </LinearGradient>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: isTablet ? 24 : 20,
    paddingBottom: 8,
  },
  backBtn: {
    width: ICON_BTN_SIZE, height: ICON_BTN_SIZE, borderRadius: 100, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  rightBtns: {flexDirection: 'row', gap: 8},
  iconBtn: {
    width: ICON_BTN_SIZE, height: ICON_BTN_SIZE, borderRadius: 100, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  cartBtn: {
    borderRadius: 100,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  cartBtnInner: {
    height: ICON_BTN_SIZE, paddingHorizontal: 14, borderRadius: 100, backgroundColor: '#ef9121',
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  cartBadge: {
    width: 16, height: 16, borderRadius: 8, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
  },
  cartBadgeText: {fontSize: 10, fontWeight: '700', color: '#ef9121'},
  scroll: {paddingBottom: 100},
  imageScrollView: {width: PRODUCT_IMG_WIDTH, alignSelf: 'center'},
  productImg: {
    width: PRODUCT_IMG_WIDTH,
    alignSelf: 'center',
    height: PRODUCT_IMG_HEIGHT,
    borderRadius: 24,
    marginTop: 8,
    marginHorizontal: isTablet ? 0 : 24,
  },
  dotsRow: {flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12},
  dot: {width: 8, height: 8, borderRadius: 4, backgroundColor: '#e0e0e0'},
  dotActive: {width: 20, backgroundColor: '#ef9121'},
  infoBlock: {paddingHorizontal: HORIZONTAL_PADDING, marginTop: 20},
  productName: {fontSize: rf(24), fontWeight: '700', color: '#525252', letterSpacing: -0.5},
  productPrice: {fontSize: rf(18), fontWeight: '700', color: '#ef9121', marginTop: 4},
  productDesc: {fontSize: rf(13), color: '#a3a3a3', marginTop: 8, lineHeight: isTablet ? 24 : 20},
  loadingWrap: {paddingVertical: 24, alignItems: 'center'},
  selectorBlock: {paddingHorizontal: HORIZONTAL_PADDING, marginTop: 24},
  selectorLabel: {fontSize: rf(14), fontWeight: '700', color: '#525252', marginBottom: 10},
  pillsRow: {gap: 8, paddingRight: 8},
  pillsWrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  pill: {
    paddingHorizontal: isTablet ? 20 : 16, paddingVertical: isTablet ? 10 : 8, borderRadius: 100,
    backgroundColor: 'white', borderWidth: 1.5, borderColor: '#e8e8e8',
  },
  pillActive: {backgroundColor: '#fdf4e3', borderColor: '#ef9121'},
  pillText: {fontSize: rf(13), fontWeight: '600', color: '#a3a3a3'},
  pillTextActive: {color: '#ef9121'},
  bottomSpacer: {height: 16},
  actionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 12,
    padding: isTablet ? 20 : 16,
    paddingBottom: isTablet ? 28 : 24,
    backgroundColor: 'white',
    borderTopWidth: 1, borderTopColor: '#f5f5f5',
  },
  resetBtn: {
    flex: 1, paddingVertical: isTablet ? 16 : 14, borderRadius: 100,
    backgroundColor: '#f2f2f2', alignItems: 'center',
  },
  resetText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  addBtn: {flex: 2, borderRadius: 100},
  addBtnInner: {paddingVertical: isTablet ? 16 : 14, alignItems: 'center'},
  addBtnText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
  qtyRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  qtyBtn: {
    width: isTablet ? 48 : 40,
    height: isTablet ? 48 : 40,
    borderRadius: 100,
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: '#e8e8e8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {fontSize: rf(20), fontWeight: '600', color: '#525252', lineHeight: isTablet ? 28 : 24},
  qtyInput: {
    width: isTablet ? 80 : 64,
    height: isTablet ? 48 : 40,
    backgroundColor: 'white',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#ef9121',
    fontSize: rf(16),
    fontWeight: '700',
    color: '#525252',
    textAlign: 'center',
  },
  variantPill: {
    paddingHorizontal: isTablet ? 16 : 14,
    paddingVertical: isTablet ? 10 : 8,
    borderRadius: 14,
    backgroundColor: 'white',
    borderWidth: 1.5,
    borderColor: '#e8e8e8',
    alignItems: 'center',
    minWidth: isTablet ? 90 : 76,
  },
  variantPillActive: {backgroundColor: '#fdf4e3', borderColor: '#ef9121'},
  variantPillSku: {fontSize: rf(11), fontWeight: '700', color: '#a3a3a3', letterSpacing: 0.3},
  variantPillSkuActive: {color: '#ef9121'},
  variantPillLabel: {fontSize: rf(11), color: '#a3a3a3', marginTop: 2},
  variantPillLabelActive: {color: '#c97a1a'},
  specsCard: {
    marginHorizontal: HORIZONTAL_PADDING,
    marginTop: 20,
    backgroundColor: 'white',
    borderRadius: isTablet ? 20 : 16,
    padding: isTablet ? 20 : 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  specsTitle: {fontSize: rf(13), fontWeight: '700', color: '#525252', marginBottom: 12},
  specsGrid: {gap: 0},
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  specLabel: {fontSize: rf(12), color: '#a3a3a3', fontWeight: '500', flex: 1},
  specValue: {fontSize: rf(12), color: '#525252', fontWeight: '600', flex: 1, textAlign: 'right'},
  specRowFull: {paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f5f5f5'},
  specValueFull: {fontSize: rf(12), color: '#525252', fontWeight: '500', marginTop: 4, lineHeight: 18},
});
