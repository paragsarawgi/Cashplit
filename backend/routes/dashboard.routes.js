import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { getDashboard } from "../controllers/dashboard.controller.js";

const router = express.Router();

router.get("/", isAuthenticated, getDashboard);

export default router;
