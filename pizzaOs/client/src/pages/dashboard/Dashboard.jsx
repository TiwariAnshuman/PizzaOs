
import {
  IndianRupee,
  ShoppingBag,
  Users,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CalendarDays,
  MoreHorizontal,
  Pizza,
  ChefHat,
  Package,
  Eye,
  Plus,
  ChevronRight,
  Activity,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

const stats = [
  {
    title: "Today's Revenue",
    value: "₹24,580",
    change: "12.5%",
    positive: true,
    description: "Compared to yesterday",
    icon: IndianRupee,
    iconStyle: "bg-orange-50 text-orange-600",
  },
  {
    title: "Total Orders",
    value: "156",
    change: "8.2%",
    positive: true,
    description: "Compared to yesterday",
    icon: ShoppingBag,
    iconStyle: "bg-blue-50 text-blue-600",
  },
  {
    title: "Customers",
    value: "89",
    change: "5.4%",
    positive: true,
    description: "Compared to yesterday",
    icon: Users,
    iconStyle: "bg-purple-50 text-purple-600",
  },
  {
    title: "Avg. Order Value",
    value: "₹157.56",
    change: "2.1%",
    positive: false,
    description: "Compared to yesterday",
    icon: TrendingUp,
    iconStyle: "bg-emerald-50 text-emerald-600",
  },
];

const recentOrders = [
  {
    id: "#PZ-1024",
    customer: "Rahul Sharma",
    item: "Margherita Pizza",
    time: "12:30 PM",
    amount: "₹399",
    status: "Completed",
  },
  {
    id: "#PZ-1025",
    customer: "Priya Singh",
    item: "Farmhouse Pizza",
    time: "12:42 PM",
    amount: "₹549",
    status: "Preparing",
  },
  {
    id: "#PZ-1026",
    customer: "Amit Verma",
    item: "Pepperoni Pizza",
    time: "12:48 PM",
    amount: "₹499",
    status: "Pending",
  },
  {
    id: "#PZ-1027",
    customer: "Sneha Gupta",
    item: "Cheese Burst Pizza",
    time: "01:05 PM",
    amount: "₹599",
    status: "Completed",
  },
  {
    id: "#PZ-1028",
    customer: "Arjun Patel",
    item: "Veg Supreme",
    time: "01:12 PM",
    amount: "₹449",
    status: "Preparing",
  },
];

const popularItems = [
  {
    name: "Margherita Pizza",
    category: "Classic Pizza",
    sold: 48,
    revenue: "₹19,152",
    emoji: "🍕",
    color: "bg-orange-50",
  },
  {
    name: "Farmhouse Pizza",
    category: "Veg Pizza",
    sold: 36,
    revenue: "₹19,764",
    emoji: "🍕",
    color: "bg-green-50",
  },
  {
    name: "Cheese Burst",
    category: "Special Pizza",
    sold: 29,
    revenue: "₹17,371",
    emoji: "🧀",
    color: "bg-yellow-50",
  },
];

const revenueData = [
  { day: "Mon", value: 45 },
  { day: "Tue", value: 65 },
  { day: "Wed", value: 52 },
  { day: "Thu", value: 80 },
  { day: "Fri", value: 60 },
  { day: "Sat", value: 95 },
  { day: "Sun", value: 75 },
];

const statusStyles = {
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Preparing: "bg-blue-50 text-blue-700 ring-blue-600/20",
  Pending: "bg-orange-50 text-orange-700 ring-orange-600/20",
};

const Dashboard = () => {
  const navigate = useNavigate();

  const today = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-[1600px] space-y-7">

      {/* PAGE HEADER */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
            <span>PizzaOS</span>
            <ChevronRight size={14} />
            <span className="font-medium text-orange-600">
              Overview
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Here's what's happening at your restaurant today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-600 shadow-sm">
            <CalendarDays size={17} className="text-orange-500" />
            {today}
          </div>

          <button
            type="button"
            onClick={() => navigate("/orders/new")}
            className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
          >
            <Plus size={18} />
            New Order
          </button>
        </div>
      </section>

      {/* STATISTICS CARDS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const ChangeIcon = stat.positive
            ? ArrowUpRight
            : ArrowDownRight;

          return (
            <div
              key={stat.title}
              className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-3 ${stat.iconStyle}`}>
                  <Icon size={22} />
                </div>

                <button className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700">
                  <MoreHorizontal size={20} />
                </button>
              </div>

              <p className="mt-5 text-sm font-medium text-gray-500">
                {stat.title}
              </p>

              <h2 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">
                {stat.value}
              </h2>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`flex items-center gap-0.5 text-xs font-semibold ${
                    stat.positive
                      ? "text-emerald-600"
                      : "text-red-500"
                  }`}
                >
                  <ChangeIcon size={15} />
                  {stat.change}
                </span>

                <span className="text-xs text-gray-400">
                  {stat.description}
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* MAIN ANALYTICS */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

        {/* REVENUE CHART */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-2">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Revenue Overview
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Your restaurant's weekly performance
              </p>
            </div>

            <select className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 outline-none focus:border-orange-400">
              <option>This Week</option>
              <option>This Month</option>
            </select>
          </div>

          <div className="mt-7">
            <div className="flex items-end gap-3">
              <h3 className="text-3xl font-bold text-gray-900">
                ₹1,84,500
              </h3>
              <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <TrendingUp size={14} />
                18.6%
              </span>
            </div>

            <p className="mt-1 text-xs text-gray-400">
              Total revenue this week
            </p>
          </div>

          {/* CSS BAR CHART */}
          <div className="mt-8 flex h-52 items-end justify-between gap-3 border-b border-gray-100 pb-2 sm:gap-5">
            {revenueData.map((item) => (
              <div
                key={item.day}
                className="group flex h-full flex-1 flex-col items-center justify-end gap-3"
              >
                <div className="relative flex h-full w-full items-end justify-center">
                  <div
                    className="w-full max-w-12 rounded-t-lg bg-orange-100 transition-all duration-300 group-hover:bg-orange-500"
                    style={{ height: `${item.value}%` }}
                  >
                    <div className="h-full rounded-t-lg bg-orange-500 opacity-0 transition group-hover:opacity-100" />
                  </div>
                </div>

                <span className="text-xs font-medium text-gray-400">
                  {item.day}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
            <span>Weekly revenue distribution</span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Revenue
            </span>
          </div>
        </div>

        {/* ORDER SUMMARY */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Order Summary
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Today's order status
              </p>
            </div>

            <Activity size={20} className="text-orange-500" />
          </div>

          <div className="my-8 flex items-center justify-center">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full border-[18px] border-emerald-400">
              <div className="absolute inset-[-18px] rounded-full border-[18px] border-transparent border-t-blue-400 border-r-blue-400 rotate-45" />

              <div className="text-center">
                <h3 className="text-3xl font-bold text-gray-900">
                  156
                </h3>
                <p className="text-xs text-gray-400">
                  Total Orders
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Completed
              </div>
              <span className="font-semibold text-gray-800">98</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
                Preparing
              </div>
              <span className="font-semibold text-gray-800">38</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
                Pending
              </div>
              <span className="font-semibold text-gray-800">20</span>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM CONTENT */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

        {/* RECENT ORDERS */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm xl:col-span-2">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Recent Orders
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Monitor your latest restaurant orders.
              </p>
            </div>

            <button className="flex items-center gap-1 text-sm font-semibold text-orange-600 transition hover:text-orange-700">
              View all
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  <th className="px-5 py-4">Order ID</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                      {order.id}
                      <p className="mt-1 text-xs font-normal text-gray-400">
                        {order.time}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {order.customer}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {order.item}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                      {order.amount}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                          statusStyles[order.status]
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-gray-100 p-4 text-center">
            <button className="text-sm font-semibold text-gray-500 transition hover:text-orange-600">
              Explore all orders
            </button>
          </div>
        </div>

        {/* POPULAR ITEMS */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Popular Items
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Best selling pizzas
              </p>
            </div>

            <Pizza size={21} className="text-orange-500" />
          </div>

          <div className="mt-6 space-y-5">
            {popularItems.map((item, index) => (
              <div
                key={item.name}
                className="flex items-center gap-3"
              >
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${item.color}`}>
                  {item.emoji}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-gray-800">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs text-gray-400">
                    {item.sold} orders sold
                  </p>

                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-orange-500"
                      style={{
                        width: `${(item.sold / 48) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                <span className="text-xs font-bold text-gray-700">
                  {item.revenue}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-7 rounded-xl bg-orange-50 p-4">
            <div className="flex items-center gap-2 text-orange-700">
              <ChefHat size={18} />
              <span className="text-sm font-semibold">
                Kitchen Performance
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-orange-600">
              Keep an eye on active orders to maintain smooth kitchen operations.
            </p>
          </div>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">
          Quick Actions
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Frequently used restaurant operations.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              name: "Create Order",
              icon: ShoppingBag,
            },
            {
              name: "Kitchen View",
              icon: ChefHat,
            },
            {
              name: "Inventory",
              icon: Package,
            },
            {
              name: "View Reports",
              icon: Eye,
            },
          ].map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.name}
                className="flex flex-col items-center justify-center gap-3 rounded-xl border border-gray-200 p-5 text-center transition hover:border-orange-300 hover:bg-orange-50"
              >
                <Icon
                  size={23}
                  className="text-orange-500"
                />

                <span className="text-xs font-semibold text-gray-700 sm:text-sm">
                  {action.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 py-4 text-xs text-gray-400">
        <span>© 2026 PizzaOS. All rights reserved.</span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          System operational
        </span>
      </footer>

    </div>
  );
};

export default Dashboard;
