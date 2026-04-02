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
    // Fetch all assigned customers by paginating through all pages
    let allCustomers: Customer[] = [];
    let page = 1;
    const pageSize = 100; // Max allowed by backend
    let hasMore = true;

    while (hasMore) {
      const res = await customersApi.listAssigned(page, pageSize);
      const customers = res.data;
      
      if (customers && customers.length > 0) {
        allCustomers = [...allCustomers, ...customers];
        // If we got less than pageSize, we've reached the last page
        hasMore = customers.length === pageSize;
        page++;
      } else {
        hasMore = false;
      }
    }

    return allCustomers;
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
