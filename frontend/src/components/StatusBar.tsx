import React from 'react';
import {View, Text, StyleSheet, Image} from 'react-native';

const imgCellular = "https://www.figma.com/api/mcp/asset/997130bd-3ea0-4310-8ec3-afedc569971a";
const imgWifi = "https://www.figma.com/api/mcp/asset/4de136ac-a67a-4080-bb8e-c577c94c2379";
const imgBattery = "https://www.figma.com/api/mcp/asset/7a2135d2-587c-43d5-8d9e-7b761a49b433";

export default function StatusBar() {
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.timeContainer}>
          <Text style={styles.time}>{currentTime}</Text>
        </View>
        
        <View style={styles.spacer} />
        
        <View style={styles.indicators}>
          <Image source={{uri: imgCellular}} style={styles.cellular} />
          <Image source={{uri: imgWifi}} style={styles.wifi} />
          <Image source={{uri: imgBattery}} style={styles.battery} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 21,
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  timeContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 16,
    paddingRight: 6,
  },
  time: {
    fontSize: 17,
    fontWeight: '600',
    color: '#525252',
    textAlign: 'center',
  },
  spacer: {
    width: 124,
    height: 10,
  },
  indicators: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingLeft: 6,
    paddingRight: 16,
  },
  cellular: {
    width: 19.2,
    height: 12.226,
  },
  wifi: {
    width: 17.142,
    height: 12.328,
  },
  battery: {
    width: 27.328,
    height: 13,
  },
});
