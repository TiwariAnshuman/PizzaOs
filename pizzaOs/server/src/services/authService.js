
import jwt from "jsonwebtoken";
import crypto from "crypto";
import bcrypt from "bcryptjs";

import { User, Restaurant } from "../models/index.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateTokens.js";

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const compareTokenHashes = (token, storedHash) => {
  const incomingHash = hashToken(token);

  const incomingBuffer = Buffer.from(incomingHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  return (
    incomingBuffer.length === storedBuffer.length &&
    crypto.timingSafeEqual(incomingBuffer, storedBuffer)
  );
};

// LOGIN
export const loginUser = async ({
  restaurantSlug,
  email,
  password,
}) => {
  const restaurant = await Restaurant.findOne({
    slug: restaurantSlug,
  });

  if (!restaurant || !restaurant.isActive) {
    throw new Error("Invalid restaurant or inactive account");
  }

  const user = await User.findOne({
    restaurantId: restaurant._id,
    email: email.toLowerCase().trim(),
  }).select("+password +refreshTokenHash");

  if (!user || !user.isActive) {
    throw new Error("Invalid email or password");
  }

  const passwordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!passwordValid) {
    throw new Error("Invalid email or password");
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  user.lastLogin = new Date();

  await user.save();

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurantId,
    },
  };
};

// REFRESH TOKEN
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

  const oldHash = user.refreshTokenHash;

  if (!compareTokenHashes(token, oldHash)) {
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
  const newHash = hashToken(newRefreshToken);

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      refreshTokenHash: oldHash,
      isActive: true,
    },
    {
      $set: {
        refreshTokenHash: newHash,
      },
    },
    { new: true }
  );

  if (!updatedUser) {
    throw new Error(
      "Session was refreshed elsewhere. Please retry."
    );
  }

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

// LOGOUT
export const logoutUser = async (token) => {
  if (!token) return;

  let decoded;

  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET
    );
  } catch {
    return;
  }

  if (!decoded?.id) return;

  const user = await User.findById(decoded.id)
    .select("+refreshTokenHash");

  if (!user || !user.refreshTokenHash) return;

  if (compareTokenHashes(token, user.refreshTokenHash)) {
    user.refreshTokenHash = undefined;
    await user.save();
  }
};
