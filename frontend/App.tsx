import React, {useState, useEffect} from 'react';
import {SafeAreaView, StatusBar, View, StyleSheet, BackHandler} from 'react-native';

import NavigationBar from './src/components/NavigationBar';
import HomeScreen from './src/screens/HomeScreen';
import CatalogueScreen from './src/screens/CatalogueScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import StoresScreen from './src/screens/StoresScreen';
import ProductListScreen from './src/screens/ProductListScreen';
import ProductDetailScreen from './src/screens/ProductDetailScreen';
import CartScreen from './src/screens/CartScreen';
import EditOrderScreen from './src/screens/EditOrderScreen';
import MapScreen from './src/screens/MapScreen';

export type StackScreenName = 'stores' | 'categorySelect' | 'productList' | 'productDetail' | 'cart' | 'editOrder';
export type TabName = 'home' | 'map' | 'catalogue' | 'history' | 'profile';

export interface ScreenEntry {
  name: StackScreenName;
  params?: Record<string, any>;
}

export interface NavProps {
  navigate: (name: StackScreenName, params?: Record<string, any>) => void;
  goBack: () => void;
  params?: Record<string, any>;
}

function App(): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<TabName>('home');
  const [screenStack, setScreenStack] = useState<ScreenEntry[]>([]);

  const navigate = (name: StackScreenName, params?: Record<string, any>) => {
    setScreenStack(prev => [...prev, {name, params}]);
  };

  const goBack = () => {
    setScreenStack(prev => prev.slice(0, -1));
  };

  const handleTabPress = (tab: TabName) => {
    setActiveTab(tab);
    setScreenStack([]);
  };

  useEffect(() => {
    const onBackPress = () => {
      if (screenStack.length > 0) {
        goBack();
        return true;
      }
      return false;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenStack]);

  const showNavBar = screenStack.length === 0;

  const renderScreen = () => {
    if (screenStack.length > 0) {
      const current = screenStack[screenStack.length - 1];
      switch (current.name) {
        case 'stores':
          return <StoresScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'categorySelect':
          return <CatalogueScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'productList':
          return <ProductListScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'productDetail':
          return <ProductDetailScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'cart':
          return <CartScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'editOrder':
          return <EditOrderScreen navigate={navigate} goBack={goBack} params={current.params} />;
        default:
          return null;
      }
    }
    switch (activeTab) {
      case 'home':
        return <HomeScreen navigate={navigate} />;
      case 'map' :
        return <MapScreen/>
      case 'catalogue':
        return <CatalogueScreen navigate={navigate} />;
      case 'history':
        return <HistoryScreen navigate={navigate} />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return <HomeScreen navigate={navigate} />;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f2f2f2" />
      <View style={styles.content}>{renderScreen()}</View>
      {showNavBar && (
        <NavigationBar activeTab={activeTab} onTabPress={handleTabPress} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  content: {flex: 1},
});

export default App;
