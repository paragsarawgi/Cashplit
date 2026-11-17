import express from "express";
import {
  createGroup,
  getGroups,
  getGroupById,
} from "../controllers/group.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();
// Create a new group
router.post("/", isAuthenticated, createGroup);

//get all groups for the authenticated user
router.get("/", isAuthenticated, getGroups);
router.get("/:groupId", isAuthenticated, getGroupById);

export default router;
