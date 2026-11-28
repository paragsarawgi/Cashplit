import express from "express";
import {
  createGroup,
  getGroups,
  getGroupById,
  updateGroup,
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

// Update an existing group
router.put("/:groupId", isAuthenticated, updateGroup);

// Delete a group
router.delete("/:groupId", isAuthenticated, deleteGroup);

export default router;