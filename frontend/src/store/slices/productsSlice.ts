import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import {productsApi, Product, ProductVariant} from '../../services/api';

interface ProductsState {
  items: Product[];
  loading: boolean;
  error: string | null;
  variantsByProduct: Record<string, ProductVariant[]>;
  variantsLoading: boolean;
}

const initialState: ProductsState = {
  items: [],
  loading: false,
  error: null,
  variantsByProduct: {},
  variantsLoading: false,
};

export const fetchProducts = createAsyncThunk(
  'products/fetchAll',
  async () => {
    let allProducts: Product[] = [];
    let page = 1;
    const pageSize = 50;
    let hasMore = true;

    while (hasMore) {
      const res = await productsApi.list(page, pageSize);
      const data = res.data;
      allProducts = [...allProducts, ...data.items];
      hasMore = page < data.pages;
      page++;
    }

    return allProducts;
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
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchProducts.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load products';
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

export const selectProducts = (state: {products: ProductsState}) => state.products.items;
export const selectProductsLoading = (state: {products: ProductsState}) => state.products.loading;
export const selectProductVariants = (productId: string) =>
  (state: {products: ProductsState}) => state.products.variantsByProduct[productId] ?? [];
export const selectVariantsLoading = (state: {products: ProductsState}) => state.products.variantsLoading;

export default productsSlice.reducer;
