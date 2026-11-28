import express from "express";
import passport from "passport";
import { registerUser, loginUser, logoutUser, getCurrentUser } from "../controllers/auth.controller.js";
import { deleteAccount } from "../controllers/account.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";

// router set up
const router = express.Router();
// Register route
router.post("/register", registerUser);
// Login route
// passport.authenticate("local") middleware will handle the authentication and attach the user to req.user if successful
router.post("/login", passport.authenticate("local"), loginUser);
// me route
router.get("/me", isAuthenticated, getCurrentUser);
// Logout route
router.post("/logout", logoutUser);
// Delete account route
router.delete("/api/auth/account", isAuthenticated, deleteAccount);
export default router;