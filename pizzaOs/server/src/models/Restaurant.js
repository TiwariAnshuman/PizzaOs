import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Restaurant name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

 slug: {
  type: String,
  required: true,
  lowercase: true,
  trim: true,
  unique: true,
  match: [
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Please provide a valid restaurant slug",
  ],
},
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
    },

    address: {
      street: {
        type: String,
        required: true,
        trim: true,
      },

      city: {
        type: String,
        required: true,
        trim: true,
      },

      state: {
        type: String,
        required: true,
        trim: true,
      },

      postalCode: {
        type: String,
        required: true,
        trim: true,
      },

      country: {
        type: String,
        default: "India",
        trim: true,
      },
    },

    settings: {
      currency: {
        type: String,
        default: "INR",
        uppercase: true,
      },

      taxRate: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },

      timezone: {
        type: String,
        default: "Asia/Kolkata",
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

restaurantSchema.index({ slug: 1 }, { unique: true });

const Restaurant = mongoose.model(
  "Restaurant",
  restaurantSchema
);

export default Restaurant;