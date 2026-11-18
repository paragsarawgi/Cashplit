import { parseAmountToPaise } from "./billCalculations";

export function calculateSimpleGroupSplit(expenses) {
  const invalidExpenseIds = [];
  const validExpenses = [];
  const contributions = new Map();

  expenses.forEach((expense) => {
    const payer = expense.payer.trim();
    const amountPaise = parseAmountToPaise(expense.amount);

    if (amountPaise === 0) {
      contributions.set(payer, contributions.get(payer) || 0);
      return;
    }

    if (!payer || amountPaise === null || amountPaise < 0) {
      invalidExpenseIds.push(expense.id);
      return;
    }

    validExpenses.push({ ...expense, payer, amountPaise });
    contributions.set(
      payer,
      (contributions.get(payer) || 0) + amountPaise,
    );
  });

  const participantNames = [...contributions.keys()];
  const totalPaise = validExpenses.reduce(
    (total, expense) => total + expense.amountPaise,
    0,
  );
  const baseSharePaise =
    participantNames.length > 0
      ? Math.floor(totalPaise / participantNames.length)
      : 0;
  const remainderPaise =
    participantNames.length > 0 ? totalPaise % participantNames.length : 0;
  const balances = participantNames.map((name, index) => {
    const fairSharePaise =
      baseSharePaise + (index < remainderPaise ? 1 : 0);
    const totalPaid = contributions.get(name);

    return {
      name,
      totalPaid,
      fairSharePaise,
      netBalance: totalPaid - fairSharePaise,
    };
  });

  const debtors = balances
    .filter((balance) => balance.netBalance < 0)
    .map((balance) => ({
      name: balance.name,
      amountPaise: -balance.netBalance,
    }));
  const creditors = balances
    .filter((balance) => balance.netBalance > 0)
    .map((balance) => ({
      name: balance.name,
      amountPaise: balance.netBalance,
    }));
  const settlements = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amountPaise = Math.min(debtor.amountPaise, creditor.amountPaise);

    settlements.push({
      from: debtor.name,
      to: creditor.name,
      amountPaise,
    });

    debtor.amountPaise -= amountPaise;
    creditor.amountPaise -= amountPaise;
    if (debtor.amountPaise === 0) debtorIndex += 1;
    if (creditor.amountPaise === 0) creditorIndex += 1;
  }

  return {
    balances,
    invalidExpenseIds,
    settlements,
    totalPaise,
    validExpenseCount: validExpenses.length,
    hasEnoughParticipants: participantNames.length >= 2,
    isReady:
      invalidExpenseIds.length === 0 &&
      validExpenses.length > 0 &&
      participantNames.length >= 2,
  };
}
