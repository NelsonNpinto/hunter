import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAppDispatch} from '../store/hooks';
import {updateVariants, CartVariant} from '../store/slices/cartSlice';

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ChevronDownIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Path d="M6 9l6 6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const PlusIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M5 12h14" stroke="#ef9121" strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);
const TrashIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const QUALITY_OPTIONS = ['24K', '22K', '18K', '14K'];
const WEIGHT_OPTIONS = ['2g', '3g', '4g', '5g', '6g', '8g', '10g'];
const QTY_OPTIONS = ['1', '2', '3', '4', '5', '10', '15', '20'];

interface VariantRow {
  id: string;
  quality: string;
  weight: string;
  qty: string;
}

interface DropdownProps {
  label: string;
  value: string;
  options: string[];
  onSelect: (v: string) => void;
}

function Dropdown({label, value, options, onSelect}: DropdownProps) {
  const [open, setOpen] = useState(false);
  return (
    <View style={ddStyles.wrapper}>
      <Text style={ddStyles.label}>{label}</Text>
      <TouchableOpacity style={ddStyles.selector} onPress={() => setOpen(true)}>
        <Text style={ddStyles.value}>{value}</Text>
        <ChevronDownIcon />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={ddStyles.overlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={ddStyles.menu}>
            {options.map(opt => (
              <TouchableOpacity
                key={opt}
                style={[ddStyles.option, opt === value && ddStyles.optionActive]}
                onPress={() => { onSelect(opt); setOpen(false); }}>
                <Text style={[ddStyles.optionText, opt === value && ddStyles.optionTextActive]}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const ddStyles = StyleSheet.create({
  wrapper: {flex: 1},
  label: {fontSize: 11, fontWeight: '600', color: '#a3a3a3', marginBottom: 4},
  selector: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#f8f8f8', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8,
    borderWidth: 1, borderColor: '#ebebeb',
  },
  value: {fontSize: 13, fontWeight: '600', color: '#525252'},
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center'},
  menu: {backgroundColor: 'white', borderRadius: 16, padding: 8, minWidth: 140, maxHeight: 280},
  option: {paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10},
  optionActive: {backgroundColor: '#fdf4e3'},
  optionText: {fontSize: 14, color: '#525252'},
  optionTextActive: {color: '#ef9121', fontWeight: '700'},
});

interface Props extends NavProps {}

export default function EditOrderScreen({goBack, params}: Props) {
  const dispatch = useAppDispatch();
  // CartScreen passes {cartItem} in params
  const cartItem = params?.cartItem;
  const order = cartItem
    ? {product: cartItem.productName, color: cartItem.productColor}
    : {product: "Sun's Crown Ring", color: '#f0ebe5'};

  const initialVariants: VariantRow[] = cartItem?.variants?.map((v: CartVariant) => ({
    id: v.id,
    quality: v.quality,
    weight: v.weight,
    qty: String(v.qty),
  })) ?? [{id: '1', quality: '22K', weight: '5g', qty: '2'}];

  const [variants, setVariants] = useState<VariantRow[]>(initialVariants);

  const updateVariant = (id: string, field: keyof VariantRow, value: string) => {
    setVariants(prev => prev.map(v => v.id === id ? {...v, [field]: value} : v));
  };

  const removeVariant = (id: string) => {
    setVariants(prev => prev.filter(v => v.id !== id));
  };

  const addVariant = () => {
    const newId = Date.now().toString();
    setVariants(prev => [...prev, {id: newId, quality: '22K', weight: '5g', qty: '1'}]);
  };

  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Edit Order</Text>
        <View style={styles.topRight} />
      </View>

      {/* Product header */}
      <View style={styles.productHeader}>
        <View style={[styles.productThumb, {backgroundColor: order.color ?? '#f0ebe5'}]} />
        <View>
          <Text style={styles.productName}>{order.product ?? "Sun's Crown Ring"}</Text>
          <Text style={styles.productSub}>Editing {variants.length} variant{variants.length !== 1 ? 's' : ''}</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {variants.map((variant, index) => (
          <View key={variant.id} style={styles.variantCard}>
            <View style={styles.variantHeader}>
              <Text style={styles.variantTitle}>Variant {index + 1}</Text>
              <TouchableOpacity onPress={() => removeVariant(variant.id)} style={styles.removeBtn}>
                <TrashIcon />
              </TouchableOpacity>
            </View>
            <View style={styles.dropdownRow}>
              <Dropdown
                label="Quality"
                value={variant.quality}
                options={QUALITY_OPTIONS}
                onSelect={v => updateVariant(variant.id, 'quality', v)}
              />
              <Dropdown
                label="Weight"
                value={variant.weight}
                options={WEIGHT_OPTIONS}
                onSelect={v => updateVariant(variant.id, 'weight', v)}
              />
              <Dropdown
                label="Quantity"
                value={variant.qty}
                options={QTY_OPTIONS}
                onSelect={v => updateVariant(variant.id, 'qty', v)}
              />
            </View>
          </View>
        ))}

        {/* Add variant */}
        <TouchableOpacity style={styles.addVariantBtn} onPress={addVariant}>
          <PlusIcon />
          <Text style={styles.addVariantText}>Add Variant</Text>
        </TouchableOpacity>

        {/* Grand total */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Order Total</Text>
          <Text style={styles.totalValue}>₹80,000</Text>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Bottom actions */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.discardBtn} onPress={goBack}>
          <Text style={styles.discardText}>Discard Order</Text>
        </TouchableOpacity>
        <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.saveBtn}>
          <TouchableOpacity style={styles.saveBtnInner} onPress={() => {
              if (cartItem?.id) {
                dispatch(updateVariants({
                  cartItemId: cartItem.id,
                  variants: variants.map(v => ({
                    id: v.id,
                    metal: cartItem.variants.find((cv: CartVariant) => cv.id === v.id)?.metal ?? 'Gold',
                    quality: v.quality,
                    weight: v.weight,
                    qty: parseInt(v.qty, 10) || 1,
                  })),
                }));
              }
              goBack();
            }}>
            <Text style={styles.saveText}>Save Changes</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: HORIZONTAL_PADDING, paddingTop: isTablet ? 24 : 20, paddingBottom: 8,
  },
  backBtn: {
    width: ICON_BTN_SIZE, height: ICON_BTN_SIZE, borderRadius: 100, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  topTitle: {fontSize: rf(18), fontWeight: '700', color: '#525252'},
  topRight: {width: ICON_BTN_SIZE},
  productHeader: {
    flexDirection: 'row', alignItems: 'center', gap: isTablet ? 16 : 12,
    paddingHorizontal: HORIZONTAL_PADDING, paddingVertical: isTablet ? 16 : 12,
    backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#f5f5f5',
  },
  productThumb: {width: isTablet ? 60 : 48, height: isTablet ? 60 : 48, borderRadius: 12},
  productName: {fontSize: rf(16), fontWeight: '700', color: '#525252'},
  productSub: {fontSize: rf(12), color: '#a3a3a3', marginTop: 2},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingTop: 16, paddingBottom: 100, gap: 12},
  variantCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 24 : 20, padding: isTablet ? 20 : 16,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  variantHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
  variantTitle: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  removeBtn: {padding: 4},
  dropdownRow: {flexDirection: 'row', gap: 10},
  addVariantBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: isTablet ? 16 : 14, borderRadius: 16, borderWidth: 1.5, borderColor: '#ef9121',
    borderStyle: 'dashed', backgroundColor: '#fdf4e3',
  },
  addVariantText: {fontSize: rf(14), fontWeight: '700', color: '#ef9121'},
  totalCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 20 : 16, padding: isTablet ? 20 : 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  totalLabel: {fontSize: rf(16), fontWeight: '700', color: '#525252'},
  totalValue: {fontSize: rf(20), fontWeight: '800', color: '#ef9121'},
  bottomSpacer: {height: 8},
  actionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 12,
    padding: isTablet ? 20 : 16,
    paddingBottom: isTablet ? 28 : 24,
    backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#f5f5f5',
  },
  discardBtn: {
    flex: 1, paddingVertical: isTablet ? 16 : 14, borderRadius: 100,
    backgroundColor: '#f2f2f2', alignItems: 'center',
  },
  discardText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  saveBtn: {flex: 2, borderRadius: 100},
  saveBtnInner: {paddingVertical: isTablet ? 16 : 14, alignItems: 'center'},
  saveText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
});
