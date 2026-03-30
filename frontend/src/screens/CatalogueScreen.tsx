import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

const {width} = Dimensions.get('window');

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

const BESTSELLERS = [
  {id: '1', name: 'Diamond Ring', sub: '18k Platinum, 0.2 ct', price: '₹5,00,000', color: '#f0ebe5'},
  {id: '2', name: 'Platinum Necklace', sub: '18k Platinum, 4.2 ct', price: '₹50,00,000', color: '#ece8e0'},
  {id: '3', name: 'Leaf Earrings', sub: '3 variants', price: '₹2,50,000', color: '#e8e4dc'},
];

const METALS = [
  {id: '1', name: 'Gold', color: '#f0d080'},
  {id: '2', name: 'Silver', color: '#d0d0d8'},
  {id: '3', name: 'Platinum', color: '#c8ccd4'},
  {id: '4', name: 'Bronze', color: '#c8a870'},
];

const COLLECTIONS = [
  {id: '1', name: 'Chains', color: '#e8e0d0'},
  {id: '2', name: 'Pendants', color: '#e0d8c8'},
  {id: '3', name: 'Bracelet', color: '#e4dcd0'},
];

const CRYSTALS = [
  {id: '1', name: 'Ruby', color: '#f0d0d0'},
  {id: '2', name: 'Emerald', color: '#c8e0d0'},
  {id: '3', name: 'Diamond', color: '#e0e4f0'},
  {id: '4', name: 'Sapphire', color: '#d0d8f0'},
];

interface Props {
  navigate: NavProps['navigate'];
}

export default function CatalogueScreen({navigate}: Props) {
  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn}>
          <ChevronLeftIcon />
        </TouchableOpacity>
        <View style={styles.rightBtns}>
          <TouchableOpacity style={styles.iconBtn}><SearchIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}><BellIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}><CartIcon /></TouchableOpacity>
        </View>
      </View>
      <Text style={styles.pageTitle}>Catalogue</Text>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Bestseller */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Bestseller</Text>
            <ChevronRightIcon />
          </TouchableOpacity>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {BESTSELLERS.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[styles.productCard, {width: 160}]}
                onPress={() => navigate('productList', {category: 'Bestseller'})}>
                <View style={[styles.productImg, {backgroundColor: item.color}]} />
                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{item.name}</Text>
                  <Text style={styles.productSub}>{item.sub}</Text>
                  <Text style={styles.productPrice}>{item.price}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Shop by Metal */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Shop by Metal</Text>
            <ChevronRightIcon />
          </TouchableOpacity>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {METALS.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[styles.metalCard, {width: 148}]}
                onPress={() => navigate('productList', {category: item.name})}>
                <View style={[styles.metalImg, {backgroundColor: item.color}]} />
                <View style={styles.metalInfo}>
                  <Text style={styles.metalName}>{item.name}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Shop by Collections */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Shop by Collections</Text>
            <ChevronRightIcon />
          </TouchableOpacity>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {COLLECTIONS.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[styles.productCard, {width: 148}]}
                onPress={() => navigate('productList', {category: item.name})}>
                <View style={[styles.productImg, {backgroundColor: item.color}]} />
                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{item.name}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Shop by Crystals */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Shop by Crystals</Text>
            <ChevronRightIcon />
          </TouchableOpacity>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {CRYSTALS.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[styles.crystalCard, {width: 148}]}
                onPress={() => navigate('productList', {category: item.name})}>
                <View style={[styles.crystalImg, {backgroundColor: item.color}]} />
                <View style={styles.metalInfo}>
                  <Text style={styles.metalName}>{item.name}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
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
  pageTitle: {fontSize: 32, fontWeight: '700', color: '#525252', paddingHorizontal: 24, marginBottom: 16, letterSpacing: -1},
  scroll: {paddingBottom: 24},
  section: {marginBottom: 8},
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  sectionTitle: {fontSize: 16, fontWeight: '700', color: '#a3a3a3'},
  carousel: {paddingLeft: 24, paddingRight: 8, gap: 16, paddingBottom: 4},
  productCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  productImg: {height: 120, borderRadius: 16, marginBottom: 4},
  productInfo: {padding: 4},
  productName: {fontSize: 15, fontWeight: '700', color: '#525252'},
  productSub: {fontSize: 12, color: '#a3a3a3', marginTop: 2},
  productPrice: {fontSize: 15, fontWeight: '700', color: '#525252', textAlign: 'right', marginTop: 4},
  metalCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    borderTopLeftRadius: 72,
    borderTopRightRadius: 72,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  metalImg: {height: 120, borderRadius: 16, borderTopLeftRadius: 64, borderTopRightRadius: 64, marginBottom: 4},
  metalInfo: {padding: 4},
  metalName: {fontSize: 15, fontWeight: '700', color: '#525252', textAlign: 'center'},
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
