import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDB from "../src/config/db.js";
import { User, Restaurant } from "../src/models/index.js";
import { ROLES } from "../src/constants/roles.js";  

dotenv.config();

const createAdmin = async () => {
  try {
    const {
      SETUP_ADMIN_NAME,
      SETUP_ADMIN_EMAIL,
      SETUP_ADMIN_PASSWORD,
      SETUP_RESTAURANT_NAME,
      SETUP_RESTAURANT_SLUG,
      SETUP_RESTAURANT_PHONE,
    } = process.env;

    if (
      !SETUP_ADMIN_NAME ||
      !SETUP_ADMIN_EMAIL ||
      !SETUP_ADMIN_PASSWORD ||
      !SETUP_RESTAURANT_NAME ||
      !SETUP_RESTAURANT_SLUG ||
      !SETUP_RESTAURANT_PHONE
    ) {
      throw new Error("Missing admin setup environment variables");
    }

    if (SETUP_ADMIN_PASSWORD.length < 12) {
      throw new Error("Setup password must be at least 12 characters");
    }

    await connectDB();

    const existingRestaurant = await Restaurant.findOne({
      slug: SETUP_RESTAURANT_SLUG,
    });

    if (existingRestaurant) {
      throw new Error("Restaurant already exists");
    }

    const restaurant = await Restaurant.create({
      name: SETUP_RESTAURANT_NAME,
      slug: SETUP_RESTAURANT_SLUG,
      phone: SETUP_RESTAURANT_PHONE,
      address: {
        street: "Main Road",
        city: "Varanasi",
        state: "Uttar Pradesh",
        postalCode: "221001",
        country: "India",
      },
    });

    const hashedPassword = await bcrypt.hash(
      SETUP_ADMIN_PASSWORD,
      12
    );

    await User.create({
      name: SETUP_ADMIN_NAME,
      email: SETUP_ADMIN_EMAIL.toLowerCase().trim(),
      password: hashedPassword,
      role: ROLES.ADMIN,
      restaurantId: restaurant._id,
    });

    console.log("Restaurant and administrator created successfully.");
    console.log(`Restaurant: ${restaurant.name}`);
    console.log(`Admin email: ${SETUP_ADMIN_EMAIL}`);
  } catch (error) {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();