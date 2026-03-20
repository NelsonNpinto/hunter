import React from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Alert} from 'react-native';
import Svg, {Path} from 'react-native-svg';

const BellIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
      stroke="#525252"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CartIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"
      stroke="#525252"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const profileImageUri = 'https://www.figma.com/api/mcp/asset/2789bbe9-1cd5-40ee-bcfb-0f5d15074830';

const accountItems = ['Profile', 'Contact', 'Performance Dashboard'];
const settingsItems = ['Appreances', 'Notification', 'Privacy Centre'];

export default function ProfileScreen() {
  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Log Out', style: 'destructive', onPress: () => {}},
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <BellIcon />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <CartIcon />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Profile Banner */}
        <View style={styles.profileBanner}>
          <Image
            source={{uri: profileImageUri}}
            style={styles.profileImage}
            resizeMode="cover"
          />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>Jaskirat Singh Rangi</Text>
            <Text style={styles.profileRole}>Hunter Executive</Text>
          </View>
        </View>

        {/* Account Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Details</Text>
          <View style={styles.listCard}>
            {accountItems.map((item, idx) => (
              <TouchableOpacity
                key={item}
                style={[styles.listRow, idx < accountItems.length - 1 && styles.listRowBorder]}
                activeOpacity={0.7}>
                <Text style={styles.listRowText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.listCard}>
            {settingsItems.map(item => (
              <TouchableOpacity
                key={item}
                style={[styles.listRow, styles.listRowBorder]}
                activeOpacity={0.7}>
                <Text style={styles.listRowText}>{item}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.listRow} activeOpacity={0.7} onPress={handleLogout}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomPad} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -1.28,
  },
  headerIcons: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },

  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 120,
  },

  profileBanner: {
    backgroundColor: 'white',
    borderRadius: 32,
    padding: 24,
    gap: 12,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 100,
    alignSelf: 'flex-start',
    marginLeft: 12,
  },
  profileInfo: {
    gap: 4,
    paddingHorizontal: 12,
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.96,
  },
  profileRole: {
    fontSize: 14,
    fontWeight: '500',
    color: '#a3a3a3',
    letterSpacing: -0.56,
  },

  section: {
    gap: 12,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#a3a3a3',
    letterSpacing: -0.64,
  },
  listCard: {
    backgroundColor: 'white',
    borderRadius: 32,
    paddingHorizontal: 16,
    paddingVertical: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  listRow: {
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  listRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#e9e9e9',
  },
  listRowText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#525252',
    letterSpacing: -0.64,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#f64f59',
    letterSpacing: -0.64,
  },

  bottomPad: {height: 120},
});
