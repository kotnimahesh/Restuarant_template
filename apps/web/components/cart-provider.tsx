'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

type OrderStatus = 'Preparing' | 'Out for delivery' | 'Delivered';

type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  image: string;
  stock: number;
  status: 'Available' | 'Low stock' | 'Unavailable';
};

type Order = {
  id: string;
  items: CartItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
  deliveryType: 'Pickup' | 'Delivery';
};

type CartContextValue = {
  items: CartItem[];
  menuItems: MenuItem[];
  orders: Order[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  placeOrder: (deliveryType: 'Pickup' | 'Delivery') => void;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  addMenuItem: (item: Omit<MenuItem, 'id'> & { id?: string }) => void;
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => void;
  total: number;
};

const initialMenuItems: MenuItem[] = [
  { id: '1', name: 'Truffle Fries', price: 220, category: 'Sides', description: 'Crispy fries with truffle aioli.', image: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=900&q=80', stock: 18, status: 'Available' },
  { id: '2', name: 'Beulah Steak Bowl', price: 360, category: 'Signature', description: 'Herb steak, rice, pickled slaw.', image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80', stock: 7, status: 'Low stock' },
  { id: '3', name: 'Cocoa Tart', price: 180, category: 'Desserts', description: 'Dark chocolate tart and vanilla cream.', image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80', stock: 12, status: 'Available' }
];

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(initialMenuItems);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    try {
      const storedMenu = window.localStorage.getItem('beulah-menu');
      const storedOrders = window.localStorage.getItem('beulah-orders');
      if (storedMenu) {
        setMenuItems(JSON.parse(storedMenu));
      }
      if (storedOrders) {
        setOrders(JSON.parse(storedOrders));
      }
    } catch {
      window.localStorage.removeItem('beulah-menu');
      window.localStorage.removeItem('beulah-orders');
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem('beulah-menu', JSON.stringify(menuItems));
  }, [menuItems]);

  useEffect(() => {
    window.localStorage.setItem('beulah-orders', JSON.stringify(orders));
  }, [orders]);

  const addItem = (item: CartItem) => {
    const menuMatch = menuItems.find((entry) => entry.id === item.id);
    if (menuMatch && menuMatch.stock <= 0) {
      return;
    }

    setItems((current) => {
      const existing = current.find((entry) => entry.id === item.id);
      if (existing) {
        return current.map((entry) => (entry.id === item.id ? { ...entry, quantity: entry.quantity + item.quantity } : entry));
      }
      return [...current, item];
    });
  };

  const removeItem = (id: string) => {
    setItems((current) => current.filter((entry) => entry.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setItems((current) => current.flatMap((entry) => {
      if (entry.id !== id) {
        return [entry];
      }

      const nextQuantity = entry.quantity + delta;
      if (nextQuantity <= 0) {
        return [];
      }

      return [{ ...entry, quantity: nextQuantity }];
    }));
  };

  const clearCart = () => setItems([]);

  const placeOrder = (deliveryType: 'Pickup' | 'Delivery') => {
    if (items.length === 0) {
      return;
    }

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const deliveryFee = deliveryType === 'Delivery' ? 50 : 0;
    const newOrder: Order = {
      id: `OD-${Date.now().toString().slice(-4)}`,
      items: items.map((item) => ({ ...item })),
      total: subtotal + deliveryFee,
      status: 'Preparing',
      createdAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
      deliveryType
    };

    const counts = items.reduce<Record<string, number>>((acc, item) => {
      acc[item.id] = (acc[item.id] || 0) + item.quantity;
      return acc;
    }, {});

    setMenuItems((current) => current.map((entry) => {
      const quantity = counts[entry.id] || 0;
      if (!quantity) {
        return entry;
      }
      const nextStock = Math.max(0, entry.stock - quantity);
      return { ...entry, stock: nextStock, status: nextStock <= 0 ? 'Unavailable' : nextStock <= 5 ? 'Low stock' : 'Available' };
    }));

    setOrders((current) => [newOrder, ...current]);
    setItems([]);
  };

  const updateOrderStatus = (id: string, status: OrderStatus) => {
    setOrders((current) => current.map((order) => (order.id === id ? { ...order, status } : order)));
  };

  const addMenuItem = (item: Omit<MenuItem, 'id'> & { id?: string }) => {
    const nextItem: MenuItem = {
      id: item.id || `item-${Date.now()}`,
      name: item.name,
      price: item.price,
      category: item.category,
      description: item.description,
      image: item.image,
      stock: item.stock,
      status: item.status
    };
    setMenuItems((current) => [...current, nextItem]);
  };

  const updateMenuItem = (id: string, patch: Partial<MenuItem>) => {
    setMenuItems((current) => current.map((entry) => {
      if (entry.id !== id) {
        return entry;
      }
      const nextStock = patch.stock ?? entry.stock;
      return {
        ...entry,
        ...patch,
        stock: nextStock,
        status: nextStock <= 0 ? 'Unavailable' : nextStock <= 5 ? 'Low stock' : 'Available'
      };
    }));
  };

  const total = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);

  return <CartContext.Provider value={{ items, menuItems, orders, addItem, removeItem, updateQuantity, clearCart, placeOrder, updateOrderStatus, addMenuItem, updateMenuItem, total }}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
