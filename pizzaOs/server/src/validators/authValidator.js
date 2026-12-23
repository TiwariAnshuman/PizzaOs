
export const validateLogin = (req, res, next) => {
  const {
    restaurantSlug,
    email,
    password,
  } = req.body;

  if (
    typeof restaurantSlug !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !restaurantSlug.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Restaurant, email and password are required",
    });
  }

  if (
    restaurantSlug.length > 100 ||
    email.length > 254 ||
    password.length > 128
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid input",
    });
  }

  next();
};
