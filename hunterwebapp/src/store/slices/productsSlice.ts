import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { productsApi } from '../../services/api';
import type { Product, ProductVariant } from '../../services/api';

export const fetchProducts = createAsyncThunk(
  'products/fetch',
  async ({ page, pageSize, category }: { page: number; pageSize: number; category?: string }) => {
    const res = await productsApi.list(page, pageSize, category);
    return res.data;
  }
);

export const fetchProductVariants = createAsyncThunk(
  'products/fetchVariants',
  async (productId: string) => {
    const res = await productsApi.getVariants(productId);
    return { productId, variants: res.data.items };
  }
);

interface ProductsState {
  items: Product[];
  page: number;
  pages: number;
  total: number;
  hasMore: boolean;
  loading: boolean;
  variantsByProduct: Record<string, ProductVariant[]>;
  variantsLoading: boolean;
}

const initialState: ProductsState = {
  items: [],
  page: 1,
  pages: 1,
  total: 0,
  hasMore: false,
  loading: false,
  variantsByProduct: {},
  variantsLoading: false,
};

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchProducts.pending, state => { state.loading = true; })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
        state.total = action.payload.total;
        state.hasMore = action.payload.page < action.payload.pages;
      })
      .addCase(fetchProducts.rejected, state => { state.loading = false; })
      .addCase(fetchProductVariants.pending, state => { state.variantsLoading = true; })
      .addCase(fetchProductVariants.fulfilled, (state, action) => {
        state.variantsLoading = false;
        state.variantsByProduct[action.payload.productId] = action.payload.variants;
      })
      .addCase(fetchProductVariants.rejected, state => { state.variantsLoading = false; });
  },
});

export const selectProducts = (state: any) => state.products.items as Product[];
export const selectProductsLoading = (state: any) => state.products.loading as boolean;
export const selectVariantsLoading = (state: any) => state.products.variantsLoading as boolean;
export const selectProductVariants = (productId: string) => (state: any) =>
  (state.products.variantsByProduct[productId] || []) as ProductVariant[];
export const selectProductsHasMore = (state: any) => state.products.hasMore as boolean;
export const selectProductsPage = (state: any) => state.products.page as number;
export const selectProductsPages = (state: any) => state.products.pages as number;
export const selectProductsTotal = (state: any) => state.products.total as number;
export default productsSlice.reducer;
