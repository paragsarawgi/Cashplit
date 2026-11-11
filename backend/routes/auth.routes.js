import express from "express";
import passport from "passport";
import { registerUser, loginUser } from "../controllers/auth.controller.js";

// router set up
const router = express.Router();
// Register route
router.post("/register", registerUser);
// Login route
// passport.authenticate("local") middleware will handle the authentication and attach the user to req.user if successful
router.post("/login", passport.authenticate("local"), loginUser);
export default router;
// {
//   "username": "parag_test",
//   "email": "parag.test@example.com",
//   "password": "testPassword123"
// }