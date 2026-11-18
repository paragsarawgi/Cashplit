import mongoose from "mongoose";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import { calculateEqualSplit, calculateCustomSplit } from "../services/split.service.js";

const validId = (value) => mongoose.Types.ObjectId.isValid(value);
const tripMember = (group, userId) => group.members.find((member) => member.user?.equals(userId));
const canAccess = (group, userId) => group.type === "group" ? group.createdBy.equals(userId) : Boolean(tripMember(group, userId));
const canManage = (group, expense, userId) => group.type === "group" ? group.createdBy.equals(userId) : group.createdBy.equals(userId) || expense.createdBy.equals(userId);

const normalizeExpense = (body, group, userId) => {
    const { description, amountPaise, splitMode = "equal", participants, splitBetween, expenseDate, category } = body;
    if (typeof description !== "string" || !description.trim()) throw new Error("A valid expense description is required");
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new Error("Amount must be a positive integer in paise");
    if (!["equal", "custom"].includes(splitMode)) throw new Error("Split mode must be either equal or custom");
    if (expenseDate !== undefined && (typeof expenseDate !== "string" || !Number.isFinite(Date.parse(expenseDate)))) throw new Error("Invalid expense date");
    if (category !== undefined && (typeof category !== "string" || !category.trim())) throw new Error("Category must be a non-empty string");
    const paidBy = group.type === "trip" ? tripMember(group, userId)?._id : body.paidBy;
    if (!validId(paidBy) || !group.members.id(paidBy)) throw new Error("Payer is not a participant in this group");
    let normalized;
    if (splitMode === "equal") {
        if (!Array.isArray(participants) || !participants.length || participants.some((id) => !validId(id))) throw new Error("At least one valid sharing participant is required");
        normalized = calculateEqualSplit(amountPaise, participants);
    } else normalized = calculateCustomSplit(amountPaise, splitBetween);
    if (normalized.some((split) => !group.members.id(split.participant))) throw new Error("A sharing participant does not belong to this group");
    return { description: description.trim(), amountPaise, paidBy, expenseDate, category: category?.trim(), splitBetween: normalized };
};

export const createExpense = async (req, res) => {
    try {
        const group = await Group.findById(req.params.groupId);
        if (!group) return res.status(404).json({ message: "Group not found" });
        if (!canAccess(group, req.user._id)) return res.status(403).json({ message: "Unauthorized" });
        const expense = await Expense.create({ ...normalizeExpense(req.body, group, req.user._id), group: group._id, createdBy: req.user._id });
        res.status(201).json({ message: "Expense created successfully", expense });
    } catch (error) { res.status(400).json({ message: error.message || "Unable to create expense" }); }
};

export const getGroupExpenses = async (req, res) => {
    try {
        const group = await Group.findById(req.params.groupId);
        if (!group) return res.status(404).json({ message: "Group not found" });
        if (!canAccess(group, req.user._id)) return res.status(403).json({ message: "You are not authorized to view these expenses" });
        const expenses = await Expense.find({ group: group._id }).sort({ expenseDate: -1, createdAt: -1 });
        res.json({ message: "Expenses fetched successfully", expenses });
    } catch { res.status(500).json({ message: "Something went wrong while fetching expenses" }); }
};

export const getExpenseById = async (req, res) => {
    try {
        const group = await Group.findById(req.params.groupId);
        if (!group) return res.status(404).json({ message: "Group not found" });
        if (!canAccess(group, req.user._id)) return res.status(403).json({ message: "Unauthorized" });
        const expense = await Expense.findOne({ _id: req.params.expenseId, group: group._id });
        if (!expense) return res.status(404).json({ message: "Expense not found in this group" });
        res.json({ message: "Expense fetched successfully", expense });
    } catch { res.status(400).json({ message: "Invalid group or expense ID" }); }
};

export const updateExpense = async (req, res) => {
    try {
        const group = await Group.findById(req.params.groupId);
        const expense = await Expense.findOne({ _id: req.params.expenseId, group: req.params.groupId });
        if (!group || !expense) return res.status(404).json({ message: "Expense or group not found" });
        if (!canManage(group, expense, req.user._id)) return res.status(403).json({ message: "Unauthorized" });
        Object.assign(expense, normalizeExpense(req.body, group, req.user._id)); await expense.save();
        res.json({ message: "Expense updated successfully", expense });
    } catch (error) { res.status(400).json({ message: error.message || "Unable to update expense" }); }
};

export const deleteExpense = async (req, res) => {
    try {
        const group = await Group.findById(req.params.groupId);
        const expense = await Expense.findOne({ _id: req.params.expenseId, group: req.params.groupId });
        if (!group || !expense) return res.status(404).json({ message: "Expense or group not found" });
        if (!canManage(group, expense, req.user._id)) return res.status(403).json({ message: "Unauthorized" });
        await expense.deleteOne(); res.json({ message: "Expense deleted successfully" });
    } catch { res.status(400).json({ message: "Invalid group or expense ID" }); }
};
