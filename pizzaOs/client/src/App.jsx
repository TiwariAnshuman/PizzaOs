
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/auth/Login";
import Dashboard from "./pages/dashboard/Dashboard";
import Staff from "./pages/dashboard/Staff";
import Categories from "./pages/dashboard/Categories";
import MenuItems from "./pages/dashboard/MenuItems";
import Customizations from "./pages/dashboard/Customizations";
import Orders from "./pages/dashboard/Orders";
import OrderCreation from "./pages/dashboard/OrderCreation";
import Kitchen from "./pages/dashboard/Kitchen";
import InvoiceView from "./pages/dashboard/InvoiceView";
import InvoiceList from "./pages/dashboard/InvoiceList";
import ReceiptView from "./pages/dashboard/ReceiptView";
import RefundManagement from "./pages/dashboard/RefundManagement";
import CreateRefund from "./pages/dashboard/CreateRefund";
import RefundDetails from "./pages/dashboard/RefundDetails";
import PaymentCorrection from "./pages/dashboard/PaymentCorrection";
import BillingDashboard from "./pages/dashboard/BillingDashboard";
import RoleRoute from "./routes/RoleRoute";

import DashboardLayout from "./layouts/DashboardLayout";

import CustomerLayout from "./customer/layouts/CustomerLayout";
import HomePage from "./customer/pages/HomePage";
import MenuPage from "./customer/pages/MenuPage";
import ProductDetailsPage from "./customer/pages/ProductDetailsPage";
import CartPage from "./customer/pages/CartPage";
import CheckoutPage from "./customer/pages/CheckoutPage";
import OrderConfirmationPage from "./customer/pages/OrderConfirmationPage";
import OrderTrackingPage from "./customer/pages/OrderTrackingPage";
import NotFoundPage from "./customer/pages/NotFoundPage";

import { CartProvider } from "./customer/context/CartContext";

import ProtectedRoute from "./routes/ProtectedRoute";
import GuestRoute from "./routes/GuestRoute";

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {/* Staff Management */}
          <Route
            path="/dashboard/staff"
            element={<Staff />}
          />

          {/* Orders */}
          <Route
            path="/orders"
            element={<Orders />}
          />

          <Route
            path="/orders/new"
            element={<OrderCreation />}
          />

          <Route
            path="/dashboard/orders/new"
            element={<OrderCreation />}
          />

          {/* Kitchen Display System */}
          <Route element={<RoleRoute allowedRoles={["admin", "manager", "kitchen"]} />}>
            <Route
              path="/kitchen"
              element={<Kitchen />}
            />
          </Route>

          {/* Invoices & Receipts */}
          <Route element={<RoleRoute allowedRoles={["admin", "manager", "cashier"]} />}>
            <Route
              path="/invoices"
              element={<InvoiceList />}
            />
            <Route
              path="/invoices/:id"
              element={<InvoiceView />}
            />
            <Route
              path="/invoices/:id/receipt"
              element={<ReceiptView />}
            />
          </Route>

          {/* Refunds */}
          <Route element={<RoleRoute allowedRoles={["admin", "manager", "cashier"]} />}>
            <Route
              path="/refunds"
              element={<RefundManagement />}
            />
            <Route
              path="/refunds/new"
              element={<CreateRefund />}
            />
            <Route
              path="/refunds/:id"
              element={<RefundDetails />}
            />
          </Route>

          {/* Billing Dashboard */}
          <Route element={<RoleRoute allowedRoles={["admin", "manager", "cashier"]} />}>
            <Route
              path="/billing"
              element={<BillingDashboard />}
            />
          </Route>

          {/* Payment Corrections (admin only) */}
          <Route element={<RoleRoute allowedRoles={["admin"]} />}>
            <Route
              path="/payments/:paymentId/corrections"
              element={<PaymentCorrection />}
            />
          </Route>

          {/* Menu Categories */}
          <Route
            path="/menu/categories"
            element={<Categories />}
          />

          {/* Menu Items */}
          <Route
            path="/menu/items"
            element={<MenuItems />}
          />

          {/* Customization Options (nested under menu item) */}
          <Route
            path="/menu/items/:itemId/customizations"
            element={<Customizations />}
          />
        </Route>
      </Route>

      {/* Customer portal */}
      <Route path="/order" element={<CartProvider><CustomerLayout /></CartProvider>}>
        <Route index element={<HomePage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route path="menu/:itemId" element={<ProductDetailsPage />} />
        <Route path="cart" element={<CartPage />} />
<Route path="checkout" element={<CheckoutPage />} />
<Route path="track/:orderNumber" element={<OrderTrackingPage />} />
<Route path="confirmation/:orderNumber" element={<OrderConfirmationPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Default route */}
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      {/* Unknown routes */}
      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />
    </Routes>
  );
}

export default App;
