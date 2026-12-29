import express from "express";

import {
  listPublicMenu,
  getPublicMenuItemById,
} from "../controllers/publicMenuController.js";

const router = express.Router();

router.get("/", listPublicMenu);
router.get("/:id", getPublicMenuItemById);

export default router;