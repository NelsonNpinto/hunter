import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import {NavProps} from '../../App';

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
const BuildingIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M9 21V12h6v9" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const CheckCircleIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#22c55e" strokeWidth="2" />
    <Path d="M8 12l3 3 5-5" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const XCircleIcon = () => (
  <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#ef4444" strokeWidth="2" />
    <Path d="M15 9l-6 6M9 9l6 6" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);
const ChevronRightIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const HISTORY = [
  {
    section: 'Today',
    visits: [
      {id: '1', store: 'Ambika Jewellers', address: 'Kajuapada, Kurla West, Mumbai', time: '10:30 AM', status: 'completed', orderValue: '₹1,20,000'},
      {id: '2', store: 'Tattava Gemstone', address: 'Tilak Road, Mumbai', time: '12:15 PM', status: 'incomplete', orderValue: null},
      {id: '3', store: 'Ghanshyam Stones', address: 'Ratlial Mehta Marg, Mumbai', time: '2:45 PM', status: 'completed', orderValue: '₹3,60,000'},
    ],
  },
  {
    section: 'Yesterday',
    visits: [
      {id: '4', store: 'Mohan Gems', address: 'Khokhan Lane, Mumbai', time: '11:00 AM', status: 'completed', orderValue: '₹85,000'},
      {id: '5', store: 'Madhav & Sons Jewellers', address: 'Chembur East, Mumbai', time: '3:30 PM', status: 'incomplete', orderValue: null},
    ],
  },
  {
    section: 'Mar 28',
    visits: [
      {id: '6', store: 'Ambika Jewellers', address: 'Kajuapada, Kurla West, Mumbai', time: '9:00 AM', status: 'completed', orderValue: '₹2,10,000'},
      {id: '7', store: 'Tattava Gemstone', address: 'Tilak Road, Mumbai', time: '11:30 AM', status: 'completed', orderValue: '₹68,000'},
    ],
  },
];

const FILTERS = ['All', 'Completed', 'Incomplete'];

interface Props {
  navigate: NavProps['navigate'];
}

export default function HistoryScreen({navigate}: Props) {
  const [activeFilter, setActiveFilter] = useState('All');

  const filteredHistory = HISTORY.map(section => ({
    ...section,
    visits: section.visits.filter(v => {
      if (activeFilter === 'All') return true;
      if (activeFilter === 'Completed') return v.status === 'completed';
      return v.status === 'incomplete';
    }),
  })).filter(section => section.visits.length > 0);

  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={styles.pageTitle}>Visit History</Text>
        <View style={styles.topRight}>
          <TouchableOpacity style={styles.iconBtn}><SearchIcon /></TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}><BellIcon /></TouchableOpacity>
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterPill, activeFilter === f && styles.filterPillActive]}
            onPress={() => setActiveFilter(f)}>
            <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {filteredHistory.map(section => (
          <View key={section.section} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.section}</Text>
            {section.visits.map(visit => (
              <TouchableOpacity
                key={visit.id}
                style={styles.visitCard}
                activeOpacity={0.8}
                onPress={() => navigate('storeDetail', {store: {name: visit.store, address: visit.address, distance: ''}})}>
                <View style={styles.cardLeft}>
                  <View style={styles.storeIcon}>
                    <BuildingIcon />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.storeName}>{visit.store}</Text>
                    <Text style={styles.storeAddr}>{visit.address}</Text>
                    <Text style={styles.visitTime}>{visit.time}</Text>
                  </View>
                </View>
                <View style={styles.cardRight}>
                  <View style={[styles.statusBadge, visit.status === 'completed' ? styles.statusCompleted : styles.statusIncomplete]}>
                    {visit.status === 'completed' ? <CheckCircleIcon /> : <XCircleIcon />}
                    <Text style={[styles.statusText, visit.status === 'completed' ? styles.statusTextCompleted : styles.statusTextIncomplete]}>
                      {visit.status === 'completed' ? 'Completed' : 'Incomplete'}
                    </Text>
                  </View>
                  {visit.orderValue && (
                    <Text style={styles.orderValue}>{visit.orderValue}</Text>
                  )}
                  <ChevronRightIcon />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ))}
        {filteredHistory.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No visits found</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: 20, paddingBottom: 8,
  },
  pageTitle: {fontSize: 28, fontWeight: '700', color: '#525252', letterSpacing: -0.5},
  topRight: {flexDirection: 'row', gap: 8},
  iconBtn: {
    width: 40, height: 40, borderRadius: 100, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  filterRow: {flexDirection: 'row', gap: 8, paddingHorizontal: 24, paddingBottom: 12},
  filterPill: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100,
    backgroundColor: 'white', borderWidth: 1.5, borderColor: '#e8e8e8',
  },
  filterPillActive: {backgroundColor: '#fdf4e3', borderColor: '#ef9121'},
  filterText: {fontSize: 13, fontWeight: '600', color: '#a3a3a3'},
  filterTextActive: {color: '#ef9121'},
  scroll: {paddingHorizontal: 24, paddingBottom: 24},
  section: {marginBottom: 20},
  sectionTitle: {fontSize: 14, fontWeight: '700', color: '#a3a3a3', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5},
  visitCard: {
    backgroundColor: 'white', borderRadius: 20, padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  cardLeft: {flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1},
  storeIcon: {
    width: 40, height: 40, borderRadius: 10, backgroundColor: '#fdf4e3',
    alignItems: 'center', justifyContent: 'center',
  },
  cardInfo: {flex: 1},
  storeName: {fontSize: 14, fontWeight: '700', color: '#525252'},
  storeAddr: {fontSize: 11, color: '#a3a3a3', marginTop: 2, lineHeight: 16},
  visitTime: {fontSize: 11, color: '#a3a3a3', marginTop: 4},
  cardRight: {alignItems: 'flex-end', gap: 4},
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 100,
  },
  statusCompleted: {backgroundColor: '#f0fdf4'},
  statusIncomplete: {backgroundColor: '#fff0f0'},
  statusText: {fontSize: 11, fontWeight: '700'},
  statusTextCompleted: {color: '#22c55e'},
  statusTextIncomplete: {color: '#ef4444'},
  orderValue: {fontSize: 13, fontWeight: '700', color: '#525252'},
  emptyState: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60},
  emptyText: {fontSize: 16, color: '#a3a3a3'},
});
