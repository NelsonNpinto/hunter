import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export interface CartVariant {
  id: string;
  variantSku: string;
  metal: string;
  quality: string;
  weight: string;
  qty: number;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productColor: string;
  productImage?: string;
  variants: CartVariant[];
}

interface CartState {
  items: CartItem[];
}

const initialState: CartState = {
  items: [],
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<CartItem>) {
      const existing = state.items.find(i => i.productId === action.payload.productId);
      if (existing) {
        action.payload.variants.forEach(newVariant => {
          const existingVariant = existing.variants.find(
            v => v.metal === newVariant.metal && v.quality === newVariant.quality && v.weight === newVariant.weight
          );
          if (existingVariant) {
            existingVariant.qty += newVariant.qty;
          } else {
            existing.variants.push(newVariant);
          }
        });
      } else {
        state.items.push(action.payload);
      }
    },
    removeFromCart(state, action: PayloadAction<string>) {
      state.items = state.items.filter(i => i.id !== action.payload);
    },
    updateVariants(state, action: PayloadAction<{ cartItemId: string; variants: CartVariant[] }>) {
      const item = state.items.find(i => i.id === action.payload.cartItemId);
      if (item) {
        item.variants = action.payload.variants;
      }
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

export const { addToCart, removeFromCart, updateVariants, clearCart } = cartSlice.actions;
export const selectCartItems = (state: any) => state.cart.items as CartItem[];
export const selectCartCount = (state: any) =>
  (state.cart.items as CartItem[]).reduce(
    (acc: number, item: CartItem) => acc + item.variants.reduce((s: number, v: CartVariant) => s + v.qty, 0),
    0
  );
export default cartSlice.reducer;
