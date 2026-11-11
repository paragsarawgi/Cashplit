import express from "express";
import { createGroup } from "../controllers/group.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();
// Create a new group
router.post("/", isAuthenticated, createGroup);

export default router;
