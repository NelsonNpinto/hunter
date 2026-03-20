import React, {useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

const BackIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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

const TrashIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="#f64f59" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const AddIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke="#db8310" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

const SaveIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M20 6L9 17l-5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const InfoIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke="#a3a3a3" strokeWidth="2" />
    <Path d="M12 8v4M12 16h.01" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

interface OrderItem {
  id: string;
  name: string;
  sku: string;
  metal: string;
  quality: string;
  pricePerUnit: string;
  quantity: number;
}

const initialItems: OrderItem[] = [
  {id: '1', name: "Sun's Crown Ring", sku: 'RNG-001', metal: 'Gold', quality: '22 KT', pricePerUnit: '₹14,200', quantity: 2},
  {id: '2', name: 'Twisted Rope Bracelet', sku: 'BRC-003', metal: 'Rose Gold', quality: '18 KT', pricePerUnit: '₹9,400', quantity: 1},
  {id: '3', name: 'Layered Chain Necklace', sku: 'NCK-007', metal: 'Gold', quality: '22 KT', pricePerUnit: '₹18,500', quantity: 1},
  {id: '4', name: 'Diamond Halo Ring', sku: 'RNG-005', metal: 'Platinum', quality: '22 KT', pricePerUnit: '₹45,000', quantity: 1},
];

const metalColors: Record<string, string> = {
  Gold: '#ef9921',
  Silver: '#a3a3a3',
  Platinum: '#cccccc',
  'Rose Gold': '#c2848e',
};

export default function EditOrderScreen({navigate, goBack, params}: NavProps) {
  const storeName = params?.storeName ?? 'Store';
  const productName = params?.productName;
  const [items, setItems] = useState<OrderItem[]>(initialItems);

  const increment = (id: string) => {
    setItems(prev => prev.map(item => item.id === id ? {...item, quantity: item.quantity + 1} : item));
  };

  const decrement = (id: string) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id);
      if (!item) return prev;
      if (item.quantity <= 1) {
        Alert.alert('Remove Item', `Remove ${item.name} from order?`, [
          {text: 'Cancel', style: 'cancel'},
          {text: 'Remove', style: 'destructive', onPress: () => {
            setItems(current => current.filter(i => i.id !== id));
          }},
        ]);
        return prev;
      }
      return prev.map(i => i.id === id ? {...i, quantity: i.quantity - 1} : i);
    });
  };

  const handleDiscard = () => {
    Alert.alert('Discard Changes', 'Discard all changes to this order?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Discard', style: 'destructive', onPress: goBack},
    ]);
  };

  const handleSave = () => {
    goBack();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backButton}>
          <BackIcon />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>{productName ?? 'Edit Order'}</Text>
          <Text style={styles.headerSubtitle}>{storeName}</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Item Count */}
        <Text style={styles.itemCountLabel}>{items.length} items in order</Text>

        {/* Order Items */}
        {items.map(item => (
          <View key={item.id} style={styles.itemCard}>
            <View style={styles.itemTop}>
              <View style={styles.metalDotWrap}>
                <View style={[styles.metalDot, {backgroundColor: metalColors[item.metal] ?? '#ccc'}]} />
              </View>
              <View style={styles.itemMeta}>
                <Text style={styles.itemName}>{item.name}</Text>
                <View style={styles.itemTagRow}>
                  <Text style={styles.itemTag}>{item.metal}</Text>
                  <View style={styles.tagDivider} />
                  <Text style={styles.itemTag}>{item.quality}</Text>
                  <View style={styles.tagDivider} />
                  <Text style={styles.itemTag}>{item.sku}</Text>
                </View>
              </View>
              <Text style={styles.itemPrice}>{item.pricePerUnit}</Text>
            </View>

            <View style={styles.itemBottom}>
              <View style={styles.stepperRow}>
                <TouchableOpacity style={styles.stepperDecrease} onPress={() => decrement(item.id)}>
                  <MinusIcon />
                </TouchableOpacity>
                <Text style={styles.stepperCount}>{item.quantity}</Text>
                <TouchableOpacity onPress={() => increment(item.id)}>
                  <LinearGradient
                    colors={['#db8310', '#f8d57c']}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 1}}
                    style={styles.stepperIncrease}>
                    <PlusIcon />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
              <Text style={styles.itemSubtotal}>
                {item.pricePerUnit} × {item.quantity} pc{item.quantity > 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        ))}

        {/* Add Item Button */}
        <TouchableOpacity
          style={styles.addItemButton}
          onPress={() => navigate('productList', {storeName})}>
          <AddIcon />
          <Text style={styles.addItemText}>Add More Items</Text>
        </TouchableOpacity>

        {/* Total Summary */}
        <View style={styles.totalCard}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Items</Text>
            <Text style={styles.totalValue}>{items.reduce((sum, i) => sum + i.quantity, 0)} pcs</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Estimated Total</Text>
            <Text style={styles.totalValueBig}>₹5,71,234.00</Text>
          </View>
          <View style={styles.noteRow}>
            <InfoIcon />
            <Text style={styles.noteText}>Prices are estimated. Final billing at store.</Text>
          </View>
        </View>

        <View style={styles.bottomPad} />
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.discardButton} onPress={handleDiscard}>
          <TrashIcon />
          <Text style={styles.discardText}>Discard</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSave}>
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.saveButton}>
            <SaveIcon />
            <Text style={styles.saveText}>Save Changes</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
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
  headerSpacer: {width: 44},
  scrollContent: {paddingHorizontal: 24, paddingTop: 4},
  itemCountLabel: {
    fontSize: 12,
    color: '#a3a3a3',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  itemCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
    gap: 12,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  metalDotWrap: {
    width: 40,
    height: 40,
    borderRadius: 100,
    backgroundColor: '#f9f9f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metalDot: {
    width: 20,
    height: 20,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  itemMeta: {flex: 1},
  itemName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.56,
    marginBottom: 4,
  },
  itemTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  itemTag: {
    fontSize: 11,
    color: '#a3a3a3',
    fontWeight: '500',
  },
  tagDivider: {
    width: 3,
    height: 3,
    borderRadius: 100,
    backgroundColor: '#d4d4d4',
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '600',
    color: '#db8310',
  },
  itemBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#e5e5e5',
    borderRadius: 100,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  stepperDecrease: {
    width: 32,
    height: 32,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: '#db8310',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperCount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#525252',
    minWidth: 24,
    textAlign: 'center',
  },
  stepperIncrease: {
    width: 32,
    height: 32,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemSubtotal: {
    fontSize: 12,
    color: '#a3a3a3',
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#db8310',
    borderStyle: 'dashed',
    borderRadius: 20,
    paddingVertical: 16,
    marginBottom: 16,
  },
  addItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#db8310',
  },
  totalCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
    gap: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    color: '#a3a3a3',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#525252',
  },
  totalValueBig: {
    fontSize: 20,
    fontWeight: '900',
    color: '#db8310',
    letterSpacing: -0.8,
  },
  divider: {
    height: 1,
    backgroundColor: '#f2f2f2',
  },
  noteRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 12,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: '#a3a3a3',
    lineHeight: 18,
  },
  bottomPad: {height: 110},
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
  discardButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: '#ffe5e5',
    backgroundColor: '#fff5f5',
  },
  discardText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#f64f59',
  },
  saveButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 100,
  },
  saveText: {
    fontSize: 15,
    fontWeight: '600',
    color: 'white',
  },
});
