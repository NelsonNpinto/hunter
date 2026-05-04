import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {isTablet, HORIZONTAL_PADDING, ICON_BTN_SIZE, rf} from '../utils/responsive';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';
import {authApi} from '../services/api';
import {useAuth} from '../context/AuthContext';

const BackIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const EyeOnIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M1 12S5 4 12 4s11 8 11 8-4 8-11 8S1 12 1 12z" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 15a3 3 0 100-6 3 3 0 000 6z" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const EyeOffIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19M1 1l22 22" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words';
  secureEntry?: boolean;
  showToggle?: boolean;
  onToggle?: () => void;
}

function InputField({label, value, onChangeText, placeholder, keyboardType, autoCapitalize, secureEntry, showToggle, onToggle}: FieldProps) {
  return (
    <View style={fieldStyles.wrap}>
      <Text style={fieldStyles.label}>{label}</Text>
      <View style={fieldStyles.row}>
        <TextInput
          style={[fieldStyles.input, showToggle && {paddingRight: 48}]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder ?? label}
          placeholderTextColor="#c0c0c0"
          keyboardType={keyboardType ?? 'default'}
          autoCapitalize={autoCapitalize ?? 'words'}
          secureTextEntry={secureEntry}
        />
        {showToggle && onToggle && (
          <TouchableOpacity style={fieldStyles.eyeBtn} onPress={onToggle}>
            {secureEntry ? <EyeOffIcon /> : <EyeOnIcon />}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrap: {marginBottom: 16},
  label: {fontSize: rf(13), fontWeight: '600', color: '#525252', marginBottom: 8},
  row: {position: 'relative'},
  input: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: isTablet ? 14 : 12,
    fontSize: rf(14),
    color: '#525252',
    borderWidth: 1.5,
    borderColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  eyeBtn: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});

export default function EditProfileScreen({goBack}: NavProps) {
  const {user, refreshUser} = useAuth();

  const [tab, setTab] = useState<'profile' | 'password'>('profile');

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saving, setSaving] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }
    setSaving(true);
    try {
      await authApi.updateProfile({full_name: fullName.trim(), email: email.trim()});
      await refreshUser();
      Alert.alert('Success', 'Profile updated successfully');
    } catch {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) {
      Alert.alert('Error', 'Please fill in all password fields');
      return;
    }
    if (newPw !== confirmPw) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }
    if (newPw.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    setChangingPw(true);
    try {
      await authApi.changePassword({current_password: currentPw, new_password: newPw});
      Alert.alert('Success', 'Password changed successfully');
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch {
      Alert.alert('Error', 'Failed to change password. Check your current password and try again.');
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <BackIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, tab === 'profile' && styles.tabActive]}
          onPress={() => setTab('profile')}>
          <Text style={[styles.tabText, tab === 'profile' && styles.tabTextActive]}>Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'password' && styles.tabActive]}
          onPress={() => setTab('password')}>
          <Text style={[styles.tabText, tab === 'password' && styles.tabTextActive]}>Password</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {tab === 'profile' ? (
          <>
            <InputField
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Your full name"
              autoCapitalize="words"
            />
            <InputField
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="Your email address"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <LinearGradient
              colors={['#db8310', '#f8d57c']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.saveBtn}>
              <TouchableOpacity style={styles.saveBtnInner} onPress={handleSaveProfile} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </LinearGradient>
          </>
        ) : (
          <>
            <InputField
              label="Current Password"
              value={currentPw}
              onChangeText={setCurrentPw}
              placeholder="Enter current password"
              autoCapitalize="none"
              secureEntry={!showCurrent}
              showToggle
              onToggle={() => setShowCurrent(p => !p)}
            />
            <InputField
              label="New Password"
              value={newPw}
              onChangeText={setNewPw}
              placeholder="Enter new password"
              autoCapitalize="none"
              secureEntry={!showNew}
              showToggle
              onToggle={() => setShowNew(p => !p)}
            />
            <InputField
              label="Confirm New Password"
              value={confirmPw}
              onChangeText={setConfirmPw}
              placeholder="Confirm new password"
              autoCapitalize="none"
              secureEntry={!showConfirm}
              showToggle
              onToggle={() => setShowConfirm(p => !p)}
            />
            <LinearGradient
              colors={['#db8310', '#f8d57c']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.saveBtn}>
              <TouchableOpacity style={styles.saveBtnInner} onPress={handleChangePassword} disabled={changingPw}>
                {changingPw ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.saveBtnText}>Change Password</Text>
                )}
              </TouchableOpacity>
            </LinearGradient>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: isTablet ? 20 : 16,
    paddingBottom: 16,
    gap: 12,
  },
  backBtn: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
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
  headerTitle: {fontSize: rf(28), fontWeight: '700', color: '#525252', letterSpacing: -1},
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: HORIZONTAL_PADDING,
    gap: 10,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: isTablet ? 12 : 10,
    borderRadius: 100,
    backgroundColor: 'white',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#f0f0f0',
  },
  tabActive: {backgroundColor: '#fdf4e3', borderColor: '#ef9121'},
  tabText: {fontSize: rf(14), fontWeight: '600', color: '#a3a3a3'},
  tabTextActive: {color: '#ef9121'},
  scroll: {paddingHorizontal: HORIZONTAL_PADDING, paddingBottom: 40},
  saveBtn: {borderRadius: 100, marginTop: 8},
  saveBtnInner: {
    paddingVertical: isTablet ? 16 : 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: isTablet ? 52 : 48,
  },
  saveBtnText: {fontSize: rf(15), fontWeight: '700', color: 'white'},
});
