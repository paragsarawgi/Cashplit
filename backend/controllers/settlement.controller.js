import * as settlementService from "../services/settlement.service.js";
import Group from "../models/Group.js";
import Settlement from "../models/Settlement.js";

// PATCH /api/settlements/:settlementId/status
export const updateSettlementStatus = async (req, res, next) => {
    try {
        const { settlementId } = req.params;
        const userId = req.user._id;
        const { status } = req.body;
        const updatedSettlement =
            await settlementService.updateSettlementStatus(
                settlementId,
                userId,
                status
            );
        return res.status(200).json({
            success: true,
            message: "Settlement status updated successfully.",
            data: updatedSettlement,
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/settlements/group/:groupId
export const getGroupSettlements = async (req, res, next) => {
    try {
        const { groupId } = req.params;
        const group = await Group.findById(groupId);
        if (!group) {
            const error = new Error("Group not found");
            error.statusCode = 404;
            throw error;
        }
        // Check authorization
        const userId = req.user._id;
        const isCreator = group.createdBy.equals(userId);
        const isTripMember =
            group.type === "trip" &&
            group.members.some(
                member => member.user?.equals(userId)
            );
        if (!isCreator && !isTripMember) {
            const error = new Error(
                "You are not authorized to view these settlements"
            );
            error.statusCode = 403;
            throw error;
        }
        const settlements = await Settlement.find({
            group: groupId
        }).sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            settlements
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/settlements
export const createSettlement = async (req, res, next) => {
    try {
        const {
            groupId,
            from,
            to,
            amountPaise
        } = req.body;
        // 1. Validate request data
        if (
            !groupId ||
            !from ||
            !to ||
            !Number.isSafeInteger(amountPaise) ||
            amountPaise <= 0
        ) {
            const error = new Error("Invalid settlement details");
            error.statusCode = 400;
            throw error;
        }
        // 2. Find group
        const group = await Group.findById(groupId);
        if (!group) {
            const error = new Error("Group not found");
            error.statusCode = 404;
            throw error;
        }
        // 3. Check authorization
        const userId = req.user._id;
        const isCreator = group.createdBy.equals(userId);
        const isTripMember =
            group.type === "trip" &&
            group.members.some(
                member => member.user?.equals(userId)
            );
        if (!isCreator && !isTripMember) {
            const error = new Error(
                "You are not authorized to record settlements"
            );
            error.statusCode = 403;
            throw error;
        }
        if (group.type === "trip") {
            const caller = group.members.find(member => member.user?.equals(userId));
            if (!caller?._id.equals(from)) {
                const error = new Error("Trip members can only record settlements they are paying");
                error.statusCode = 403;
                throw error;
            }
        }
        // 4. Validate participants
        const fromExists = group.members.some(
            member => member._id.equals(from)
        );
        const toExists = group.members.some(
            member => member._id.equals(to)
        );
        if (!fromExists || !toExists) {
            const error = new Error(
                "Invalid settlement participants"
            );
            error.statusCode = 400;
            throw error;
        }
        // 5. Create settlement through service
        const settlement =
            await settlementService.createSettlement(
                groupId,
                from,
                to,
                amountPaise,
                userId
            );
        return res.status(201).json({
            success: true,
            message: "Settlement recorded successfully",
            settlement
        });
    } catch (error) {
        next(error);
    }
};
