import React, {useEffect, useState, useCallback, useRef, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Image,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, SCREEN_W, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppSelector} from '../store/hooks';
import {selectCartCount} from '../store/slices/cartSlice';
import {Product, productsApi} from '../services/api';

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ChevronRightIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
  const imageUri = product.images?.[0] ?? product.image_url ?? null;
  const productForNav = {
    id: String(product.product_id),
    name: product.product_name,
    sub: product.category ?? 'Jewellery',
    color: cardColor,
    design_code: product.design_code,
    image_url: product.image_url,
    images: product.images,
    imageUri,
  };

  return (
    <View style={[styles.card, isTablet && styles.cardTablet]}>
      <TouchableOpacity onPress={() => navigate('productDetail', {product: productForNav, store})}>
        {imageUri ? (
          <Image source={{uri: imageUri}} style={styles.cardImg} resizeMode="cover" />
        ) : (
          <View style={[styles.cardImg, {backgroundColor: cardColor}]} />
        )}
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

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  loading: boolean;
}

function PaginationBar({currentPage, totalPages, onPageChange, loading}: PaginationBarProps) {
  const getPageNumbers = (): (number | '...')[] => {
    if (totalPages <= 7) {
      return Array.from({length: totalPages}, (_, i) => i + 1);
    }
    const pages: (number | '...')[] = [1];
    if (currentPage > 3) {pages.push('...');}
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) {pages.push(i);}
    if (currentPage < totalPages - 2) {pages.push('...');}
    pages.push(totalPages);
    return pages;
  };
  const pages = getPageNumbers();
  return (
    <View style={paginationStyles.wrapper}>
      <TouchableOpacity
        style={[paginationStyles.arrowBtn, (currentPage === 1 || loading) && paginationStyles.arrowDisabled]}
        onPress={() => !loading && currentPage > 1 && onPageChange(currentPage - 1)}
        disabled={currentPage === 1 || loading}>
        <ChevronLeftIcon />
      </TouchableOpacity>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={paginationStyles.pages} style={paginationStyles.pagesScroll}>
        {pages.map((p, idx) =>
          p === '...' ? (
            <Text key={`e${idx}`} style={paginationStyles.ellipsis}>···</Text>
          ) : (
            <TouchableOpacity
              key={String(p)}
              style={[paginationStyles.pageBtn, p === currentPage && paginationStyles.pageBtnActive]}
              onPress={() => typeof p === 'number' && p !== currentPage && onPageChange(p)}
              disabled={loading}>
              <Text style={[paginationStyles.pageBtnTxt, p === currentPage && paginationStyles.pageBtnTxtActive]}>
                {p}
              </Text>
            </TouchableOpacity>
          ),
        )}
      </ScrollView>
      <TouchableOpacity
        style={[paginationStyles.arrowBtn, (currentPage === totalPages || loading) && paginationStyles.arrowDisabled]}
        onPress={() => !loading && currentPage < totalPages && onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages || loading}>
        <ChevronRightIcon />
      </TouchableOpacity>
    </View>
  );
}

interface Props extends NavProps {}

