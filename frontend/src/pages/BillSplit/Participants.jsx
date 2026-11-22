import { useEffect, useRef } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import { formatPaiseForInput } from "../../utils/billCalculations";

const getDisplayName = (participant) =>
  participant.name.trim() || participant.defaultName;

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
  const listRef = useRef(null);
  const focusNewRow = useRef(false);

  // New people are prepended, so the first row is the one just added. The
  // default name ("Person 2") is a placeholder, exactly like expenses, so the
  // cursor just sits in the empty field. Focus only after an explicit "add".
  useEffect(() => {
    if (!focusNewRow.current) {
      return;
    }
    focusNewRow.current = false;
    listRef.current?.querySelector(".participant-row__name input")?.focus();
  }, [participants.length]);

  const handleAddParticipant = () => {
    focusNewRow.current = true;
    onAddParticipant();
  };

  const countLabel = `${participants.length} ${participants.length === 1 ? "person" : "people"}`;

  return (
    <section className="bill-card participants" aria-labelledby="participants-title">
      <div className="bill-card__header">
        <div className="bill-card__heading">
          <span className="bill-card__icon" aria-hidden="true">
            <GroupsRounded />
          </span>
          <div className="bill-card__text">
            <h2 className="bill-card__title" id="participants-title">
              Participants
            </h2>
            <p className="bill-card__subtitle">{countLabel}</p>
          </div>
        </div>
        <button
          className="bill-action"
          type="button"
          onClick={handleAddParticipant}
          aria-label="Add person"
          title="Add person"
        >
          <AddRounded />
        </button>
      </div>

      <ul className="bill-scroll participant-list" ref={listRef}>
        {participants.map((participant) => {
          const displayName = getDisplayName(participant);
          const equalShare = equalShares.find(
            (share) => share.participantId === participant.id,
          );
          const customShare = customAllocation.shares.find(
            (share) => share.participantId === participant.id,
          );
          const isManual = Boolean(manualShares[participant.id]);

          return (
            <li className="bill-row participant-row" key={participant.id}>
              <label
                className={`bill-field participant-row__name${participant.isCreator ? " is-readonly" : ""}`}
              >
                <span className="sr-only">Participant name</span>
                <input
                  className="bill-field__input"
                  type="text"
                  value={participant.name}
                  placeholder={participant.defaultName}
                  readOnly={participant.isCreator}
                  title={displayName}
                  onChange={(event) =>
                    onNameChange(participant.id, event.target.value)
                  }
                />
                {participant.isCreator && (
                  <small className="bill-field__tag">Paid by</small>
                )}
              </label>

              {mode === "custom" ? (
                <label
                  className={`bill-field participant-row__amount${isManual ? " is-manual" : ""}`}
                >
                  <span className="sr-only">Amount owed by {displayName}</span>
                  <span className="bill-field__prefix" aria-hidden="true">
                    Rs.
                  </span>
                  <input
                    className="bill-field__input"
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
                  <small className="bill-field__tag">
                    {isManual ? "Manual" : "Auto"}
                  </small>
                </label>
              ) : (
                <label className="bill-field participant-row__amount is-static">
                  <span className="sr-only">Amount owed by {displayName}</span>
                  <span className="bill-field__prefix" aria-hidden="true">
                    Rs.
                  </span>
                  <input
                    className="bill-field__input"
                    type="text"
                    value={formatPaiseForInput(equalShare?.amountPaise ?? 0)}
                    readOnly
                    tabIndex={-1}
                    aria-readonly="true"
                  />
                </label>
              )}

              <button
                className="bill-icon-button participant-row__remove"
                type="button"
                onClick={() => onRemoveParticipant(participant.id)}
                disabled={participant.isCreator}
                aria-label={`Remove ${displayName}`}
              >
                <DeleteOutlineRounded />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default Participants;