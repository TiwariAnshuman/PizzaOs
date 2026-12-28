
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/auth/Login";
import Dashboard from "./pages/dashboard/Dashboard";
import Staff from "./pages/dashboard/Staff";
import Categories from "./pages/dashboard/Categories";
import MenuItems from "./pages/dashboard/MenuItems";
import Customizations from "./pages/dashboard/Customizations";
import Orders from "./pages/dashboard/Orders";
import OrderCreation from "./pages/dashboard/OrderCreation";

import DashboardLayout from "./layouts/DashboardLayout";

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
