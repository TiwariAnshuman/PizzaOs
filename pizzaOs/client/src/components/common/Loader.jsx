
import { Pizza } from "lucide-react";

const Loader = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50">
      <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-2xl bg-orange-500 text-white shadow-lg shadow-orange-200">
        <Pizza size={32} />
      </div>

      <h2 className="mt-5 text-lg font-bold text-gray-900">
        PizzaOS
      </h2>

      <p className="mt-2 text-sm text-gray-500">
        Preparing your workspace...
      </p>

      <div className="mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-orange-500" />
      </div>
    </div>
  );
};

export default Loader;
