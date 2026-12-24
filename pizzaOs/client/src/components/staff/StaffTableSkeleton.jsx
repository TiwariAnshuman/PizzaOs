
const StaffTableSkeleton = ({ rows = 5 }) => {
  return (
    <tbody className="divide-y divide-gray-100">
      {Array.from({ length: rows }).map((_, index) => (
        <tr key={index} className="animate-pulse">
          {/* Employee */}
          <td className="px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gray-200" />

              <div className="space-y-2">
                <div className="h-3 w-32 rounded bg-gray-200" />
                <div className="h-3 w-44 rounded bg-gray-100" />
              </div>
            </div>
          </td>

          {/* Role */}
          <td className="px-5 py-4">
            <div className="h-6 w-20 rounded-full bg-gray-200" />
          </td>

          {/* Phone */}
          <td className="px-5 py-4">
            <div className="h-3 w-24 rounded bg-gray-200" />
          </td>

          {/* Status */}
          <td className="px-5 py-4">
            <div className="h-6 w-16 rounded-full bg-gray-200" />
          </td>

          {/* Joined */}
          <td className="px-5 py-4">
            <div className="h-3 w-20 rounded bg-gray-200" />
          </td>

          {/* Actions */}
          <td className="px-5 py-4">
            <div className="flex justify-end gap-2">
              <div className="h-8 w-16 rounded-lg bg-gray-200" />
              <div className="h-8 w-24 rounded-lg bg-gray-200" />
            </div>
          </td>
        </tr>
      ))}
    </tbody>
  );
};

export default StaffTableSkeleton;
