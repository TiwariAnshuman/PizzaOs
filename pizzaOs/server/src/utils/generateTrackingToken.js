import jwt from "jsonwebtoken";

export const generateTrackingToken = (orderId, restaurantId) => {
  return jwt.sign(
    {
      orderId: orderId.toString(),
      restaurantId: restaurantId.toString(),
      tokenType: "order-tracking",
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.TRACKING_TOKEN_EXPIRES_IN || "24h",
    }
  );
};

export const verifyTrackingToken = (token) => {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
};
