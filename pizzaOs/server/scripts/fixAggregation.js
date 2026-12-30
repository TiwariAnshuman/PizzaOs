const fs = require("fs");
const path = "src/services/billingAnalyticsService.js";
let content = fs.readFileSync(path, "utf8");
const old = "  const result = await Order.aggregate([\n\n  const statusMap = {};";
const replacement = `  const result = await Order.aggregate([
    {
      $match: {
        restaurantId,
        orderStatus: { $nin: ["CANCELLED"] },
      },
    },
    {
      $project: {
        paymentStatus: 1,
        outstanding: {
          $max: [
            { $subtract: ["$totalAmount", "$totalPaid"] },
            0,
          ],
        },
      },
    },
    {
      $group: {
        _id: "$paymentStatus",
        count: { $sum: 1 },
        outstandingAmount: { $sum: "$outstanding" },
      },
    },
  ]);

  const statusMap = {};`;
content = content.replace(old, replacement);
fs.writeFileSync(path, content, "utf8");
console.log("Done");
