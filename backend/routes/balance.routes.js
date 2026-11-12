import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { getGroupBalances } from "../controllers/balance.controller.js";

const router = express.Router();

// Get balances for a group
router.get("/:groupId", isAuthenticated, getGroupBalances);

export default router;
