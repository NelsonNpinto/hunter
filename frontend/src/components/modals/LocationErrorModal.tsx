import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';

const MapPinOffIcon = () => (
  <Svg width="36" height="36" viewBox="0 0 24 24" fill="none">
    <Path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z" stroke="#ef9121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3 3l18 18" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

interface Props {
  onClose: () => void;
  onTurnOnLocation: () => void;
  onCloseApp: () => void;
}

export default function LocationErrorModal({onClose, onTurnOnLocation, onCloseApp}: Props) {
  return (
    <View style={styles.overlay}>
      <View style={styles.box}>
        <View style={styles.iconWrap}>
          <MapPinOffIcon />
        </View>
        <Text style={styles.title}>Location Access Required</Text>
        <Text style={styles.message}>
          Hunter needs your location to show nearby stores and help you navigate your territory efficiently.
        </Text>
        <LinearGradient colors={['#db8310', '#f8d57c']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.primaryBtn}>
          <TouchableOpacity style={styles.primaryBtnInner} onPress={onTurnOnLocation}>
            <Text style={styles.primaryText}>Turn On Location</Text>
          </TouchableOpacity>
        </LinearGradient>
        <TouchableOpacity style={styles.secondaryBtn} onPress={onCloseApp}>
          <Text style={styles.secondaryText}>Close App</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center'},
  box: {backgroundColor: 'white', borderRadius: 28, padding: 28, width: 320, alignItems: 'center'},
  iconWrap: {width: 72, height: 72, borderRadius: 36, backgroundColor: '#fdf4e3', alignItems: 'center', justifyContent: 'center', marginBottom: 16},
  title: {fontSize: 20, fontWeight: '800', color: '#525252', marginBottom: 10, textAlign: 'center'},
  message: {fontSize: 14, color: '#a3a3a3', textAlign: 'center', lineHeight: 22, marginBottom: 24},
  primaryBtn: {borderRadius: 100, alignSelf: 'stretch', marginBottom: 10},
  primaryBtnInner: {paddingVertical: 14, alignItems: 'center'},
  primaryText: {fontSize: 15, fontWeight: '700', color: 'white'},
  secondaryBtn: {paddingVertical: 12, alignSelf: 'stretch', alignItems: 'center'},
  secondaryText: {fontSize: 14, fontWeight: '600', color: '#a3a3a3'},
});
