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
const COUNTS = ['1', '2', '3', '4', '5'];

interface Props extends NavProps {}

export default function ProductDetailScreen({navigate, goBack, params}: Props) {
  const product = params?.product ?? {id: '', name: "Sun's Crown Ring", sub: 'Jewellery', color: '#f0ebe5'};
  const store = params?.store ?? null;

  const dispatch = useAppDispatch();
  const cartCount = useAppSelector(selectCartCount);
  const productId = String(product.id ?? '');
  const variants = useAppSelector(selectProductVariants(productId));
  const variantsLoading = useAppSelector(selectVariantsLoading);

  useEffect(() => {
    if (productId && variants.length === 0) {
      dispatch(fetchProductVariants(productId));
    }
  }, [productId]);

  const metals = useMemo(() => {
    if (variants.length > 0) {
      return [...new Set(variants.map(v => v.metal).filter(Boolean))] as string[];
    }
    return FALLBACK_METALS;
  }, [variants]);

  const [selectedMetal, setSelectedMetal] = useState('');
  const [selectedQuality, setSelectedQuality] = useState('');
  const [selectedCount, setSelectedCount] = useState('1');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (metals.length > 0 && !selectedMetal) {
      setSelectedMetal(metals[0]);
    }
  }, [metals]);

  const qualitiesForMetal = useMemo(() => {
    if (variants.length > 0) {
      return [...new Set(
        variants.filter(v => v.metal === selectedMetal).map(v => v.quality).filter(Boolean),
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
    () => variants.find(v => v.metal === selectedMetal && v.quality === selectedQuality),
    [variants, selectedMetal, selectedQuality],
  );

  const handleMetalSelect = (metal: string) => {
    setSelectedMetal(metal);
    setAdded(false);
  };

  const handleReset = () => {
    setSelectedMetal(metals[0] ?? '');
    setSelectedQuality(qualitiesForMetal[0] ?? '');
    setSelectedCount('1');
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
        {(product.imageUri || product.images?.[0] || product.image_url) ? (
          <Image
            source={{uri: product.imageUri ?? product.images?.[0] ?? product.image_url}}
            style={styles.productImg}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.productImg, {backgroundColor: product.color ?? '#f0ebe5'}]} />
        )}

        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={[styles.dot, i === 0 && styles.dotActive]} />
          ))}
        </View>

        <View style={styles.infoBlock}>
          <Text style={styles.productName}>{product.name}</Text>
          {selectedVariant?.price != null && (
            <Text style={styles.productPrice}>
              ₹{selectedVariant.price.toLocaleString('en-IN')}
            </Text>
          )}
          <Text style={styles.productDesc}>
            A beautifully crafted piece featuring premium quality materials and intricate design details, perfect for special occasions.
          </Text>
        </View>

        {variantsLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color="#ef9121" />
          </View>
        ) : (
          <>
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
                      onPress={() => setSelectedQuality(q)}
                      style={[styles.pill, selectedQuality === q && styles.pillActive]}>
                      <Text style={[styles.pillText, selectedQuality === q && styles.pillTextActive]}>{q}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {selectedVariant?.weight != null && (
              <View style={styles.selectorBlock}>
                <Text style={styles.selectorLabel}>Weight</Text>
                <Text style={styles.variantDetail}>{selectedVariant.weight}</Text>
              </View>
            )}
          </>
        )}

        <View style={styles.selectorBlock}>
          <Text style={styles.selectorLabel}>Count</Text>
          <View style={styles.pillsWrap}>
            {COUNTS.map(c => (
              <TouchableOpacity
                key={c}
                onPress={() => setSelectedCount(c)}
                style={[styles.pill, selectedCount === c && styles.pillActive]}>
                <Text style={[styles.pillText, selectedCount === c && styles.pillTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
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
                  metal: selectedMetal || 'N/A',
                  quality: selectedQuality || 'N/A',
                  weight: selectedVariant?.weight ?? '5g',
                  qty: parseInt(selectedCount, 10) || 1,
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
  variantDetail: {fontSize: rf(14), color: '#525252', fontWeight: '600'},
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
});
