import bcrypt from "bcrypt";
import User from "../models/User.js";
// Controller function to handle user registration
export const registerUser = async (req, res) => {
    const { username, email, password } = req.body;
    try {
        // validations
        // 1. Validate input
        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Please provide a valid username, email, and password"
            });
        }

        // 2. Normalize username and email
        const normalizedUsername = username.trim();
        const normalizedEmail = email.trim().toLowerCase();
        // Check if the user already exists
        const existingUser = await User.findOne({ $or: [
            { username: normalizedUsername }, 
            { email: normalizedEmail }
        ] });
        if (existingUser) {
            return res.status(409).json({
                message: "Username or email already exists"
            });
        }
        // Hash the password before saving
        const hashedPassword = await bcrypt.hash(password, 10);
        // Create a new user
        const newUser = new User({
            username: normalizedUsername,
            email: normalizedEmail,
            password: hashedPassword,
        });
        // Save the new user to the database
        await newUser.save();
        return res.status(201).json({ message: "User registered successfully" });
    } catch (error) {
        // Handle duplicate key error (E11000) for unique fields
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Username or email already exists"
            });
        }
        console.error("Error in registerUser:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}
export const loginUser = (req, res) => {
    // passport.js will handle the authentication and attach the user to req.user if successful
    return res.status(200).json({
        message: "Login successful",
        user: {
            id: req.user._id,
            username: req.user.username,
            email: req.user.email
        }
    });
};