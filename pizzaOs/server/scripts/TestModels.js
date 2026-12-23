import mongoose from "mongoose";

import User from "../src/models/User.js";
import Restaurant from "../src/models/Restaurant.js";

const testModels = async () => {
  try {
    const restaurant = new Restaurant({
      name: "PizzaOS Varanasi",
      slug: "pizzaos-varanasi",
      phone: "9876543210",

      address: {
        street: "Main Road",
        city: "Varanasi",
        state: "Uttar Pradesh",
        postalCode: "221001",
      },
    });

    const restaurantError = restaurant.validateSync();

    if (restaurantError) {
      throw restaurantError;
    }

    console.log("Restaurant model: VALID");

    const user = new User({
      name: "Test Admin",
      email: "admin@pizzaos.com",
      password: "TestPassword123",
      role: "admin",
      restaurantId: new mongoose.Types.ObjectId(),
    });

    const userError = user.validateSync();

    if (userError) {
      throw userError;
    }

    console.log("User model: VALID");

    console.log("\nAll model validation tests passed!");
  } catch (error) {
    console.error("Model validation failed:", error.message);
    process.exitCode = 1;
  }
};

testModels();