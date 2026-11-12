import Settlement from "../models/Settlement.js";
import Group from "../models/Group.js";
export const updateSettlementStatus = async (
    settlementId,
    userId,
    status
) => {
    // 1. Validate the requested status
    if (!["pending", "completed"].includes(status)) {
        const error = new Error("Invalid settlement status");
        error.statusCode = 400;
        throw error;
    }
    // 2. Find the settlement
    const settlement = await Settlement.findById(settlementId);
    if (!settlement) {
        const error = new Error("Settlement not found");
        error.statusCode = 404;
        throw error;
    }
    // 3. Find the group associated with the settlement
    const group = await Group.findById(settlement.group);
    if (!group) {
        const error = new Error("Group not found");
        error.statusCode = 404;
        throw error;
    }
    // 4. Check whether the user is the group creator
    const isCreator = group.createdBy.equals(userId);
    // 5. Check whether the user is the settlement receiver
    const receiver = group.members.find(member =>
        member._id.equals(settlement.to)
    );
    const isReceiver = receiver?.user?.equals(userId) ?? false;
    // 6. Apply authorization rules
    const canUpdate =
        isCreator ||
        (group.type === "trip" && isReceiver);
    if (!canUpdate) {
        const error = new Error(
            "You are not authorized to update this settlement"
        );
        error.statusCode = 403;
        throw error;
    }
    // 7. Update status and timestamp
    settlement.status = status;
    if (status === "completed") {
        // Preserve the original completion time if already completed
        settlement.settledAt = settlement.settledAt || new Date();
    } else {
        settlement.settledAt = null;
    }
    // 8. Save and return the updated settlement
    await settlement.save();
    return settlement;
};
