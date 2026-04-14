import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import {isTablet, rf} from '../utils/responsive';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {useAuth} from '../context/AuthContext';
import {authApi} from '../services/api';

// ── Icons ──────────────────────────────────────────────────────────────────

const UserIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="7" r="4" stroke="#a3a3a3" strokeWidth="2" />
  </Svg>
);

const MailIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const LockIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 0110 0v4" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const EyeIcon = ({visible}: {visible: boolean}) =>
  visible ? (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="12" cy="12" r="3" stroke="#a3a3a3" strokeWidth="2" />
    </Svg>
  ) : (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );

const ChevronDownIcon = () => (
  <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <Path d="M6 9l6 6 6-6" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Mobile app is for sales executives only
const ROLES = [
  {label: 'Sales Executive', value: 'sales_man'},
];

interface Props {
  onLogin: () => void;
}

export default function RegisterScreen({onLogin}: Props) {
  const {login} = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'sales_man' | 'manager'>('sales_man');
  const [roleDropOpen, setRoleDropOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!firstName.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
      const username = email.trim().toLowerCase().split('@')[0];
      await authApi.register({
        username,
        full_name: fullName,
        email: email.trim().toLowerCase(),
        password,
        user_role: 'HUNTER',
        user_type: 'hunter',
      });
      // Auto-login after successful registration
      await login(email.trim().toLowerCase(), password);
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? 'Registration failed. Please try again.';
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>

        {/* ── Logo ── */}
        <View style={styles.logoSection}>
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.logoCircle}>
            <Text style={styles.logoLetter}>H</Text>
          </LinearGradient>
          <Text style={styles.appName}>HUNTER</Text>
          <Text style={styles.tagline}>Sales Order Management</Text>
        </View>

        {/* ── Card ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create account</Text>
          <Text style={styles.cardSub}>Join Hunter to start managing orders</Text>

          {/* First + Last name row */}
          <View style={styles.nameRow}>
            <View style={[styles.fieldWrap, {flex: 1}]}>
              <Text style={styles.fieldLabel}>First Name</Text>
              <View style={styles.inputRow}>
                <View style={styles.inputIcon}><UserIcon /></View>
                <TextInput
                  style={styles.input}
                  placeholder="Nelson"
                  placeholderTextColor="#c8c8c8"
                  value={firstName}
                  onChangeText={setFirstName}
                  autoCapitalize="words"
                />
              </View>
            </View>
            <View style={{width: 10}} />
            <View style={[styles.fieldWrap, {flex: 1}]}>
              <Text style={styles.fieldLabel}>Last Name</Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, {paddingLeft: 14}]}
                  placeholder="Pinto"
                  placeholderTextColor="#c8c8c8"
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                />
              </View>
            </View>
          </View>

          {/* Email */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Email</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputIcon}><MailIcon /></View>
              <TextInput
                style={styles.input}
                placeholder="your@email.com"
                placeholderTextColor="#c8c8c8"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Password</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputIcon}><LockIcon /></View>
              <TextInput
                style={[styles.input, styles.inputPassword]}
                placeholder="Min. 6 characters"
                placeholderTextColor="#c8c8c8"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(v => !v)} activeOpacity={0.7}>
                <EyeIcon visible={showPassword} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Role selector */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Role</Text>
            <TouchableOpacity
              style={styles.roleSelector}
              onPress={() => setRoleDropOpen(v => !v)}
              activeOpacity={0.7}>
              <Text style={styles.roleValue}>
                {ROLES.find(r => r.value === role)?.label}
              </Text>
              <ChevronDownIcon />
            </TouchableOpacity>
            {roleDropOpen && (
              <View style={styles.roleMenu}>
                {ROLES.map(r => (
                  <TouchableOpacity
                    key={r.value}
                    style={[styles.roleOption, r.value === role && styles.roleOptionActive]}
                    onPress={() => {setRole(r.value as 'sales_man' | 'manager'); setRoleDropOpen(false);}}>
                    <Text style={[styles.roleOptionText, r.value === role && styles.roleOptionTextActive]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Error */}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Register button */}
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.btn}>
            <TouchableOpacity
              style={styles.btnInner}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}>
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.btnText}>Create Account</Text>
              )}
            </TouchableOpacity>
          </LinearGradient>

          {/* Switch to login */}
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Already have an account? </Text>
            <TouchableOpacity onPress={onLogin} activeOpacity={0.7}>
              <Text style={styles.switchLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* <Text style={styles.footer}>Hunter v1.0.0 · Made with ❤️ in India</Text> */}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1, backgroundColor: '#f2f2f2'},
  scroll: {
    flexGrow: 1, justifyContent: 'center',
    paddingHorizontal: isTablet ? 0 : 24,
    paddingVertical: 40,
    alignItems: isTablet ? 'center' : undefined,
  },

  logoSection: {alignItems: 'center', marginBottom: isTablet ? 36 : 28},
  logoCircle: {
    width: isTablet ? 90 : 72, height: isTablet ? 90 : 72, borderRadius: isTablet ? 28 : 22,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    shadowColor: '#db8310', shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 10,
  },
  logoLetter: {fontSize: rf(34), fontWeight: '900', color: 'white'},
  appName: {fontSize: rf(26), fontWeight: '900', color: '#525252', letterSpacing: 4, marginBottom: 4},
  tagline: {fontSize: rf(13), color: '#a3a3a3', fontWeight: '500'},

  card: {
    backgroundColor: 'white', borderRadius: 28,
    padding: isTablet ? 36 : 24,
    shadowColor: '#000', shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.08, shadowRadius: 20, elevation: 8, marginBottom: 24,
    width: isTablet ? 480 : undefined,
  },
  cardTitle: {fontSize: rf(24), fontWeight: '800', color: '#525252', marginBottom: 4},
  cardSub: {fontSize: rf(14), color: '#a3a3a3', marginBottom: 24},

  nameRow: {flexDirection: 'row'},
  fieldWrap: {marginBottom: 16},
  fieldLabel: {fontSize: rf(13), fontWeight: '600', color: '#525252', marginBottom: 8},
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#f7f7f7', borderRadius: 14, paddingHorizontal: 14,
  },
  inputIcon: {marginRight: 10},
  input: {flex: 1, fontSize: rf(15), color: '#525252', paddingVertical: isTablet ? 15 : 13},
  inputPassword: {paddingRight: 8},
  eyeBtn: {padding: 4},

  roleSelector: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#f7f7f7', borderRadius: 14, paddingHorizontal: 14, paddingVertical: isTablet ? 15 : 13,
  },
  roleValue: {fontSize: rf(15), color: '#525252'},
  roleMenu: {
    backgroundColor: 'white', borderRadius: 14, marginTop: 4,
    shadowColor: '#000', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1, shadowRadius: 12, elevation: 6,
    overflow: 'hidden',
  },
  roleOption: {paddingVertical: isTablet ? 15 : 13, paddingHorizontal: 16},
  roleOptionActive: {backgroundColor: '#fdf4e3'},
  roleOptionText: {fontSize: rf(14), color: '#525252'},
  roleOptionTextActive: {color: '#ef9121', fontWeight: '700'},

  errorText: {fontSize: rf(13), color: '#ef4444', marginBottom: 14, fontWeight: '500'},

  btn: {borderRadius: 100, marginTop: 4},
  btnInner: {paddingVertical: isTablet ? 18 : 16, alignItems: 'center'},
  btnText: {fontSize: rf(16), fontWeight: '700', color: 'white'},

  switchRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 18},
  switchText: {fontSize: rf(14), color: '#a3a3a3'},
  switchLink: {fontSize: rf(14), fontWeight: '700', color: '#ef9121'},

  footer: {textAlign: 'center', fontSize: rf(12), color: '#c8c8c8'},
});
