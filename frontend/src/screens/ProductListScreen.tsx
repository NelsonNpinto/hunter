import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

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
const MinusIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M5 12h14" stroke="#ef9121" strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);
const PlusIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke="#ef9121" strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);

const METAL_COLORS = ['#e8c84a', '#b8b8c0', '#c8ccd4', '#d8a8a0'];

const PRODUCTS = [
  {id: '1', name: "Sun's Crown Ring", sub: '4 options available', color: '#f0ebe5'},
  {id: '2', name: 'Oval Diamond Ring', sub: '4 options available', color: '#ece8e0'},
  {id: '3', name: 'Blue Moon Ring', sub: '3 options available', color: '#e8e4f0'},
  {id: '4', name: 'Rose Bud Ring', sub: '5 options available', color: '#f0e8e8'},
];

interface ProductCardProps {
  product: typeof PRODUCTS[0];
  onTakeOrder: () => void;
  navigate: NavProps['navigate'];
}

function ProductCard({product, onTakeOrder, navigate}: ProductCardProps) {
  const [qty, setQty] = useState(0);

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={() => navigate('productDetail', {product})}>
        <View style={[styles.cardImg, {backgroundColor: product.color}]} />
      </TouchableOpacity>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{product.name}</Text>
        <Text style={styles.cardSub}>{product.sub}</Text>
      </View>
      <View style={styles.metalRow}>
        {METAL_COLORS.map((c, i) => (
          <View key={i} style={[styles.metalDot, {backgroundColor: c}]} />
        ))}
      </View>
      <View style={styles.cardActions}>
        {qty === 0 ? (
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.takeOrderBtn}>
            <TouchableOpacity style={styles.takeOrderBtnInner} onPress={() => {setQty(1); onTakeOrder();}}>
              <Text style={styles.takeOrderText}>Take Order</Text>
            </TouchableOpacity>
          </LinearGradient>
        ) : (
          <View style={styles.stepperRow}>
            <TouchableOpacity style={styles.discardBtn} onPress={() => setQty(0)}>
              <Text style={styles.discardText}>Discard</Text>
            </TouchableOpacity>
            <View style={styles.stepper}>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setQty(q => Math.max(0, q - 1))}>
                <View style={styles.stepBtnInner}><MinusIcon /></View>
              </TouchableOpacity>
              <Text style={styles.stepQty}>{qty}</Text>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setQty(q => q + 1)}>
                <View style={styles.stepBtnInner}><PlusIcon /></View>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

interface Props extends NavProps {}

export default function ProductListScreen({navigate, goBack, params}: Props) {
  const category = params?.category ?? 'Rings';

  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>
        <View style={styles.rightBtns}>
          <TouchableOpacity style={styles.iconBtn}><SearchIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}><BellIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.cartBtn} onPress={() => navigate('cart', {})}>
            <View style={styles.cartBtnInner}>
              <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>2</Text></View>
            </View>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.pageTitle}>{category}</Text>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {PRODUCTS.map(p => (
          <ProductCard
            key={p.id}
            product={p}
            navigate={navigate}
            onTakeOrder={() => {}}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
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
    width: 40,
    height: 40,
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
    height: 40,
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
  pageTitle: {fontSize: 32, fontWeight: '700', color: '#525252', paddingHorizontal: 24, marginBottom: 16, letterSpacing: -1},
  scroll: {paddingHorizontal: 24, paddingBottom: 24, gap: 20},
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
  cardImg: {height: 140, borderRadius: 16, marginBottom: 4},
  cardInfo: {padding: 4},
  cardName: {fontSize: 16, fontWeight: '700', color: '#525252'},
  cardSub: {fontSize: 12, color: '#a3a3a3', marginTop: 2},
  metalRow: {flexDirection: 'row', gap: 4, paddingHorizontal: 4, paddingVertical: 6},
  metalDot: {width: 20, height: 20, borderRadius: 10},
  cardActions: {paddingHorizontal: 4, paddingBottom: 4},
  takeOrderBtn: {borderRadius: 100},
  takeOrderBtnInner: {paddingVertical: 12, alignItems: 'center'},
  takeOrderText: {fontSize: 14, fontWeight: '700', color: 'white'},
  stepperRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  discardBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 100,
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
  },
  discardText: {fontSize: 14, fontWeight: '700', color: '#525252'},
  stepper: {flex: 1.2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  stepBtn: {},
  stepBtnInner: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepQty: {fontSize: 24, fontWeight: '700', color: '#525252'},
});
