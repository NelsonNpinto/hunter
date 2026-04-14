import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { customersApi } from '../api';

export interface Store {
  customer_id: string;
  customer_code: string;
  customer_name: string;
  customer_type: string;
  city?: string;
  phone?: string;
  address?: string;
  email?: string;
  price_tier?: string;
  margin_pct?: number;
  contact_person?: string;
  credit_limit?: number;
  credit_days?: number;
  lat?: number;
  lng?: number;
}

interface StoresState {
  items: Store[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: StoresState = { items: [], status: 'idle' };

export const fetchStores = createAsyncThunk('stores/fetch', async () => {
  const res = await customersApi.list();
  const data = res.data;
  return (Array.isArray(data) ? data : data?.customers ?? []) as Store[];
});

const storesSlice = createSlice({
  name: 'stores',
  initialState,
  reducers: {
    invalidate: state => { state.status = 'idle'; },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchStores.pending, state => { state.status = 'loading'; })
      .addCase(fetchStores.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchStores.rejected, state => { state.status = 'failed'; });
  },
});

export const { invalidate: invalidateStores } = storesSlice.actions;
export default storesSlice.reducer;
