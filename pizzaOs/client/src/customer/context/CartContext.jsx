import { createContext, useCallback, useEffect, useReducer } from "react";

import {
  CART_STORAGE_KEY,
  buildCartFingerprint,
  calculateCartCount,
  calculateCartSubtotalPaise,
  calculateItemTotalPaise,
  calculateUnitPricePaise,
  normalizeSelections,
} from "../utils/cartUtils";

const initialState = { items: [], hydrated: false };

const reducer = (state, action) => {
  switch (action.type) {
    case "HYDRATE": {
      return { ...state, items: action.payload, hydrated: true };
    }
    case "ADD_ITEM": {
      const { item } = action;
      const existingIndex = state.items.findIndex(
        (entry) => entry.id === item.id
      );

      if (existingIndex >= 0) {
        const nextItems = state.items.map((entry, index) => {
          if (index !== existingIndex) return entry;
          const quantity = Math.min(99, entry.quantity + item.quantity);
          return {
            ...entry,
            quantity,
            itemTotalPaise: calculateItemTotalPaise(
              entry.unitPricePaise,
              quantity
            ),
          };
        });
        return { ...state, items: nextItems };
      }

      return { ...state, items: [...state.items, item] };
    }
    case "UPDATE_QUANTITY": {
      const { id, quantity } = action;
      const nextQuantity = Math.max(1, Math.min(99, Number(quantity) || 1));

      return {
        ...state,
        items: state.items.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                quantity: nextQuantity,
                itemTotalPaise: calculateItemTotalPaise(
                  entry.unitPricePaise,
                  nextQuantity
                ),
              }
            : entry
        ),
      };
    }
    case "REMOVE_ITEM": {
      return {
        ...state,
        items: state.items.filter((entry) => entry.id !== action.id),
      };
    }
    case "CLEAR_CART": {
      return { ...state, items: [] };
    }
    default:
      return state;
  }
};

export const CartContext = createContext(null);

const validateItem = (item) => {
  if (!item || typeof item !== "object") return null;
  if (!item.id || !item.productId || !item.name) return null;

  const quantity = Math.max(1, Math.min(99, Number(item.quantity) || 1));
  const unitPricePaise = Number(item.unitPricePaise);

  if (!Number.isFinite(unitPricePaise) || unitPricePaise < 0) return null;

  return {
    id: String(item.id),
    productId: String(item.productId),
    name: String(item.name),
    imageUrl: item.imageUrl || null,
    unitPricePaise,
    quantity,
    selections: normalizeSelections(item.selections),
    itemTotalPaise: calculateItemTotalPaise(unitPricePaise, quantity),
    addedAt: Number(item.addedAt) || Date.now(),
  };
};

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const items = parsed
            .map(validateItem)
            .filter(Boolean);
          dispatch({ type: "HYDRATE", payload: items });
        } else {
          dispatch({ type: "HYDRATE", payload: [] });
        }
      } else {
        dispatch({ type: "HYDRATE", payload: [] });
      }
    } catch {
      dispatch({ type: "HYDRATE", payload: [] });
    }
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    try {
      window.localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(state.items)
      );
    } catch {
      // Ignore storage failures.
    }
  }, [state.items, state.hydrated]);

  const addItem = useCallback((product, selections, quantity = 1) => {
    const normalizedSelections = normalizeSelections(selections);
    const id = buildCartFingerprint(product._id, normalizedSelections);
    const unitPricePaise = calculateUnitPricePaise(
      product.price,
      normalizedSelections
    );
    const safeQuantity = Math.max(1, Math.min(99, Number(quantity) || 1));

    dispatch({
      type: "ADD_ITEM",
      item: {
        id,
        productId: String(product._id),
        name: product.name,
        imageUrl: product.imageUrl || null,
        unitPricePaise,
        quantity: safeQuantity,
        selections: normalizedSelections,
        itemTotalPaise: calculateItemTotalPaise(unitPricePaise, safeQuantity),
        addedAt: Date.now(),
      },
    });
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    dispatch({ type: "UPDATE_QUANTITY", id, quantity });
  }, []);

  const removeItem = useCallback((id) => {
    dispatch({ type: "REMOVE_ITEM", id });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" });
  }, []);

  const subtotalPaise = calculateCartSubtotalPaise(state.items);
  const itemCount = calculateCartCount(state.items);

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        hydrated: state.hydrated,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        subtotalPaise,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCartContext = () => CartContext;