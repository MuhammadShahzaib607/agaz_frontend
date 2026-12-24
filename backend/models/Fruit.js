import mongoose from "mongoose"

const fruitSchema = new mongoose.Schema(
  {
    fruitName: {
      type: String,
      required: true,
      trim: true,
    },
    calories: {
      type: Number,
      required: true,
    },
    color: {
      type: String,
      trim: true,
    },
    season: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
)

const Fruit = mongoose.models.Fruit || mongoose.model("Fruit", fruitSchema, "fruits")

export default Fruit