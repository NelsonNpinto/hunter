import React from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import Svg, {Path, Circle} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {isTablet, NAV_BTN_SIZE} from '../utils/responsive';

export type TabName = 'home' | 'catalogue' | 'history' | 'profile';

interface NavigationBarProps {
  activeTab: TabName;
  onTabPress: (tab: TabName) => void;
}

const HomeIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 22V12h6v10M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CatalogueIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 19.5A2.5 2.5 0 016.5 17H20"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const HistoryIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Circle cx="5" cy="7" r="1.5" fill={color} />
    <Circle cx="5" cy="12" r="1.5" fill={color} />
    <Circle cx="5" cy="17" r="1.5" fill={color} />
    <Path
      d="M10 7h10M10 12h10M10 17h10"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </Svg>
);

const ProfileIcon = ({color}: {color: string}) => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="12"
      cy="7"
      r="4"
      stroke={color}
      strokeWidth="1.8"
    />
  </Svg>
);

const TABS: {key: TabName; Icon: React.ComponentType<{color: string}>}[] = [
  {key: 'home', Icon: HomeIcon},
  {key: 'catalogue', Icon: CatalogueIcon},
  {key: 'history', Icon: HistoryIcon},
  {key: 'profile', Icon: ProfileIcon},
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
    gap: isTablet ? 12 : 8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: isTablet ? 10 : 8,
    borderRadius: 100,
    marginHorizontal: isTablet ? 24 : 16,
    marginBottom: isTablet ? 20 : 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 5},
    shadowOpacity: 0.06,
    shadowRadius: 11,
    elevation: 6,
  },
  activeButton: {
    width: NAV_BTN_SIZE,
    height: NAV_BTN_SIZE,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveButton: {
    width: NAV_BTN_SIZE,
    height: NAV_BTN_SIZE,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
