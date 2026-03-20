import React from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity, Dimensions, Image} from 'react-native';
import Svg, {Path} from 'react-native-svg';

const {width} = Dimensions.get('window');
const CARD_SIZE = (width - 48 - 16) / 2;

const BackIcon = () => (
  <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#525252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const categories = [
  {id: '1', name: 'Ring', variants: 36, image: 'https://www.figma.com/api/mcp/asset/64e27a66-09be-4256-be45-85662f9ea446'},
  {id: '2', name: 'Necklace', variants: 40, image: 'https://www.figma.com/api/mcp/asset/025c0b06-e405-43d2-b002-619e2b66d0ab'},
  {id: '3', name: 'Bracelet', variants: 25, image: 'https://www.figma.com/api/mcp/asset/b20503ac-34a9-41a9-af30-5ae9dcc29495'},
  {id: '4', name: 'Earrings', variants: 30, image: 'https://www.figma.com/api/mcp/asset/7a07ad65-ff9a-4eb3-a13e-acc3b1a9f95f'},
  {id: '5', name: 'Pendants', variants: 37, image: 'https://www.figma.com/api/mcp/asset/3cfdd808-00a1-4edc-8e58-052793e9cc0e'},
  {id: '6', name: 'Studs', variants: 28, image: 'https://www.figma.com/api/mcp/asset/4e244ef1-574a-4112-a9e1-7d9378bfa022'},
  {id: '7', name: 'Nose Pin', variants: 32, image: 'https://www.figma.com/api/mcp/asset/cc5b02ab-77c3-4e5d-b8bf-a5010bcc9ad0'},
  {id: '8', name: 'Chains', variants: 19, image: 'https://www.figma.com/api/mcp/asset/4c23bbbb-0af8-4475-b16e-5856b76740af'},
];

interface CatalogueScreenProps {
  navigate: (name: any, params?: any) => void;
  goBack?: () => void;
  params?: Record<string, any>;
}

export default function CatalogueScreen({navigate, goBack, params}: CatalogueScreenProps) {
  const storeName = params?.storeName;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {goBack ? (
          <TouchableOpacity onPress={goBack} style={styles.backButton}>
            <BackIcon />
          </TouchableOpacity>
        ) : null}
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Catalogue</Text>
          <Text style={styles.headerSubtitle}>
            {storeName ? storeName : 'Select a category to browse products'}
          </Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.grid}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={styles.categoryCard}
              onPress={() => navigate('productList', {categoryName: cat.name, storeName})}>
              <Image
                source={{uri: cat.image}}
                style={styles.categoryImage}
                resizeMode="cover"
              />
              <Text style={styles.categoryName}>{cat.name}</Text>
              <Text style={styles.variantCount}>{cat.variants} variants</Text>
            </TouchableOpacity>
          ))}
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
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    backgroundColor: 'white',
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  headerText: {flex: 1},
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -1.28,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#a3a3a3',
    marginTop: 4,
  },
  scrollContent: {paddingHorizontal: 24, paddingTop: 8},
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  categoryCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 8,
    width: CARD_SIZE,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  categoryImage: {
    width: '100%',
    height: 123,
    borderRadius: 16,
    marginBottom: 10,
    backgroundColor: '#fdf4e3',
  },
  categoryName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#525252',
    letterSpacing: -0.72,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  variantCount: {
    fontSize: 12,
    color: '#a3a3a3',
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  bottomPad: {height: 40},
});
