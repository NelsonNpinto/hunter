import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import {customersApi, Customer} from '../../services/api';

interface CustomersState {
  items: Customer[];
  loading: boolean;
  error: string | null;
}

const initialState: CustomersState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchCustomers = createAsyncThunk(
  'customers/fetchAll',
  async () => {
    const res = await customersApi.list(1, 100);
    return res.data;
  },
);

const customersSlice = createSlice({
  name: 'customers',
  initialState,
  reducers: {
    addCustomer(state, action) {
      state.items.push(action.payload);
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchCustomers.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load customers';
      });
  },
});

export const {addCustomer} = customersSlice.actions;

// Selectors
export const selectCustomers = (state: {customers: CustomersState}) => state.customers.items;
export const selectCustomersLoading = (state: {customers: CustomersState}) => state.customers.loading;

export default customersSlice.reducer;
