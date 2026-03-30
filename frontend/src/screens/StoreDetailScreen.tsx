import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

type VisitStatus = 'none' | 'unvisited' | 'visited' | 'completed';

const ChevronLeftIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const BellIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CartIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ChevronRightIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CalendarIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CloseIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6l12 12" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
  </Svg>
);
const DiamondIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M12 2l5 7H7l5-7zM7 9l5 13L2 9h5zM17 9l-5 13 10-13h-5z" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const GoldIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke="#ef9121" strokeWidth="1.8" />
    <Path d="M8 12h8M12 8v8" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);

const PAST_ORDERS = [
  {
    id: '1',
    date: '1st September 2026',
    time: '1:00 PM',
    images: ['https://via.placeholder.com/60', 'https://via.placeholder.com/60', 'https://via.placeholder.com/60'],
    extra: 1,
  },
];

interface MarkIncompleteModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (reason: string) => void;
}
const MarkIncompleteModal = ({visible, onClose, onSelect}: MarkIncompleteModalProps) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={modalStyles.overlay}>
      <View style={modalStyles.card}>
        <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
          <LinearGradient colors={['#db8310', '#f8d57c']} style={modalStyles.closeBtnGrad}><CloseIcon /></LinearGradient>
        </TouchableOpacity>
        <Text style={modalStyles.emoji}>🏪</Text>
        <Text style={modalStyles.title}>Mark Incomplete?</Text>
        <Text style={modalStyles.subtitle}>Select the reasons to mark incomplete</Text>
        {['Didn\'t Make It', 'Store Closed', 'Other Reasons'].map(r => (
          <TouchableOpacity key={r} style={modalStyles.optionBtn} onPress={() => onSelect(r)}>
            <Text style={modalStyles.optionText}>{r}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  </Modal>
);

interface MarkCompleteModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}
const MarkCompleteModal = ({visible, onClose, onConfirm}: MarkCompleteModalProps) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={modalStyles.overlay}>
      <View style={modalStyles.card}>
        <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
          <LinearGradient colors={['#db8310', '#f8d57c']} style={modalStyles.closeBtnGrad}><CloseIcon /></LinearGradient>
        </TouchableOpacity>
        <Text style={modalStyles.emoji}>🏪</Text>
        <Text style={modalStyles.title}>Mark Complete?</Text>
        <Text style={modalStyles.subtitle}>Select the reasons to mark complete</Text>
        <TouchableOpacity style={modalStyles.optionBtn} onPress={onConfirm}>
          <Text style={modalStyles.optionText}>Yes</Text>
        </TouchableOpacity>
        <TouchableOpacity style={modalStyles.outlineBtn} onPress={onClose}>
          <Text style={modalStyles.outlineText}>No</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

interface DidTheyOrderModalProps {
  visible: boolean;
  onClose: () => void;
  onYes: () => void;
  onNo: () => void;
}
const DidTheyOrderModal = ({visible, onClose, onYes, onNo}: DidTheyOrderModalProps) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={modalStyles.overlay}>
      <View style={modalStyles.card}>
        <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
          <LinearGradient colors={['#db8310', '#f8d57c']} style={modalStyles.closeBtnGrad}><CloseIcon /></LinearGradient>
        </TouchableOpacity>
        <Text style={modalStyles.emoji}>🛍️</Text>
        <Text style={modalStyles.title}>Did They Place Order?</Text>
        <Text style={modalStyles.subtitle}>Select the below answers to mark complete</Text>
        <TouchableOpacity style={modalStyles.optionBtn} onPress={onYes}>
          <Text style={modalStyles.optionText}>Yes</Text>
        </TouchableOpacity>
        <TouchableOpacity style={modalStyles.outlineBtn} onPress={onNo}>
          <Text style={modalStyles.outlineText}>No</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

interface InputRecordedModalProps {
  visible: boolean;
  onClose: () => void;
}
const InputRecordedModal = ({visible, onClose}: InputRecordedModalProps) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={modalStyles.overlay}>
      <View style={modalStyles.card}>
        <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
          <LinearGradient colors={['#db8310', '#f8d57c']} style={modalStyles.closeBtnGrad}><CloseIcon /></LinearGradient>
        </TouchableOpacity>
        <View style={modalStyles.successIcon}><Text style={modalStyles.checkmark}>✓</Text></View>
        <Text style={modalStyles.title}>Input Recorded</Text>
        <Text style={modalStyles.subtitle}>The unvisited reason has been successfully recorded and saved in the history.</Text>
        <TouchableOpacity style={modalStyles.optionBtn} onPress={onClose}>
          <Text style={modalStyles.optionText}>Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

interface Props extends NavProps {}

export default function StoreDetailScreen({navigate, goBack, params}: Props) {
  const store = params?.store ?? {
    name: 'Ambika Jewellers',
    address: 'Kajuapada, Pipe Line Rd, Kurla West, Mumbai, Maharashtra 400072',
    distance: '1.9km away',
  };

  const [status, setStatus] = useState<VisitStatus>('none');
  const [incompleteModal, setIncompleteModal] = useState(false);
  const [completeModal, setCompleteModal] = useState(false);
  const [didOrderModal, setDidOrderModal] = useState(false);
  const [recordedModal, setRecordedModal] = useState(false);

  const handleIncomplete = (reason: string) => {
    setIncompleteModal(false);
    setStatus('unvisited');
    setTimeout(() => setRecordedModal(true), 300);
  };

  const handleComplete = () => {
    setCompleteModal(false);
    setDidOrderModal(true);
  };

  const handleDidOrder = (yes: boolean) => {
    setDidOrderModal(false);
    setStatus('visited');
  };

  const renderButtons = () => {
    if (status === 'none') {
      return (
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.btnIncomplete} onPress={() => setIncompleteModal(true)}>
            <Text style={styles.btnIncompleteText}>Incomplete</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnComplete} onPress={() => setCompleteModal(true)}>
            <Text style={styles.btnCompleteText}>Complete</Text>
          </TouchableOpacity>
          <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.btnTakeOrder}>
            <TouchableOpacity onPress={() => navigate('productList', {store})}>
              <Text style={styles.btnTakeOrderText}>Take Order</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      );
    }
    if (status === 'unvisited') {
      return (
        <View style={styles.btnRow}>
          <TouchableOpacity style={[styles.btnIncomplete, styles.btnActive]}>
            <Text style={styles.btnIncompleteText}>Unvisited</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnComplete}>
            <Text style={styles.btnCompleteText}>Visited</Text>
          </TouchableOpacity>
          <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.btnTakeOrder}>
            <TouchableOpacity onPress={() => navigate('productList', {store})}>
              <Text style={styles.btnTakeOrderText}>Take Order</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      );
    }
    if (status === 'visited') {
      return (
        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.btnEditVisit} onPress={() => {}}>
            <Text style={styles.btnEditText}>Edit Visit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnMarkedUnvisited}>
            <Text style={styles.btnMarkedText}>Marked Unvisited</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      {/* Map area */}
      <View style={styles.mapArea}>
        <View style={[styles.road, {top: '35%', left: 0, right: 0, height: 10}]} />
        <View style={[styles.road, {top: '60%', left: 0, right: 0, height: 8}]} />
        <View style={[styles.road, {top: 0, bottom: 0, left: '30%', width: 10}]} />
        <View style={[styles.road, {top: 0, bottom: 0, left: '65%', width: 8}]} />
        <View style={[styles.block, {top: '5%', left: '5%', width: '22%', height: '25%'}]} />
        <View style={[styles.block, {top: '5%', left: '35%', width: '25%', height: '10%'}]} />
        <View style={[styles.block, {top: '5%', left: '70%', width: '26%', height: '25%'}]} />
        <View style={[styles.block, {top: '42%', left: '5%', width: '20%', height: '14%'}]} />
        <View style={[styles.block, {top: '42%', left: '35%', width: '25%', height: '14%'}]} />

        {/* Store pin */}
        <View style={[styles.storePin, {top: '18%', left: '28%'}]}>
          <Text style={styles.pinText}>{store.name}{'\n'}{store.distance || '1.6 Km'}</Text>
        </View>

        {/* Back button */}
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <ChevronLeftIcon />
        </TouchableOpacity>

        {/* Right buttons */}
        <View style={styles.rightBtns}>
          <TouchableOpacity style={styles.mapBtn}><BellIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.mapBtn}><CartIcon /></TouchableOpacity>
        </View>
      </View>

      {/* Bottom sheet */}
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
          {/* Store info */}
          <View style={styles.storeHeader}>
            <View style={{flex: 1}}>
              <Text style={styles.storeName}>{store.name}</Text>
              <Text style={styles.storeAddr}>{store.address}</Text>
              <Text style={styles.storeDist}>{store.distance || '1.9km away'}</Text>
            </View>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigate('addStore', {store})}>
              <Text style={styles.addBtnText}>Add +</Text>
            </TouchableOpacity>
          </View>

          {/* Status buttons */}
          {renderButtons()}

          {/* Past Buying — show data if visited, else show No Information */}
          {status === 'visited' ? (
            <>
              <TouchableOpacity style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>Past Buying</Text>
                <ChevronRightIcon />
              </TouchableOpacity>
              <View style={styles.pastBuyingCard}>
                <View style={styles.pastBuyingHeader}>
                  <View style={styles.calendarIcon}><CalendarIcon /></View>
                  <View>
                    <Text style={styles.pastDate}>1st September 2026</Text>
                    <Text style={styles.pastTime}>1:00 PM</Text>
                  </View>
                </View>
                <Text style={styles.ordersLabel}>Orders:</Text>
                <View style={styles.orderImages}>
                  {[1, 2, 3].map(i => (
                    <View key={i} style={styles.orderThumb}>
                      <View style={styles.thumbPlaceholder} />
                    </View>
                  ))}
                  <View style={[styles.orderThumb, styles.orderThumbDark]}>
                    <Text style={styles.orderThumbMore}>+1</Text>
                  </View>
                </View>
                <TouchableOpacity style={styles.viewOrdersBtn}>
                  <Text style={styles.viewOrdersText}>View Orders</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>Past Buying Rate</Text>
                <ChevronRightIcon />
              </TouchableOpacity>
              <View style={styles.rateCard}>
                <View style={styles.rateIcon}><DiamondIcon /></View>
                <View style={{flex: 1}}>
                  <Text style={styles.rateName}>Diamond</Text>
                  <Text style={styles.ratePrice}>₹50,000/Carat</Text>
                </View>
              </View>
              <View style={[styles.rateCard, {marginBottom: 0}]}>
                <View style={styles.rateIcon}><GoldIcon /></View>
                <View style={{flex: 1}}>
                  <Text style={styles.rateName}>Gold</Text>
                  <Text style={styles.ratePrice}>₹14,330.98/gram</Text>
                </View>
              </View>
            </>
          ) : (
            /* No Information card */
            <View style={styles.noInfoCard}>
              <Text style={styles.noInfoEmoji}>🏪</Text>
              <Text style={styles.noInfoTitle}>No Information</Text>
              <Text style={styles.noInfoSubtitle}>
                We are currently unable to locate information regarding this vendor; it may be a new addition to our database.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Modals */}
      <MarkIncompleteModal
        visible={incompleteModal}
        onClose={() => setIncompleteModal(false)}
        onSelect={handleIncomplete}
      />
      <MarkCompleteModal
        visible={completeModal}
        onClose={() => setCompleteModal(false)}
        onConfirm={handleComplete}
      />
      <DidTheyOrderModal
        visible={didOrderModal}
        onClose={() => setDidOrderModal(false)}
        onYes={() => handleDidOrder(true)}
        onNo={() => handleDidOrder(false)}
      />
      <InputRecordedModal
        visible={recordedModal}
        onClose={() => setRecordedModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  mapArea: {flex: 1, backgroundColor: '#e8e8e8', position: 'relative'},
  road: {position: 'absolute', backgroundColor: '#ccc'},
  block: {position: 'absolute', backgroundColor: '#d4d4d4', borderRadius: 4},
  storePin: {
    position: 'absolute',
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: '#ef9121',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  pinText: {fontSize: 10, color: '#ef9121', fontWeight: '700', textAlign: 'center', lineHeight: 14},
  backBtn: {
    position: 'absolute',
    top: 16,
    left: 16,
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
  rightBtns: {position: 'absolute', top: 12, right: 16, flexDirection: 'row', gap: 8},
  mapBtn: {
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
  sheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '62%',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -3},
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 8,
    paddingTop: 12,
  },
  handle: {width: 36, height: 4, borderRadius: 2, backgroundColor: '#e9e9e9', alignSelf: 'center', marginBottom: 16},
  sheetContent: {paddingHorizontal: 20, paddingBottom: 24},
  storeHeader: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16},
  storeName: {fontSize: 22, fontWeight: '700', color: '#525252', marginBottom: 4},
  storeAddr: {fontSize: 13, color: '#a3a3a3', marginBottom: 4, lineHeight: 18},
  storeDist: {fontSize: 13, color: '#a3a3a3'},
  addBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#ef9121',
  },
  addBtnText: {fontSize: 13, color: '#ef9121', fontWeight: '600'},
  btnRow: {flexDirection: 'row', gap: 8, marginBottom: 20},
  btnIncomplete: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 100,
    backgroundColor: '#ffe5e5',
    alignItems: 'center',
  },
  btnActive: {backgroundColor: '#ffe5e5'},
  btnIncompleteText: {fontSize: 13, fontWeight: '700', color: '#f64f59'},
  btnComplete: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 100,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
  },
  btnCompleteText: {fontSize: 13, fontWeight: '700', color: '#ef9121'},
  btnTakeOrder: {
    flex: 1.2,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnTakeOrderText: {fontSize: 13, fontWeight: '700', color: 'white', paddingVertical: 10},
  btnEditVisit: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 100,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
  },
  btnEditText: {fontSize: 13, fontWeight: '700', color: '#ef9121'},
  btnMarkedUnvisited: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 100,
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
  },
  btnMarkedText: {fontSize: 13, fontWeight: '700', color: '#525252'},
  sectionRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
  sectionTitle: {fontSize: 16, fontWeight: '700', color: '#525252'},
  pastBuyingCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  pastBuyingHeader: {flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10},
  calendarIcon: {width: 36, height: 36, borderRadius: 8, backgroundColor: '#fdf4e3', alignItems: 'center', justifyContent: 'center'},
  pastDate: {fontSize: 14, fontWeight: '700', color: '#525252'},
  pastTime: {fontSize: 12, color: '#a3a3a3'},
  ordersLabel: {fontSize: 12, color: '#a3a3a3', fontWeight: '500', marginBottom: 8},
  orderImages: {flexDirection: 'row', gap: 6, marginBottom: 12},
  orderThumb: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 6,
    backgroundColor: '#f2f2f2',
    overflow: 'hidden',
  },
  thumbPlaceholder: {flex: 1, backgroundColor: '#e0d0b0'},
  orderThumbDark: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderThumbMore: {color: 'white', fontWeight: '700', fontSize: 14},
  viewOrdersBtn: {
    paddingVertical: 10,
    borderRadius: 100,
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
  },
  viewOrdersText: {fontSize: 14, fontWeight: '700', color: '#525252'},
  rateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  rateIcon: {width: 36, height: 36, borderRadius: 8, backgroundColor: '#fdf4e3', alignItems: 'center', justifyContent: 'center'},
  rateName: {fontSize: 14, fontWeight: '700', color: '#525252'},
  ratePrice: {fontSize: 12, color: '#a3a3a3'},
  noInfoCard: {
    backgroundColor: '#f7f7f7',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginTop: 4,
  },
  noInfoEmoji: {fontSize: 64, marginBottom: 12},
  noInfoTitle: {fontSize: 20, fontWeight: '700', color: '#525252', marginBottom: 8},
  noInfoSubtitle: {
    fontSize: 13, color: '#a3a3a3', textAlign: 'center', lineHeight: 20,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', padding: 24},
  card: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 20,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    gap: 12,
  },
  closeBtn: {alignSelf: 'flex-end'},
  closeBtnGrad: {width: 32, height: 32, borderRadius: 100, alignItems: 'center', justifyContent: 'center'},
  emoji: {fontSize: 60, marginVertical: 4},
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#34c759',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  checkmark: {fontSize: 40, color: 'white', fontWeight: '700'},
  title: {fontSize: 22, fontWeight: '700', color: '#525252', textAlign: 'center'},
  subtitle: {fontSize: 13, color: '#a3a3a3', textAlign: 'center', lineHeight: 18},
  optionBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 100,
    backgroundColor: '#fdf4e3',
    alignItems: 'center',
    marginTop: 4,
  },
  optionText: {fontSize: 14, fontWeight: '700', color: '#ef9121'},
  outlineBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: '#e9e9e9',
    alignItems: 'center',
  },
  outlineText: {fontSize: 14, fontWeight: '700', color: '#525252'},
});
