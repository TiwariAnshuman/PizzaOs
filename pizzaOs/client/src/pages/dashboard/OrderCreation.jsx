import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import Toast from "../../components/common/Toast";
import CartPanel from "../../components/orders/CartPanel";
import CustomerDetailsForm from "../../components/orders/CustomerDetailsForm";
import CustomizationModal from "../../components/orders/CustomizationModal";
import MenuBrowser from "../../components/orders/MenuBrowser";
import OrderSummary from "../../components/orders/OrderSummary";
import OrderTypeSelector from "../../components/orders/OrderTypeSelector";
import OrderSuccess from "../../components/orders/OrderSuccess";
import categoryService from "../../services/categoryService";
import menuItemService from "../../services/menuItemService";
import orderService from "../../services/orderService";
import {
  canCreateOrderRole,
  formatInr,
} from "../../utils/orderFormat";
import {
  buildCartLine,
  calculateCartTotals,
  syncCartWithMenu,
} from "../../utils/orderPricing";
import { validateCustomer, validateDiscount } from "../../utils/orderValidation";

const MAX_MENU_PAGES = 10;

const OrderCreation = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canCreate = canCreateOrderRole(user?.role);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [categoriesError, setCategoriesError] = useState("");
  const [itemsError, setItemsError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [menuRefreshing, setMenuRefreshing] = useState(false);

  const [cart, setCart] = useState([]);
  const cartRef = useRef(cart);

  const [orderType, setOrderType] = useState("DINE_IN");
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "" });
  const [discountInput, setDiscountInput] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successOrder, setSuccessOrder] = useState(null);
  const [customizationItem, setCustomizationItem] = useState(null);
  const [notice, setNotice] = useState("");

  const itemsRequestRef = useRef(0);
  const categoriesRequestRef = useRef(0);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const loadCategories = useCallback(async (silent = false) => {
    const requestId = ++categoriesRequestRef.current;

    setCategoriesError("");

    try {
      const response = await categoryService.getCategories({
        page: 1,
        limit: 100,
      });
      if (requestId !== categoriesRequestRef.current) return;
      setCategories(
        response.categories || []
      );
    } catch (err) {
      if (requestId !== categoriesRequestRef.current) return;
      setCategoriesError(
        err.response?.data?.message ||
          "Unable to load categories. Please try again."
      );
      if (!silent) setCategories([]);
    }
  }, []);

  const loadItems = useCallback(async (silent = false) => {
    const requestId = ++itemsRequestRef.current;

    if (silent) setMenuRefreshing(true);
    else setItemsLoading(true);

    setItemsError("");

    try {
      const collected = [];
      let page = 1;
      let hasNext = true;

      while (hasNext && page <= MAX_MENU_PAGES) {
        const response = await menuItemService.getMenuItems({
          page,
          limit: 100,
        });
        if (requestId !== itemsRequestRef.current) return false;

        collected.push(...(response.items || []));
        hasNext = Boolean(response.pagination?.hasNextPage);
        page += 1;
      }

      if (requestId !== itemsRequestRef.current) return false;

      setItems(collected);
      return true;
    } catch (err) {
      if (requestId !== itemsRequestRef.current) return false;

      const message =
        err.response?.data?.message ||
        "Unable to load menu items. Please try again.";

      if (silent) {
        setRefreshError(message);
      } else {
        setItemsError(message);
        setItems([]);
      }

      return false;
    } finally {
      if (silent) setMenuRefreshing(false);
      else if (requestId === itemsRequestRef.current) setItemsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!canCreate) return;
    loadCategories();
    loadItems();
  }, [canCreate, loadCategories, loadItems]);

  useEffect(() => {
    if (items.length === 0) return;

    const { cart: nextCart, hasChanges } = syncCartWithMenu(
      cartRef.current,
      items
    );

    if (hasChanges) {
      cartRef.current = nextCart;
      setCart(nextCart);
      setNotice("Menu prices or availability changed. Your cart has been updated.");
    }
  }, [items]);

  const discountValidation = useMemo(
    () => validateDiscount(discountInput, cart.reduce((sum, line) => sum + line.itemTotalPaise, 0)),
    [discountInput, cart]
  );

  const totals = useMemo(
    () => calculateCartTotals(cart, discountValidation.paise),
    [cart, discountValidation.paise]
  );

  const customerValidation = useMemo(
    () => validateCustomer(orderType, customer),
    [orderType, customer]
  );

  const unavailableLines = useMemo(
    () => cart.filter((line) => !line.available),
    [cart]
  );

  const totalQuantity = cart.reduce(
    (sum, line) => sum + (Number(line.quantity) || 0),
    0
  );

  const updateCustomer = (field, value) =>
    setCustomer((current) => ({ ...current, [field]: value }));

  const addToCart = useCallback((item, payload) => {
    const line = buildCartLine({
      menuItem: item,
      customizations: payload.customizations || [],
      quantity: 1,
      specialInstructions: payload.specialInstructions || "",
    });

    setCart((current) => {
      const existing = current.find((entry) => entry.key === line.key);

      if (existing) {
        const quantity = Math.min(99, existing.quantity + 1);

        return current.map((entry) =>
          entry.key === line.key
            ? {
                ...entry,
                quantity,
                itemTotalPaise: entry.unitPricePaise * quantity,
              }
            : entry
        );
      }

      return [...current, line];
    });

    setNotice(`${line.name} added to cart.`);
  }, []);

  const handleQuickAdd = (item) => {
    if (item.isAvailable === false || item.isActive === false) {
      setNotice("This item is currently unavailable.");
      return;
    }

    addToCart(item, {
      customizations: [],
      specialInstructions: "",
    });
  };

  const openCustomize = (item) => {
    if (item.isAvailable === false || item.isActive === false) {
      setNotice("This item is currently unavailable.");
      return;
    }

    setCustomizationItem(item);
  };

  const handleCustomizationAdd = ({ customizations, specialInstructions }) => {
    if (!customizationItem) return;

    addToCart(customizationItem, {
      customizations,
      specialInstructions,
    });
    setCustomizationItem(null);
  };

  const increaseQuantity = (key) => {
    setCart((current) =>
      current.map((line) => {
        if (line.key !== key || !line.available) return line;
        const quantity = Math.min(99, line.quantity + 1);
        return {
          ...line,
          quantity,
          itemTotalPaise: line.unitPricePaise * quantity,
        };
      })
    );
  };

  const decreaseQuantity = (key) => {
    setCart((current) =>
      current.map((line) => {
        if (line.key !== key || !line.available) return line;
        const quantity = Math.max(1, line.quantity - 1);
        return {
          ...line,
          quantity,
          itemTotalPaise: line.unitPricePaise * quantity,
        };
      })
    );
  };

  const removeLine = (key) => {
    setCart((current) => current.filter((line) => line.key !== key));
    setNotice("");
  };

  const updateInstructions = (key, value) => {
    setCart((current) =>
      current.map((line) =>
        line.key === key
          ? { ...line, specialInstructions: value.slice(0, 500) }
          : line
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setNotice("Cart cleared.");
  };

  const reloadMenu = () => {
    setRefreshError("");
    loadCategories();
    loadItems();
  };

  const refreshMenu = async () => {
    setRefreshError("");
    const ok = await loadItems(true);
    if (ok) setNotice("Menu refreshed.");
  };

  const scrollToCart = () => {
    document
      .getElementById("cart-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async () => {
    if (submittingRef.current) return;

    setSubmitAttempted(true);
    setSubmitError("");

    if (cart.length === 0) {
      setSubmitError("Add at least one item to your order.");
      return;
    }

    const { cart: synced, hasChanges } = syncCartWithMenu(
      cartRef.current,
      items
    );

    if (hasChanges) {
      cartRef.current = synced;
      setCart(synced);
      setNotice("Menu prices or availability changed. Your cart has been updated.");
    }

    const blocked = synced.filter((line) => !line.available);

    if (blocked.length > 0) {
      setSubmitError(
        `${blocked.map((line) => line.name).join(", ")} ${
          blocked.length === 1 ? "is" : "are"
        } no longer available. Please remove or replace it before placing the order.`
      );
      return;
    }

    if (!customerValidation.valid) {
      setSubmitError("Please correct the highlighted customer details.");
      return;
    }

    if (discountValidation.error) {
      setSubmitError(discountValidation.error);
      return;
    }

    const payload = {
      orderType,
      customer: {
        name: customer.name.trim() || undefined,
        phone: customer.phone.trim() || undefined,
      },
      items: synced.map((line) => ({
        menuItemId: line.menuItemId,
        quantity: line.quantity,
        selectedCustomizations: line.customizations.map((customization) => ({
          groupId: customization.groupId,
          optionIds: customization.optionIds,
        })),
        specialInstructions: line.specialInstructions || undefined,
      })),
    };

    if (orderType === "DELIVERY") {
      payload.deliveryAddress = customer.address.trim();
    }

    if (discountValidation.paise > 0) {
      payload.discountAmount = discountValidation.paise;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const order = await orderService.createOrder(payload);
      setSuccessOrder(order);
      setSubmitError("");
    } catch (err) {
      if (err.response?.status === 401) {
        setSubmitError("Your session has expired. Please sign in again.");
      } else {
        setSubmitError(
          err.response?.data?.message ||
            "Unable to place your order. Please try again."
        );
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const resetOrder = () => {
    setCart([]);
    cartRef.current = [];
    setCustomer({ name: "", phone: "", address: "" });
    setOrderType("DINE_IN");
    setDiscountInput("");
    setSubmitAttempted(false);
    setSubmitError("");
    setSuccessOrder(null);
    setCustomizationItem(null);
    setNotice("");
    setRefreshError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const viewOrder = (order) => {
    navigate(`/orders?id=${order._id}`);
  };

  if (!canCreate) {
    return (
      <div className="mx-auto max-w-xl">
        <section className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
            <ShoppingBag size={26} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-gray-900">
            Not allowed to create orders
          </h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Your role cannot create orders. Please ask a manager or administrator
            if you need assistance.
          </p>
          <Link
            to="/orders"
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <ArrowLeft size={16} />
            Back to orders
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-28 lg:pb-0">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <Link
            to="/orders"
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-gray-800"
          >
            <ArrowLeft size={16} />
            Back to orders
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">New order</h1>
          <p className="mt-1 text-sm text-gray-500">
            Build an order from the live menu. Prices and the final total are
            confirmed by the server.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshMenu}
          disabled={itemsLoading || menuRefreshing}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={menuRefreshing ? "animate-spin" : ""}
          />
          {menuRefreshing ? "Refreshing..." : "Refresh menu"}
        </button>
      </div>

      {notice && (
        <Toast
          type="success"
          message={notice}
          onClose={() => setNotice("")}
          duration={4000}
        />
      )}

      {refreshError && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between">
          <p>{refreshError} Showing the last loaded menu items.</p>
          <button
            type="button"
            onClick={refreshMenu}
            className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            Retry
          </button>
        </div>
      )}

      {categoriesError && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between">
          <p>{categoriesError} You can still browse all items.</p>
          <button
            type="button"
            onClick={loadCategories}
            className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            Retry categories
          </button>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{submitError}</p>
        </div>
      )}

      {successOrder ? (
        <OrderSuccess
          order={successOrder}
          onViewOrder={viewOrder}
          onStartNew={resetOrder}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <OrderTypeSelector value={orderType} onChange={setOrderType} />
            <CustomerDetailsForm
              orderType={orderType}
              values={customer}
              errors={customerValidation.errors}
              onChange={updateCustomer}
              showErrors={submitAttempted}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <MenuBrowser
                items={items}
                categories={categories}
                loading={itemsLoading}
                error={itemsError}
                onRetry={reloadMenu}
                onAdd={handleQuickAdd}
                onCustomize={openCustomize}
              />
            </div>

            <aside
              id="cart-section"
              className="space-y-4 lg:sticky lg:top-6"
            >
              <CartPanel
                items={cart}
                onIncrease={increaseQuantity}
                onDecrease={decreaseQuantity}
                onRemove={removeLine}
                onUpdateInstructions={updateInstructions}
                onClear={clearCart}
              />

              <OrderSummary
                subtotalPaise={totals.subtotal}
                discountInput={discountInput}
                discountPaise={discountValidation.paise}
                discountError={discountValidation.error}
                orderType={orderType}
                onDiscountChange={setDiscountInput}
                submitting={submitting}
              />

              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={
                    submitting ||
                    cart.length === 0 ||
                    unavailableLines.length > 0
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Placing order...
                    </>
                  ) : (
                    "Place order"
                  )}
                </button>

                <p className="mt-2 text-center text-xs text-gray-400">
                  Final prices and totals are confirmed by the restaurant system.
                </p>
              </div>
            </aside>
          </div>
        </>
      )}

      {customizationItem && (
        <CustomizationModal
          key={customizationItem._id}
          item={customizationItem}
          onClose={() => setCustomizationItem(null)}
          onAdd={handleCustomizationAdd}
        />
      )}

      {cart.length > 0 && !successOrder && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
              </p>
              <p className="text-xs text-gray-500">
                Estimated total {formatInr(totals.estimatedTotal)}
              </p>
            </div>
            <button
              type="button"
              onClick={scrollToCart}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              <ShoppingBag size={16} />
              View cart
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderCreation;