import { Link } from "react-router";
import PaymentsRounded from "@mui/icons-material/PaymentsRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import SaveRounded from "@mui/icons-material/SaveRounded";
import { formatCurrency } from "../../utils/billCalculations";
import BillSplitShareSave from "../../components/BillSplitShareSave";

// Keep in sync with the maxlength on the BillSplit schema's title field.
const TITLE_MAX_LENGTH = 80;

function getStatusMessage({
  totalError,
  allocationValid,
  customAllocation,
  mismatchPaise,
}) {
  if (totalError) {
    return totalError;
  }
  if (allocationValid) {
    return "";
  }
  if (customAllocation.hasInvalidInput) {
    return "Enter a valid amount for every manual allocation.";
  }
  if (customAllocation.isOverAllocated) {
    return `${formatCurrency(Math.abs(customAllocation.remainingPaise))} is over the total bill.`;
  }
  if (customAllocation.unallocatedCount > 0) {
    return `${formatCurrency(customAllocation.remainingPaise)} will be allocated automatically.`;
  }
  return `The shares are off by ${formatCurrency(Math.abs(mismatchPaise))}.`;
}

function SplitResults({
  participants,
  mode,
  totalPaise,
  shares,
  allocationValid,
  customAllocation,
  totalError,
  title,
  defaultTitle,
  onTitleChange,
  onReset,
  canSave,
  isSaving,
  onSave,
  saveMessage,
  saveError,
}) {
  const sharesById = new Map(
    shares.map((share) => [share.participantId, share.amountPaise]),
  );
  const allocationTotal = shares.reduce(
    (total, share) => total + share.amountPaise,
    0,
  );
  const statusMessage = getStatusMessage({
    totalError,
    allocationValid,
    customAllocation,
    mismatchPaise: totalPaise - allocationTotal,
  });
  const peopleLabel = participants.length === 1 ? "person" : "people";
  // The person who paid ("Paid by") is who everyone else settles up with.
  const payer = participants.find((participant) => participant.isCreator);

  return (
    <section className="bill-card bill-summary" aria-labelledby="results-title">
      <div className="bill-card__header">
        <div className="bill-card__heading">
          <span className="bill-card__icon" aria-hidden="true">
            <PaymentsRounded />
          </span>
          <div className="bill-card__text">
            <h2 className="bill-card__title" id="results-title">
              Split summary
            </h2>
            <p className="bill-card__subtitle">
              {participants.length} {peopleLabel},{" "}
              {mode === "equal" ? "split equally" : "custom split"}
            </p>
          </div>
        </div>
        <button
          className="bill-action"
          type="button"
          onClick={onReset}
          aria-label="Reset BillSplit"
          title="Reset BillSplit"
        >
          <RestartAltRounded />
        </button>
      </div>

      <div className="bill-summary__title-field">
        <label className="sr-only" htmlFor="bill-title">
          Bill title
        </label>
        <input
          id="bill-title"
          className="bill-summary__title-input"
          type="text"
          value={title}
          placeholder={defaultTitle}
          maxLength={TITLE_MAX_LENGTH}
          autoComplete="off"
          onChange={(event) => onTitleChange(event.target.value)}
        />
      </div>

      <div className="bill-summary__total">
        <span>Total bill</span>
        <strong>{formatCurrency(totalPaise)}</strong>
      </div>

      {statusMessage && (
        <p className="bill-summary__status" role="status">
          {statusMessage}
        </p>
      )}

      <div className="results-list">
        {participants.map((participant) => {
          // "X to Y": X owes Y. The payer owes nobody, so their own share is
          // labelled as such and the rows still add up to the total. A loaded
          // bill has no payer on record, so it falls back to plain names.
          const label = !payer
            ? participant.name
            : participant.id === payer.id
              ? `${participant.name} (own share)`
              : `${participant.name} to ${payer.name}`;

          return (
            <div className="results-row" key={participant.id}>
              <span className="results-row__name" title={label}>
                {label}
              </span>
              <strong>
                {formatCurrency(sharesById.get(participant.id) ?? 0)}
              </strong>
            </div>
          );
        })}
      </div>

      <div className="bill-summary__footer">
        {allocationValid && (
          <BillSplitShareSave
            title={title}
            defaultTitle={defaultTitle}
            totalPaise={totalPaise}
            participants={participants}
            shares={shares}
            allocationValid={allocationValid}
          />
        )}
        {canSave ? (
          <button
            className="bill-button bill-button--light"
            type="button"
            onClick={onSave}
            disabled={isSaving}
          >
            <SaveRounded />
            {isSaving ? "Saving..." : "Save BillSplit"}
          </button>
        ) : (
          <p className="bill-summary__login">
            Want to save this BillSplit? <Link to="/login">Log in</Link> or{" "}
            <Link to="/signup">create an account</Link>.
          </p>
        )}
        {saveError && (
          <p className="bill-summary__banner bill-summary__banner--error" role="alert">
            {saveError}
          </p>
        )}
        {saveMessage && (
          <p className="bill-summary__banner bill-summary__banner--success" role="status">
            {saveMessage}
          </p>
        )}
      </div>
    </section>
  );
}

export default SplitResults;