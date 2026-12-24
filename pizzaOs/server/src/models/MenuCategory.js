import mongoose from "mongoose";

const menuCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    displayOrder: {
      type: Number,
      default: 0,
      min: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Category name must be unique within a restaurant.
menuCategorySchema.index(
  { restaurantId: 1, name: 1 },
  { unique: true }
);

menuCategorySchema.index({ restaurantId: 1, isActive: 1 });
menuCategorySchema.index({ restaurantId: 1, displayOrder: 1 });

const MenuCategory = mongoose.model(
  "MenuCategory",
  menuCategorySchema
);

export default MenuCategory;
