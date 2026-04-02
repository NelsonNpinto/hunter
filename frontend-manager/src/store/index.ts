import { configureStore } from '@reduxjs/toolkit';
import salesmenReducer from './salesmenSlice';
import storesReducer from './storesSlice';
import assignmentsReducer from './assignmentsSlice';
import productsReducer from './productsSlice';

export const store = configureStore({
  reducer: {
    salesmen: salesmenReducer,
    stores: storesReducer,
    assignments: assignmentsReducer,
    products: productsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
