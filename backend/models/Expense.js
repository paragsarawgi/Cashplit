import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema({
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    expenseDate: { type: Date, default: Date.now },
    group: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    paidBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    splitBetween: [{
        participant: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },
        sharedAmount: {
            type: Number,
            required: true,
            min: 0
        }
    }],
}, { timestamps: true });

const Expense = mongoose.model("Expense", expenseSchema);
export default Expense;