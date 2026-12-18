export type User = {
  id: number;
  name: string;
  surname: string;
  email: string;
  contactNumber: string;
  address: string;
  role: 'customer' | 'admin';
};

export type Card = {
  id: number;
  holderName: string;
  brand: string;
  last4: string;
  expiry: string;
  isDefault: boolean;
};

export type Category = { id: number; name: string; emoji: string };

export type FoodItem = {
  id: number;
  name: string;
  description: string;
  price: number;
  emoji: string;
  imageUrl: string | null;
  prepMinutes: number;
  available: boolean;
  categoryId: number;
  category: string;
};

export type OptionKind = 'side' | 'drink' | 'extra' | 'ingredient';

export type ItemOption = { id: number; kind: OptionKind; name: string; price: number };
export type CartLine = {
  lineId: string; // unique id for this line (the same burger with different extras is a different line)
  itemId: number;
  name: string;
  emoji: string;
  basePrice: number;
  quantity: number;
  options: ItemOption[]; // chosen sides, drinks and extras
  removedIngredients: ItemOption[]; // ingredients left out
};

export type Order = {
  id: number;
  total: number;
  status: string;
  createdAt: string;
  deliveryAddress: string;
  items: { name: string; quantity: number; lineTotal: number; options: string[] }[];
};