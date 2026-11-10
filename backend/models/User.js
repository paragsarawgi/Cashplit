import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    username: {type: String, required: true, unique: true},
    email: {type: String, required: true, unique: true},
    password: {type: String, required: true},
    googleId: {type: String, unique: true, sparse: true},
    // sparse: true allows for null values in the field, making it optional
    avatar: {type: String},
}, {timestamps: true});

const User = mongoose.model("User", userSchema);
export default User;