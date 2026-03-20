import React, {useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Dimensions, Image} from 'react-native';
import Svg, {Path, Circle, Defs, LinearGradient as SvgLinearGradient, Stop} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

const {width} = Dimensions.get('window');
const IMAGE_HEIGHT = (width - 48) * 130 / 326;

const BackIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ArrowIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M7 17L17 7M17 7H7M17 7v10" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const PlusIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke="white" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

const MinusIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M5 12h14" stroke="#db8310" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

const SearchIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const metalColors: Record<string, {from: string; to: string}> = {
  Gold: {from: '#f8d57c', to: '#ef9921'},
  Silver: {from: '#f7f7f7', to: '#a3a3a3'},
  Platinum: {from: '#e8e8e8', to: '#cccccc'},
  'Rose Gold': {from: '#eedde0', to: '#c2848e'},
};

const products = [
  {
    id: '1',
    name: "Sun's Crown Ring",
    sku: 'RNG-001',
    metals: ['Gold', 'Silver', 'Rose Gold'],
    price: '₹14,200',
    image: 'https://www.figma.com/api/mcp/asset/ecbf8965-c3e3-4120-a5f2-834cdf448a11',
  },
  {
    id: '2',
    name: 'Floral Band Ring',
    sku: 'RNG-002',
    metals: ['Gold', 'Platinum'],
    price: '₹18,500',
    image: 'https://www.figma.com/api/mcp/asset/8dc1f7ec-49d7-4037-82fa-494eab3b99e1',
  },
  {
    id: '3',
    name: 'Solitaire Ring',
    sku: 'RNG-003',
    metals: ['Gold', 'Silver', 'Platinum', 'Rose Gold'],
    price: '₹22,800',
    image: 'https://www.figma.com/api/mcp/asset/e8f0f4c9-a749-4387-a9f7-669a6a4e6c72',
  },
  {
    id: '4',
    name: 'Twisted Rope Ring',
    sku: 'RNG-004',
    metals: ['Gold', 'Silver'],
    price: '₹9,400',
    image: 'https://www.figma.com/api/mcp/asset/46e179ba-333b-435e-ad74-93e2b0f011b4',
  },
  {
    id: '5',
    name: 'Diamond Halo Ring',
    sku: 'RNG-005',
    metals: ['Gold', 'Platinum'],
    price: '₹45,000',
    image: 'https://www.figma.com/api/mcp/asset/ecbf8965-c3e3-4120-a5f2-834cdf448a11',
  },
  {
    id: '6',
    name: 'Signet Ring Classic',
    sku: 'RNG-006',
    metals: ['Gold', 'Silver', 'Rose Gold'],
    price: '₹11,200',
    image: 'https://www.figma.com/api/mcp/asset/8dc1f7ec-49d7-4037-82fa-494eab3b99e1',
  },
];

type QuantityMap = Record<string, number>;

export default function ProductListScreen({navigate, goBack, params}: NavProps) {
  const categoryName = params?.categoryName ?? 'Products';
  const storeName = params?.storeName;
  const [quantities, setQuantities] = useState<QuantityMap>({});

  const increment = (id: string) => {
    setQuantities(prev => ({...prev, [id]: (prev[id] ?? 0) + 1}));
  };

  const decrement = (id: string) => {
    setQuantities(prev => {
      const next = (prev[id] ?? 0) - 1;
      if (next <= 0) {
        const updated = {...prev};
        delete updated[id];
        return updated;
      }
      return {...prev, [id]: next};
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backButton}>
          <BackIcon />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>{categoryName}</Text>
          {storeName && <Text style={styles.headerSubtitle}>{storeName}</Text>}
        </View>
        <TouchableOpacity style={styles.iconButton}>
          <SearchIcon />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {products.map(product => {
          const qty = quantities[product.id] ?? 0;
          return (
            <TouchableOpacity
              key={product.id}
              style={styles.productCard}
              activeOpacity={0.9}
              onPress={() => navigate('productDetail', {
                productName: product.name,
                productSku: product.sku,
                categoryName,
                storeName,
                price: product.price,
              })}>
              {/* Product Image */}
              <View style={[styles.productBanner, {height: IMAGE_HEIGHT}]}>
                <Image
                  source={{uri: product.image}}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                />
                <Text style={styles.skuBadge}>{product.sku}</Text>
              </View>

              <View style={styles.productBody}>
                <View style={styles.productTop}>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{product.name}</Text>
                    {/* Metal dots with LinearGradient */}
                    <View style={styles.metalDots}>
                      {product.metals.map(metal => (
                        <Svg key={metal} width="20" height="20" viewBox="0 0 20 20">
                          <Defs>
                            <SvgLinearGradient id={`md-${product.id}-${metal}`} x1="0%" y1="0%" x2="100%" y2="100%">
                              <Stop offset="0%" stopColor={metalColors[metal]?.from ?? '#ccc'} />
                              <Stop offset="100%" stopColor={metalColors[metal]?.to ?? '#999'} />
                            </SvgLinearGradient>
                          </Defs>
                          <Circle cx="10" cy="10" r="9" fill={`url(#md-${product.id}-${metal})`} />
                        </Svg>
                      ))}
                    </View>
                  </View>
                  <Text style={styles.productPrice}>{product.price}</Text>
                </View>

                <View style={styles.productActions}>
                  {qty === 0 ? (
                    <TouchableOpacity
                      onPress={() => navigate('productDetail', {
                        productName: product.name,
                        productSku: product.sku,
                        categoryName,
                        storeName,
                        price: product.price,
                      })}>
                      <LinearGradient
                        colors={['#db8310', '#f8d57c']}
                        start={{x: 0, y: 0}}
                        end={{x: 1, y: 1}}
                        style={styles.takeOrderButton}>
                        <Text style={styles.takeOrderText}>Take Order</Text>
                        <ArrowIcon />
                      </LinearGradient>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.stepperRow}>
                      <TouchableOpacity style={styles.stepperDecrease} onPress={() => decrement(product.id)}>
                        <MinusIcon />
                      </TouchableOpacity>
                      <Text style={styles.stepperCount}>{qty}</Text>
                      <TouchableOpacity onPress={() => increment(product.id)}>
                        <LinearGradient
                          colors={['#db8310', '#f8d57c']}
                          start={{x: 0, y: 0}}
                          end={{x: 1, y: 1}}
                          style={styles.stepperIncrease}>
                          <PlusIcon />
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
        <View style={styles.bottomPad} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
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
  headerText: {flex: 1},
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -1.28,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#a3a3a3',
    marginTop: 2,
  },
  iconButton: {
    width: 44,
    height: 44,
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
  scrollContent: {paddingHorizontal: 24, paddingTop: 8},
  productCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  productBanner: {
    position: 'relative',
    backgroundColor: '#fdf4e3',
  },
  skuBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'white',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    fontSize: 11,
    color: '#a3a3a3',
    fontWeight: '500',
    overflow: 'hidden',
  },
  productBody: {padding: 16, gap: 12},
  productTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  productInfo: {flex: 1, gap: 8},
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.64,
  },
  metalDots: {flexDirection: 'row', gap: 6},
  productPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#db8310',
  },
  productActions: {},
  takeOrderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 100,
  },
  takeOrderText: {fontSize: 14, fontWeight: '600', color: 'white'},
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fdf4e3',
    borderRadius: 100,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  stepperDecrease: {
    width: 36,
    height: 36,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: '#db8310',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperCount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#525252',
    minWidth: 32,
    textAlign: 'center',
  },
  stepperIncrease: {
    width: 36,
    height: 36,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomPad: {height: 40},
});
