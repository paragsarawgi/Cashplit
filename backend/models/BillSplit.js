import mongoose from "mongoose";

const savedExpenseSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be a valid integer in paise",
      },
    },
  },
  { _id: false },
);

const savedParticipantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sharePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Share must be a valid integer in paise",
      },
    },
  },
  { _id: false },
);

const billSplitSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    splitMode: {
      type: String,
      enum: ["equal", "custom"],
      required: true,
    },
    totalPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Total must be a valid integer in paise",
      },
    },
    expenses: {
      type: [savedExpenseSchema],
      required: true,
      validate: {
        validator: (value) => value.length > 0,
        message: "At least one expense is required",
      },
    },
    participants: {
      type: [savedParticipantSchema],
      required: true,
      validate: {
        validator: (value) => value.length > 0,
        message: "At least one participant is required",
      },
    },
  },
  { timestamps: true },
);

const BillSplit = mongoose.model("BillSplit", billSplitSchema);

export default BillSplit;
