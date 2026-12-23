
import { useState } from "react";
import {
  Menu,
  Bell,
  Search,
  ChevronDown,
  LogOut,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

const Topbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
      setMenuOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6 lg:px-8">

      {/* LEFT SECTION */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu size={23} />
        </button>

        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Overview
          </h2>

          <p className="hidden text-xs text-gray-500 sm:block">
            Welcome back to PizzaOS
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="flex items-center gap-3">

        {/* SEARCH */}
        <div className="hidden items-center gap-2 rounded-xl bg-gray-100 px-3 py-2 md:flex">
          <Search size={17} className="text-gray-400" />

          <input
            type="text"
            placeholder="Search..."
            className="w-32 bg-transparent text-sm outline-none lg:w-44"
          />
        </div>

        {/* NOTIFICATIONS */}
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-xl p-2 text-gray-600 transition hover:bg-gray-100"
        >
          <Bell size={21} />

          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-orange-500" />
        </button>

        {/* USER MENU */}
        <div className="relative border-l border-gray-200 pl-3">

          <button
            type="button"
            onClick={() => setMenuOpen((previous) => !previous)}
            className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-gray-50"
            aria-expanded={menuOpen}
            aria-label="Open user menu"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 font-bold text-orange-600">
              {user?.name?.charAt(0)?.toUpperCase() || "A"}
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-gray-800">
                {user?.name || "Admin"}
              </p>

              <p className="text-xs capitalize text-gray-500">
                {user?.role || "Administrator"}
              </p>
            </div>

            <ChevronDown
              size={16}
              className="hidden text-gray-400 sm:block"
            />
          </button>

          {/* DROPDOWN */}
          {menuOpen && (
            <>
              <button
                type="button"
                aria-label="Close user menu"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMenuOpen(false)}
              />

              <div className="absolute right-0 top-14 z-50 w-56 rounded-xl border border-gray-200 bg-white p-2 shadow-xl">

                <div className="border-b border-gray-100 px-3 py-3">
                  <div className="flex items-center gap-2">
                    <UserRound size={17} className="text-gray-400" />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {user?.name}
                      </p>

                      <p className="truncate text-xs text-gray-500">
                        {user?.email}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <LogOut size={17} />

                  {loggingOut ? "Logging out..." : "Logout"}
                </button>

              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
