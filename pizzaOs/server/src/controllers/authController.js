
import {
  loginUser,
  refreshUserToken,
  logoutUser,
} from "../services/authService.js";

import {
  getRefreshCookieOptions,
} from "../utils/cookieOptions.js";

// LOGIN
export const login = async (req, res) => {
  try {
    const {
      restaurantSlug,
      email,
      password,
    } = req.body;

    const result = await loginUser(
      restaurantSlug,
      email,
      password
    );

    res.cookie(
      "refreshToken",
      result.refreshToken,
      getRefreshCookieOptions()
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",

      user: result.user,

      accessToken: result.accessToken,
    });

  } catch (error) {
    console.error("Login error:", error.message);

    const statusCode =
      error.message === "Your account is inactive" ||
      error.message === "Restaurant account is inactive"
        ? 403
        : 401;

    return res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
};

// REFRESH TOKEN
export const refresh = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    const result = await refreshUserToken(refreshToken);

    res.cookie(
      "refreshToken",
      result.refreshToken,
      getRefreshCookieOptions()
    );

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      accessToken: result.accessToken,
    });

  } catch (error) {
    console.error("Refresh error:", error.message);

    res.clearCookie(
      "refreshToken",
      getRefreshCookieOptions()
    );

    return res.status(401).json({
      success: false,
      message: error.message,
    });
  }
};

// LOGOUT
export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    await logoutUser(refreshToken);

    res.clearCookie(
      "refreshToken",
      getRefreshCookieOptions()
    );

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });

  } catch (error) {
    console.error("Logout error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to logout",
    });
  }
};

// GET CURRENT USER
export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};
