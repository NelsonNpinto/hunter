import React, {useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, SCREEN_W, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {fetchProducts, selectProducts, selectProductsLoading} from '../store/slices/productsSlice';
import {selectCartCount} from '../store/slices/cartSlice';
import {Product} from '../services/api';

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

const CARD_COLORS = ['#f0ebe5', '#ece8e0', '#e8e4f0', '#f0e8e8', '#e8f0e8', '#f0f0e0', '#e8e8f0', '#f0e8f0'];
const METAL_COLORS = ['#e8c84a', '#b8b8c0', '#c8ccd4', '#d8a8a0'];

interface ProductCardProps {
  product: Product;
  cardColor: string;
  store: any;
  navigate: NavProps['navigate'];
}

function ProductCard({product, cardColor, store, navigate}: ProductCardProps) {
  const productForNav = {
    id: String(product.product_id),
    name: product.product_name,
    sub: product.category ?? 'Jewellery',
    color: cardColor,
    design_code: product.design_code,
    image_url: product.image_url,
  };

  return (
    <View style={[styles.card, isTablet && styles.cardTablet]}>
      <TouchableOpacity onPress={() => navigate('productDetail', {product: productForNav, store})}>
        <View style={[styles.cardImg, {backgroundColor: cardColor}]} />
      </TouchableOpacity>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{product.product_name}</Text>
        <Text style={styles.cardSub}>{product.category ?? 'Jewellery'}</Text>
      </View>
      <View style={styles.metalRow}>
        {METAL_COLORS.map((c, i) => (
          <View key={i} style={[styles.metalDot, {backgroundColor: c}]} />
        ))}
      </View>
      <View style={styles.cardActions}>
        <LinearGradient
          colors={['#db8310', '#f8d57c']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={styles.takeOrderBtn}>
          <TouchableOpacity
            style={styles.takeOrderBtnInner}
            onPress={() => navigate('productDetail', {product: productForNav, store})}>
            <Text style={styles.takeOrderText}>Take Order</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </View>
  );
}

interface Props extends NavProps {}

export default function ProductListScreen({navigate, goBack, params}: Props) {
  const category = params?.category ?? null;
  const store = params?.store ?? null;
  const dispatch = useAppDispatch();
  const allProducts = useAppSelector(selectProducts);
  const loading = useAppSelector(selectProductsLoading);
  const cartCount = useAppSelector(selectCartCount);

  useEffect(() => {
    if (allProducts.length === 0) {
      dispatch(fetchProducts());
    }
  }, []);

  const products = category
    ? allProducts.filter(p => p.category?.toLowerCase() === category.toLowerCase())
    : allProducts;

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
      <Text style={styles.pageTitle}>{category ?? 'All Products'}</Text>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#ef9121" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {products.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No products found.</Text>
            </View>
          ) : isTablet ? (
            <View style={styles.tabletGrid}>
              {products.map((p, idx) => (
                <ProductCard
                  key={String(p.product_id)}
                  product={p}
                  cardColor={CARD_COLORS[idx % CARD_COLORS.length]}
                  store={store}
                  navigate={navigate}
                />
              ))}
            </View>
          ) : (
            products.map((p, idx) => (
              <ProductCard
                key={String(p.product_id)}
                product={p}
                cardColor={CARD_COLORS[idx % CARD_COLORS.length]}
                store={store}
                navigate={navigate}
              />
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const TABLET_CARD_WIDTH = (SCREEN_W - HORIZONTAL_PADDING * 2 - 20) / 2;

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
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: 100,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  rightBtns: {flexDirection: 'row', gap: 8},
  iconBtn: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: 100,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cartBtn: {
    borderRadius: 100,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cartBtnInner: {
    height: ICON_BTN_SIZE,
    paddingHorizontal: 14,
    borderRadius: 100,
    backgroundColor: '#ef9121',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cartBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {fontSize: 10, fontWeight: '700', color: '#ef9121'},
  pageTitle: {fontSize: rf(32), fontWeight: '700', color: '#525252', paddingHorizontal: HORIZONTAL_PADDING, marginBottom: 16, letterSpacing: -1},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 24, gap: 20},
  tabletGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardTablet: {
    width: TABLET_CARD_WIDTH,
  },
  cardImg: {height: isTablet ? 200 : 140, borderRadius: 16, marginBottom: 4},
  cardInfo: {padding: 4},
  cardName: {fontSize: rf(16), fontWeight: '700', color: '#525252'},
  cardSub: {fontSize: rf(12), color: '#a3a3a3', marginTop: 2},
  metalRow: {flexDirection: 'row', gap: 4, paddingHorizontal: 4, paddingVertical: 6},
  metalDot: {width: isTablet ? 24 : 20, height: isTablet ? 24 : 20, borderRadius: 12},
  cardActions: {paddingHorizontal: 4, paddingBottom: 4},
  takeOrderBtn: {borderRadius: 100},
  takeOrderBtnInner: {paddingVertical: isTablet ? 14 : 12, alignItems: 'center'},
  takeOrderText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
  loadingWrap: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  emptyWrap: {alignItems: 'center', paddingTop: 60},
  emptyText: {fontSize: rf(16), color: '#a3a3a3'},
});
