import express from "express";
import { registerUser } from "../controllers/auth.controller";

// router set up
const router = express.Router();
// Register route
router.post("/register", registerUser);

export default router;