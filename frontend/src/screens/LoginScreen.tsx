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

const EyeIcon = ({visible}: {visible: boolean}) =>
  visible ? (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <Path
        d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
        stroke="#a3a3a3"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12" r="3" stroke="#a3a3a3" strokeWidth="2" />
    </Svg>
  ) : (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <Path
        d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22"
        stroke="#a3a3a3"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );

const MailIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6"
      stroke="#a3a3a3"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const LockIcon = () => (
  <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 0110 0v4"
      stroke="#a3a3a3"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

interface Props {
  onRegister: () => void;
}

export default function LoginScreen({onRegister}: Props) {
  const {login} = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail || 'Login failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>

        {/* ── Logo header ── */}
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
          <Text style={styles.cardTitle}>Welcome back</Text>
          <Text style={styles.cardSub}>Sign in to your account</Text>

          {/* Email */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Email</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputIcon}>
                <MailIcon />
              </View>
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
              <View style={styles.inputIcon}>
                <LockIcon />
              </View>
              <TextInput
                style={[styles.input, styles.inputPassword]}
                placeholder="Enter password"
                placeholderTextColor="#c8c8c8"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword(v => !v)}
                activeOpacity={0.7}>
                <EyeIcon visible={showPassword} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Error */}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Login button */}
          <LinearGradient
            colors={['#db8310', '#f8d57c']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.loginBtn}>
            <TouchableOpacity
              style={styles.loginBtnInner}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}>
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.loginBtnText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </LinearGradient>

          {/* Switch to register */}
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Don't have an account? </Text>
            <TouchableOpacity onPress={onRegister} activeOpacity={0.7}>
              <Text style={styles.switchLink}>Create one</Text>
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
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: isTablet ? 0 : 24,
    paddingVertical: 40,
    alignItems: isTablet ? 'center' : undefined,
  },
  logoSection: {alignItems: 'center', marginBottom: isTablet ? 44 : 36},
  logoCircle: {
    width: isTablet ? 100 : 80,
    height: isTablet ? 100 : 80,
    borderRadius: isTablet ? 30 : 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#db8310',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  logoLetter: {fontSize: rf(38), fontWeight: '900', color: 'white'},
  appName: {
    fontSize: rf(28),
    fontWeight: '900',
    color: '#525252',
    letterSpacing: 4,
    marginBottom: 4,
  },
  tagline: {fontSize: rf(13), color: '#a3a3a3', fontWeight: '500'},
  card: {
    backgroundColor: 'white',
    borderRadius: 28,
    padding: isTablet ? 36 : 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
    marginBottom: 24,
    width: isTablet ? 480 : undefined,
  },
  cardTitle: {fontSize: rf(24), fontWeight: '800', color: '#525252', marginBottom: 4},
  cardSub: {fontSize: rf(14), color: '#a3a3a3', marginBottom: 28},
  fieldWrap: {marginBottom: 18},
  fieldLabel: {fontSize: rf(13), fontWeight: '600', color: '#525252', marginBottom: 8},
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7f7f7',
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  inputIcon: {marginRight: 10},
  input: {
    flex: 1,
    fontSize: rf(15),
    color: '#525252',
    paddingVertical: isTablet ? 16 : 14,
  },
  inputPassword: {paddingRight: 8},
  eyeBtn: {padding: 4},
  errorText: {
    fontSize: rf(13),
    color: '#ef4444',
    marginBottom: 16,
    fontWeight: '500',
  },
  loginBtn: {borderRadius: 100, marginTop: 4},
  loginBtnInner: {paddingVertical: isTablet ? 18 : 16, alignItems: 'center'},
  loginBtnText: {fontSize: rf(16), fontWeight: '700', color: 'white'},
  switchRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 18},
  switchText: {fontSize: rf(14), color: '#a3a3a3'},
  switchLink: {fontSize: rf(14), fontWeight: '700', color: '#ef9121'},
  footer: {textAlign: 'center', fontSize: rf(12), color: '#c8c8c8'},
});
