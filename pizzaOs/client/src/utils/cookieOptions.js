
export const getRefreshCookieOptions = () => {
  const sameSite = (
    process.env.COOKIE_SAME_SITE || "lax"
  ).toLowerCase();

  const secure =
    process.env.NODE_ENV === "production" ||
    sameSite === "none";

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/api/auth",
    maxAge: Number(
      process.env.COOKIE_MAX_AGE_MS ||
      7 * 24 * 60 * 60 * 1000
    ),
  };
};
