const amountPattern = /^\d+(\.\d{0,2})?$/;

export function parseAmountToPaise(value) {
  const normalized = String(value ?? "").trim().replace(/,/g, "");

  if (!normalized || !amountPattern.test(normalized)) {
    return null;
  }

  const [wholeRupees, paise = ""] = normalized.split(".");
  return Number(wholeRupees) * 100 + Number(paise.padEnd(2, "0"));
}

export function calculateExpenseTotal(expenses) {
  return expenses.reduce((total, expense) => {
    const amountPaise = parseAmountToPaise(expense.amount);
    return total + (amountPaise ?? 0);
  }, 0);
}

export function calculateEqualShares(participantIds, totalPaise) {
  if (participantIds.length === 0) {
    return [];
  }

  const baseSharePaise = Math.floor(totalPaise / participantIds.length);
  const remainderPaise = totalPaise % participantIds.length;

  return participantIds.map((participantId, index) => ({
    participantId,
    amountPaise: baseSharePaise + (index < remainderPaise ? 1 : 0),
    isManual: false,
  }));
}

export function calculateCustomShares(
  participants,
  manualShares,
  totalPaise,
) {
  const manualParticipantIds = new Set(
    Object.keys(manualShares).filter(
      (participantId) => String(manualShares[participantId]).trim() !== "",
    ),
  );
  const parsedManualShares = participants.map((participant) => {
    const rawAmount = manualShares[participant.id] ?? "";
    const amountPaise = parseAmountToPaise(rawAmount);

    return {
      participantId: participant.id,
      amountPaise: amountPaise ?? 0,
      isManual: manualParticipantIds.has(participant.id),
      isValid: !manualParticipantIds.has(participant.id) || amountPaise !== null,
    };
  });
  const manualTotalPaise = parsedManualShares.reduce(
    (total, share) => total + (share.isManual ? share.amountPaise : 0),
    0,
  );
  const unallocatedShares = parsedManualShares.filter((share) => !share.isManual);
  const remainingPaise = totalPaise - manualTotalPaise;
  const hasInvalidInput = parsedManualShares.some((share) => !share.isValid);
  const automaticShares =
    remainingPaise >= 0
      ? distributeRemainder(unallocatedShares, remainingPaise)
      : unallocatedShares.map((share) => ({ ...share, amountPaise: 0 }));
  const automaticById = new Map(
    automaticShares.map((share) => [share.participantId, share]),
  );
  const shares = parsedManualShares.map(
    (share) => automaticById.get(share.participantId) ?? share,
  );
  const totalAllocatedPaise = shares.reduce(
    (total, share) => total + share.amountPaise,
    0,
  );

  return {
    shares,
    manualTotalPaise,
    remainingPaise,
    unallocatedCount: unallocatedShares.length,
    totalAllocatedPaise,
    hasInvalidInput,
    isOverAllocated: manualTotalPaise > totalPaise,
    isValid:
      participants.length > 0 &&
      !hasInvalidInput &&
      totalAllocatedPaise === totalPaise,
  };
}

function distributeRemainder(shares, totalPaise) {
  if (shares.length === 0) {
    return shares;
  }

  const baseSharePaise = Math.floor(totalPaise / shares.length);
  const remainderPaise = totalPaise % shares.length;

  return shares.map((share, index) => ({
    ...share,
    amountPaise: baseSharePaise + (index < remainderPaise ? 1 : 0),
    isManual: false,
  }));
}

export function formatCurrency(paise) {
  const amountPaise = Number(paise) || 0;
  const sign = amountPaise < 0 ? "-" : "";
  const formattedAmount = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amountPaise) / 100);

  return `${sign}Rs. ${formattedAmount}`;
}

export function formatPaiseForInput(paise) {
  return (paise / 100).toFixed(2);
}
