import React, {useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Image} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import RNLinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

const BackIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const EditIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#db8310" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const TrashIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="#f64f59" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const CheckIcon = () => (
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

const cartItems = [
  {
    id: '1',
    name: "Sun's Crown Ring",
    sku: 'RNG-001',
    image: 'https://www.figma.com/api/mcp/asset/8dc1f7ec-49d7-4037-82fa-494eab3b99e1',
    rows: [
      {material: 'Gold', weight: '5.2 gms', units: 2, price: '₹1,48,840.00'},
      {material: 'Silver', weight: '3.8 gms', units: 1, price: '₹1,064.00'},
    ],
    total: '₹1,49,904.00',
  },
  {
    id: '2',
    name: 'Twisted Rope Bracelet',
    sku: 'BRC-003',
    image: 'https://www.figma.com/api/mcp/asset/e8f0f4c9-a749-4387-a9f7-669a6a4e6c72',
    rows: [
      {material: 'Gold', weight: '8.4 gms', units: 1, price: '₹1,20,380.00'},
      {material: 'Rose Gold', weight: '4.2 gms', units: 2, price: '₹1,20,380.00'},
    ],
    total: '₹2,40,760.00',
  },
  {
    id: '3',
    name: 'Layered Chain Necklace',
    sku: 'NCK-007',
    image: 'https://www.figma.com/api/mcp/asset/46e179ba-333b-435e-ad74-93e2b0f011b4',
    rows: [
      {material: 'Gold', weight: '12.6 gms', units: 1, price: '₹1,80,570.00'},
    ],
    total: '₹1,80,570.00',
  },
];

export default function CartScreen({navigate, goBack, params}: NavProps) {
  const storeName = params?.storeName ?? 'Store';
  const [items] = useState(cartItems);

  const grandTotal = '₹5,71,234.00';

  const handleDiscard = () => {
    Alert.alert(
      'Discard Order',
      'Are you sure you want to discard this order? This action cannot be undone.',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Discard', style: 'destructive', onPress: goBack},
      ],
    );
  };

  const handleSubmit = () => {
    Alert.alert('Order Submitted', 'Your order has been submitted successfully!', [
      {text: 'OK', onPress: goBack},
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backButton}>
          <BackIcon />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>{storeName}'s Order List</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Cart Items */}
        {items.map(item => (
          <View key={item.id} style={styles.cartCard}>
            {/* Product Header */}
            <View style={styles.cartItemHeader}>
              <Image
                source={{uri: item.image}}
                style={styles.cartItemImage}
                resizeMode="cover"
              />
              <View style={styles.cartItemMeta}>
                <Text style={styles.cartItemName}>{item.name}</Text>
                <Text style={styles.cartItemSku}>{item.sku}</Text>
              </View>
            </View>

            {/* Material rows */}
            <View style={styles.materialRows}>
              <View style={styles.materialHeader}>
                <Text style={styles.materialHeaderLabel}>Material</Text>
                <Text style={styles.materialHeaderLabel}>Qty × gms</Text>
                <Text style={styles.materialHeaderLabel}>Price</Text>
              </View>
              {item.rows.map((row, idx) => (
                <View key={idx} style={styles.materialRow}>
                  <Text style={styles.materialName}>{row.material}</Text>
                  <Text style={styles.materialQty}>{row.units} × {row.weight}</Text>
                  <Text style={styles.materialPrice}>{row.price}</Text>
                </View>
              ))}
            </View>

            <View style={styles.divider} />

            {/* Item total */}
            <View style={styles.itemTotalRow}>
              <Text style={styles.itemTotalLabel}>Item Total</Text>
              <Text style={styles.itemTotalValue}>{item.total}</Text>
            </View>

            <View style={styles.divider} />

            {/* Per-card actions */}
            <View style={styles.cardActions}>
              <TouchableOpacity style={styles.deleteButton}>
                <TrashIcon />
                <Text style={styles.deleteButtonText}>Delete Order</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => navigate('editOrder', {storeName, productName: item.name})}>
                <RNLinearGradient
                  colors={['#db8310', '#f8d57c']}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                  style={styles.editItemsButton}>
                  <EditIcon />
                  <Text style={styles.editItemsButtonText}>Edit Items</Text>
                </RNLinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {/* Grand Total Card */}
        <View style={styles.grandTotalCard}>
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Grand Total</Text>
            <Text style={styles.grandTotalValue}>{grandTotal}</Text>
          </View>
          <View style={styles.noteRow}>
            <InfoIcon />
            <Text style={styles.noteText}>
              Final prices may vary based on current gold rates at time of billing.
            </Text>
          </View>
        </View>

        <View style={styles.bottomPad} />
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.discardButton} onPress={handleDiscard}>
          <TrashIcon />
          <Text style={styles.discardText}>Discard Order</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigate('categorySelect', {storeName})}>
          <RNLinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.submitButton}>
            <CheckIcon />
            <Text style={styles.submitText}>Add Item</Text>
          </RNLinearGradient>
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
  scrollContent: {paddingHorizontal: 24, paddingTop: 8},
  cartCard: {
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
  cartItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  cartItemImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fdf4e3',
  },
  cartItemMeta: {flex: 1},
  cartItemName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.6,
  },
  cartItemSku: {
    fontSize: 12,
    color: '#a3a3a3',
    marginTop: 2,
  },
  materialRows: {gap: 6},
  materialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  materialHeaderLabel: {
    fontSize: 11,
    color: '#a3a3a3',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    flex: 1,
    textAlign: 'center',
  },
  materialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  materialName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#525252',
    flex: 1,
  },
  materialQty: {
    fontSize: 13,
    color: '#a3a3a3',
    flex: 1,
    textAlign: 'center',
  },
  materialPrice: {
    fontSize: 13,
    fontWeight: '600',
    color: '#525252',
    flex: 1,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: '#f2f2f2',
    marginVertical: 12,
  },
  itemTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTotalLabel: {
    fontSize: 14,
    color: '#a3a3a3',
  },
  itemTotalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.64,
  },
  grandTotalCard: {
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
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  grandTotalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.64,
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#db8310',
    letterSpacing: -0.8,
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
  cardActions: {
    flexDirection: 'row',
    gap: 10,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 100,
    backgroundColor: '#f2f2f2',
  },
  deleteButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#f64f59',
  },
  editItemsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 100,
  },
  editItemsButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'white',
  },
  discardButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 100,
    backgroundColor: '#ffe5e5',
  },
  discardText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#f64f59',
  },
  submitButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 100,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '600',
    color: 'white',
  },
});
