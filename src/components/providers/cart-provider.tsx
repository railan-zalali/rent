"use client";

import * as React from "react";

export const CART_STORAGE_KEY = "cahaya_outdoor_cart_v1";

/**
 * Item keranjang lokal (hanya draft niat penyewa — bukan sumber kebenaran harga/stok akhir).
 * Harga final, ongkir, diskon, deposit, dan ketersediaan WAJIB dihitung ulang di server.
 */
export interface CartItem {
  productId: string;
  sku: string;
  slug: string;
  name: string;
  quantity: number;
  /** Preview harga per periode dalam Rupiah (BigInt), sekadar estimasi UI. */
  unitPricePreview: bigint;
  /** Preview deposit per unit (BigInt, 0n jika tidak aktif). */
  depositPreview?: bigint;
  imageUrl?: string;
  isPlaceholderImage?: boolean;
  categoryName?: string;
  maxStockPreview?: number;
}

export interface AddCartItemInput {
  productId: string;
  sku: string;
  slug: string;
  name: string;
  quantity?: number;
  unitPricePreview: bigint | number | string;
  depositPreview?: bigint | number | string;
  imageUrl?: string;
  isPlaceholderImage?: boolean;
  categoryName?: string;
  maxStockPreview?: number;
}

export interface CartState {
  items: CartItem[];
  rentalStart: string;
  rentalEnd: string;
}

interface StoredCartItem {
  productId: string;
  sku: string;
  slug: string;
  name: string;
  quantity: number;
  unitPricePreview: string;
  depositPreview?: string;
  imageUrl?: string;
  isPlaceholderImage?: boolean;
  categoryName?: string;
  maxStockPreview?: number;
}

interface StoredCartPayload {
  version: 1;
  items: StoredCartItem[];
  rentalStart: string;
  rentalEnd: string;
}

const EMPTY_CART_STATE: CartState = {
  items: [],
  rentalStart: "",
  rentalEnd: "",
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toSafeBigInt(value: bigint | number | string | undefined): bigint {
  if (typeof value === "bigint") {
    return value >= 0n ? value : 0n;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return 0n;
    return BigInt(Math.trunc(value));
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    return BigInt(value.trim());
  }
  return 0n;
}

function clampQuantity(qty: number, maxStockPreview?: number): number {
  const normalized = Math.max(0, Math.trunc(Number.isFinite(qty) ? qty : 0));
  if (maxStockPreview !== undefined && maxStockPreview > 0) {
    return Math.min(normalized, maxStockPreview);
  }
  return normalized;
}

export function parseStoredCart(raw: string | null): CartState {
  if (!raw) return EMPTY_CART_STATE;

  try {
    const parsed = JSON.parse(raw) as Partial<StoredCartPayload>;
    if (!parsed || typeof parsed !== "object") return EMPTY_CART_STATE;

    const items: CartItem[] = Array.isArray(parsed.items)
      ? parsed.items
          .filter(
            (entry): entry is StoredCartItem =>
              Boolean(entry) &&
              typeof entry === "object" &&
              typeof entry.productId === "string" &&
              entry.productId.length > 0 &&
              typeof entry.sku === "string" &&
              typeof entry.slug === "string" &&
              typeof entry.name === "string" &&
              typeof entry.quantity === "number" &&
              entry.quantity > 0,
          )
          .map((entry) => ({
            productId: entry.productId,
            sku: entry.sku,
            slug: entry.slug,
            name: entry.name,
            quantity: clampQuantity(entry.quantity, entry.maxStockPreview),
            unitPricePreview: toSafeBigInt(entry.unitPricePreview),
            depositPreview:
              entry.depositPreview !== undefined ? toSafeBigInt(entry.depositPreview) : undefined,
            imageUrl: typeof entry.imageUrl === "string" ? entry.imageUrl : undefined,
            isPlaceholderImage:
              typeof entry.isPlaceholderImage === "boolean"
                ? entry.isPlaceholderImage
                : undefined,
            categoryName:
              typeof entry.categoryName === "string" ? entry.categoryName : undefined,
            maxStockPreview:
              typeof entry.maxStockPreview === "number" && entry.maxStockPreview > 0
                ? Math.trunc(entry.maxStockPreview)
                : undefined,
          }))
          .filter((item) => item.quantity > 0)
      : [];

    const rentalStart =
      typeof parsed.rentalStart === "string" && DATE_PATTERN.test(parsed.rentalStart)
        ? parsed.rentalStart
        : "";
    const rentalEnd =
      typeof parsed.rentalEnd === "string" && DATE_PATTERN.test(parsed.rentalEnd)
        ? parsed.rentalEnd
        : "";

    return { items, rentalStart, rentalEnd };
  } catch {
    return EMPTY_CART_STATE;
  }
}

export function serializeCartState(state: CartState): string {
  const payload: StoredCartPayload = {
    version: 1,
    rentalStart: state.rentalStart,
    rentalEnd: state.rentalEnd,
    items: state.items.map((item) => ({
      productId: item.productId,
      sku: item.sku,
      slug: item.slug,
      name: item.name,
      quantity: item.quantity,
      unitPricePreview: item.unitPricePreview.toString(),
      depositPreview: item.depositPreview?.toString(),
      imageUrl: item.imageUrl,
      isPlaceholderImage: item.isPlaceholderImage,
      categoryName: item.categoryName,
      maxStockPreview: item.maxStockPreview,
    })),
  };
  return JSON.stringify(payload);
}

export function applyAddCartItem(state: CartState, input: AddCartItemInput): CartState {
  const addQty = Math.max(1, Math.trunc(input.quantity ?? 1));
  const unitPricePreview = toSafeBigInt(input.unitPricePreview);
  const depositPreview =
    input.depositPreview !== undefined ? toSafeBigInt(input.depositPreview) : undefined;

  const existingIndex = state.items.findIndex((item) => item.productId === input.productId);
  if (existingIndex === -1) {
    const nextQty = clampQuantity(addQty, input.maxStockPreview);
    if (nextQty <= 0) return state;

    return {
      ...state,
      items: [
        ...state.items,
        {
          productId: input.productId,
          sku: input.sku,
          slug: input.slug,
          name: input.name,
          quantity: nextQty,
          unitPricePreview,
          depositPreview,
          imageUrl: input.imageUrl,
          isPlaceholderImage: input.isPlaceholderImage,
          categoryName: input.categoryName,
          maxStockPreview: input.maxStockPreview,
        },
      ],
    };
  }

  const nextItems = state.items.map((item, idx) => {
    if (idx !== existingIndex) return item;
    const maxStock = input.maxStockPreview ?? item.maxStockPreview;
    return {
      ...item,
      name: input.name,
      sku: input.sku,
      slug: input.slug,
      unitPricePreview,
      depositPreview: depositPreview ?? item.depositPreview,
      imageUrl: input.imageUrl ?? item.imageUrl,
      isPlaceholderImage: input.isPlaceholderImage ?? item.isPlaceholderImage,
      categoryName: input.categoryName ?? item.categoryName,
      maxStockPreview: maxStock,
      quantity: clampQuantity(item.quantity + addQty, maxStock),
    };
  });

  return { ...state, items: nextItems };
}

export function applyUpdateCartQuantity(
  state: CartState,
  productId: string,
  quantity: number,
): CartState {
  if (quantity <= 0) {
    return {
      ...state,
      items: state.items.filter((item) => item.productId !== productId),
    };
  }

  return {
    ...state,
    items: state.items.map((item) =>
      item.productId === productId
        ? { ...item, quantity: clampQuantity(quantity, item.maxStockPreview) }
        : item,
    ),
  };
}

export function applyRemoveCartItem(state: CartState, productId: string): CartState {
  return {
    ...state,
    items: state.items.filter((item) => item.productId !== productId),
  };
}

// External store cache for hydration-safe useSyncExternalStore (no setState in useEffect)
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: CartState = EMPTY_CART_STATE;

function emitChange() {
  listeners.forEach((listener) => listener());
}

function getClientSnapshot(): CartState {
  if (typeof window === "undefined") {
    return EMPTY_CART_STATE;
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedSnapshot = parseStoredCart(raw);
    }
    return cachedSnapshot;
  } catch {
    return cachedSnapshot;
  }
}

