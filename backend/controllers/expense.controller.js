import mongoose from "mongoose";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import {
    calculateEqualSplit,
    calculateCustomSplit
} from "../services/split.service.js";

// Validate incoming expense data
const validateExpenseInput = ({
    groupId,
    description,
    amountPaise,
    paidBy,
    splitMode = "custom",
    participants,
    splitBetween,
    expenseDate,
    category
}) => {
    // 1. Validate group ID
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
        return "Invalid group ID";
    }
    // 2. Validate description
    if (typeof description !== "string" || !description.trim()) {
        return "A valid expense description is required";
    }
    // 3. Validate total amount
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
        return "Amount must be a positive integer in paise";
    }
    // 4. Validate payer ID
    if (!mongoose.Types.ObjectId.isValid(paidBy)) {
        return "Invalid payer ID";
    }
    // 5. Validate splitting mode
    if (!["equal", "custom"].includes(splitMode)) {
        return "Split mode must be either equal or custom";
    }
    // 6. Validate equal split participants
    if (splitMode === "equal") {
        if (!Array.isArray(participants) || participants.length === 0) {
            return "At least one sharing participant is required";
        }
        for (const participantId of participants) {
            if (!mongoose.Types.ObjectId.isValid(participantId)) {
                return "Invalid participant ID";
            }
        }
    }
    // 7. Validate custom split entries
    if (splitMode === "custom") {
        if (!Array.isArray(splitBetween) || splitBetween.length === 0) {
            return "At least one sharing participant is required";
        }
        for (const split of splitBetween) {
            if (
                !split ||
                typeof split !== "object" ||
                !mongoose.Types.ObjectId.isValid(split.participant)
            ) {
                return "Invalid participant ID in split";
            }
            if (!Number.isSafeInteger(split.sharePaise) || split.sharePaise <= 0) {
                return "Each share must be a positive integer in paise";
            }
        }
    }
    // Validate optional expense date
    if (expenseDate !== undefined) {
        if (
            typeof expenseDate !== "string" ||
            !Number.isFinite(Date.parse(expenseDate))
        ) {
            return "Invalid expense date";
        }
    }
    // Validate optional category
    if (
        category !== undefined &&
        (typeof category !== "string" || !category.trim())
    ) {
        return "Category must be a non-empty string";
    }
    return null;
};
// Controller function to create a new expense
export const createExpense = async (req, res) => {
    try {
        const groupId = req.params.groupId;
        const {
            description,
            amountPaise,
            paidBy,
            splitMode = "custom",
            participants,
            splitBetween,
            expenseDate,
            category
        } = req.body;
        // 1. Validate incoming data
        const validationError = validateExpenseInput({
            groupId,
            description,
            amountPaise,
            paidBy,
            splitMode,
            participants,
            splitBetween,
            expenseDate,
            category
        });
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }
        // 2. Find the group
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }
        if (group.type !== "group") {
            return res.status(400).json({
                message: "Expenses can only be created for GroupSplit groups"
            });
        }
        // 3. Only the group creator can add expenses
        if (!group.createdBy.equals(req.user._id)) {
            return res.status(403).json({ message: "Unauthorized" });
        }
        // 4. Verify the payer belongs to the group
        const payer = group.members.id(paidBy);
        if (!payer) {
            return res.status(400).json({
                message: "Payer is not a participant in this group"
            });
        }
        // 5. Calculate or validate the split
        let normalizedSplitBetween;
        try {
            normalizedSplitBetween =
                splitMode === "equal"
                    ? calculateEqualSplit(amountPaise, participants)
                    : calculateCustomSplit(amountPaise, splitBetween);
        } catch (error) {
            return res.status(400).json({ message: error.message });
        }
        // 6. Verify all sharing participants belong to the group
        for (const split of normalizedSplitBetween) {
            const participant = group.members.id(split.participant);
            if (!participant) {
                return res.status(400).json({
                    message: "A sharing participant does not belong to this group"
                });
            }
        }
        // 7. Save the expense
        const expense = await Expense.create({
            createdBy: req.user._id,
            group: group._id,
            description: description.trim(),
            amountPaise,
            paidBy,
            expenseDate,
            category: category?.trim(),
            splitBetween: normalizedSplitBetween
        });
        return res.status(201).json({
            message: "Expense created successfully",
            expense
        });
    } catch (error) {
        console.error("Create expense error:", error);
        return res.status(500).json({
            message: "Something went wrong while creating the expense"
        });
    }
};
// Controller function to fetch expenses of a group
export const getGroupExpenses = async (req, res) => {
    try {
        const { groupId } = req.params;
        // 1. Validate group ID
        if (!mongoose.Types.ObjectId.isValid(groupId)) {
            return res.status(400).json({
                message: "Invalid group ID"
            });
        }
        // 2. Find the group
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }
        // 3. Ensure this is a GroupSplit
        if (group.type !== "group") {
            return res.status(400).json({
                message: "This endpoint only supports GroupSplit expenses"
            });
        }
        // 4. Verify creator ownership
        if (!group.createdBy.equals(req.user._id)) {
            return res.status(403).json({
                message: "You are not authorized to view these expenses"
            });
        }
        // 5. Fetch expenses belonging to this group
        const expenses = await Expense.find({
            group: group._id
        }).sort({ expenseDate: -1, createdAt: -1 });
        return res.status(200).json({
            message: "Expenses fetched successfully",
            expenses
        });
    } catch (error) {
        console.error("Get group expenses error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching expenses"
        });
    }
};
// Controller function to fetch a specific expense by ID within a group
export const getExpenseById = async (req, res) => {
    try {
        const { groupId, expenseId } = req.params;
        // 1. Validate both IDs
        if (
            !mongoose.Types.ObjectId.isValid(groupId) ||
            !mongoose.Types.ObjectId.isValid(expenseId)
        ) {
            return res.status(400).json({
                message: "Invalid group or expense ID"
            });
        }
        // 2. Find the group
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }
        // 3. Ensure this is a GroupSplit
        if (group.type !== "group") {
            return res.status(400).json({
                message: "This endpoint only supports GroupSplit expenses"
            });
        }
        // 4. Verify creator ownership
        if (!group.createdBy.equals(req.user._id)) {
            return res.status(403).json({
                message: "You are not authorized to view this expense"
            });
        }
        // 5. Find the expense within this group
        const expense = await Expense.findOne({
            _id: expenseId,
            group: group._id
        });
        if (!expense) {
            return res.status(404).json({
                message: "Expense not found in this group"
            });
        }
        return res.status(200).json({
            message: "Expense fetched successfully",
            expense
        });
    } catch (error) {
        console.error("Get expense by ID error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching the expense"
        });
    }
};
// Controller function to update an existing expense

