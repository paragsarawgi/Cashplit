import mongoose from "mongoose";
const splitSchema = new mongoose.Schema({
    participant: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    sharePaise: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isSafeInteger,
            message: "Share must be a valid integer in paise"
        }
    }
});

const expenseSchema = new mongoose.Schema({
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    expenseDate: {
        type: Date,
        default: Date.now
    },
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Group",
        required: true
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    amountPaise: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isSafeInteger,
            message: "Amount must be a valid integer in paise"
        }
    },
    paidBy: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    splitBetween: {
        type: [splitSchema],
        required: true,
        validate: {
            validator: value => value.length > 0,
            message: "At least one participant is required"
        }
    },
    category: {
        type: String,
        trim: true
    }
}, { timestamps: true });

const Expense = mongoose.model("Expense", expenseSchema);

export default Expense;
