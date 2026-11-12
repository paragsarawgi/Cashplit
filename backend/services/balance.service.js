export const calculateBalances = (
    expenses,
    participants,
    settlements = []
) => {
    const balances = participants.reduce((acc, participant) => {
        const participantId = participant._id.toString();
        acc[participantId] = {
            participantId,
            name: participant.name,
            totalPaid: 0,
            totalShare: 0,
            netBalance: 0
        };
        return acc;
    }, {});
    // 1. Calculate payments and expense shares
    expenses.forEach((expense) => {
        if (
            !Number.isSafeInteger(expense.amountPaise) ||
            expense.amountPaise <= 0
        ) {
            throw new Error("Invalid expense amount");
        }
        const payerId = expense.paidBy.toString();
        if (!balances[payerId]) {
            throw new Error(
                "Expense payer does not belong to this group"
            );
        }
        balances[payerId].totalPaid += expense.amountPaise;
        if (
            !Array.isArray(expense.splitBetween) ||
            expense.splitBetween.length === 0
        ) {
            throw new Error(
                "Expense must have at least one participant"
            );
        }
        let totalSplitPaise = 0;
        expense.splitBetween.forEach((split) => {
            const participantId = split.participant.toString();
            if (!balances[participantId]) {
                throw new Error(
                    "Expense participant does not belong to this group"
                );
            }
            if (
                !Number.isSafeInteger(split.sharePaise) ||
                split.sharePaise <= 0
            ) {
                throw new Error("Invalid participant share");
            }
            totalSplitPaise += split.sharePaise;
            balances[participantId].totalShare += split.sharePaise;
        });
        if (totalSplitPaise !== expense.amountPaise) {
            throw new Error(
                "Total participant shares must equal the expense amount"
            );
        }
    });
    // 2. Calculate initial net balances
    Object.values(balances).forEach((balance) => {
        balance.netBalance =
            balance.totalPaid - balance.totalShare;
    });
    // 3. Apply completed settlements
    settlements.forEach((settlement) => {
        if (settlement.status !== "completed") {
            return;
        }
        if (
            !Number.isSafeInteger(settlement.amountPaise) ||
            settlement.amountPaise <= 0
        ) {
            throw new Error("Invalid settlement amount");
        }
        const fromId = settlement.from.toString();
        const toId = settlement.to.toString();
        if (!balances[fromId] || !balances[toId]) {
            throw new Error(
                "Settlement participants do not belong to this group"
            );
        }
        // The sender's outstanding debt decreases
        balances[fromId].netBalance += settlement.amountPaise;
        // The receiver's outstanding credit decreases
        balances[toId].netBalance -= settlement.amountPaise;
    });
    // 4. Ensure balances reconcile
    const totalNetBalance = Object.values(balances).reduce(
        (total, balance) => total + balance.netBalance,
        0
    );
    if (totalNetBalance !== 0) {
        throw new Error(
            "Group balances are not properly reconciled"
        );
    }
    return balances;
};
