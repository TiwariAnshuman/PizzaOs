
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { User, Restaurant } from "../models/index.js";

import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateTokens.js";

// Hash refresh token before storing it
const hashToken = (token) => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

// Safely compare token hashes
const compareTokenHashes = (token, storedHash) => {
  if (!storedHash) return false;

  const suppliedHash = hashToken(token);

  const suppliedBuffer = Buffer.from(suppliedHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  if (suppliedBuffer.length !== storedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    suppliedBuffer,
    storedBuffer
  );
};

// LOGIN USER
export const loginUser = async (
  restaurantSlug,
  email,
  password
) => {
  const restaurant = await Restaurant.findOne({
    slug: restaurantSlug.toLowerCase().trim(),
    isActive: true,
  });

  if (!restaurant) {
    throw new Error("Invalid restaurant or credentials");
  }

  const user = await User.findOne({
    restaurantId: restaurant._id,
    email: email.toLowerCase().trim(),
  }).select("+password +refreshTokenHash");

  if (!user) {
    throw new Error("Invalid restaurant or credentials");
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new Error("Invalid restaurant or credentials");
  }

  if (!user.isActive) {
    throw new Error("Your account is inactive");
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  user.lastLogin = new Date();

  await user.save();

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurantId,
      restaurantName: restaurant.name,
    },
    accessToken,
    refreshToken,
  };
};

// REFRESH ACCESS TOKEN
export const refreshUserToken = async (token) => {
  if (!token) {
    throw new Error("Refresh token is required");
  }

  let decoded;

  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET
    );
  } catch {
    throw new Error("Invalid or expired refresh token");
  }

  if (
    !decoded ||
    decoded.tokenType !== "refresh" ||
    !decoded.id
  ) {
    throw new Error("Invalid refresh token");
  }

  const user = await User.findById(decoded.id)
    .select("+refreshTokenHash");

  if (!user || !user.isActive || !user.refreshTokenHash) {
    throw new Error("Session is no longer valid");
  }

  const matches = compareTokenHashes(
    token,
    user.refreshTokenHash
  );

  if (!matches) {
    throw new Error("Session is no longer valid");
  }

  const restaurant = await Restaurant.findById(
    user.restaurantId
  );

  if (!restaurant || !restaurant.isActive) {
    throw new Error("Restaurant account is inactive");
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  user.refreshTokenHash = hashToken(newRefreshToken);

  await user.save();

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

// LOGOUT USER
export const logoutUser = async (token) => {
  if (!token) return;

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET
    );

    if (
      decoded.tokenType !== "refresh" ||
      !decoded.id
    ) {
      return;
    }

    await User.findOneAndUpdate(
      {
        _id: decoded.id,
        refreshTokenHash: hashToken(token),
      },
      {
        $set: {
          refreshTokenHash: null,
        },
      }
    );
  } catch {
    // Invalid or expired refresh tokens cannot be reused.
  }
};
