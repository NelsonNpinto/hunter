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
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {useAuth} from '../context/AuthContext';

const ChevronRightIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const UserIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke="#ef9121" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="7" r="4" stroke="#ef9121" strokeWidth="2" />
  </Svg>
);
const PhoneIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 13a19.79 19.79 0 01-3.07-8.67A2 2 0 012 2.18h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" stroke="#ef9121" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const MailIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6" stroke="#ef9121" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const MapPinIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" stroke="#ef9121" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="10" r="3" stroke="#ef9121" strokeWidth="2" />
  </Svg>
);
const BellIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const LockIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 0110 0v4" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const HelpIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke="#525252" strokeWidth="2" />
    <Path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const LogOutIcon = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <Path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

interface SettingsRowProps {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
  danger?: boolean;
}
function SettingsRow({icon, label, onPress, danger}: SettingsRowProps) {
  return (
    <TouchableOpacity style={rowStyles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={rowStyles.iconWrap}>{icon}</View>
      <Text style={[rowStyles.label, danger && rowStyles.dangerLabel]}>{label}</Text>
      <ChevronRightIcon />
    </TouchableOpacity>
  );
}
const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f5f5f5',
  },
  iconWrap: {width: 24, alignItems: 'center'},
  label: {flex: 1, fontSize: 15, fontWeight: '600', color: '#525252'},
  dangerLabel: {color: '#ef4444'},
});

interface Props {
  navigate: NavProps['navigate'];
}

export default function ProfileScreen({navigate}: Props) {
  const {user, logout} = useAuth();
  const [logoutVisible, setLogoutVisible] = useState(false);

  const fullName = user ? `${user.first_name} ${user.last_name}` : '';
  const initials = user
    ? `${user.first_name[0]}${user.last_name[0]}`.toUpperCase()
    : '--';
  const roleLabel = user?.role === 'manager' ? 'Manager' : 'Sales Executive';

  return (
    <View style={styles.container}>
      {/* Header with avatar */}
      <View style={styles.headerWrap}>
        <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.name}>{fullName}</Text>
          <Text style={styles.role}>{roleLabel}</Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statVal}>127</Text>
              <Text style={styles.statLabel}>Visits</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statVal}>₹48L</Text>
              <Text style={styles.statLabel}>Orders</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statVal}>38</Text>
              <Text style={styles.statLabel}>Stores</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Account Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Details</Text>
          <View style={styles.card}>
            <SettingsRow icon={<UserIcon />} label="Edit Profile" />
            <SettingsRow icon={<MailIcon />} label={user?.email ?? ''} />
            <View style={[rowStyles.row, {borderBottomWidth: 0}]}>
              <View style={rowStyles.iconWrap}><MapPinIcon /></View>
              <Text style={[rowStyles.label]}>{roleLabel}</Text>
            </View>
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.card}>
            <SettingsRow icon={<BellIcon />} label="Notifications" />
            <SettingsRow icon={<LockIcon />} label="Change Password" />
            <SettingsRow icon={<HelpIcon />} label="Help & Support" />
            <View style={{borderBottomWidth: 0}}>
              <SettingsRow icon={<LogOutIcon />} label="Log Out" onPress={() => setLogoutVisible(true)} danger />
            </View>
          </View>
        </View>

        <View style={styles.version}>
          {/* <Text style={styles.versionText}>Hunter v1.0.0 · Made with ❤️ in India</Text> */}
        </View>
      </ScrollView>

      {/* Log out confirm modal */}
      <Modal visible={logoutVisible} transparent animationType="fade" onRequestClose={() => setLogoutVisible(false)}>
        <View style={modalStyles.overlay}>
          <View style={modalStyles.box}>
            <Text style={modalStyles.title}>Log Out?</Text>
            <Text style={modalStyles.message}>You will be signed out of your Hunter account.</Text>
            <View style={modalStyles.row}>
              <TouchableOpacity style={modalStyles.cancelBtn} onPress={() => setLogoutVisible(false)}>
                <Text style={modalStyles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={modalStyles.logoutBtn} onPress={() => { setLogoutVisible(false); logout(); }}>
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
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center'},
  box: {backgroundColor: 'white', borderRadius: 24, padding: 24, width: isTablet ? 420 : 320},
  title: {fontSize: rf(18), fontWeight: '700', color: '#525252', marginBottom: 8},
  message: {fontSize: rf(14), color: '#a3a3a3', lineHeight: 20, marginBottom: 20},
  row: {flexDirection: 'row', gap: 12},
  cancelBtn: {flex: 1, paddingVertical: isTablet ? 14 : 12, borderRadius: 100, backgroundColor: '#f2f2f2', alignItems: 'center'},
  cancelText: {fontSize: rf(14), fontWeight: '700', color: '#525252'},
  logoutBtn: {flex: 1, paddingVertical: isTablet ? 14 : 12, borderRadius: 100, backgroundColor: '#ef4444', alignItems: 'center'},
  logoutText: {fontSize: rf(14), fontWeight: '700', color: 'white'},
});

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  headerWrap: {paddingHorizontal: isTablet ? 24 : 16, paddingTop: isTablet ? 24 : 16},
  header: {borderRadius: 24, padding: isTablet ? 28 : 20, alignItems: 'center'},
  avatar: {
    width: isTablet ? 92 : 72, height: isTablet ? 92 : 72, borderRadius: isTablet ? 46 : 36, backgroundColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  avatarText: {fontSize: rf(26), fontWeight: '800', color: 'white'},
  name: {fontSize: rf(22), fontWeight: '800', color: 'white', letterSpacing: -0.5},
  role: {fontSize: rf(13), color: 'rgba(255,255,255,0.85)', marginTop: 2, marginBottom: 20},
  statRow: {flexDirection: 'row', alignItems: 'center', gap: isTablet ? 28 : 20},
  stat: {alignItems: 'center'},
  statVal: {fontSize: rf(18), fontWeight: '800', color: 'white'},
  statLabel: {fontSize: rf(11), color: 'rgba(255,255,255,0.8)', marginTop: 2},
  statDivider: {width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.3)'},
  scroll: {paddingHorizontal: isTablet ? 24 : 16, paddingTop: 16, paddingBottom: 24},
  section: {marginBottom: 20},
  sectionTitle: {fontSize: rf(13), fontWeight: '700', color: '#a3a3a3', marginBottom: 8, paddingHorizontal: 4, textTransform: 'uppercase', letterSpacing: 0.5},
  card: {
    backgroundColor: 'white', borderRadius: 20, paddingHorizontal: isTablet ? 20 : 16,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  version: {alignItems: 'center', paddingTop: 8},
  versionText: {fontSize: rf(12), color: '#c8c8c8'},
});
