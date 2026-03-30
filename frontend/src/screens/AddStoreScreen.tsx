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
} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CheckIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M20 6L9 17l-5-5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const StoreIcon = () => (
  <Svg width="32" height="32" viewBox="0 0 24 24" fill="none">
    <Path d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M9 21V12h6v9" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const STEPS = ['Shop Details', 'Shop Address', 'Billing Address'];

interface InputFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'numeric';
}
function InputField({label, placeholder, value, onChangeText, keyboardType = 'default'}: InputFieldProps) {
  return (
    <View style={fieldStyles.wrapper}>
      <Text style={fieldStyles.label}>{label}</Text>
      <TextInput
        style={fieldStyles.input}
        placeholder={placeholder}
        placeholderTextColor="#c0c0c0"
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
      />
    </View>
  );
}
const fieldStyles = StyleSheet.create({
  wrapper: {marginBottom: 16},
  label: {fontSize: 13, fontWeight: '600', color: '#525252', marginBottom: 6},
  input: {
    backgroundColor: 'white', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13,
    fontSize: 14, color: '#525252', borderWidth: 1.5, borderColor: '#ebebeb',
  },
});

interface Props extends NavProps {}

export default function AddStoreScreen({navigate, goBack}: Props) {
  const [step, setStep] = useState(0);
  const [successVisible, setSuccessVisible] = useState(false);

  // Step 1 — Shop Details
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gst, setGst] = useState('');

  // Step 2 — Shop Address
  const [shopStreet, setShopStreet] = useState('');
  const [shopCity, setShopCity] = useState('');
  const [shopState, setShopState] = useState('');
  const [shopPin, setShopPin] = useState('');

  // Step 3 — Billing Address
  const [sameAsShop, setSameAsShop] = useState(false);
  const [billStreet, setBillStreet] = useState('');
  const [billCity, setBillCity] = useState('');
  const [billState, setBillState] = useState('');
  const [billPin, setBillPin] = useState('');

  const canProceed = () => {
    if (step === 0) return shopName.trim().length > 0 && ownerName.trim().length > 0 && phone.trim().length > 0;
    if (step === 1) return shopStreet.trim().length > 0 && shopCity.trim().length > 0;
    return sameAsShop || (billStreet.trim().length > 0 && billCity.trim().length > 0);
  };

  const handleNext = () => {
    if (step < 2) {
      setStep(s => s + 1);
    } else {
      setSuccessVisible(true);
    }
  };

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={goBack}>
            <ChevronLeftIcon />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Add Store</Text>
          <View style={styles.topRight} />
        </View>

        {/* Step indicator */}
        <View style={styles.stepIndicator}>
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <View style={styles.stepItem}>
                <View style={[styles.stepCircle, i <= step && styles.stepCircleActive]}>
                  {i < step ? (
                    <CheckIcon />
                  ) : (
                    <Text style={[styles.stepNum, i === step && styles.stepNumActive]}>{i + 1}</Text>
                  )}
                </View>
                <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{s}</Text>
              </View>
              {i < STEPS.length - 1 && (
                <View style={[styles.stepLine, i < step && styles.stepLineActive]} />
              )}
            </React.Fragment>
          ))}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Shop Details</Text>
              <InputField label="Shop Name *" placeholder="e.g. Ambika Jewellers" value={shopName} onChangeText={setShopName} />
              <InputField label="Owner Name *" placeholder="e.g. Ramesh Gupta" value={ownerName} onChangeText={setOwnerName} />
              <InputField label="Phone Number *" placeholder="+91 98765 43210" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <InputField label="Email Address" placeholder="shop@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
              <InputField label="GST Number" placeholder="22AAAAA0000A1Z5" value={gst} onChangeText={setGst} />
            </View>
          )}

          {step === 1 && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Shop Address</Text>
              <InputField label="Street Address *" placeholder="Shop No., Street, Area" value={shopStreet} onChangeText={setShopStreet} />
              <InputField label="City *" placeholder="Mumbai" value={shopCity} onChangeText={setShopCity} />
              <InputField label="State" placeholder="Maharashtra" value={shopState} onChangeText={setShopState} />
              <InputField label="PIN Code" placeholder="400001" value={shopPin} onChangeText={setShopPin} keyboardType="numeric" />
            </View>
          )}

          {step === 2 && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Billing Address</Text>
              <TouchableOpacity style={styles.sameAsRow} onPress={() => setSameAsShop(s => !s)} activeOpacity={0.7}>
                <View style={[styles.checkbox, sameAsShop && styles.checkboxActive]}>
                  {sameAsShop && <CheckIcon />}
                </View>
                <Text style={styles.sameAsText}>Same as shop address</Text>
              </TouchableOpacity>
              {!sameAsShop && (
                <>
                  <InputField label="Street Address *" placeholder="Billing address line" value={billStreet} onChangeText={setBillStreet} />
                  <InputField label="City *" placeholder="Mumbai" value={billCity} onChangeText={setBillCity} />
                  <InputField label="State" placeholder="Maharashtra" value={billState} onChangeText={setBillState} />
                  <InputField label="PIN Code" placeholder="400001" value={billPin} onChangeText={setBillPin} keyboardType="numeric" />
                </>
              )}
            </View>
          )}

          <View style={styles.bottomSpacer} />
        </ScrollView>

        {/* Bottom actions */}
        <View style={styles.actionBar}>
          {step > 0 && (
            <TouchableOpacity style={styles.backStepBtn} onPress={() => setStep(s => s - 1)}>
              <Text style={styles.backStepText}>Back</Text>
            </TouchableOpacity>
          )}
          <LinearGradient
            colors={canProceed() ? ['#db8310', '#f8d57c'] : ['#d0d0d0', '#e0e0e0']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={[styles.nextBtn, step === 0 && {flex: 1}]}>
            <TouchableOpacity style={styles.nextBtnInner} onPress={handleNext} disabled={!canProceed()}>
              <Text style={styles.nextText}>{step < 2 ? 'Next' : 'Add Store'}</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Success modal */}
        <Modal visible={successVisible} transparent animationType="fade" onRequestClose={() => { setSuccessVisible(false); goBack(); }}>
          <View style={modalStyles.overlay}>
            <View style={modalStyles.box}>
              <View style={modalStyles.iconWrap}>
                <StoreIcon />
              </View>
              <Text style={modalStyles.title}>Store Added!</Text>
              <Text style={modalStyles.message}>{shopName || 'The store'} has been successfully added to your list.</Text>
              <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={modalStyles.doneBtn}>
                <TouchableOpacity style={modalStyles.doneBtnInner} onPress={() => { setSuccessVisible(false); goBack(); }}>
                  <Text style={modalStyles.doneText}>Done</Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          </View>
        </Modal>
      </View>
    </KeyboardAvoidingView>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center'},
  box: {backgroundColor: 'white', borderRadius: 24, padding: 28, width: 320, alignItems: 'center'},
  iconWrap: {width: 64, height: 64, borderRadius: 32, backgroundColor: '#fdf4e3', alignItems: 'center', justifyContent: 'center', marginBottom: 16},
  title: {fontSize: 20, fontWeight: '800', color: '#525252', marginBottom: 8},
  message: {fontSize: 14, color: '#a3a3a3', textAlign: 'center', lineHeight: 20, marginBottom: 24},
  doneBtn: {borderRadius: 100, alignSelf: 'stretch'},
  doneBtnInner: {paddingVertical: 14, alignItems: 'center'},
  doneText: {fontSize: 15, fontWeight: '700', color: 'white'},
});

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: 20, paddingBottom: 8,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 100, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  topTitle: {fontSize: 18, fontWeight: '700', color: '#525252'},
  topRight: {width: 40},
  stepIndicator: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16,
  },
  stepItem: {alignItems: 'center', gap: 4},
  stepCircle: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#e8e8e8',
    alignItems: 'center', justifyContent: 'center',
  },
  stepCircleActive: {backgroundColor: '#ef9121'},
  stepNum: {fontSize: 13, fontWeight: '700', color: '#a3a3a3'},
  stepNumActive: {color: 'white'},
  stepLabel: {fontSize: 10, fontWeight: '600', color: '#a3a3a3', textAlign: 'center', maxWidth: 70},
  stepLabelActive: {color: '#ef9121'},
  stepLine: {flex: 1, height: 2, backgroundColor: '#e8e8e8', marginBottom: 14},
  stepLineActive: {backgroundColor: '#ef9121'},
  scroll: {paddingHorizontal: 24, paddingBottom: 100},
  formCard: {
    backgroundColor: 'white', borderRadius: 24, padding: 20,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  formTitle: {fontSize: 18, fontWeight: '700', color: '#525252', marginBottom: 20},
  sameAsRow: {flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20},
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#d0d0d0',
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxActive: {backgroundColor: '#ef9121', borderColor: '#ef9121'},
  sameAsText: {fontSize: 14, fontWeight: '600', color: '#525252'},
  bottomSpacer: {height: 8},
  actionBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 12, padding: 16, paddingBottom: 24,
    backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#f5f5f5',
  },
  backStepBtn: {
    flex: 1, paddingVertical: 14, borderRadius: 100,
    backgroundColor: '#f2f2f2', alignItems: 'center',
  },
  backStepText: {fontSize: 14, fontWeight: '700', color: '#525252'},
  nextBtn: {flex: 2, borderRadius: 100},
  nextBtnInner: {paddingVertical: 14, alignItems: 'center'},
  nextText: {fontSize: 14, fontWeight: '700', color: 'white'},
});
