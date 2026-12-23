import jwt from "jsonwebtoken";
import { User, Restaurant } from "../models/index.js";

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET
    );

    if (decoded.tokenType) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
    }

    const user = await User.findById(decoded.id)
      .select("-password -refreshTokenHash");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account is unavailable",
      });
    }

    if (
      user.restaurantId.toString() !== decoded.restaurantId
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication context",
      });
    }

    const restaurant = await Restaurant.findById(
      user.restaurantId
    );

    if (!restaurant || !restaurant.isActive) {
      return res.status(403).json({
        success: false,
        message: "Restaurant is inactive",
      });
    }

    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurantId,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === "TokenExpiredError"
          ? "Access token expired"
          : "Invalid or expired access token",
    });
  }
};

export default protect;