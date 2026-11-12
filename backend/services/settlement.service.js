import Settlement from "../models/Settlement.js";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import { calculateBalances } from "./balance.service.js";

// Create a settlement after validating outstanding balances
export const createSettlement = async (
    groupId,
    from,
    to,
    amountPaise,
    userId
) => {
    // 1. Validate basic input
    if (
        !groupId ||
        !from ||
        !to ||
        String(from) === String(to) ||
        !Number.isSafeInteger(amountPaise) ||
        amountPaise <= 0
    ) {
        const error = new Error("Invalid settlement details");
        error.statusCode = 400;
        throw error;
    }
    // 2. Find the group
    const group = await Group.findById(groupId);
    if (!group) {
        const error = new Error("Group not found");
        error.statusCode = 404;
        throw error;
    }
    // 3. Verify both participants belong to the group
    const fromExists = group.members.some(
        member => String(member._id) === String(from)
    );
    const toExists = group.members.some(
        member => String(member._id) === String(to)
    );
    if (!fromExists || !toExists) {
        const error = new Error("Invalid settlement participants");
        error.statusCode = 400;
        throw error;
    }
    // 4. Fetch expenses and existing settlements
    const [expenses, settlements] = await Promise.all([
        Expense.find({ group: groupId }),
        Settlement.find({ group: groupId })
    ]);
    // 5. Calculate actual balances.
    // Only completed settlements affect these balances.
    const balances = calculateBalances(
        expenses,
        group.members,
        settlements
    );
    const senderBalance = balances[String(from)];
    const receiverBalance = balances[String(to)];
    // 6. Validate outstanding debt and credit
    if (!senderBalance || senderBalance.netBalance >= 0) {
        const error = new Error("Sender does not owe any money");
        error.statusCode = 400;
        throw error;
    }
    if (!receiverBalance || receiverBalance.netBalance <= 0) {
        const error = new Error("Receiver is not owed any money");
        error.statusCode = 400;
        throw error;
    }
    // 7. Calculate amounts already reserved by pending settlements
    let reservedOutgoing = 0;
    let reservedIncoming = 0;
    for (const settlement of settlements) {
        if (settlement.status !== "pending") {
            continue;
        }
        if (String(settlement.from) === String(from)) {
            reservedOutgoing += settlement.amountPaise;
        }
        if (String(settlement.to) === String(to)) {
            reservedIncoming += settlement.amountPaise;
        }
    }
    // 8. Calculate remaining available debt and credit
    const availableDebt =
        Math.abs(senderBalance.netBalance) - reservedOutgoing;

    const availableCredit =
        receiverBalance.netBalance - reservedIncoming;
    if (availableDebt <= 0) {
        const error = new Error(
            "Sender's outstanding debt is already reserved by pending settlements"
        );
        error.statusCode = 400;
        throw error;
    }
    if (availableCredit <= 0) {
        const error = new Error(
            "Receiver's outstanding credit is already reserved by pending settlements"
        );
        error.statusCode = 400;
        throw error;
    }
    // 9. Prevent excessive settlement amounts
    if (amountPaise > availableDebt) {
        const error = new Error(
            "Settlement amount exceeds the sender's available outstanding debt"
        );
        error.statusCode = 400;
        throw error;
    }
    if (amountPaise > availableCredit) {
        const error = new Error(
            "Settlement amount exceeds the receiver's available outstanding credit"
        );
        error.statusCode = 400;
        throw error;
    }
    // 10. Create the settlement
    const settlement = await Settlement.create({
        group: groupId,
        from,
        to,
        amountPaise,
        recordedBy: userId
    });
    return settlement;
};

// Update settlement status

export const updateSettlementStatus = async (
    settlementId,
    userId,
    status
) => {
    // 1. Validate status
    if (!["pending", "completed"].includes(status)) {
        const error = new Error("Invalid settlement status");
        error.statusCode = 400;
        throw error;
    }
    // 2. Find settlement and group
    const settlement = await Settlement.findById(settlementId);
    if (!settlement) {
        const error = new Error("Settlement not found");
        error.statusCode = 404;
        throw error;
    }
    const group = await Group.findById(settlement.group);
    if (!group) {
        const error = new Error("Group not found");
        error.statusCode = 404;
        throw error;
    }
    // 3. Authorization
    const isCreator = group.createdBy.equals(userId);
    const receiver = group.members.find(member =>
        member._id.equals(settlement.to)
    );
    const isReceiver = receiver?.user?.equals(userId) ?? false;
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
    // 4. Validate when reverting completed → pending
    if (
        settlement.status === "completed" &&
        status === "pending"
    ) {
        const [expenses, settlements] = await Promise.all([
            Expense.find({ group: settlement.group }),
            Settlement.find({ group: settlement.group })
        ]);
        // Exclude the current settlement so its completed
        // effect is removed from the calculated balances.
        const otherSettlements = settlements.filter(
            item => !item._id.equals(settlement._id)
        );
        const balances = calculateBalances(
            expenses,
            group.members,
            otherSettlements
        );
        const sender = balances[String(settlement.from)];
        const receiverBalance = balances[String(settlement.to)];
        if (
            !sender ||
            !receiverBalance ||
            sender.netBalance >= 0 ||
            receiverBalance.netBalance <= 0
        ) {
            const error = new Error(
                "Cannot revert settlement because the original debt or credit is no longer valid"
            );
            error.statusCode = 400;
            throw error;
        }
        // Account for other pending reservations
        let reservedOutgoing = 0;
        let reservedIncoming = 0;
        for (const item of otherSettlements) {
            if (item.status !== "pending") continue;
            if (String(item.from) === String(settlement.from)) {
                reservedOutgoing += item.amountPaise;
            }
            if (String(item.to) === String(settlement.to)) {
                reservedIncoming += item.amountPaise;
            }
        }
        const availableDebt =
            Math.abs(sender.netBalance) - reservedOutgoing;
        const availableCredit =
            receiverBalance.netBalance - reservedIncoming;
        if (
            settlement.amountPaise > availableDebt ||
            settlement.amountPaise > availableCredit
        ) {
            const error = new Error(
                "Cannot revert settlement because it conflicts with existing pending settlements"
            );
            error.statusCode = 400;
            throw error;
        }
    }
    // 5. Update status
    settlement.status = status;
    if (status === "completed") {
        settlement.settledAt = settlement.settledAt || new Date();
    } else {
        settlement.settledAt = null;
    }
    await settlement.save();
    return settlement;
};
