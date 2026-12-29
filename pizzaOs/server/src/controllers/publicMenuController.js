import {
  getPublicMenu,
  getPublicMenuItem,
} from "../services/publicMenuService.js";

export const listPublicMenu = async (req, res) => {
  try {
    const data = await getPublicMenu(req.query);

    return res.status(200).json({
      success: true,
      message: "Public menu retrieved",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode || error.statusCode === 404
          ? error.message
          : "Internal server error",
    });
  }
};

export const getPublicMenuItemById = async (req, res) => {
  try {
    const data = await getPublicMenuItem(
      req.query.restaurantSlug,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: "Public menu item retrieved",
      ...data,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode || error.statusCode === 404
          ? error.message
          : "Internal server error",
    });
  }
};