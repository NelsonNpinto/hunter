import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import {productsApi, Product, ProductVariant} from '../../services/api';

interface ProductsState {
  items: Product[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  page: number;
  pages: number;
  total: number;
  hasMore: boolean;
  variantsByProduct: Record<string, ProductVariant[]>;
  variantsLoading: boolean;
}

const initialState: ProductsState = {
  items: [],
  loading: false,
  loadingMore: false,
  error: null,
  page: 0,
  pages: 1,
  total: 0,
  hasMore: true,
  variantsByProduct: {},
  variantsLoading: false,
};

export const fetchProducts = createAsyncThunk(
  'products/fetchPage',
  async ({page = 1, pageSize = 20, category}: {page?: number; pageSize?: number; category?: string}) => {
    const res = await productsApi.list(page, pageSize, category);
    return res.data;
  },
);

export const fetchMoreProducts = createAsyncThunk(
  'products/fetchMore',
  async ({page, pageSize = 20, category}: {page: number; pageSize?: number; category?: string}) => {
    const res = await productsApi.list(page, pageSize, category);
    return res.data;
  },
);

export const fetchProductVariants = createAsyncThunk(
  'products/fetchVariants',
  async (productId: string) => {
    const res = await productsApi.getVariants(productId);
    return {productId, variants: res.data.items};
  },
);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    resetProducts(state) {
      state.items = [];
      state.page = 0;
      state.pages = 1;
      state.total = 0;
      state.hasMore = true;
      state.loading = false;
      state.loadingMore = false;
      state.error = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchProducts.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
        state.total = action.payload.total;
        state.hasMore = action.payload.page < action.payload.pages;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load products';
      })
      .addCase(fetchMoreProducts.pending, state => {
        state.loadingMore = true;
      })
      .addCase(fetchMoreProducts.fulfilled, (state, action) => {
        state.loadingMore = false;
        state.items = [...state.items, ...action.payload.items];
        state.page = action.payload.page;
        state.pages = action.payload.pages;
        state.total = action.payload.total;
        state.hasMore = action.payload.page < action.payload.pages;
      })
      .addCase(fetchMoreProducts.rejected, state => {
        state.loadingMore = false;
      })
      .addCase(fetchProductVariants.pending, state => {
        state.variantsLoading = true;
      })
      .addCase(fetchProductVariants.fulfilled, (state, action) => {
        state.variantsLoading = false;
        state.variantsByProduct[action.payload.productId] = action.payload.variants;
      })
      .addCase(fetchProductVariants.rejected, state => {
        state.variantsLoading = false;
      });
  },
});

export const {resetProducts} = productsSlice.actions;

export const selectProducts = (state: {products: ProductsState}) => state.products.items;
export const selectProductsLoading = (state: {products: ProductsState}) => state.products.loading;
export const selectProductsLoadingMore = (state: {products: ProductsState}) => state.products.loadingMore;
export const selectProductsHasMore = (state: {products: ProductsState}) => state.products.hasMore;
export const selectProductsPage = (state: {products: ProductsState}) => state.products.page;
export const selectProductsTotal = (state: {products: ProductsState}) => state.products.total;
const EMPTY_VARIANTS: ProductVariant[] = [];
export const selectProductVariants = (productId: string) =>
  (state: {products: ProductsState}) => state.products.variantsByProduct[productId] ?? EMPTY_VARIANTS;
export const selectVariantsLoading = (state: {products: ProductsState}) => state.products.variantsLoading;

export default productsSlice.reducer;