export const updateExpense = async (req, res) => {
    try {
        const { groupId, expenseId } = req.params;
        const {
            description,
            amountPaise,
            paidBy,
            splitMode = "custom",
            participants,
            splitBetween,
            expenseDate,
            category
        } = req.body;
        // 1. Validate incoming expense data
        const validationError = validateExpenseInput({
            groupId,
            description,
            amountPaise,
            paidBy,
            splitMode,
            participants,
            splitBetween,
            expenseDate,
            category
        });
        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }
        // 2. Validate expense ID
        if (!mongoose.Types.ObjectId.isValid(expenseId)) {
            return res.status(400).json({
                message: "Invalid expense ID"
            });
        }
        // 3. Find the group
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }
        // 4. Ensure this is a GroupSplit
        if (group.type !== "group") {
            return res.status(400).json({
                message: "This endpoint only supports GroupSplit expenses"
            });
        }
        // 5. Verify creator ownership
        if (!group.createdBy.equals(req.user._id)) {
            return res.status(403).json({
                message: "You are not authorized to update expenses in this group"
            });
        }
        // 6. Find the expense within this group
        const expense = await Expense.findOne({
            _id: expenseId,
            group: group._id
        });
        if (!expense) {
            return res.status(404).json({
                message: "Expense not found in this group"
            });
        }
        // 7. Verify payer belongs to this group
        if (!group.members.id(paidBy)) {
            return res.status(400).json({
                message: "The selected payer is not a participant in this group"
            });
        }
        // 8. Calculate or validate the updated split
        let normalizedSplitBetween;
        try {
            normalizedSplitBetween =
                splitMode === "equal"
                    ? calculateEqualSplit(amountPaise, participants)
                    : calculateCustomSplit(amountPaise, splitBetween);
        } catch (error) {
            return res.status(400).json({
                message: error.message
            });
        }
        // 9. Verify all sharing participants belong to this group
        for (const split of normalizedSplitBetween) {
            if (!group.members.id(split.participant)) {
                return res.status(400).json({
                    message: "A selected sharing participant does not belong to this group"
                });
            }
        }
        // 10. Update the expense fields
        expense.description = description.trim();
        expense.amountPaise = amountPaise;
        expense.paidBy = paidBy;
        expense.splitBetween = normalizedSplitBetween;
        if (expenseDate !== undefined) {
            expense.expenseDate = expenseDate;
        }
        if (category !== undefined) {
            expense.category = category.trim();
        }
        await expense.save();
        return res.status(200).json({
            message: "Expense updated successfully",
            expense
        });
    } catch (error) {
        console.error("Update expense error:", error);
        return res.status(500).json({
            message: "Something went wrong while updating the expense"
        });
    }
};

// Controller function to delete an existing expense
export const deleteExpense = async (req, res) => {
    try {
        const { groupId, expenseId } = req.params;
        // 1. Validate both IDs
        if (
            !mongoose.Types.ObjectId.isValid(groupId) ||
            !mongoose.Types.ObjectId.isValid(expenseId)
        ) {
            return res.status(400).json({
                message: "Invalid group or expense ID"
            });
        }
        // 2. Find the group
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }
        // 3. Ensure this is a GroupSplit
        if (group.type !== "group") {
            return res.status(400).json({
                message: "This endpoint only supports GroupSplit expenses"
            });
        }
        // 4. Verify creator ownership
        if (!group.createdBy.equals(req.user._id)) {
            return res.status(403).json({
                message: "You are not authorized to delete expenses in this group"
            });
        }
        // 5. Find the expense within this group
        const expense = await Expense.findOne({
            _id: expenseId,
            group: group._id
        });
        if (!expense) {
            return res.status(404).json({
                message: "Expense not found in this group"
            });
        }
        // 6. Delete the expense
        await expense.deleteOne();
        return res.status(200).json({
            message: "Expense deleted successfully"
        });
    } catch (error) {
        console.error("Delete expense error:", error);
        return res.status(500).json({
            message: "Something went wrong while deleting the expense"
        });
    }
};