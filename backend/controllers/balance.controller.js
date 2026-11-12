import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import Settlement from "../models/Settlement.js";
import { calculateBalances, suggestSettlements } from "../services/balance.service.js";
import mongoose from "mongoose";

export const getGroupBalances = async (req, res, next) => {
    try {
        // group
        const { groupId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(groupId)) {
            const error = new Error("Invalid group ID");
            error.statusCode = 400;
            throw error;
        }
        const group = await Group.findById(groupId);
        if (!group) {
            const error = new Error("Group not found");
            error.statusCode = 404;
            throw error;
        }
        const userId = req.user._id;
        // group creator
        const isCreator = group.createdBy.equals(userId);
        const isTripMember =
            group.type === "trip" &&
            group.members.some(
                (member) => member.user?.equals(userId)
            );
        if (!isCreator && !isTripMember) {
            const error = new Error(
                "You are not authorized to view these balances"
            );
            error.statusCode = 403;
            throw error;
        }
        // expenses
        const expenses = await Expense.find({ group: groupId });
        // participants        
        const participants = group.members.map((member) => ({
            _id: member._id,
            name: member.name
        }));
        // Fetch settlements
        const settlements = await Settlement.find({
            group: groupId
        });
        // Calculate balances
        const balances = calculateBalances(
            expenses,
            participants,
            settlements
        );
        const suggestedSettlements = suggestSettlements(balances, settlements);
        res.json({
            success: true, balances, suggestedSettlements
        });
    } catch (error) {
        next(error);
    }
};
