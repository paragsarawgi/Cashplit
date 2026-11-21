import express from "express";
import {
  createGroup,
  getGroups,
  getGroupById,
  deleteGroup,
} from "../controllers/group.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();

// Create a new group
router.post("/", isAuthenticated, createGroup);

// Get all groups for the authenticated user
router.get("/", isAuthenticated, getGroups);

// Get a specific group
router.get("/:groupId", isAuthenticated, getGroupById);

// Delete a group
router.delete("/:groupId", isAuthenticated, deleteGroup);

export default router;