import mongoose from "mongoose";
const groupSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String },
    type: { type: String, enum: ["group", "trip"], required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: [{ 
        name: { type: String, required: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        role: { type: String, enum: ["admin", "member"], default: "member" }
    }],
}, { timestamps: true });

const Group = mongoose.model("Group", groupSchema);
export default Group;