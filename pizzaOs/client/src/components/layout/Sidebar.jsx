
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard,
  ShoppingCart,
  ClipboardList,
  ChefHat,
  Package,
  Users,
  BarChart3,
  Settings,
  Pizza,
  X,
  FolderOpen,
  UtensilsCrossed,
  CreditCard,
  RefreshCw,
  FileText,
} from "lucide-react";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      {
        name: "Dashboard",
        path: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      {
        name: "Orders",
        path: "/orders",
        icon: ClipboardList,
      },
      {
        name: "POS",
        path: "/pos",
        icon: ShoppingCart,
      },
      {
        name: "Kitchen",
        path: "/kitchen",
        icon: ChefHat,
      },
      {
        name: "Inventory",
        path: "/inventory",
        icon: Package,
      },
    ],
  },
  {
    title: "MENU",
    items: [
      {
        name: "Categories",
        path: "/menu/categories",
        icon: FolderOpen,
      },
      {
        name: "Menu Items",
        path: "/menu/items",
        icon: UtensilsCrossed,
      },
    ],
  },
  {
    title: "FINANCIAL",
    items: [
      {
        name: "Billing",
        path: "/billing",
        icon: CreditCard,
      },
      {
        name: "Refunds",
        path: "/refunds",
        icon: RefreshCw,
      },
      {
        name: "Invoices",
        path: "/invoices",
        icon: FileText,
      },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      {
        name: "Staff",
        path: "/dashboard/staff",
        icon: Users,
      },
      {
        name: "Customers",
        path: "/customers",
        icon: Users,
      },
      {
        name: "Reports",
        path: "/reports",
        icon: BarChart3,
      },
      {
        name: "Settings",
        path: "/settings",
        icon: Settings,
      },
    ],
  },
];

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const role = user?.role || "";

  const canViewKitchen = ["admin", "manager", "kitchen"].includes(role);

  // Filter navigation items based on role
  const filteredNavigation = navigation.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.path === "/kitchen") return canViewKitchen;
      return true;
    }),
  })).filter((group) => group.items.length > 0);

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col
        bg-[#171717] text-white transition-transform duration-300
        lg:translate-x-0
        ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Brand */}
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-500 p-2">
              <Pizza size={22} />
            </div>

            <div>
              <h1 className="text-xl font-bold">PizzaOS</h1>
              <p className="text-xs text-gray-400">
                Restaurant Management
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 transition hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-7">
          {filteredNavigation.map((group) => (
            <div key={group.title}>
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[2px] text-gray-500">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/dashboard"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                          isActive
                            ? "bg-orange-500 text-white shadow-lg shadow-orange-500/10"
                            : "text-gray-400 hover:bg-white/10 hover:text-white"
                        }`
                      }
                    >
                      <Icon size={19} />
                      <span>{item.name}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-white/10 p-5">
          <p className="text-xs text-gray-500">
            PizzaOS v1.0.0
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
