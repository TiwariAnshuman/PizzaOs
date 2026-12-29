import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const NotFoundPage = () => {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-[#B91C1C]">
        404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#1F1B16] sm:text-4xl">
        This page is not on the menu
      </h1>
      <p className="mt-3 text-sm leading-6 text-[#4B4038]">
        The link may be outdated or the page may have moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/order"
          className="inline-flex items-center gap-2 rounded-xl bg-[#B91C1C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#991B1B]"
        >
          <ArrowLeft size={17} />
          Back home
        </Link>
        <Link
          to="/order/menu"
          className="inline-flex items-center rounded-xl border border-[#EAD9C6] bg-white px-5 py-3 text-sm font-semibold text-[#1F1B16] transition hover:border-[#B91C1C] hover:text-[#B91C1C]"
        >
          View menu
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;