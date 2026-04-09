import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import {ordersApi, Order, OrderCreate} from '../../services/api';

interface OrdersState {
  items: Order[];
  loading: boolean;
  submitting: boolean;
  error: string | null;
}

const initialState: OrdersState = {
  items: [],
  loading: false,
  submitting: false,
  error: null,
};

export const fetchMyOrders = createAsyncThunk('orders/fetchMine', async () => {
  const res = await ordersApi.listMine();
  return res.data;
});

export const fetchOrdersForCustomer = createAsyncThunk(
  'orders/fetchForCustomer',
  async (customerId: string) => {
    const res = await ordersApi.listForCustomer(customerId);
    return res.data;
  },
);

export const submitOrder = createAsyncThunk(
  'orders/submit',
  async (payload: OrderCreate) => {
    const res = await ordersApi.create(payload);
    return res.data;
  },
);

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchMyOrders.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchMyOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load orders';
      })
      .addCase(fetchOrdersForCustomer.fulfilled, (state, action) => {
        state.items = action.payload;
      })
      .addCase(submitOrder.pending, state => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(submitOrder.fulfilled, (state, action) => {
        state.submitting = false;
        state.items.unshift(action.payload);
      })
      .addCase(submitOrder.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.error.message ?? 'Failed to submit order';
      });
  },
});

export const selectOrders = (state: {orders: OrdersState}) => state.orders.items;
export const selectOrdersLoading = (state: {orders: OrdersState}) => state.orders.loading;
export const selectOrderSubmitting = (state: {orders: OrdersState}) => state.orders.submitting;

export default ordersSlice.reducer;
