import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import {NavProps} from '../../App';

// ─── Icons ───────────────────────────────────────────────────────────────────

const BuildingIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24">
    <Path
      d="M3 21h18M9 8h1m-1 4h1m-1 4h1m4-8h1m-1 4h1m-1 4h1M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"
      stroke="#db8310"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

const SearchIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path
      d="M21 21l-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z"
      stroke="#525252"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

const BellIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path
      d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
      stroke="#525252"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

const CartIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path
      d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"
      stroke="#525252"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

// ─── Data ─────────────────────────────────────────────────────────────────────

interface StoreEntry {
  id: string;
  name: string;
  orderImages: string[];
  extraCount: number;
}

interface HistorySection {
  section: string;
  stores: StoreEntry[];
}

const historyData: HistorySection[] = [
  {
    section: 'Today',
    stores: [
      {
        id: '1',
        name: 'Ambika Jewellers',
        orderImages: [
          'https://www.figma.com/api/mcp/asset/8d46ea6a-d061-4646-9f3a-f24e3883104a',
          'https://www.figma.com/api/mcp/asset/b4df3996-87c1-40ef-8deb-af7e453f0d33',
          'https://www.figma.com/api/mcp/asset/d224e106-a4db-4a56-abf2-2fb0e8ff9383',
          'https://www.figma.com/api/mcp/asset/2a3aaca9-05b5-4be7-b80a-bd9368bdeba3',
        ],
        extraCount: 1,
      },
      {
        id: '2',
        name: 'Tattava Gemstone',
        orderImages: [
          'https://www.figma.com/api/mcp/asset/31d1aba7-4d64-4f7f-83fe-1752c267139f',
          'https://www.figma.com/api/mcp/asset/e4dd26a0-48a3-43a2-ad19-93c540f9bc3c',
          'https://www.figma.com/api/mcp/asset/1ea68e00-2563-4c7e-92c4-1943f05f7d78',
          'https://www.figma.com/api/mcp/asset/2fd6e00e-2408-409a-adc2-7f63cf85765f',
        ],
        extraCount: 5,
      },
    ],
  },
  {
    section: 'Yesterday',
    stores: [
      {
        id: '3',
        name: 'Madhav & Sons Jewellers',
        orderImages: [
          'https://www.figma.com/api/mcp/asset/e52cd772-7060-4ab1-9042-3a7fb506d685',
          'https://www.figma.com/api/mcp/asset/1b9d8e11-9c32-442d-9c96-9662148ec3fa',
          'https://www.figma.com/api/mcp/asset/585f8e6d-e6cd-4476-b62d-d4e958e7b336',
          'https://www.figma.com/api/mcp/asset/cf042ef5-c28f-4fe6-9363-609f0c67f17d',
        ],
        extraCount: 10,
      },
      {
        id: '4',
        name: 'Tattava Gemstone',
        orderImages: [
          'https://www.figma.com/api/mcp/asset/31d1aba7-4d64-4f7f-83fe-1752c267139f',
          'https://www.figma.com/api/mcp/asset/e4dd26a0-48a3-43a2-ad19-93c540f9bc3c',
          'https://www.figma.com/api/mcp/asset/1ea68e00-2563-4c7e-92c4-1943f05f7d78',
          'https://www.figma.com/api/mcp/asset/2fd6e00e-2408-409a-adc2-7f63cf85765f',
        ],
        extraCount: 5,
      },
    ],
  },
];

// ─── Store History Card ───────────────────────────────────────────────────────

function StoreHistoryCard({
  store,
  navigate,
}: {
  store: StoreEntry;
  navigate: (name: any, params?: any) => void;
}) {
  return (
    <View style={styles.card}>
      {/* Store info row */}
      <View style={styles.storeRow}>
        <View style={styles.storeIconWrap}>
          <BuildingIcon />
        </View>
        <View style={styles.storeTitleCol}>
          <Text style={styles.storeName}>{store.name}</Text>
          <Text style={styles.visitCompleted}>Visit Completed</Text>
        </View>
      </View>

      {/* Orders section */}
      <View style={styles.ordersSection}>
        <Text style={styles.ordersLabel}>Orders:</Text>
        <View style={styles.imagesRow}>
          {store.orderImages.map((uri, idx) => {
            const isLast = idx === 3;
            return (
              <View key={idx} style={styles.imageWrap}>
                <Image
                  source={{uri}}
                  style={styles.orderImage}
                  resizeMode="cover"
                />
                {isLast && store.extraCount > 0 && (
                  <View style={styles.overflayDark}>
                    <Text style={styles.extraCountText}>+{store.extraCount}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>

      {/* Buttons row */}
      <View style={styles.buttonsRow}>
        <TouchableOpacity
          style={styles.viewOrdersBtn}
          activeOpacity={0.7}
          onPress={() => navigate('cart', {storeName: store.name})}>
          <Text style={styles.viewOrdersText}>View Orders</Text>
        </TouchableOpacity>

        <LinearGradient
          colors={['#db8310', '#f8d57c']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={styles.addItemsGradient}>
          <TouchableOpacity
            style={styles.addItemsTouchable}
            activeOpacity={0.7}
            onPress={() => navigate('stores')}>
            <Text style={styles.addItemsText}>Add Items</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HistoryScreen({
  navigate,
}: {
  navigate: NavProps['navigate'];
  goBack?: NavProps['goBack'];
  params?: NavProps['params'];
}) {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>History</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <SearchIcon />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <BellIcon />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <CartIcon />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {historyData.map((section, sIdx) => (
          <View key={section.section}>
            <Text
              style={[
                styles.sectionLabel,
                sIdx > 0 && styles.sectionLabelSpaced,
              ]}>
              {section.section}
            </Text>
            {section.stores.map(store => (
              <StoreHistoryCard
                key={store.id}
                store={store}
                navigate={navigate}
              />
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f2f2f2',
  },

  // Header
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

  // Scroll content
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 120,
  },

  // Section labels
  sectionLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#a3a3a3',
    marginBottom: 12,
  },
  sectionLabelSpaced: {
    marginTop: 20,
  },

  // Card
  card: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
    gap: 12,
  },

  // Store info row
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 40,
  },
  storeIconWrap: {
    backgroundColor: '#fdf4e3',
    padding: 8,
    borderRadius: 8,
  },
  storeTitleCol: {
    flex: 1,
  },
  storeName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#525252',
  },
  visitCompleted: {
    fontSize: 12,
    color: '#34c759',
  },

  // Orders section
  ordersSection: {
    gap: 4,
  },
  ordersLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#a3a3a3',
  },
  imagesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  imageWrap: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  orderImage: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  overflayDark: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  extraCountText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  // Buttons row
  buttonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  viewOrdersBtn: {
    flex: 1,
    backgroundColor: '#f2f2f2',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewOrdersText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#525252',
  },
  addItemsGradient: {
    flex: 1,
    borderRadius: 100,
  },
  addItemsTouchable: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addItemsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
});
