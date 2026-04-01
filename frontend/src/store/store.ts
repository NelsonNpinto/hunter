import {configureStore} from '@reduxjs/toolkit';
import cartReducer from './slices/cartSlice';
import customersReducer from './slices/customersSlice';

export const store = configureStore({
  reducer: {
    cart: cartReducer,
    customers: customersReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
