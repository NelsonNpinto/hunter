import {createSlice, PayloadAction} from '@reduxjs/toolkit';

export interface CartVariant {
  id: string;       // internal cart key (timestamp)
  variantSku: string; // actual variant_sku from backend — used for API calls & order payload
  metal: string;
  quality: string; // e.g. "22K"
  weight: string;  // e.g. "5g"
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

const initialState: CartState = {items: []};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<{
      productId: string;
      productName: string;
      productColor: string;
      productImage?: string;
      variantSku: string;
      metal: string;
      quality: string;
      weight: string;
      qty: number;
    }>) {
      const {productId, productName, productColor, productImage, variantSku, metal, quality, weight, qty} = action.payload;
      const existing = state.items.find(i => i.productId === productId);
      const variantId = Date.now().toString();

      if (existing) {
        existing.variants.push({id: variantId, variantSku, metal, quality, weight, qty});
      } else {
        state.items.push({
          id: productId + '_' + Date.now(),
          productId,
          productName,
          productColor,
          productImage,
          variants: [{id: variantId, variantSku, metal, quality, weight, qty}],
        });
      }
    },

    removeFromCart(state, action: PayloadAction<string>) {
      // Remove a whole product item by its cart id
      state.items = state.items.filter(i => i.id !== action.payload);
    },

    updateVariants(state, action: PayloadAction<{
      cartItemId: string;
      variants: CartVariant[];
    }>) {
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

export const {addToCart, removeFromCart, updateVariants, clearCart} = cartSlice.actions;

// Selectors
export const selectCartItems = (state: {cart: CartState}) => state.cart.items;
export const selectCartCount = (state: {cart: CartState}) =>
  state.cart.items.reduce((sum, i) => sum + i.variants.length, 0);

export default cartSlice.reducer;
