import { useState } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import Button from "../../components/common/Button";
import {
  formatCurrency,
  formatPaiseForInput,
} from "../../utils/billCalculations";

function Participants({
  participants,
  mode,
  manualShares,
  customAllocation,
  equalShares,
  onAddParticipant,
  onRemoveParticipant,
  onNameChange,
  onCustomShareChange,
}) {
  const [error, setError] = useState("");
  const [isExpanded, setIsExpanded] = useState(true);

  const participantSummary = participants
    .slice(0, 3)
    .map((participant) => participant.name || "Unnamed person")
    .join(", ");
  const remainingCount = participants.length - 3;

  const handleAddParticipant = () => {
    const result = onAddParticipant();
    setError(result ?? "");
  };

  return (
    <section
      className={`bill-card participants${isExpanded ? "" : " is-collapsed"}`}
      aria-labelledby="participants-title"
    >
      <div className="bill-card__heading">
        <div className="bill-section-heading">
          <span className="bill-section-icon" aria-hidden="true">
            <GroupsRounded />
          </span>
          <h2 id="participants-title">
            Participants <span className="participant-count">({participants.length} people)</span>
          </h2>
        </div>
        <div className="participant-actions">
          <button
            className="participant-toggle"
            type="button"
            aria-controls="participants-list"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((current) => !current)}
          >
            <span>{isExpanded ? "Collapse" : "View Participants"}</span>
            <span
              className={`participant-toggle__arrow${isExpanded ? " is-expanded" : ""}`}
              aria-hidden="true"
            />
          </button>
          <Button
            variant="outline"
            className="compact-button"
            onClick={handleAddParticipant}
          >
            <AddRounded />
            Add person
          </Button>
        </div>
      </div>
      <p className="participant-hint">
        Add everyone who should be included in the split.
      </p>
      {error && <p className="field-error" role="alert">{error}</p>}
      {!isExpanded && (
        <p className="participant-summary">
          {participantSummary}
          {remainingCount > 0 && ` and ${remainingCount} others`}
        </p>
      )}

      <ul className="participant-list" id="participants-list">
        {participants.map((participant) => {
          const equalShare = equalShares.find(
            (share) => share.participantId === participant.id,
          );
          const customShare = customAllocation.shares.find(
            (share) => share.participantId === participant.id,
          );
          const isManual = Boolean(manualShares[participant.id]);

          return (
            <li className="participant-row" key={participant.id}>
              <span className="participant-avatar" aria-hidden="true">
                {participant.name.charAt(0).toUpperCase()}
              </span>
              <label className="participant-name-input">
                <span className="sr-only">Participant name</span>
                <input
                  type="text"
                  value={participant.name}
                  disabled={participant.isCreator}
                  onChange={(event) =>
                    onNameChange(participant.id, event.target.value)
                  }
                />
                {participant.isCreator && (
                  <small className="paid-by-label">(Paid by)</small>
                )}
              </label>

              {mode === "custom" ? (
                <label className={`participant-amount${isManual ? " is-manual" : ""}`}>
                  <span className="sr-only">
                    Amount owed by {participant.name}
                  </span>
                  <span className="field__prefix" aria-hidden="true">Rs.</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={
                      isManual
                        ? manualShares[participant.id]
                        : formatPaiseForInput(customShare?.amountPaise ?? 0)
                    }
                    onChange={(event) =>
                      onCustomShareChange(participant.id, event.target.value)
                    }
                  />
                  <small>{isManual ? "Manual" : "Auto"}</small>
                </label>
              ) : (
                <span className="participant-share">
                  {formatCurrency(equalShare?.amountPaise ?? 0)}
                </span>
              )}

              {!participant.isCreator && (
                <button
                  className="icon-button"
                  type="button"
                  onClick={() => onRemoveParticipant(participant.id)}
                  aria-label={`Remove ${participant.name}`}
                >
                  ×
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default Participants;
