import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, ShoppingBag, X } from "lucide-react";

import { useCart } from "../hooks/useCart";

const navItems = [
  { label: "Home", to: "/order", end: true },
  { label: "Menu", to: "/order/menu" },
];

const CustomerNavbar = () => {
  const [open, setOpen] = useState(false);
  const { itemCount } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-[#EAD9C6] bg-[#FFF8EF]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          to="/order"
          className="flex items-center gap-2.5"
          onClick={() => setOpen(false)}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#B91C1C] text-white shadow-sm">
            <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
              <path
                d="M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18M3 12h18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="text-lg font-extrabold tracking-tight text-[#1F1B16]">
            PizzaOS
          </span>
        </Link>

        <nav className="hidden items-center gap-6 sm:flex" aria-label="Customer navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-sm font-semibold transition ${
                  isActive
                    ? "text-[#B91C1C]"
                    : "text-[#4B4038] hover:text-[#B91C1C]"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
          to="/order/cart"
          aria-label={`Cart with ${itemCount} items`}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAD9C6] bg-white text-[#4B4038] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
        >
          <ShoppingBag size={19} />
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#B91C1C] text-[10px] font-bold text-white">
            {itemCount}
          </span>
        </Link>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAD9C6] bg-white text-[#1F1B16] sm:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="border-t border-[#EAD9C6] bg-[#FFF8EF] px-4 py-3 sm:hidden"
          aria-label="Mobile customer navigation"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-semibold ${
                  isActive
                    ? "bg-[#FDE8E4] text-[#B91C1C]"
                    : "text-[#4B4038]"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
};

export default CustomerNavbar;