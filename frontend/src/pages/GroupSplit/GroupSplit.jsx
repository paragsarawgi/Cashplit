
import { useMemo, useState, useEffect } from "react";
import { Link, useParams } from "react-router";
import AddRounded from "@mui/icons-material/AddRounded";
import EditRounded from "@mui/icons-material/EditRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import SaveRounded from "@mui/icons-material/SaveRounded";

import Button from "../../components/common/Button";
import useAuth from "../../hooks/useAuth";
import API_BASE_URL from "../../config/api";
import {
  formatCurrency,
  parseAmountToPaise,
} from "../../utils/billCalculations";
import { calculateSimpleGroupSplit } from "../../utils/groupCalculations";
import "./GroupSplit.css";

let idSequence = 0;

const createId = () => {
  idSequence += 1;
  return `expense-${Date.now()}-${idSequence}`;
};

// Create an individual amount
const createAmount = () => ({
  id: createId(),
  amount: "0",
});

// Create a person with one initial amount
const createParticipant = (name = "") => ({
  id: createId(),
  payer: name,
  amounts: [createAmount()],
});

function GroupSplit() {
  const { groupId } = useParams();
  const { user } = useAuth();

  const [groupName, setGroupName] = useState("Group 1");
  const [groupDescription, setGroupDescription] = useState("Sunday Dayout");
  const [participants, setParticipants] = useState(() => [
    createParticipant(""),
  ]);

  const [formError, setFormError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Load an existing group
  useEffect(() => {
    if (!groupId) {
      return undefined;
    }

    let isCurrent = true;

    const loadGroup = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/groups/${groupId}`,
          { credentials: "include" },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load this GroupSplit.",
          );
        }

        if (!isCurrent) return;

        setGroupName(data.group.name);
        setGroupDescription(data.group.description || "Sunday Dayout");

        // Group existing expenses by payer
        const groupedExpenses = new Map();

        data.expenses.forEach((expense) => {
          const payer =
            data.group.members.find(
              (member) =>
                String(member._id) === String(expense.paidBy),
            )?.name || "";

          const key = payer.trim().toLowerCase();

          if (!groupedExpenses.has(key)) {
            groupedExpenses.set(key, {
              id: createId(),
              payer,
              amounts: [],
            });
          }

          groupedExpenses.get(key).amounts.push({
            id: String(expense._id),
            amount: (expense.amountPaise / 100).toFixed(2),
          });
        });

        const loadedParticipants = Array.from(
          groupedExpenses.values(),
        );

        setParticipants(
          loadedParticipants.length > 0
            ? loadedParticipants
            : [createParticipant()],
        );

        setFormError("");
      } catch (error) {
        if (isCurrent) {
          setFormError(error.message);
        }
      }
    };

    loadGroup();

    return () => {
      isCurrent = false;
    };
  }, [groupId]);

  // Flatten individual amounts for the existing calculation utility
  const calculationExpenses = useMemo(
    () =>
      participants.flatMap((participant, index) =>
        participant.amounts.map((amount) => ({
          id: amount.id,
          amount: amount.amount,
          payer: participant.payer.trim() || `Person ${index + 1}`,
        })),
      ),
    [participants],
  );

  // Existing calculation logic remains unchanged
  const calculation = useMemo(
    () => calculateSimpleGroupSplit(calculationExpenses),
    [calculationExpenses],
  );

  // Update a person's name
  const updatePayer = (participantId, value) => {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === participantId
          ? { ...participant, payer: value }
          : participant,
      ),
    );

    setFormError("");
    setSaveMessage("");
  };

  // Update an individual amount
  const updateAmount = (participantId, amountId, value) => {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === participantId
          ? {
              ...participant,
              amounts: participant.amounts.map((amount) =>
                amount.id === amountId
                  ? { ...amount, amount: value }
                  : amount,
              ),
            }
          : participant,
      ),
    );

    setFormError("");
    setSaveMessage("");
  };

  // Add another person
  const addParticipant = () => {
    setParticipants((current) => [
      ...current,
      createParticipant(""),
    ]);
  };

  // Remove a person
  const removeParticipant = (participantId) => {
    setParticipants((current) =>
      current.length === 1
        ? current
        : current.filter(
            (participant) => participant.id !== participantId,
          ),
    );

    setFormError("");
    setSaveMessage("");
  };

  // Add another amount for a particular person
  const addAmount = (participantId) => {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === participantId
          ? {
              ...participant,
              amounts: [...participant.amounts, createAmount()],
            }
          : participant,
      ),
    );

    setFormError("");
    setSaveMessage("");
  };

  // Remove an individual amount
  const removeAmount = (participantId, amountId) => {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === participantId
          ? {
              ...participant,
              amounts:
                participant.amounts.length === 1
                  ? participant.amounts
                  : participant.amounts.filter(
                      (amount) => amount.id !== amountId,
                    ),
            }
          : participant,
      ),
    );

    setFormError("");
    setSaveMessage("");
  };

  // Reset calculator
  const resetCalculator = () => {
    setGroupName("Group 1");
    setGroupDescription("Sunday Dayout");
    setParticipants([createParticipant("")]);
    setFormError("");
    setSaveMessage("");
  };

  // Save group
  const handleSaveGroup = async () => {
    if (!user) return;

    if (!calculation.isReady || !groupName.trim()) {
      setFormError(
        "Add valid expenses from at least two people before saving.",
      );
      return;
    }

    // Aggregate all amounts belonging to the same person
    const aggregatedExpenses = new Map();

    participants.forEach((participant, index) => {
      const payer =
        participant.payer.trim() || `Person ${index + 1}`;

      const key = payer.toLowerCase();

      if (!aggregatedExpenses.has(key)) {
        aggregatedExpenses.set(key, {
          payer,
          amountPaise: 0,
        });
      }

      participant.amounts.forEach((amount) => {
        const amountPaise = parseAmountToPaise(amount.amount);

        if (amountPaise !== null && amountPaise > 0) {
          aggregatedExpenses.get(key).amountPaise += amountPaise;
        }
      });
    });

    const expensesToSave = Array.from(
      aggregatedExpenses.values(),
    ).filter((expense) => expense.amountPaise > 0);

    const memberNames = calculation.balances
      .map((balance) => balance.name)
      .filter((name) => name !== user.username);

    setIsSaving(true);
    setFormError("");
    setSaveMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/groups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",

        body: JSON.stringify({
          name: groupName.trim(),
            description: groupDescription.trim(),

          members: memberNames.map((name) => ({ name })),

          // One aggregated expense record per person
          expenses: expensesToSave.map((expense) => ({
            description: "Combined expenses",
            amountPaise: expense.amountPaise,
            payer: expense.payer,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save this GroupSplit.",
        );
      }

      setSaveMessage(
        "GroupSplit saved. You can manage it from your dashboard.",
      );
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="group-split-page">
      <header className="group-split-header">
        <div>
          <h1>Split shared expenses simply.</h1>
          <p>
            Add what was spent and who paid. Cashplit calculates
            the equal share and the fewest payments needed to
            settle up.
          </p>
        </div>

        <button
          className="outline-button"
          type="button"
          onClick={resetCalculator}
        >
          <RestartAltRounded />
          Reset
        </button>
      </header>

      <div className="group-split-content">
        <div className="group-split-input-column">
          <section className="group-card group-card--inputs">
            <div className="group-card__heading">
              <div className="section-icon">
                <GroupsRounded />
              </div>

              <div>
                <h2>
                  Participants and expenses{" "}
                  <span className="participant-count">
                    ({participants.length}{" "}
                    {participants.length === 1 ? "person" : "people"})
                  </span>
                </h2>
              </div>

              <div className="participant-section-total">
                <span>Total expenses</span>
                <strong>{formatCurrency(calculation.totalPaise)}</strong>
              </div>
            </div>

            <div className="expense-list">
              <div className="expense-list__heading">
                <span>Add each person once and enter their expenses below.</span>

                <button
                  className="outline-button"
                  type="button"
                  onClick={addParticipant}
                >
                  <AddRounded />
                  Add person
                </button>
              </div>

              {participants.map((participant, index) => {
                const participantTotal = participant.amounts.reduce(
                  (total, amount) => {
                    const paise = parseAmountToPaise(amount.amount);

                    return total + (paise !== null ? paise : 0);
                  },
                  0,
                );

                return (
                  <div
                    className="group-participant"
                    key={participant.id}
                  >
                    <div className="group-participant__header">
                      <span className="participant-avatar" aria-hidden="true">
                        {participant.payer.trim().charAt(0).toUpperCase() || "P"}
                      </span>

                      <label className="group-field group-participant__payer">
                        <span>Paid by</span>

                        <div className="participant-name-control">
                          <input
                            value={participant.payer}
                            onChange={(event) =>
                              updatePayer(participant.id, event.target.value)
                            }
                            placeholder={`Person ${index + 1}`}
                            aria-label={`Person ${index + 1} name`}
                          />

                          {participants.length > 1 && (
                            <button
                              className="group-icon-button participant-remove"
                              type="button"
                              onClick={() =>
                                removeParticipant(participant.id)
                              }
                              aria-label={`Remove person ${index + 1}`}
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </label>

                      <div className="participant-header-total">
                        <span>Total</span>
                        <strong>{formatCurrency(participantTotal)}</strong>
                      </div>
                    </div>
                    <div className="participant-amounts">
                      <div className="participant-amounts__items">
                        {participant.amounts.map((amount, amountIndex) => {
                          const parsedAmount = parseAmountToPaise(amount.amount);

                          const invalidAmount =
                            amount.amount.trim() !== "" &&
                            parsedAmount !== 0 &&
                            (parsedAmount === null || parsedAmount <= 0);

                          return (
                            <div className="participant-amount-row" key={amount.id}>
                              <label className="group-field participant-amount-field">
                                <span className="sr-only">
                                  Expense {amountIndex + 1} amount for{" "}
                                  {participant.payer || `person ${index + 1}`}
                                </span>

                                <div className="currency-input">
                                  <span>Rs.</span>
                                  <input
                                    className={
                                      amount.amount.trim() === "0"
                                        ? "is-default-amount"
                                        : ""
                                    }
                                    value={amount.amount}
                                    onFocus={(event) => {
                                      if (event.target.value === "0") {
                                        event.target.select();
                                      }
                                    }}
                                    onClick={(event) => {
                                      if (event.target.value === "0") {
                                        event.target.select();
                                      }
                                    }}
                                    onChange={(event) =>
                                      updateAmount(
                                        participant.id,
                                        amount.id,
                                        event.target.value,
                                      )
                                    }
                                    inputMode="decimal"
                                    placeholder="Amount"
                                    aria-label={`Expense ${amountIndex + 1} amount for person ${index + 1}`}
                                    aria-invalid={invalidAmount}
                                  />

                                  {participant.amounts.length > 1 && (
                                    <button
                                      className="group-icon-button participant-amount-remove"
                                      type="button"
                                      onClick={() =>
                                        removeAmount(participant.id, amount.id)
                                      }
                                      aria-label={`Remove expense ${amountIndex + 1}`}
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              </label>

                              {invalidAmount && (
                                <span className="expense-error">
                                  Enter a valid amount.
                                </span>
                              )}
                            </div>
                          );
                        })}

                        <button
                          className="participant-add-expense"
                          type="button"
                          onClick={() => addAmount(participant.id)}
                          aria-label="Add another amount"
                          title="Add another amount"
                        >
                          <AddRounded />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="group-input-hint">
              Each unique person is treated as one participant in the split.
            </p>
          </section>
        </div>

        {/* Calculation results */}
        <section className="group-results-card">
          <div className="group-results-details">
            <label className="group-field results-edit-field">
              <span>Group name</span>
              <div className="results-edit-control">
                <input
                  value={groupName}
                  onChange={(event) =>
                    setGroupName(event.target.value)
                  }
                  maxLength={80}
                />
                <EditRounded aria-hidden="true" />
              </div>
            </label>

            <label className="group-field results-edit-field">
              <span>Description</span>
              <div className="results-edit-control results-edit-control--textarea">
                <textarea
                  value={groupDescription}
                  onChange={(event) =>
                    setGroupDescription(event.target.value)
                  }
                  maxLength={240}
                  rows={2}
                />
                <EditRounded aria-hidden="true" />
              </div>
            </label>
          </div>

          <div className="results-card__header">
            <div>
              <h2>{groupName.trim() || "Group 1"}</h2>
            </div>

            <strong className="results-total">
              {formatCurrency(calculation.totalPaise)}
            </strong>
          </div>

          {!calculation.isReady ? (
            <p className="results-empty">
              {calculation.invalidExpenseIds.length > 0
                ? "Complete or remove invalid expense rows to see the summary."
                : !calculation.hasEnoughParticipants
                  ? "Add valid expenses from at least two people to calculate balances."
                  : "Add an expense to see the summary."}
            </p>
          ) : (
            <>
              <div className="balance-table">
                <div className="balance-table__head">
                  <span>Participant</span>
                  <span>Paid / fair share</span>
                  <span>Balance</span>
                </div>

                {calculation.balances.map((balance) => (
                  <div
                    className="balance-table__row"
                    key={balance.name}
                  >
                    <strong>{balance.name}</strong>

                    <span>
                      {formatCurrency(balance.totalPaid)} /{" "}
                      {formatCurrency(balance.fairSharePaise)}
                    </span>

                    <span
                      className={
                        balance.netBalance >= 0
                          ? "is-positive"
                          : "is-negative"
                      }
                    >
                      {balance.netBalance >= 0 ? "+" : "-"}
                      {formatCurrency(
                        Math.abs(balance.netBalance),
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="settlement-summary">
                <h3>Suggested settlements</h3>

                {calculation.settlements.length === 0 ? (
                  <p>Everyone is settled up.</p>
                ) : (
                  calculation.settlements.map((settlement) => (
                    <div
                      className="settlement-row"
                      key={`${settlement.from}-${settlement.to}`}
                    >
                      <span>
                        <strong>{settlement.from}</strong> pays{" "}
                        <strong>{settlement.to}</strong>
                      </span>

                      <strong>
                        {formatCurrency(settlement.amountPaise)}
                      </strong>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </section>

        {!user ? (
          <p className="group-login-prompt">
            Want to save this GroupSplit and access it later?{" "}
            <Link to="/login">Log in</Link> or{" "}
            <Link to="/signup">create an account</Link>.
          </p>
        ) : (
          <div className="group-save-area">
            <Button
              onClick={handleSaveGroup}
              disabled={isSaving}
            >
              <SaveRounded />
              {isSaving ? "Saving..." : "Save GroupSplit"}
            </Button>

            <span>Save this group to your dashboard.</span>
          </div>
        )}

        {formError && (
          <p className="form-message form-message--error">
            {formError}
          </p>
        )}

        {saveMessage && (
          <p className="form-message form-message--success">
            {saveMessage}
          </p>
        )}
      </div>
    </main>
  );
}

export default GroupSplit;
