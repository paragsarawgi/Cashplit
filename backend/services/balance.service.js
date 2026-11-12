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


export const suggestSettlements = (balances, settlements = []) => {
    // 1. Clone balances so actual calculated balances remain untouched
    const adjustedBalances = Object.fromEntries(
        Object.entries(balances).map(([id, balance]) => [
            id,
            { ...balance }
        ])
    );
    // 2. Account for pending settlements in suggestions only
    settlements.forEach((settlement) => {
        if (settlement.status !== "pending") return;
        const sender = adjustedBalances[String(settlement.from)];
        const receiver = adjustedBalances[String(settlement.to)];
        if (!sender || !receiver) return;
        // Reduce the sender's outstanding debt
        sender.netBalance += settlement.amountPaise;
        // Reduce the receiver's outstanding credit
        receiver.netBalance -= settlement.amountPaise;
    });
    // 3. Separate remaining debtors and creditors
    const debtors = [];
    const creditors = [];
    Object.values(adjustedBalances).forEach((balance) => {
        if (balance.netBalance < 0) {
            debtors.push({
                participantId: balance.participantId,
                name: balance.name,
                amount: -balance.netBalance
            });
        } else if (balance.netBalance > 0) {
            creditors.push({
                participantId: balance.participantId,
                name: balance.name,
                amount: balance.netBalance
            });
        }
    });
    // 4. Sort by outstanding amount (largest first)
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);
    // 5. Match debtors with creditors
    const suggestions = [];
    let debtorIndex = 0;
    let creditorIndex = 0;
    while (
        debtorIndex < debtors.length &&
        creditorIndex < creditors.length
    ) {
        const debtor = debtors[debtorIndex];
        const creditor = creditors[creditorIndex];
        const amount = Math.min(
            debtor.amount,
            creditor.amount
        );
        suggestions.push({
            from: debtor.participantId,
            fromName: debtor.name,
            to: creditor.participantId,
            toName: creditor.name,
            amountPaise: amount
        });
        debtor.amount -= amount;
        creditor.amount -= amount;
        if (debtor.amount === 0) debtorIndex++;
        if (creditor.amount === 0) creditorIndex++;
    }
    return suggestions;
};
