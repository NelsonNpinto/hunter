import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { customersApi } from '../../services/api';
import type { Customer } from '../../services/api';

export const fetchCustomers = createAsyncThunk('customers/fetchAll', async () => {
  let all: Customer[] = [];
  let page = 1;
  while (true) {
    const res = await customersApi.listAssigned(page, 100);
    const items = res.data;
    all = [...all, ...items];
    if (items.length < 100) break;
    page++;
  }
  return all;
});

const customersSlice = createSlice({
  name: 'customers',
  initialState: { items: [] as Customer[], loading: false },
  reducers: {
    addCustomer(state, action) {
      state.items.unshift(action.payload);
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchCustomers.pending, state => { state.loading = true; })
      .addCase(fetchCustomers.fulfilled, (state, action) => { state.loading = false; state.items = action.payload; })
      .addCase(fetchCustomers.rejected, state => { state.loading = false; });
  },
});

export const { addCustomer } = customersSlice.actions;
export const selectCustomers = (state: any) => state.customers.items as Customer[];
export const selectCustomersLoading = (state: any) => state.customers.loading as boolean;
export default customersSlice.reducer;
