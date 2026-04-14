import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { ordersApi } from '../../services/api';
import type { Order, OrderCreate } from '../../services/api';

export const fetchMyOrders = createAsyncThunk('orders/fetchMine', async () => {
  const res = await ordersApi.listMine();
  return res.data;
});

export const fetchOrdersForCustomer = createAsyncThunk(
  'orders/fetchForCustomer',
  async (customerId: string) => {
    const res = await ordersApi.listForCustomer(customerId);
    return res.data;
  }
);

export const submitOrder = createAsyncThunk('orders/submit', async (payload: OrderCreate) => {
  const res = await ordersApi.create(payload);
  return res.data;
});

export const updateOrderStatus = createAsyncThunk(
  'orders/updateStatus',
  async ({ orderId, status }: { orderId: string; status: string }) => {
    await ordersApi.updateStatus(orderId, status);
    return { orderId, status };
  }
);

const ordersSlice = createSlice({
  name: 'orders',
  initialState: {
    items: [] as Order[],
    loading: false,
    submitting: false,
    customerOrders: {} as Record<string, Order[]>,
  },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchMyOrders.pending, state => { state.loading = true; })
      .addCase(fetchMyOrders.fulfilled, (state, action) => { state.loading = false; state.items = action.payload; })
      .addCase(fetchMyOrders.rejected, state => { state.loading = false; })
      .addCase(fetchOrdersForCustomer.fulfilled, (state, action) => {
        if (action.meta.arg) state.customerOrders[action.meta.arg] = action.payload;
      })
      .addCase(submitOrder.pending, state => { state.submitting = true; })
      .addCase(submitOrder.fulfilled, (state, action) => {
        state.submitting = false;
        state.items.unshift(action.payload);
      })
      .addCase(submitOrder.rejected, state => { state.submitting = false; })
      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        const { orderId, status } = action.payload;
        // Update in main orders list
        const order = state.items.find(o => o.id === orderId);
        if (order) order.status = status;
        // Update in all customerOrders maps
        Object.values(state.customerOrders).forEach(orders => {
          const co = orders.find(o => o.id === orderId);
          if (co) co.status = status;
        });
      });
  },
});

export const selectOrders = (state: any) => state.orders.items as Order[];
export const selectOrdersLoading = (state: any) => state.orders.loading as boolean;
export const selectOrderSubmitting = (state: any) => state.orders.submitting as boolean;
export const selectOrderUpdating = (state: any) => state.orders.updating as boolean;
export const selectCustomerOrders = (customerId: string) => (state: any) =>
  (state.orders.customerOrders[customerId] || []) as Order[];
export default ordersSlice.reducer;
