export const calculateBalances = (expenses, participants) => {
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
    expenses.forEach((expense) => {
        // Validate expense amount
        if (
            !Number.isSafeInteger(expense.amountPaise) ||
            expense.amountPaise <= 0
        ) {
            throw new Error("Invalid expense amount");
        }
        // Validate payer
        const payerId = expense.paidBy.toString();
        if (!balances[payerId]) {
            throw new Error("Expense payer does not belong to this group");
        }
        balances[payerId].totalPaid += expense.amountPaise;
        // Validate split data
        if (
            !Array.isArray(expense.splitBetween) ||
            expense.splitBetween.length === 0
        ) {
            throw new Error("Expense must have at least one participant");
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
        // Ensure the expense is fully distributed
        if (totalSplitPaise !== expense.amountPaise) {
            throw new Error(
                "Total participant shares must equal the expense amount"
            );
        }
    });
    // Calculate net balance for each participant
    Object.values(balances).forEach((balance) => {
        balance.netBalance = balance.totalPaid - balance.totalShare;
    });
    const totalNetBalance = Object.values(balances).reduce(
        (total, balance) => total + balance.netBalance,
        0
    );
    if (totalNetBalance !== 0) {
        throw new Error("Group balances are not properly reconciled");
    }
    return balances;
};
