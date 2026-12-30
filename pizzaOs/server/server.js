
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import { createServer } from "http";

import connectDB from "./src/config/db.js";
import { initSocket } from "./src/socket/index.js";

import healthRoutes from "./src/routes/healthRoutes.js";
import authRoutes from "./src/routes/authRoutes.js";

import notFound from "./src/middleware/notFoundMiddleware.js";
import errorHandler from "./src/middleware/errorMiddleware.js";
import staffRoutes from "./src/routes/staffRoutes.js";
import categoryRoutes from "./src/routes/categoryRoutes.js";
import menuItemRoutes from "./src/routes/menuItemRoutes.js";
import orderRoutes from "./src/routes/orderRoutes.js";
import publicMenuRoutes from "./src/routes/publicMenuRoutes.js";
import publicOrderRoutes from "./src/routes/publicOrderRoutes.js";
import kitchenRoutes from "./src/routes/kitchenRoutes.js";
import billingRoutes from "./src/routes/billingRoutes.js";

dotenv.config();

const app = express();

const allowedOrigins = (
  process.env.CLIENT_URL || ""
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/menu/categories", categoryRoutes);
app.use("/api/menu/items", menuItemRoutes);
app.use("/api/public/menu", publicMenuRoutes);
app.use("/api/public/orders", publicOrderRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/kitchen", kitchenRoutes);
app.use("/api/billing", billingRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    const httpServer = createServer(app);

    initSocket(httpServer);

    httpServer.listen(PORT, () => {
      console.log(`PizzaOS running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
