import express from "express";
import { createGroup, getGroups } from "../controllers/group.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();
// Create a new group
router.post("/", isAuthenticated, createGroup);

//get all groups for the authenticated user
router.get("/", isAuthenticated, getGroups);

export default router;
