import React, {useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Image} from 'react-native';
import Svg, {Path, Circle, Defs, LinearGradient, Stop} from 'react-native-svg';
import RNLinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

const BackIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CartIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ResetIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M3 2v6h6M21 12A9 9 0 0 0 6 5.3L3 8" stroke="#f64f59" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M21 22v-6h-6M3 12a9 9 0 0 0 15 6.7l3-2.7" stroke="#f64f59" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const metals = ['Gold', 'Silver', 'Platinum', 'Rose Gold'];
const qualities = ['18 KT', '20 KT', '22 KT', '24 KT'];
const itemCounts = ['1 PC', '2 PC', '3 PC', '5 PC', '10 PC'];

const metalColors: Record<string, {from: string; to: string}> = {
  Gold: {from: '#f8d57c', to: '#ef9921'},
  Silver: {from: '#f7f7f7', to: '#a3a3a3'},
  Platinum: {from: '#e8e8e8', to: '#cccccc'},
  'Rose Gold': {from: '#eedde0', to: '#c2848e'},
};

const productInfo = [
  {label: 'Category', value: 'Ring'},
  {label: 'Metal Type', value: 'Gold'},
  {label: 'Purity', value: '22 KT'},
  {label: 'Weight', value: '5.2 gms'},
  {label: 'Diamond Weight', value: '0.18 ct'},
  {label: 'Making Charges', value: '12%'},
];

export default function ProductDetailScreen({navigate, goBack, params}: NavProps) {
  const productName = params?.productName ?? "Sun's Crown Ring";
  const productSku = params?.productSku ?? 'RNG-001';
  const storeName = params?.storeName;
  const basePrice = params?.price ?? '₹14,200';

  const [selectedMetal, setSelectedMetal] = useState('Gold');
  const [selectedQuality, setSelectedQuality] = useState('22 KT');
  const [selectedCount, setSelectedCount] = useState('1 PC');
  const [activeDot, setActiveDot] = useState(0);

  const handleAddItem = () => {
    navigate('cart', {
      storeName,
      items: [{
        name: productName,
        sku: productSku,
        metal: selectedMetal,
        quality: selectedQuality,
        count: selectedCount,
        price: basePrice,
      }],
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Product Image / Banner */}
        <View style={styles.imageBanner}>
          <Image
            source={{uri: 'https://www.figma.com/api/mcp/asset/ecbf8965-c3e3-4120-a5f2-834cdf448a11'}}
            style={styles.productImage}
            resizeMode="cover"
          />

          {/* Back + Cart buttons */}
          <View style={styles.imageHeader}>
            <TouchableOpacity onPress={goBack} style={styles.imageIconButton}>
              <BackIcon />
            </TouchableOpacity>
            <View style={styles.headerSpacer} />
            <TouchableOpacity
              style={styles.imageIconButton}
              onPress={() => navigate('cart', {storeName})}>
              <CartIcon />
            </TouchableOpacity>
          </View>

          {/* Dot indicators */}
          <View style={styles.dotRow}>
            {[0, 1, 2].map(i => (
              <TouchableOpacity key={i} onPress={() => setActiveDot(i)}>
                <View style={[styles.dot, i === activeDot && styles.dotActive]} />
              </TouchableOpacity>
            ))}
          </View>

          {/* SKU badge */}
          <View style={styles.skuBadgeWrap}>
            <Text style={styles.skuBadge}>{productSku}</Text>
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.productName}>{productName}</Text>
          <Text style={styles.productPrice}>{basePrice}</Text>

          {/* Metal variants */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Metal</Text>
            <View style={styles.pillRow}>
              {metals.map(metal => (
                <TouchableOpacity
                  key={metal}
                  style={[styles.metalPill, selectedMetal === metal && styles.metalPillActive]}
                  onPress={() => setSelectedMetal(metal)}>
                  <View style={[styles.metalDot, {backgroundColor: metalColors[metal]?.to ?? '#ccc'}]} />
                  <Text style={[styles.pillText, selectedMetal === metal && styles.pillTextActive]}>
                    {metal}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Quality */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quality</Text>
            <View style={styles.pillRow}>
              {qualities.map(q => (
                <TouchableOpacity
                  key={q}
                  style={[styles.pill, selectedQuality === q && styles.pillActive]}
                  onPress={() => setSelectedQuality(q)}>
                  <Text style={[styles.pillText, selectedQuality === q && styles.pillTextActive]}>
                    {q}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Item Count */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Item Count</Text>
            <View style={styles.pillRow}>
              {itemCounts.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.pill, selectedCount === c && styles.pillActive]}
                  onPress={() => setSelectedCount(c)}>
                  <Text style={[styles.pillText, selectedCount === c && styles.pillTextActive]}>
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Product Info Table */}
          <View style={styles.infoCard}>
            <Text style={styles.sectionTitle}>Product Info</Text>
            {productInfo.map((row, idx) => (
              <View key={row.label} style={[styles.infoRow, idx < productInfo.length - 1 && styles.infoRowBorder]}>
                <Text style={styles.infoLabel}>{row.label}</Text>
                <Text style={styles.infoValue}>{row.value}</Text>
              </View>
            ))}
          </View>

          <View style={styles.bottomPad} />
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.resetButton}
          onPress={() => {
            setSelectedMetal('Gold');
            setSelectedQuality('22 KT');
            setSelectedCount('1 PC');
          }}>
          <ResetIcon />
          <Text style={styles.resetText}>Reset</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleAddItem}>
          <RNLinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.addButton}>
            <Text style={styles.addButtonText}>Add Item</Text>
            <CartIcon />
          </RNLinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  imageBanner: {position: 'relative', height: 280, backgroundColor: '#fdf4e3'},
  productImage: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
  },
  imageHeader: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  imageIconButton: {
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
  headerSpacer: {flex: 1},
  dotRow: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 100,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  dotActive: {
    width: 16,
    backgroundColor: '#db8310',
  },
  skuBadgeWrap: {
    position: 'absolute',
    top: 70,
    right: 24,
  },
  skuBadge: {
    backgroundColor: 'white',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    fontSize: 11,
    color: '#a3a3a3',
    fontWeight: '500',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  content: {
    backgroundColor: '#f2f2f2',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -24,
    paddingHorizontal: 24,
    paddingTop: 28,
  },
  productName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -1.28,
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#db8310',
    marginBottom: 24,
  },
  section: {marginBottom: 24},
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#a3a3a3',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  pillRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  metalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: '#e5e5e5',
    backgroundColor: 'white',
  },
  metalPillActive: {
    borderColor: '#db8310',
    backgroundColor: '#fdf4e3',
  },
  metalDot: {
    width: 14,
    height: 14,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: '#e5e5e5',
    backgroundColor: 'white',
  },
  pillActive: {
    borderColor: '#db8310',
    backgroundColor: '#fdf4e3',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#525252',
  },
  pillTextActive: {
    color: '#db8310',
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f2f2f2',
  },
  infoLabel: {
    fontSize: 14,
    color: '#a3a3a3',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#525252',
  },
  bottomPad: {height: 100},
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 100,
    backgroundColor: '#ffe5e5',
    flex: 1,
  },
  resetText: {fontSize: 15, fontWeight: '600', color: '#f64f59'},
  addButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 100,
  },
  addButtonText: {fontSize: 15, fontWeight: '600', color: 'white'},
});
