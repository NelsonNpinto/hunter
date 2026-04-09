import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {customersApi} from '../services/api';

/* ─── Icons ──────────────────────────────────────────────────────────── */
const ChevronLeftIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const BellIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ChevronDownIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M6 9l6 6 6-6" stroke="#ef9121" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CloseIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6l12 12" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);

/* ─── Progress Bar ───────────────────────────────────────────────────── */
function ProgressBar({step}: {step: number}) {
  return (
    <View style={progressStyles.card}>
      <Text style={progressStyles.label}>
        Progress{' '}
        <Text style={progressStyles.counter}>({step}/3)</Text>
      </Text>
      <View style={progressStyles.bars}>
        {[1, 2, 3].map(i => (
          <View key={i} style={progressStyles.barTrack}>
            {i < step ? (
              <LinearGradient
                colors={['#db8310', '#f8d57c']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={progressStyles.barFill}
              />
            ) : (
              <View style={[progressStyles.barFill, progressStyles.barInactive]} />
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
const progressStyles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 16,
    paddingBottom: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  label: {fontSize: 18, fontWeight: '700', color: '#525252', marginBottom: 12},
  counter: {color: '#a3a3a3', fontWeight: '400'},
  bars: {flexDirection: 'row', gap: 6},
  barTrack: {flex: 1, height: 5, borderRadius: 4, overflow: 'hidden', backgroundColor: '#f0f0f0'},
  barFill: {flex: 1, borderRadius: 4},
  barInactive: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
});

/* ─── Input Field ────────────────────────────────────────────────────── */
function InputField({
  label,
  placeholder,
  value,
  onChangeText,
  keyboardType = 'default',
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'numeric';
}) {
  return (
    <View style={fieldStyles.wrap}>
      <Text style={fieldStyles.label}>{label}</Text>
      <TextInput
        style={fieldStyles.input}
        placeholder={placeholder}
        placeholderTextColor="#c8c8c8"
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
      />
    </View>
  );
}
const fieldStyles = StyleSheet.create({
  wrap: {marginBottom: 14},
  label: {fontSize: 13, fontWeight: '600', color: '#525252', marginBottom: 6},
  input: {
    backgroundColor: '#f7f7f7',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 14,
    color: '#525252',
  },
});

/* ─── Dropdown Field ─────────────────────────────────────────────────── */
function DropdownField({
  label,
  value,
  placeholder,
  options,
  onSelect,
}: {
  label: string;
  value: string;
  placeholder: string;
  options: string[];
  onSelect: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={fieldStyles.wrap}>
      <Text style={fieldStyles.label}>{label}</Text>
      <TouchableOpacity style={dropStyles.selector} onPress={() => setOpen(true)} activeOpacity={0.7}>
        <Text style={[dropStyles.value, !value && dropStyles.placeholder]}>
          {value || placeholder}
        </Text>
        <ChevronDownIcon />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={dropStyles.overlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={dropStyles.menu}>
            <Text style={dropStyles.menuTitle}>{label}</Text>
            <ScrollView>
              {options.map(opt => (
                <TouchableOpacity
                  key={opt}
                  style={[dropStyles.option, opt === value && dropStyles.optionActive]}
                  onPress={() => {onSelect(opt); setOpen(false);}}>
                  <Text style={[dropStyles.optionText, opt === value && dropStyles.optionTextActive]}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
const dropStyles = StyleSheet.create({
  selector: {
    backgroundColor: '#f7f7f7', borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 13,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  value: {fontSize: 14, color: '#525252'},
  placeholder: {color: '#c8c8c8'},
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 24},
  menu: {backgroundColor: 'white', borderRadius: 20, padding: 16, maxHeight: 360},
  menuTitle: {fontSize: 16, fontWeight: '700', color: '#525252', marginBottom: 12},
  option: {paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12},
  optionActive: {backgroundColor: '#fdf4e3'},
  optionText: {fontSize: 14, color: '#525252'},
  optionTextActive: {color: '#ef9121', fontWeight: '700'},
});

const CITIES = ['Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata', 'Hyderabad', 'Pune', 'Ahmedabad', 'Jaipur', 'Surat'];
const STATES = ['Maharashtra', 'Delhi', 'Karnataka', 'Tamil Nadu', 'West Bengal', 'Telangana', 'Gujarat', 'Rajasthan'];

/* ─── Main Component ─────────────────────────────────────────────────── */
interface Props extends NavProps {}

export default function AddStoreScreen({navigate, goBack}: Props) {
  const [step, setStep] = useState(1);

  // Step 1 — Shop Details
  const [shopName, setShopName] = useState('');
  const [clientName, setClientName] = useState('');
  const [contactNum, setContactNum] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Step 2 — Shop Address
  const [addr1, setAddr1] = useState('');
  const [addr2, setAddr2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');

  // Step 3 — Billing Address
  const [sameAsShop, setSameAsShop] = useState(true);
  const [bAddr1, setBAddr1] = useState('');
  const [bAddr2, setBAddr2] = useState('');
  const [bCity, setBCity] = useState('');
  const [bState, setBState] = useState('');
  const [bPincode, setBPincode] = useState('');

  const [successVisible, setSuccessVisible] = useState(false);

  const handleNext = async () => {
    if (step < 3) {
      setStep(s => s + 1);
      return;
    }
    // Final step — submit to backend
    if (!shopName.trim() || !clientName.trim() || !contactNum.trim() || !city.trim()) {
      Alert.alert('Missing fields', 'Please fill in all required fields.');
      return;
    }
    setSubmitting(true);
    try {
      const customerCode = shopName.trim().toUpperCase().replace(/\s+/g, '_').slice(0, 12);
      const fullAddress = [addr1, addr2].filter(Boolean).join(', ');
      await customersApi.create({
        customer_code: customerCode,
        customer_name: shopName.trim(),
        customer_type: 'RETAIL',
        price_tier: 'STANDARD',
        margin_pct: 0,
        contact_person: clientName.trim(),
        phone: contactNum.trim(),
        email: email.trim() || `${customerCode.toLowerCase()}@hunter.in`,
        address: fullAddress,
        city: city.trim(),
        credit_limit: 0,
        credit_days: 30,
      });
      setSuccessVisible(true);
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? 'Failed to add store. Please try again.';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };
  const handleBack = () => {
    if (step > 1) setStep(s => s - 1);
    else goBack();
  };

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>

        {/* ── Top bar ── */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.iconCircle} onPress={goBack}>
            <ChevronLeftIcon />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconCircle}>
            <BellIcon />
          </TouchableOpacity>
        </View>

        {/* ── Page title ── */}
        <Text style={styles.pageTitle}>Add Store</Text>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">

          {/* Progress */}
          <ProgressBar step={step} />

          {/* ── Step 1: Shop Details ── */}
          {step === 1 && (
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Shop Details</Text>
              <InputField
                label="Jewellery Shop"
                placeholder="Ambika Jewellers"
                value={shopName}
                onChangeText={setShopName}
              />
              <InputField
                label="Client Name"
                placeholder="Pritam Tiwari"
                value={clientName}
                onChangeText={setClientName}
              />
              <InputField
                label="Email"
                placeholder="store@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
              />
              {/* Contact number with prefix */}
              <View style={fieldStyles.wrap}>
                <Text style={fieldStyles.label}>Contact Number</Text>
                <View style={styles.phoneRow}>
                  <TouchableOpacity style={styles.countryCode}>
                    <ChevronDownIcon />
                    <Text style={styles.codeText}>+91</Text>
                  </TouchableOpacity>
                  <TextInput
                    style={styles.phoneInput}
                    placeholder="900 - 467 - 6678"
                    placeholderTextColor="#c8c8c8"
                    value={contactNum}
                    onChangeText={setContactNum}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>
            </View>
          )}

          {/* ── Step 2: Shop Address ── */}
          {step === 2 && (
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Shop Address</Text>
              <InputField
                label="Address 1"
                placeholder="Apartment no., House name & no."
                value={addr1}
                onChangeText={setAddr1}
              />
              <InputField
                label="Address 2"
                placeholder="Road no., Area name"
                value={addr2}
                onChangeText={setAddr2}
              />
              <DropdownField
                label="City"
                value={city}
                placeholder="Select City"
                options={CITIES}
                onSelect={setCity}
              />
              <DropdownField
                label="State"
                value={state}
                placeholder="Select State"
                options={STATES}
                onSelect={setState}
              />
              <InputField
                label="Pincode"
                placeholder="400001"
                value={pincode}
                onChangeText={setPincode}
                keyboardType="numeric"
              />
            </View>
          )}

          {/* ── Step 3: Billing Address ── */}
          {step === 3 && (
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Billing Address</Text>

              {/* Same-as-shop toggle */}
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Billing Address is same as shop address</Text>
                <Switch
                  value={sameAsShop}
                  onValueChange={setSameAsShop}
                  trackColor={{false: '#e0e0e0', true: '#ef9121'}}
                  thumbColor="white"
                />
              </View>

              <InputField
                label="Address 1"
                placeholder="Apartment no., House name & no."
                value={sameAsShop ? addr1 : bAddr1}
                onChangeText={v => sameAsShop ? setAddr1(v) : setBAddr1(v)}
              />
              <InputField
                label="Address 2"
                placeholder="Road no., Area name"
                value={sameAsShop ? addr2 : bAddr2}
                onChangeText={v => sameAsShop ? setAddr2(v) : setBAddr2(v)}
              />
              <DropdownField
                label="City"
                value={sameAsShop ? city : bCity}
                placeholder="Select City"
                options={CITIES}
                onSelect={v => sameAsShop ? setCity(v) : setBCity(v)}
              />
              <DropdownField
                label="State"
                value={sameAsShop ? state : bState}
                placeholder="Select State"
                options={STATES}
                onSelect={v => sameAsShop ? setState(v) : setBState(v)}
              />
              <InputField
                label="Pincode"
                placeholder="400001"
                value={sameAsShop ? pincode : bPincode}
                onChangeText={v => sameAsShop ? setPincode(v) : setBPincode(v)}
                keyboardType="numeric"
              />
            </View>
          )}

          <View style={{height: 8}} />
        </ScrollView>

        {/* ── Bottom action bar ── */}
        <View style={styles.actionBar}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.nextBtn}>
            <TouchableOpacity style={styles.nextBtnInner} onPress={handleNext} disabled={submitting}>
              {submitting ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.nextBtnText}>{step < 3 ? 'Next' : 'Add Store'}</Text>
              )}
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* ── Success Modal ── */}
        <Modal
          visible={successVisible}
          transparent
          animationType="fade"
          onRequestClose={() => {setSuccessVisible(false); goBack();}}>
          <View style={modalStyles.overlay}>
            <View style={modalStyles.card}>
              {/* Close button */}
              <TouchableOpacity
                style={modalStyles.closeWrap}
                onPress={() => {setSuccessVisible(false); goBack();}}>
                <LinearGradient
                  colors={['#db8310', '#f8d57c']}
                  style={modalStyles.closeBtn}>
                  <CloseIcon />
                </LinearGradient>
              </TouchableOpacity>

              {/* Green check */}
              <View style={modalStyles.checkCircle}>
                <Svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                  <Path d="M5 12l5 5L20 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </View>

              <Text style={modalStyles.title}>Added Successfully</Text>
              <Text style={modalStyles.subtitle}>
                The new store information has been successfully integrated into our systems.
              </Text>

              <TouchableOpacity
                style={modalStyles.doneBtn}
                onPress={() => {setSuccessVisible(false); goBack();}}>
                <Text style={modalStyles.doneBtnText}>Done</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={modalStyles.homeBtn}
                onPress={() => {setSuccessVisible(false); goBack();}}>
                <Text style={modalStyles.homeBtnText}>Back to Home</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </KeyboardAvoidingView>
  );
}

/* ─── Styles ─────────────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: isTablet ? 24 : 20,
    paddingBottom: 4,
  },
  iconCircle: {
    width: ICON_BTN_SIZE, height: ICON_BTN_SIZE, borderRadius: 100,
    backgroundColor: 'white', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  pageTitle: {
    fontSize: rf(28), fontWeight: '800', color: '#525252',
    paddingHorizontal: HORIZONTAL_PADDING, marginTop: 10, marginBottom: 16, letterSpacing: -0.5,
  },
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 100},
  formCard: {
    backgroundColor: 'white', borderRadius: isTablet ? 24 : 20, padding: isTablet ? 22 : 18,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  cardTitle: {fontSize: rf(18), fontWeight: '700', color: '#525252', marginBottom: 18},
  phoneRow: {flexDirection: 'row', gap: 10},
  countryCode: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#f7f7f7', borderRadius: 14,
    paddingHorizontal: 12, paddingVertical: isTablet ? 15 : 13,
  },
  codeText: {fontSize: rf(14), fontWeight: '600', color: '#525252'},
  phoneInput: {
    flex: 1, backgroundColor: '#f7f7f7', borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: isTablet ? 15 : 13,
    fontSize: rf(14), color: '#525252',
  },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 18,
  },
  toggleLabel: {flex: 1, fontSize: rf(13), fontWeight: '500', color: '#525252', marginRight: 12, lineHeight: 18},
  actionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 12,
    padding: isTablet ? 20 : 16,
    paddingBottom: isTablet ? 28 : Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#f5f5f5',
  },
  backBtn: {
    flex: 1, paddingVertical: isTablet ? 16 : 14, borderRadius: 100,
    backgroundColor: 'white', alignItems: 'center',
    borderWidth: 1, borderColor: '#e8e8e8',
  },
  backBtnText: {fontSize: rf(15), fontWeight: '700', color: '#525252'},
  nextBtn: {flex: 2, borderRadius: 100},
  nextBtnInner: {paddingVertical: isTablet ? 16 : 14, alignItems: 'center'},
  nextBtnText: {fontSize: rf(15), fontWeight: '700', color: 'white'},
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center', alignItems: 'center', padding: 24,
  },
  card: {
    backgroundColor: 'white', borderRadius: 28,
    padding: isTablet ? 36 : 28, width: '100%', maxWidth: isTablet ? 440 : 340, alignItems: 'center',
  },
  closeWrap: {alignSelf: 'flex-end', marginBottom: 8},
  closeBtn: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  checkCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#4caf50', alignItems: 'center', justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#4caf50', shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 8,
  },
  title: {fontSize: 22, fontWeight: '800', color: '#525252', marginBottom: 10, textAlign: 'center'},
  subtitle: {
    fontSize: 13, color: '#a3a3a3', textAlign: 'center',
    lineHeight: 20, marginBottom: 24,
  },
  doneBtn: {
    alignSelf: 'stretch', paddingVertical: 14,
    backgroundColor: '#fdf4e3', borderRadius: 100,
    alignItems: 'center', marginBottom: 10,
  },
  doneBtnText: {fontSize: 15, fontWeight: '700', color: '#ef9121'},
  homeBtn: {
    alignSelf: 'stretch', paddingVertical: 14,
    borderRadius: 100, borderWidth: 1.5, borderColor: '#e8e8e8',
    alignItems: 'center',
  },
  homeBtnText: {fontSize: 15, fontWeight: '700', color: '#525252'},
});
