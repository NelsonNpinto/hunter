import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import {isTablet, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import {NavProps} from '../../App';
import {useAuth} from '../context/AuthContext';

const ChevronRightIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const LogOutIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="#f64f59" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

interface ListRowProps {
  label: string;
  onPress?: () => void;
  danger?: boolean;
  isLast?: boolean;
}

function ListRow({label, onPress, danger, isLast}: ListRowProps) {
  return (
    <TouchableOpacity
      style={[rowStyles.row, isLast && rowStyles.rowLast]}
      onPress={onPress}
      activeOpacity={0.7}>
      <Text style={[rowStyles.label, danger && rowStyles.dangerLabel]}>{label}</Text>
      {danger ? <LogOutIcon /> : <ChevronRightIcon />}
    </TouchableOpacity>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e9e9e9',
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  label: {
    fontSize: rf(16),
    fontWeight: '500',
    color: '#525252',
    letterSpacing: -0.64,
    flex: 1,
  },
  dangerLabel: {
    color: '#f64f59',
    fontWeight: '700',
  },
});

interface Props {
  navigate: NavProps['navigate'];
}

export default function ProfileScreen({navigate}: Props) {
  const {user, logout} = useAuth();
  const [logoutVisible, setLogoutVisible] = useState(false);

  const fullName = user?.full_name?.trim() || '--';
  const initials = fullName !== '--'
    ? (fullName.trim().split(' ').map((w: string) => w[0] ?? '').join('').toUpperCase().slice(0, 2) || '--')
    : '--';
  const roleLabel = user?.user_role?.toLowerCase().includes('manager') ? 'Manager' : 'Hunter Executive';

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>

        {/* Page Title */}
        <Text style={styles.pageTitle}>Profile</Text>

        {/* Profile Banner Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{fullName}</Text>
            <Text style={styles.profileRole}>{roleLabel}</Text>
          </View>
        </View>

        {/* Account Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Details</Text>
          <View style={styles.card}>
            <ListRow label="Profile" onPress={() => navigate('editProfile', {})} />
            <ListRow label="Contact" onPress={() => navigate('editProfile', {})} />
            <ListRow label="Performance Dashboard" onPress={() => {}} isLast />
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.card}>
            <ListRow label="Appearances" onPress={() => {}} />
            <ListRow label="Notification" onPress={() => {}} />
            <ListRow label="Privacy Centre" onPress={() => {}} />
            <ListRow
              label="Log Out"
              onPress={() => setLogoutVisible(true)}
              danger
              isLast
            />
          </View>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Log out confirm modal */}
      <Modal
        visible={logoutVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutVisible(false)}>
        <View style={modalStyles.overlay}>
          <View style={modalStyles.box}>
            <Text style={modalStyles.title}>Log Out?</Text>
            <Text style={modalStyles.message}>
              You will be signed out of your Hunter account.
            </Text>
            <View style={modalStyles.row}>
              <TouchableOpacity
                style={modalStyles.cancelBtn}
                onPress={() => setLogoutVisible(false)}>
                <Text style={modalStyles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={modalStyles.logoutBtn}
                onPress={() => {
                  setLogoutVisible(false);
                  logout();
                }}>
                <Text style={modalStyles.logoutText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  box: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 24,
    width: isTablet ? 420 : 320,
  },
  title: {fontSize: rf(18), fontWeight: '700', color: '#525252', marginBottom: 8},
  message: {fontSize: rf(14), color: '#a3a3a3', lineHeight: 20, marginBottom: 20},
  row: {flexDirection: 'row', gap: 12},
  cancelBtn: {
    flex: 1,
    paddingVertical: isTablet ? 14 : 12,
    borderRadius: 100,
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
  },
  cancelText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  logoutBtn: {
    flex: 1,
    paddingVertical: isTablet ? 14 : 12,
    borderRadius: 100,
    backgroundColor: '#f64f59',
    alignItems: 'center',
  },
  logoutText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
});

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  scroll: {
    paddingHorizontal: isTablet ? 24 : 24,
    paddingTop: isTablet ? 32 : 24,
    paddingBottom: 100,
  },

  // Page title
  pageTitle: {
    fontSize: rf(32),
    fontWeight: '700',
    color: '#525252',
    letterSpacing: -1.28,
    marginBottom: 24,
  },

  // Profile banner card
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 32,
    paddingHorizontal: 28,
    paddingVertical: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  avatarCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: rf(32),
    fontWeight: '700',
    color: '#525252',
    letterSpacing: -0.5,
  },
  profileInfo: {
    gap: 4,
  },
  profileName: {
    fontSize: rf(24),
    fontWeight: '700',
    color: '#525252',
    letterSpacing: -0.96,
  },
  profileRole: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#a3a3a3',
    letterSpacing: -0.56,
  },

  // Sections
  section: {marginBottom: 24},
  sectionTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#a3a3a3',
    letterSpacing: -0.64,
    marginBottom: 12,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 32,
    paddingHorizontal: 16,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
    overflow: 'hidden',
  },

  bottomSpace: {height: 16},
});
