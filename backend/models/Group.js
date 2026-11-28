import mongoose from "mongoose";
// Participant subdocument schema
const memberSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
    },
    role: {
        type: String,
        enum: ["admin", "member"],
        default: "member",
    },
    isDeleted: {
        type: Boolean,
        default: false,
    },
});
// Main Group schema
const groupSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        trim: true,
    },
    startDate: { type: Date },
    endDate: { type: Date },
    joinCode: { type: String, unique: true, sparse: true, index: true },
    invitation: {
        tokenHash: { type: String, select: false },
        tokenEncrypted: { type: String, select: false },
        expiresAt: { type: Date, default: null },
        revokedAt: { type: Date, default: null },
    },
    type: {
        type: String,
        enum: ["group", "trip"],
        required: true,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    members: {
        type: [memberSchema],
        default: [],
    },
    // Bumped by Expense write hooks (add/edit/delete). Expense deletions leave no
    // trace in the Expense collection, so this is the only way to reflect them.
    // Legacy documents without it are backfilled at read time by withLastActivity().
    lastActivityAt: {
        type: Date,
        default: Date.now,
    },
},{ timestamps: true });
// Validate participant references based on group type
groupSchema.pre("validate", function () {
    this.members.forEach((member, index) => {
        if (this.type === "group" && member.user !== null) {
            this.invalidate(
                `members.${index}.user`,
                "GroupSplit participants cannot reference User accounts."
            );
        }
        if (this.type === "trip" && !member.user && !member.isDeleted) {
            this.invalidate(
                `members.${index}.user`,
                "TripSplit participants must reference a registered User."
            );
        }
    });
});
const Group = mongoose.model("Group", groupSchema);
export default Group;