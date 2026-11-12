
import mongoose from "mongoose";

const settlementSchema = new mongoose.Schema({
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Group",
        required: true
    },
    from: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    to: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    amountPaise: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isSafeInteger,
            message: "Settlement amount must be a valid integer in paise"
        }
    },
    status: {
        type: String,
        enum: ["pending", "completed"],
        default: "pending",
        required: true
    },
    recordedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    settledAt: {
        type: Date,
        default: null
    }
}, { timestamps: true });

settlementSchema.pre("validate", function () {
    if (this.from && this.to && this.from.equals(this.to)) {
        this.invalidate(
            "to",
            "A participant cannot settle with themselves"
        );
    }
});

const Settlement = mongoose.model("Settlement", settlementSchema);

export default Settlement;
