import { Link } from "react-router-dom";

const CustomerFooter = () => {
  return (
    <footer className="mt-16 border-t border-[#EAD9C6] bg-[#1F1B16] text-[#F5EDE2]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="text-lg font-extrabold tracking-tight text-white">
            PizzaOS
          </p>
          <p className="mt-2 max-w-xs text-sm leading-6 text-[#D8C8B8]">
            Fresh pizza, sides and sweets, made for everyday cravings.
          </p>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-[#E8B4A8]">
            Quick links
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/order" className="transition hover:text-white">
                Home
              </Link>
            </li>
            <li>
              <Link to="/order/menu" className="transition hover:text-white">
                Menu
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-[#E8B4A8]">
            Contact
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[#D8C8B8]">
            <li>+91 98765 43210</li>
            <li>hello@pizzaos.example</li>
            <li>123 Market Road, Varanasi</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-[#E8B4A8]">
            Opening hours
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[#D8C8B8]">
            <li>Mon–Sun: 11:00 AM – 11:00 PM</li>
            <li>Delivery available in selected areas</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-[#B9A896] sm:px-6">
        © {new Date().getFullYear()} PizzaOS. All rights reserved.
      </div>
    </footer>
  );
};

export default CustomerFooter;