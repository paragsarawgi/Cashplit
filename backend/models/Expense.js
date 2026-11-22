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

// Supports the per-group "latest expense" aggregation used by the dashboard.
expenseSchema.index({ group: 1, updatedAt: -1 });

// --- Group activity tracking -------------------------------------------------
// Any expense add/edit/delete bumps Group.lastActivityAt. Failures are logged,
// never thrown: the expense write already succeeded and must not appear to fail.
const touchGroups = async (groupIds) => {
    try {
        const ids = [...new Set(groupIds.filter(Boolean).map(String))];
        if (!ids.length) return;
        await mongoose.model("Group").updateMany(
            { _id: { $in: ids } },
            { $set: { lastActivityAt: new Date() } },
            { timestamps: false } // don't mutate Group.updatedAt for activity bumps
        );
    } catch (error) {
        console.error("Failed to update group lastActivityAt:", error);
    }
};

// Document-level: doc.save() (create + edit), Model.create()
expenseSchema.post("save", async function (doc) {
    await touchGroups([doc.group]);
});
expenseSchema.post("insertMany", async function (docs) {
    await touchGroups((docs || []).map((doc) => doc.group));
});
// Document-level delete: doc.deleteOne()
expenseSchema.post("deleteOne", { document: true, query: false }, async function () {
    await touchGroups([this.group]);
});
// Query-level: findByIdAndUpdate / findOneAndUpdate / findByIdAndDelete / findOneAndDelete
expenseSchema.post(["findOneAndUpdate", "findOneAndDelete"], async function (doc) {
    if (doc) await touchGroups([doc.group]);
});
// Query-level: Model.updateOne/updateMany/deleteOne/deleteMany. These don't receive
// the affected documents, so capture their group ids before the operation runs.
const QUERY_OPS = ["updateOne", "updateMany", "deleteOne", "deleteMany"];
expenseSchema.pre(QUERY_OPS, { document: false, query: true }, async function () {
    try {
        this._affectedGroupIds = await this.model.find(this.getFilter()).distinct("group");
    } catch (error) {
        console.error("Failed to resolve affected groups:", error);
        this._affectedGroupIds = [];
    }
});
expenseSchema.post(QUERY_OPS, { document: false, query: true }, async function () {
    await touchGroups(this._affectedGroupIds || []);
});
// NOTE: Model.bulkWrite() bypasses all middleware. If you use it for expenses,
// call touchGroups-equivalent logic yourself.

const Expense = mongoose.model("Expense", expenseSchema);

export default Expense;