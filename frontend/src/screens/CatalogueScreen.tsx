import React, {useEffect, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import {NavProps} from '../../App';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {fetchProducts, selectProducts, selectProductsLoading} from '../store/slices/productsSlice';
import {selectCartCount} from '../store/slices/cartSlice';

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ChevronRightIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
const CartIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CARD_COLORS = ['#f0ebe5', '#ece8e0', '#e8e4dc', '#e8f0e8', '#f0f0e0', '#e8e8f0', '#f0e8f0', '#e0f0f0'];

interface Props {
  navigate: NavProps['navigate'];
  goBack?: () => void;
}

export default function CatalogueScreen({navigate, goBack}: Props) {
  const dispatch = useAppDispatch();
  const allProducts = useAppSelector(selectProducts);
  const loading = useAppSelector(selectProductsLoading);
  const cartCount = useAppSelector(selectCartCount);

  useEffect(() => {
    if (allProducts.length === 0) {
      dispatch(fetchProducts({}));
    }
  }, []);

  const categories = useMemo(() => {
    const map: Record<string, number> = {};
    const imageMap: Record<string, string> = {};
    allProducts.forEach(p => {
      const cat = p.category ?? 'Other';
      map[cat] = (map[cat] ?? 0) + 1;
      if (!imageMap[cat]) {
        const uri = p.images?.[0] ?? p.image_url ?? null;
        if (uri) {imageMap[cat] = uri;}
      }
    });
    return Object.entries(map).map(([name, count], idx) => ({
      id: String(idx),
      name,
      count,
      color: CARD_COLORS[idx % CARD_COLORS.length],
      imageUri: imageMap[name] ?? null,
    }));
  }, [allProducts]);

  const featuredProducts = useMemo(() => allProducts.slice(0, 6), [allProducts]);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.pageTitle}>Catalogue</Text>
        <View style={styles.rightBtns}>
          <TouchableOpacity style={styles.iconBtn}><SearchIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}><BellIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigate('cart', {})}>
            <CartIcon />
            {cartCount > 0 && (
              <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{cartCount}</Text></View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {loading && allProducts.length === 0 ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#ef9121" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Featured Products */}
          {featuredProducts.length > 0 && (
            <View style={styles.section}>
              <TouchableOpacity style={styles.sectionHeader} onPress={() => navigate('productList', {})}>
                <Text style={styles.sectionTitle}>All Products</Text>
                <ChevronRightIcon />
              </TouchableOpacity>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
                {featuredProducts.map((item, idx) => (
                  <TouchableOpacity
                    key={String(item.product_id)}
                    style={[styles.productCard, {width: 160}]}
                    onPress={() => navigate('productList', {category: item.category ?? undefined})}>
                    {(item.images?.[0] ?? item.image_url) ? (
                      <Image source={{uri: item.images?.[0] ?? item.image_url!}} style={styles.productImg} resizeMode="cover" />
                    ) : (
                      <View style={[styles.productImg, {backgroundColor: CARD_COLORS[idx % CARD_COLORS.length]}]} />
                    )}
                    <View style={styles.productInfo}>
                      <Text style={styles.productName} numberOfLines={1}>{item.product_name}</Text>
                      <Text style={styles.productSub}>{item.category ?? 'Jewellery'}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Shop by Category */}
          {categories.length > 0 && (
            <View style={styles.section}>
              <TouchableOpacity style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Shop by Category</Text>
                <ChevronRightIcon />
              </TouchableOpacity>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
                {categories.map(item => (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.metalCard, {width: 148}]}
                    onPress={() => navigate('productList', {category: item.name})}>
                    {item.imageUri ? (
                      <Image source={{uri: item.imageUri}} style={styles.metalImg} resizeMode="cover" />
                    ) : (
                      <View style={[styles.metalImg, {backgroundColor: item.color}]} />
                    )}
                    <View style={styles.metalInfo}>
                      <Text style={styles.metalName}>{item.name}</Text>
                      <Text style={styles.metalCount}>{item.count} items</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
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
  pageTitle: {fontSize: rf(32), fontWeight: '700', color: '#525252', letterSpacing: -1},
  scroll: {paddingBottom: 24},
  section: {marginBottom: 8},
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: HORIZONTAL_PADDING,
    marginBottom: 12,
  },
  sectionTitle: {fontSize: rf(16), fontWeight: '700', color: '#a3a3a3'},
  carousel: {paddingLeft: HORIZONTAL_PADDING, paddingRight: 8, gap: isTablet ? 20 : 16, paddingBottom: 4},
  productCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 28 : 24,
    padding: isTablet ? 10 : 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  productImg: {height: isTablet ? 160 : 120, borderRadius: 16, marginBottom: 4},
  productInfo: {padding: 4},
  productName: {fontSize: rf(15), fontWeight: '700', color: '#525252'},
  productSub: {fontSize: rf(12), color: '#a3a3a3', marginTop: 2},
  productPrice: {fontSize: rf(15), fontWeight: '700', color: '#525252', textAlign: 'right', marginTop: 4},
  metalCard: {
    backgroundColor: 'white',
    borderRadius: isTablet ? 28 : 24,
    borderTopLeftRadius: isTablet ? 80 : 72,
    borderTopRightRadius: isTablet ? 80 : 72,
    padding: isTablet ? 10 : 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  metalImg: {height: isTablet ? 160 : 120, borderRadius: 16, borderTopLeftRadius: isTablet ? 72 : 64, borderTopRightRadius: isTablet ? 72 : 64, marginBottom: 4},
  metalInfo: {padding: 4},
  metalName: {fontSize: rf(15), fontWeight: '700', color: '#525252', textAlign: 'center'},
  metalCount: {fontSize: rf(11), color: '#a3a3a3', textAlign: 'center', marginTop: 2},
  loadingWrap: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  cartBadge: {
    position: 'absolute', top: -4, right: -4,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: '#ef9121', alignItems: 'center', justifyContent: 'center',
  },
  cartBadgeText: {fontSize: 9, fontWeight: '700', color: 'white'},
  crystalCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    borderTopRightRadius: 72,
    borderBottomLeftRadius: 36,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  crystalImg: {height: 120, borderRadius: 2, borderTopRightRadius: 64, borderBottomLeftRadius: 24, marginBottom: 4},
});