function getServerSnapshot(): CartState {
  return EMPTY_CART_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === CART_STORAGE_KEY || event.key === null) {
      cachedRaw = undefined;
      listener();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function writeCartState(nextState: CartState) {
  const serialized = serializeCartState(nextState);
  cachedRaw = serialized;
  cachedSnapshot = nextState;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota or private-browsing write errors; in-memory snapshot still works.
    }
  }
  emitChange();
}

export interface CartContextValue {
  items: CartItem[];
  rentalStart: string;
  rentalEnd: string;
  itemCount: number;
  uniqueItemCount: number;
  addItem: (item: AddCartItemInput) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  setDateRange: (rentalStart: string, rentalEnd: string) => void;
  clearCart: () => void;
}

const CartContext = React.createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const state = React.useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  const addItem = React.useCallback((input: AddCartItemInput) => {
    const current = getClientSnapshot();
    writeCartState(applyAddCartItem(current, input));
  }, []);

  const updateQuantity = React.useCallback((productId: string, quantity: number) => {
    const current = getClientSnapshot();
    writeCartState(applyUpdateCartQuantity(current, productId, quantity));
  }, []);

  const removeItem = React.useCallback((productId: string) => {
    const current = getClientSnapshot();
    writeCartState(applyRemoveCartItem(current, productId));
  }, []);

  const setDateRange = React.useCallback((rentalStart: string, rentalEnd: string) => {
    const current = getClientSnapshot();
    const safeStart = DATE_PATTERN.test(rentalStart) ? rentalStart : "";
    const safeEnd = DATE_PATTERN.test(rentalEnd) ? rentalEnd : "";
    writeCartState({
      ...current,
      rentalStart: safeStart,
      rentalEnd: safeEnd,
    });
  }, []);

  const clearCart = React.useCallback(() => {
    writeCartState(EMPTY_CART_STATE);
  }, []);

  const itemCount = React.useMemo(
    () => state.items.reduce((sum, item) => sum + item.quantity, 0),
    [state.items],
  );

  const value = React.useMemo<CartContextValue>(
    () => ({
      items: state.items,
      rentalStart: state.rentalStart,
      rentalEnd: state.rentalEnd,
      itemCount,
      uniqueItemCount: state.items.length,
      addItem,
      updateQuantity,
      removeItem,
      setDateRange,
      clearCart,
    }),
    [
      state.items,
      state.rentalStart,
      state.rentalEnd,
      itemCount,
      addItem,
      updateQuantity,
      removeItem,
      setDateRange,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart() harus digunakan di dalam <CartProvider>.");
  }
  return ctx;
}
