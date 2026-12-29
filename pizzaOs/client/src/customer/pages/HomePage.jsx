import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, AlertCircle, RefreshCw } from "lucide-react";

import ProductCard from "../components/ProductCard";
import customerMenuService from "../services/customerMenuService";

const HomePage = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await customerMenuService.getMenu({ limit: 3 });
      setItems(data.items || []);
      setCategories(data.categories || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load the menu. Please try again."
      );
      setItems([]);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu, reloadKey]);

  const whyUs = [
    {
      title: "Fresh ingredients",
      description: "Seasonal produce and real cheese prepared daily.",
    },
    {
      title: "Quality preparation",
      description: "Wood-fired baking and careful portioning.",
    },
    {
      title: "Easy ordering",
      description: "Browse, customise and order from your phone.",
    },
  ];

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 lg:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#EAD9C6] bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
              Order online
            </span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-[#1F1B16] sm:text-5xl lg:text-6xl">
              Fresh pizza,{" "}
              <span className="text-[#B91C1C]">delivered to your door</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[#4B4038] sm:text-lg">
              Browse our menu, customise your favourites and order pizza, sides
              and sweets in a few taps. Real ingredients, proper preparation and
              a warm welcome from our kitchen.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/order/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
              >
                Explore Menu
                <ArrowRight size={17} />
              </Link>
              <Link
                to="/order/menu"
                className="inline-flex items-center gap-2 rounded-xl border border-[#EAD9C6] bg-white px-5 py-3 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
              >
                Start an order
              </Link>
            </div>
          </div>

          <div className="relative mx-auto flex h-72 w-full max-w-md items-center justify-center rounded-[2rem] bg-[#F6E4D3] sm:h-96">
            <div className="absolute inset-4 rounded-[1.5rem] border border-white/60" />
            <svg
              viewBox="0 0 320 320"
              fill="none"
              className="relative h-64 w-64 drop-shadow-sm"
              aria-hidden="true"
            >
              <circle cx="160" cy="160" r="130" fill="#F0C27A" />
              <circle cx="160" cy="160" r="112" fill="#F7D9A8" />
              <g fill="#B91C1C">
                <circle cx="160" cy="105" r="13" />
                <circle cx="205" cy="145" r="13" />
                <circle cx="190" cy="205" r="13" />
                <circle cx="125" cy="205" r="13" />
                <circle cx="110" cy="145" r="13" />
              </g>
              <g fill="#FDE68A">
                <circle cx="145" cy="130" r="9" />
                <circle cx="180" cy="165" r="9" />
                <circle cx="140" cy="180" r="9" />
              </g>
              <path
                d="M160 30v260M30 160h260"
                stroke="#D99A4E"
                strokeWidth="2"
                opacity="0.5"
              />
            </svg>
          </div>
        </div>
      </section>

      <section className="border-y border-[#EAD9C6] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-2xl bg-[#F6E4D3]"
                />
              ))}
            </div>
          ) : categories.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.slice(0, 4).map((category) => (
                <Link
                  key={category._id}
                  to={`/order/menu?category=${category._id}`}
                  className="group rounded-2xl border border-[#EAD9C6] bg-[#FFF8EF] p-4 transition hover:border-[#B91C1C]"
                >
                  <p className="text-lg font-bold text-[#1F1B16]">
                    {category.name}
                  </p>
                  <p className="mt-1 text-sm text-[#6B5B4E]">
                    {category.description || "Explore our menu"}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] opacity-0 transition group-hover:opacity-100">
                    Browse <ArrowRight size={13} />
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#B91C1C]">
              Menu
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1F1B16] sm:text-3xl">
              Popular right now
            </h2>
          </div>
          <Link
            to="/order/menu"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#B91C1C] hover:underline"
          >
            View full menu
            <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-72 animate-pulse rounded-2xl bg-white"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
            <AlertCircle className="text-red-500" size={30} />
            <p className="mt-3 font-semibold text-[#7F1D1D]">
              Menu is unavailable
            </p>
            <p className="mt-1 max-w-md text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((value) => value + 1)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#EAD9C6] bg-white px-6 py-14 text-center">
            <p className="font-semibold text-[#1F1B16]">
              No available menu items yet
            </p>
            <p className="mt-1 text-sm text-[#6B5B4E]">
              Please check back later.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ProductCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section className="bg-[#1F1B16] text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#E8B4A8]">
            Why PizzaOS
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Crafted for the right reasons
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {whyUs.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-white/10 bg-white/5 p-5"
              >
                <h3 className="text-lg font-bold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#D8C8B8]">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl bg-[#F6E4D3] px-6 py-10 text-center sm:px-10">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#1F1B16] sm:text-3xl">
            Ready for something delicious?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#6B5B4E] sm:text-base">
            Explore the menu and choose your next order.
          </p>
          <Link
            to="/order/menu"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
          >
            Go to menu
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;