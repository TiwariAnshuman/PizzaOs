import { Outlet } from "react-router-dom";

import CustomerNavbar from "../components/CustomerNavbar";
import CustomerFooter from "../components/CustomerFooter";
import "../styles/customer.css";

const CustomerLayout = () => {
  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8EF] text-[#1F1B16]">
      <CustomerNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <CustomerFooter />
    </div>
  );
};

export default CustomerLayout;