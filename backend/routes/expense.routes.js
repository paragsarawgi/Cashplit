import express from "express";
import { createExpense, getGroupExpenses, getExpenseById, updateExpense, deleteExpense } from "../controllers/expense.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();

// Create a new expense inside a group
router.post("/groups/:groupId/expenses", isAuthenticated, createExpense);
// Get all expenses belonging to a group
router.get("/groups/:groupId/expenses", isAuthenticated, getGroupExpenses);
// Get a specific expense belonging to a group
router.get("/groups/:groupId/expenses/:expenseId", isAuthenticated, getExpenseById);
// Update an existing expense
router.put("/groups/:groupId/expenses/:expenseId", isAuthenticated, updateExpense);
// Delete an existing expense
router.delete("/groups/:groupId/expenses/:expenseId", isAuthenticated, deleteExpense);

export default router;