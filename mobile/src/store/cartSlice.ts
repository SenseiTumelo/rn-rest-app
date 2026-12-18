import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CartLine } from '@/types';

type CartState = { lines: CartLine[] };
const initialState: CartState = { lines: [] };

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addLine(state, action: PayloadAction<Omit<CartLine, 'lineId'>>) {
      state.lines.push({ ...action.payload, lineId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` });
    },
    // Replaces the options of one line (used by the "edit extras" page).
    updateLine(state, action: PayloadAction<CartLine>) {
      const i = state.lines.findIndex((l) => l.lineId === action.payload.lineId);
      if (i >= 0) state.lines[i] = action.payload;
    },
    setQuantity(state, action: PayloadAction<{ lineId: string; quantity: number }>) {
      const line = state.lines.find((l) => l.lineId === action.payload.lineId);
      if (line) line.quantity = Math.max(1, Math.min(50, action.payload.quantity));
    },
    removeLine(state, action: PayloadAction<string>) {
      state.lines = state.lines.filter((l) => l.lineId !== action.payload);
    },
    clearCart(state) {
      state.lines = [];
    },
  },
});

export const { addLine, updateLine, setQuantity, removeLine, clearCart } = cartSlice.actions;
export default cartSlice.reducer;