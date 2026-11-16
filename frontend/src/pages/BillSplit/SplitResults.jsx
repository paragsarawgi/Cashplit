import { formatCurrency } from "../../utils/billCalculations";

function SplitResults({
  participants,
  totalPaise,
  shares,
  allocationValid,
  customAllocation,
  totalError,
}) {
  const sharesById = new Map(
    shares.map((share) => [share.participantId, share.amountPaise]),
  );
  const allocationTotal = shares.reduce(
    (total, share) => total + share.amountPaise,
    0,
  );
  const mismatchPaise = totalPaise - allocationTotal;

  return (
    <section className="bill-card split-results" aria-labelledby="results-title">
      <h2 id="results-title">Split Summary</h2>

      {totalError && <p className="results-message">{totalError}</p>}
      {!totalError && !allocationValid && (
        <p className="results-message">
          {customAllocation.hasInvalidInput
            ? "Enter a valid amount for every manual allocation."
            : customAllocation.isOverAllocated
              ? `${formatCurrency(Math.abs(customAllocation.remainingPaise))} is over the total bill.`
              : customAllocation.unallocatedCount > 0
                ? `${formatCurrency(customAllocation.remainingPaise)} will be allocated automatically.`
                : `The shares are off by ${formatCurrency(Math.abs(mismatchPaise))}.`}
        </p>
      )}

      <div className="results-list">
        {participants.map((participant) => (
          <div className="results-row" key={participant.id}>
            <span>{participant.name}</span>
            <strong>
              {formatCurrency(sharesById.get(participant.id) ?? 0)}
            </strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export default SplitResults;
