import mongoose from "mongoose";

const customizationOptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Option name is required"],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    additionalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { _id: true }
);

const customizationGroupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Group name is required"],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    selectionType: {
      type: String,
      enum: ["single", "multiple"],
      default: "single",
    },
    isRequired: {
      type: Boolean,
      default: false,
    },
    minSelections: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxSelections: {
      type: Number,
      default: 1,
      min: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    options: [customizationOptionSchema],
  },
  { _id: true }
);

const menuItemSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: [true, "Restaurant reference is required"],
      index: true,
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MenuCategory",
      required: [true, "Category reference is required"],
      index: true,
    },

    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    sku: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },

    imageUrl: {
      type: String,
      trim: true,
      default: null,
    },

    price: {
      type: Number,
      required: [true, "Price is required"],
      min: 0,
    },

    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      trim: true,
    },

    foodType: {
      type: String,
      enum: ["VEG", "NON_VEG", "EGG"],
      default: "VEG",
      required: true,
    },

    preparationTime: {
      type: Number,
      min: 1,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },

    customizationGroups: [customizationGroupSchema],
  },
  {
    timestamps: true,
  }
);

// Restaurant-scoped category queries.
menuItemSchema.index({ restaurantId: 1, categoryId: 1 });

// Restaurant-scoped availability queries.
menuItemSchema.index({ restaurantId: 1, isAvailable: 1 });

// Restaurant-scoped active status queries.
menuItemSchema.index({ restaurantId: 1, isActive: 1 });

// Restaurant-scoped food type queries.
menuItemSchema.index({ restaurantId: 1, foodType: 1 });

// Restaurant-scoped name search.
menuItemSchema.index({ restaurantId: 1, name: 1 });

// Unique SKU within a restaurant (only when SKU is provided).
menuItemSchema.index(
  { restaurantId: 1, sku: 1 },
  {
    unique: true,
    partialFilterExpression: {
      sku: { $type: "string", $gt: "" },
    },
  }
);

const MenuItem = mongoose.model("MenuItem", menuItemSchema);

export default MenuItem;
