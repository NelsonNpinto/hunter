import React, {useState, useEffect} from 'react';
import {SafeAreaView, StatusBar, View, StyleSheet, BackHandler, Modal, ActivityIndicator} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';

import {Provider} from 'react-redux';
import {store} from './src/store/store';
import {AuthProvider, useAuth} from './src/context/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import NavigationBar from './src/components/NavigationBar';
import HomeScreen from './src/screens/HomeScreen';
import CatalogueScreen from './src/screens/CatalogueScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import StoreDetailScreen from './src/screens/StoreDetailScreen';
import ProductListScreen from './src/screens/ProductListScreen';
import ProductDetailScreen from './src/screens/ProductDetailScreen';
import CartScreen from './src/screens/CartScreen';
import EditOrderScreen from './src/screens/EditOrderScreen';
import AddStoreScreen from './src/screens/AddStoreScreen';
import OrderDetailScreen from './src/screens/OrderDetailScreen';
import CustomerOrdersScreen from './src/screens/CustomerOrdersScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import PaymentScreen from './src/screens/PaymentScreen';
import LocationErrorModal from './src/components/modals/LocationErrorModal';

export type StackScreenName =
  | 'storeDetail'
  | 'productList'
  | 'productDetail'
  | 'cart'
  | 'editOrder'
  | 'addStore'
  | 'orderDetail'
  | 'customerOrders'
  | 'editProfile'
  | 'paymentTerms';

export type TabName = 'home' | 'catalogue' | 'history' | 'profile';

export interface ScreenEntry {
  name: StackScreenName;
  params?: Record<string, any>;
}

export interface NavProps {
  navigate: (name: StackScreenName, params?: Record<string, any>) => void;
  goBack: () => void;
  params?: Record<string, any>;
}

function MainApp(): React.JSX.Element {
  const {isLoading, token} = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [activeTab, setActiveTab] = useState<TabName>('home');
  const [screenStack, setScreenStack] = useState<ScreenEntry[]>([]);
  const [locationErrorVisible, setLocationErrorVisible] = useState(false);
  const [homeDrawerOpen, setHomeDrawerOpen] = useState(true);

  const navigate = (name: StackScreenName, params?: Record<string, any>) => {
    setScreenStack(prev => [...prev, {name, params}]);
  };

  const goBack = () => {
    setScreenStack(prev => prev.slice(0, -1));
  };

  const handleTabPress = (tab: TabName) => {
    setActiveTab(tab);
    setScreenStack([]);
    setHomeDrawerOpen(true);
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

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ef9121" />
      </View>
    );
  }

  if (!token) {
    if (authView === 'register') {
      return <RegisterScreen onLogin={() => setAuthView('login')} />;
    }
    return <LoginScreen onRegister={() => setAuthView('register')} />;
  }

  const showNavBar = screenStack.length === 0 && (activeTab !== 'home' || homeDrawerOpen);

  const renderScreen = () => {
    if (screenStack.length > 0) {
      const current = screenStack[screenStack.length - 1];
      switch (current.name) {
        case 'storeDetail':
          return <StoreDetailScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'productList':
          return <ProductListScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'productDetail':
          return <ProductDetailScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'cart':
          return <CartScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'editOrder':
          return <EditOrderScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'addStore':
          return <AddStoreScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'orderDetail':
          return <OrderDetailScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'customerOrders':
          return <CustomerOrdersScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'editProfile':
          return <EditProfileScreen navigate={navigate} goBack={goBack} params={current.params} />;
        case 'paymentTerms':
          return <PaymentScreen navigate={navigate} goBack={goBack} params={current.params} />;
        default:
          return null;
      }
    }
    switch (activeTab) {
      case 'home':
        return <HomeScreen navigate={navigate} onDrawerStateChange={setHomeDrawerOpen} />;
      case 'catalogue':
        return <CatalogueScreen navigate={navigate} />;
      case 'history':
        return <HistoryScreen navigate={navigate} />;
      case 'profile':
        return <ProfileScreen navigate={navigate} />;
      default:
        return <HomeScreen navigate={navigate} onDrawerStateChange={setHomeDrawerOpen} />;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f2f2f2" />
      <View style={styles.content}>{renderScreen()}</View>
      {showNavBar && (
        <LinearGradient
          colors={['rgba(242, 242, 242, 0)', '#f2f2f2']}
          style={styles.navBarContainer}>
          <NavigationBar activeTab={activeTab} onTabPress={handleTabPress} />
        </LinearGradient>
      )}
      <Modal
        visible={locationErrorVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLocationErrorVisible(false)}>
        <LocationErrorModal
          onClose={() => setLocationErrorVisible(false)}
          onTurnOnLocation={() => setLocationErrorVisible(false)}
          onCloseApp={() => setLocationErrorVisible(false)}
        />
      </Modal>
    </SafeAreaView>
  );
}

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <AuthProvider>
          <MainApp />
        </AuthProvider>
      </Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f2f2f2'},
  content: {flex: 1},
  loadingContainer: {
    flex: 1,
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 16,
    paddingTop: 24,
    elevation: 20,
    zIndex: 20,
  },
});

export default App;
