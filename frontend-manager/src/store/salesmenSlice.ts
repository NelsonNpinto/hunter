import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { rolesApi } from '../api';

export interface SalesMan {
  hunter_id: string;
  name: string | null;
  manager_id: string | null;
  region: string | null;
  specialization: string | null;
  capacity: number | null;
  phone: string | null;
  email: string | null;
  status: string | null;
}

interface SalesmenState {
  items: SalesMan[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

const initialState: SalesmenState = { items: [], status: 'idle' };

export const fetchSalesmen = createAsyncThunk('salesmen/fetch', async (managerId?: string) => {
  const res = managerId
    ? await rolesApi.getSalesManAssignments(managerId)
    : await rolesApi.getSalesMen();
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