export default function ProductListScreen({navigate, goBack, params}: Props) {
  const category: string | null = params?.category ?? null;
  const store = params?.store ?? null;
  const cartCount = useAppSelector(selectCartCount);

  const [rawItems, setRawItems] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const isFetching = useRef(false);
  const flatListRef = useRef<FlatList>(null);

  const products = useMemo(() => {
    let items = category
      ? rawItems.filter(p => p.category?.toLowerCase() === category.toLowerCase())
      : rawItems;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        p =>
          p.product_name?.toLowerCase().includes(q) ||
          p.design_code?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q),
      );
    }
    return items;
  }, [rawItems, category, searchQuery]);

  const loadPage = useCallback(async (pageNum: number, reset = false) => {
    if (isFetching.current) {return;}
    isFetching.current = true;
    if (reset) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    try {
      const res = await productsApi.list(pageNum, 20);
      const data = res.data;
      setRawItems(prev => reset ? data.items : [...prev, ...data.items]);
      setPage(data.page);
      setTotal(data.total);
      setHasMore(data.page < data.pages);
      setTotalPages(data.pages);
    } catch (_) {
    } finally {
      setLoading(false);
      setLoadingMore(false);
      isFetching.current = false;
    }
  }, []);

  useEffect(() => {
    setRawItems([]);
    setPage(1);
    setHasMore(true);
    setSearchQuery('');
    loadPage(1, true);
  }, [category]);

  useEffect(() => {
    if (category && !loading && !loadingMore && hasMore && products.length < 10) {
      loadPage(page + 1, false);
    }
  }, [products.length, category, loading, loadingMore, hasMore, page, loadPage]);

  const handleEndReached = useCallback(() => {
    if (category && hasMore && !loadingMore && !loading) {
      loadPage(page + 1, false);
    }
  }, [category, hasMore, loadingMore, loading, page, loadPage]);

  const handlePageChange = useCallback((newPage: number) => {
    loadPage(newPage, true);
    flatListRef.current?.scrollToOffset({offset: 0, animated: true});
  }, [loadPage]);

  const renderItem = useCallback(({item, index}: {item: Product; index: number}) => (
    <ProductCard
      product={item}
      cardColor={CARD_COLORS[index % CARD_COLORS.length]}
      store={store}
      navigate={navigate}
    />
  ), [store, navigate]);

  const renderFooter = useCallback(() => {
    if (!loadingMore) {return null;}
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#ef9121" />
      </View>
    );
  }, [loadingMore]);

  const searchBar = useMemo(() => (
    <View style={styles.searchBar}>
      <View style={styles.searchInner}>
        <SearchIcon />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products, codes..."
          placeholderTextColor="#b0b0b0"
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
          autoCorrect={false}
          autoCapitalize="none"
        />
      </View>
    </View>
  ), [searchQuery]);

  const displayTotal = searchQuery.trim() ? products.length : total;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>
        <View style={styles.rightBtns}>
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
      <Text style={styles.pageTitle}>
        {category ?? 'All Products'}
        {displayTotal > 0 && <Text style={styles.pageTitleCount}> ({displayTotal})</Text>}
      </Text>

      {!category && searchBar}

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#ef9121" />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={products}
          keyExtractor={item => String(item.product_id)}
          style={styles.list}
          numColumns={isTablet ? 2 : 1}
          key={isTablet ? 'tablet' : 'phone'}
          contentContainerStyle={isTablet ? styles.tabletGridContent : styles.scroll}
          columnWrapperStyle={isTablet ? styles.tabletRow : undefined}
          renderItem={renderItem}
          onEndReached={category ? handleEndReached : undefined}
          onEndReachedThreshold={0.5}
          onScrollEndDrag={category ? handleEndReached : undefined}
          ListFooterComponent={category ? renderFooter : undefined}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>
                {searchQuery.trim() ? 'No products match your search.' : 'No products found.'}
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
      {!category && totalPages > 1 && (
        <PaginationBar
          currentPage={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          loading={loading}
        />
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
  pageTitleCount: {fontSize: rf(20), fontWeight: '400', color: '#a3a3a3', letterSpacing: 0},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 24, gap: 20},
  tabletGridContent: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 24},
  tabletRow: {gap: 20, marginBottom: 20},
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
  list: {flex: 1},
  loadingWrap: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  emptyWrap: {alignItems: 'center', paddingTop: 60},
  emptyText: {fontSize: rf(16), color: '#a3a3a3'},
  footerLoader: {paddingVertical: 20, alignItems: 'center'},
  searchBar: {
    paddingHorizontal: HORIZONTAL_PADDING,
    marginBottom: 12,
  },
  searchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: isTablet ? 14 : 10,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    fontSize: rf(15),
    color: '#525252',
    padding: 0,
    margin: 0,
  },
});

const paginationStyles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingVertical: 12,
    backgroundColor: '#f2f2f2',
    borderTopWidth: 1,
    borderTopColor: '#e8e8e8',
    gap: 8,
  },
  arrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  arrowDisabled: {opacity: 0.4},
  pagesScroll: {flex: 1},
  pages: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  pageBtn: {
    minWidth: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  pageBtnActive: {backgroundColor: '#ef9121'},
  pageBtnTxt: {fontSize: rf(13), fontWeight: '600', color: '#525252'},
  pageBtnTxtActive: {color: 'white'},
  ellipsis: {fontSize: rf(13), color: '#a3a3a3', paddingHorizontal: 4},
});
