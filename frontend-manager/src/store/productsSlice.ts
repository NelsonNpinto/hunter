import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { productsApi } from '../api';

export interface Product {
  product_id: string;
  product_name?: string;
  category?: string;
  sub_category?: string;
  metal_type?: string;
  purity?: string;
  base_price?: number;
  status?: string;
  [key: string]: any;
}

interface ProductsState {
  items: Product[];
  total: number;
  page: number;
  totalPages: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: ProductsState = {
  items: [],
  total: 0,
  page: 1,
  totalPages: 1,
  status: 'idle',
};

export const fetchProducts = createAsyncThunk(
  'products/fetch',
  async ({ page, pageSize }: { page: number; pageSize: number }) => {
    const res = await productsApi.list(page, pageSize);
    return res.data;
  }
);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    invalidate: state => { state.status = 'idle'; },
    setPage: (state, action) => { state.page = action.payload; },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchProducts.pending, state => { state.status = 'loading'; })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items ?? [];
        state.total = action.payload.total ?? 0;
        state.totalPages = action.payload.pages ?? 1;
        state.page = action.payload.page ?? 1;
      })
      .addCase(fetchProducts.rejected, state => { state.status = 'failed'; });
  },
});

export const { invalidate: invalidateProducts, setPage } = productsSlice.actions;
export default productsSlice.reducer;
