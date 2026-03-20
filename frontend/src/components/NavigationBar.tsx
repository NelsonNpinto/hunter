import React from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';

export type TabName = 'home' | 'map' | 'catalogue' | 'history' | 'profile';

interface NavigationBarProps {
  activeTab: TabName;
  onTabPress: (tab: TabName) => void;
}

const HomeIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <Path d="M9 22V12h6v10" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </Svg>
);

const CatalogueIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </Svg>
);

const HistoryIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </Svg>
);

const ProfileIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth="2" fill="none"/>
  </Svg>
);
const MapIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M9 20l-5.447-2.724A1 1 0 0 1 3 16.382V5.618a1 1 0 0 1 1.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0 0 21 18.382V7.618a1 1 0 0 0-1.447-.894L15 9m0 8V9m0 0L9 7" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </Svg>
);


const TABS: {key: TabName; Icon: React.ComponentType<{color: string}>}[] = [
  {key: 'home', Icon: HomeIcon},
  {key: 'catalogue', Icon: CatalogueIcon},
  {key: 'history', Icon: HistoryIcon},
  {key: 'profile', Icon: ProfileIcon},
  {key: 'map' ,Icon: MapIcon}
];

export default function NavigationBar({activeTab, onTabPress}: NavigationBarProps) {
  return (
    <View style={styles.container}>
      {TABS.map(({key, Icon}) => {
        const isActive = activeTab === key;
        return (
          <TouchableOpacity key={key} onPress={() => onTabPress(key)} activeOpacity={0.8}>
            {isActive ? (
              <LinearGradient
                colors={['#db8310', '#f8d57c']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={styles.activeButton}>
                <Icon color="#ffffff" />
              </LinearGradient>
            ) : (
              <View style={styles.inactiveButton}>
                <Icon color="#a3a3a3" />
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 100,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 5},
    shadowOpacity: 0.06,
    shadowRadius: 11,
    elevation: 6,
  },
  activeButton: {
    width: 57,
    height: 57,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveButton: {
    width: 57,
    height: 57,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
