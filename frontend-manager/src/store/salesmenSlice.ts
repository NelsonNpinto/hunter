import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { rolesApi } from '../api';

export interface SalesMan {
  id: string;
  manager_id: string;
  user: { first_name: string; last_name: string; email: string };
}

interface SalesmenState {
  items: SalesMan[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: SalesmenState = { items: [], status: 'idle' };

export const fetchSalesmen = createAsyncThunk('salesmen/fetch', async () => {
  const res = await rolesApi.getSalesMen();
  return res.data as SalesMan[];
});

const salesmenSlice = createSlice({
  name: 'salesmen',
  initialState,
  reducers: {
    invalidate: state => { state.status = 'idle'; },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchSalesmen.pending, state => { state.status = 'loading'; })
      .addCase(fetchSalesmen.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchSalesmen.rejected, state => { state.status = 'failed'; });
  },
});

export const { invalidate: invalidateSalesmen } = salesmenSlice.actions;
export default salesmenSlice.reducer;
