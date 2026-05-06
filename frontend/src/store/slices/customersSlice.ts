import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import {partyApi, Party, Customer} from '../../services/api';

function partyToCustomer(p: Party): Customer {
  return {
    customer_id: p.party_id,
    customer_code: p.party_id,
    customer_name: p.party_name,
    customer_type: null,
    price_tier: null,
    margin_pct: null,
    contact_person: null,
    phone: p.phone,
    email: p.email,
    address: p.address,
    city: p.city,
    gst_number: null,
    pan_number: null,
    credit_limit: null,
    credit_days: null,
    outstanding_balance: null,
    status: null,
    lat: p.lat ?? p.latitude ?? null,
    lng: p.lng ?? p.longitude ?? null,
    created_at: null,
    updated_at: null,
  };
}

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
  async (hunterId: string) => {
    const res = await partyApi.getAllocated(hunterId);
    return (res.data as Party[]).map(partyToCustomer);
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
