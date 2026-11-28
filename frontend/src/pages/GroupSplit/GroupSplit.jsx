import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import AccountBalanceWalletRounded from "@mui/icons-material/AccountBalanceWalletRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import PaymentsRounded from "@mui/icons-material/PaymentsRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import SaveRounded from "@mui/icons-material/SaveRounded";

import Button from "../../components/common/Button";
import useAuth from "../../hooks/useAuth";
import API_BASE_URL from "../../config/api";
import GroupSplitShareSave from "../../components/GroupSplitShareSave";
import {
  formatCurrency,
  parseAmountToPaise,
} from "../../utils/billCalculations";
import { calculateSimpleGroupSplit } from "../../utils/groupCalculations";
import "./GroupSplit.css";

const DEFAULT_GROUP_NAME = "Group 1";
const DEFAULT_GROUP_DESCRIPTION = "Group Description";
const GROUP_NAME_MAX_LENGTH = 80;
const GROUP_DESCRIPTION_MAX_LENGTH = 240;

let idSequence = 0;

const createId = () => {
  idSequence += 1;
  return `expense-${Date.now()}-${idSequence}`;
};

// Defaults live in placeholders: `amount` / `payer` hold only what the user
// typed ("" = untouched), so typing overwrites the default instead of
// continuing it.
const createAmount = () => ({
  id: createId(),
  amount: "",
});

const createParticipant = (defaultName, payer = "") => ({
  id: createId(),
  payer,
  defaultName,
  amounts: [createAmount()],
});

const getPayerName = (participant) =>
  participant.payer.trim() || participant.defaultName;

function GroupSplit() {
  const { groupId } = useParams();
  const { user } = useAuth();

  const personSequence = useRef(1);
  const pendingFocus = useRef(null);
  const listRef = useRef(null);
  const expensesCardRef = useRef(null);
  const [expensesHeight, setExpensesHeight] = useState(null);

  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [participants, setParticipants] = useState(() => [
    createParticipant("Person 1"),
  ]);

  const [formError, setFormError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Focus a freshly added person / expense field, only after an explicit
  // "add" click (never when a saved group loads).
  useEffect(() => {
    if (!pendingFocus.current) {
      return;
    }
    const focusId = pendingFocus.current;
    pendingFocus.current = null;
    listRef.current?.querySelector(`[data-focus-id="${focusId}"]`)?.focus();
  }, [participants]);

  // Sync Group summary max-height on laptops with the Expenses card height
  useEffect(() => {
    const node = expensesCardRef.current;
    if (!node || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const updateHeight = () => {
      setExpensesHeight(Math.round(node.getBoundingClientRect().height));
    };
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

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

        setGroupName(data.group.name ?? "");
        setGroupDescription(data.group.description ?? "");

        // Index existing expenses by payer so every member (including
        // zero-payment participants) is restored as a participant.
        const expensesByPayer = new Map();

        data.expenses.forEach((expense) => {
          const payerMember = data.group.members.find(
            (member) => String(member._id) === String(expense.paidBy),
          );
          const payer = payerMember ? payerMember.name : "";
          const key = payer.trim().toLowerCase();

          if (!expensesByPayer.has(key)) {
            expensesByPayer.set(key, []);
          }

          expensesByPayer.get(key).push({
            id: String(expense._id),
            amount: (expense.amountPaise / 100).toFixed(2),
          });
        });

        const loadedParticipants = data.group.members.map(
          (member, index) => ({
            id: createId(),
            payer: member.name,
            defaultName: `Person ${index + 1}`,
            amounts: expensesByPayer.get(member.name.trim().toLowerCase()) || [],
          }),
        );

        personSequence.current = Math.max(loadedParticipants.length, 1);

        setParticipants(
          loadedParticipants.length > 0
            ? loadedParticipants
            : [createParticipant("Person 1")],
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

  // Flatten individual amounts for the existing calculation utility.
  // An untouched (empty) amount counts as 0, exactly like the old "0" default.
  // Every participant emits at least one entry so zero-payment participants
  // are always included in the split (they still owe their equal share).
  const calculationExpenses = useMemo(
    () =>
      participants.flatMap((participant) => {
        const entries = participant.amounts.map((amount) => ({
          id: amount.id,
          amount: amount.amount.trim() === "" ? "0" : amount.amount,
          payer: getPayerName(participant),
        }));
        if (entries.length === 0) {
          entries.push({
            id: participant.id,
            amount: "0",
            payer: getPayerName(participant),
          });
        }
        return entries;
      }),
    [participants],
  );

  // Existing calculation logic remains unchanged
  const calculation = useMemo(
    () => calculateSimpleGroupSplit(calculationExpenses),
    [calculationExpenses],
  );

  const clearMessages = () => {
    setFormError("");
    setSaveMessage("");
  };

  // Update a person's name
  const updatePayer = (participantId, value) => {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === participantId
          ? { ...participant, payer: value }
          : participant,
      ),
    );

    clearMessages();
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

    clearMessages();
  };

  // New people go to the top, with a stable default name ("Person N") that
  // does not shift when the list changes.
  const addParticipant = () => {
    personSequence.current += 1;
    const participant = createParticipant(`Person ${personSequence.current}`);
    pendingFocus.current = participant.id;

    setParticipants((current) => [participant, ...current]);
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

    clearMessages();
  };

  // New amounts go to the start of that person's list
  const addAmount = (participantId) => {
    const amount = createAmount();
    pendingFocus.current = amount.id;

    setParticipants((current) =>
      current.map((participant) =>
        participant.id === participantId
          ? {
              ...participant,
              amounts: [amount, ...participant.amounts],
            }
          : participant,
      ),
    );

    clearMessages();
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

    clearMessages();
  };

  // Reset calculator
  const resetCalculator = () => {
    personSequence.current = 1;
    pendingFocus.current = null;
    setGroupName("");
    setGroupDescription("");
    setParticipants([createParticipant("Person 1")]);
    clearMessages();
  };

  // Save group
  const handleSaveGroup = async () => {
    if (!user) return;

    if (!calculation.isReady) {
      setFormError(
        "Add valid expenses from at least two people before saving.",
      );
      return;
    }

    // Aggregate all amounts belonging to the same person
    const aggregatedExpenses = new Map();

    participants.forEach((participant) => {
      const payer = getPayerName(participant);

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

    const isEdit = Boolean(groupId);
    setIsSaving(true);
    setFormError("");
    setSaveMessage("");

    try {
      const url = isEdit
        ? `${API_BASE_URL}/api/groups/${groupId}`
        : `${API_BASE_URL}/api/groups`;
      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",

        body: JSON.stringify({
          name: groupName.trim() || DEFAULT_GROUP_NAME,
          description:
            groupDescription.trim() || DEFAULT_GROUP_DESCRIPTION,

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
        isEdit
          ? "GroupSplit updated."
          : "GroupSplit saved. You can manage it from your dashboard.",
      );
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const peopleLabel = `${participants.length} ${
    participants.length === 1 ? "person" : "people"
  }`;
  const paymentCount = calculation.isReady
    ? calculation.settlements.length
    : 0;
  const summarySubtitle = !calculation.isReady
    ? peopleLabel
    : paymentCount === 0
      ? `${peopleLabel}, settled up`
      : `${peopleLabel}, ${paymentCount} ${
          paymentCount === 1 ? "payment" : "payments"
        }`;

  const emptyMessage =
    calculation.invalidExpenseIds.length > 0
      ? "Complete or remove invalid expense rows to see the summary."
      : !calculation.hasEnoughParticipants
        ? "Add valid expenses from at least two people to calculate balances."
        : "Add an expense to see the summary.";

  return (
    <main className="group-split-page">
      <header className="group-split-header">
        <div className="group-split-header__text">
          <h1>Split shared expenses simply.</h1>
          <p>
            Add what was spent and who paid. Cashplit calculates the equal
            share and the fewest payments needed to settle up.
          </p>
        </div>

        <span className="group-split-header__reset">
          <Button variant="outline" onClick={resetCalculator}>
            <RestartAltRounded />
            Reset
          </Button>
        </span>
      </header>

      <div
        className="group-split-layout"
        style={
          expensesHeight
            ? { "--expenses-card-height": `${expensesHeight}px` }
            : undefined
        }
      >
        {/* Summary first: top on mobile, left on laptop */}
        <div className="group-split-column group-split-column--summary">
          <section
            className="group-card group-summary"
            aria-labelledby="group-summary-title"
          >
            <div className="group-card__header">
              <div className="group-card__heading">
                <span className="group-card__icon" aria-hidden="true">
                  <PaymentsRounded />
                </span>
                <div className="group-card__text">
                  <h2 className="group-card__title" id="group-summary-title">
                    Group summary
                  </h2>
                  <p className="group-card__subtitle">{summarySubtitle}</p>
                </div>
              </div>
              <button
                className="group-action"
                type="button"
                onClick={resetCalculator}
                aria-label="Reset GroupSplit"
                title="Reset GroupSplit"
              >
                <RestartAltRounded />
              </button>
            </div>

            <div className="group-summary__fields">
              <label className="sr-only" htmlFor="group-name">
                Group name
              </label>
              <input
                id="group-name"
                className="group-summary__input"
                type="text"
                value={groupName}
                placeholder={DEFAULT_GROUP_NAME}
                maxLength={GROUP_NAME_MAX_LENGTH}
                autoComplete="off"
                onChange={(event) => setGroupName(event.target.value)}
              />

              <label className="sr-only" htmlFor="group-description">
                Description
              </label>
              <textarea
                id="group-description"
                className="group-summary__input group-summary__input--textarea"
                value={groupDescription}
                placeholder={DEFAULT_GROUP_DESCRIPTION}
                maxLength={GROUP_DESCRIPTION_MAX_LENGTH}
                rows={2}
                onChange={(event) => setGroupDescription(event.target.value)}
              />
            </div>

            <div className="group-summary__total">
              <span>Total expenses</span>
              <strong>{formatCurrency(calculation.totalPaise)}</strong>
            </div>

            {!calculation.isReady ? (
              <p className="group-summary__status" role="status">
                {emptyMessage}
              </p>
            ) : (
              <div className="group-results-list">
                <p className="group-results-label">Suggested settlements</p>

                {calculation.settlements.length === 0 ? (
                  <p className="group-summary__status">
                    Everyone is settled up.
                  </p>
                ) : (
                  calculation.settlements.map((settlement) => {
                    const label = `${settlement.from} to ${settlement.to}`;

                    return (
                      <div
                        className="group-results-row"
                        key={`${settlement.from}-${settlement.to}`}
                      >
                        <span className="group-results-row__name" title={label}>
                          {label}
                        </span>
                        <strong>{formatCurrency(settlement.amountPaise)}</strong>
                      </div>
                    );
                  })
                )}

              </div>
            )}

            <div className="group-summary__footer">
              {calculation.isReady && (
                <GroupSplitShareSave
                  groupName={groupName}
                  defaultGroupName={DEFAULT_GROUP_NAME}
                  groupDescription={groupDescription}
                  defaultDescription={DEFAULT_GROUP_DESCRIPTION}
                  calculation={calculation}
                />
              )}
              {user ? (
                <button
                  className="group-button group-button--light"
                  type="button"
                  onClick={handleSaveGroup}
                  disabled={isSaving}
                >
                  <SaveRounded />
                  {isSaving ? "Saving..." : "Save GroupSplit"}
                </button>
              ) : (
                <p className="group-summary__login">
                  Want to save this GroupSplit and access it later?{" "}
                  <Link to="/login">Log in</Link> or{" "}
                  <Link to="/signup">create an account</Link>.
                </p>
              )}
              {formError && (
                <p
                  className="group-summary__banner group-summary__banner--error"
                  role="alert"
                >
                  {formError}
                </p>
              )}
              {saveMessage && (
                <p
                  className="group-summary__banner group-summary__banner--success"
                  role="status"
                >
                  {saveMessage}
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="group-split-column">
          <section
            ref={expensesCardRef}
            className="group-card group-expenses"
            aria-labelledby="group-expenses-title"
          >
            <div className="group-card__header">
              <div className="group-card__heading">
                <span className="group-card__icon" aria-hidden="true">
                  <ReceiptLongRounded />
                </span>
                <div className="group-card__text">
                  <h2 className="group-card__title" id="group-expenses-title">
                    Expenses
                  </h2>
                  <p className="group-card__subtitle">
                    {peopleLabel}, who paid what
                  </p>
                </div>
              </div>
              <button
                className="group-action"
                type="button"
                onClick={addParticipant}
                aria-label="Add person"
                title="Add person"
              >
                <AddRounded />
              </button>
            </div>

            <div className="group-people" ref={listRef}>
              {participants.map((participant) => {
                const payerName = getPayerName(participant);
                const participantTotal = participant.amounts.reduce(
                  (total, amount) => {
                    const paise = parseAmountToPaise(amount.amount);

                    return total + (paise !== null ? paise : 0);
                  },
                  0,
                );

                return (
                  <div className="group-person" key={participant.id}>
                    <div className="group-person__header">
                      <label className="group-field group-person__name">
                        <span className="sr-only">Paid by</span>
                        <input
                          className="group-field__input"
                          type="text"
                          value={participant.payer}
                          placeholder={participant.defaultName}
                          title={payerName}
                          autoComplete="off"
                          data-focus-id={participant.id}
                          onChange={(event) =>
                            updatePayer(participant.id, event.target.value)
                          }
                        />
                      </label>

                      <strong
                        className="group-person__total"
                        title="Total paid by this person"
                      >
                        {formatCurrency(participantTotal)}
                      </strong>

                      <button
                        className="group-action"
                        type="button"
                        onClick={() => addAmount(participant.id)}
                        aria-label={`Add expense for ${payerName}`}
                        title="Add expense"
                      >
                        <AddRounded />
                      </button>

                      <button
                        className="group-icon-button"
                        type="button"
                        onClick={() => removeParticipant(participant.id)}
                        disabled={participants.length === 1}
                        aria-label={`Remove ${payerName}`}
                      >
                        <DeleteOutlineRounded />
                      </button>
                    </div>

                    <div className="group-amounts">
                      {participant.amounts.map((amount, amountIndex) => {
                        const parsedAmount = parseAmountToPaise(amount.amount);

                        const invalidAmount =
                          amount.amount.trim() !== "" &&
                          parsedAmount !== 0 &&
                          (parsedAmount === null || parsedAmount <= 0);
                        const errorId = `amount-error-${amount.id}`;

                        return (
                          <div className="group-amount" key={amount.id}>
                            <label
                              className={`group-field group-field--amount${invalidAmount ? " is-invalid" : ""}`}
                            >
                              <span className="sr-only">
                                Expense {amountIndex + 1} amount for {payerName}
                              </span>
                              <span
                                className="group-field__prefix"
                                aria-hidden="true"
                              >
                                Rs.
                              </span>
                              <input
                                className="group-field__input"
                                type="text"
                                inputMode="decimal"
                                value={amount.amount}
                                placeholder="0.00"
                                autoComplete="off"
                                data-focus-id={amount.id}
                                aria-invalid={invalidAmount}
                                aria-describedby={
                                  invalidAmount ? errorId : undefined
                                }
                                onChange={(event) =>
                                  updateAmount(
                                    participant.id,
                                    amount.id,
                                    event.target.value,
                                  )
                                }
                              />
                              <button
                                className="group-icon-button"
                                type="button"
                                onClick={() =>
                                  removeAmount(participant.id, amount.id)
                                }
                                disabled={participant.amounts.length === 1}
                                aria-label={`Remove expense ${amountIndex + 1} for ${payerName}`}
                              >
                                <DeleteOutlineRounded />
                              </button>
                            </label>

                            {invalidAmount && (
                              <p
                                className="group-field-error"
                                id={errorId}
                                role="alert"
                              >
                                Enter a valid amount.
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="group-hint">
              Each unique person is treated as one participant in the split.
            </p>
          </section>
        </div>

        <section
          className="group-card group-balances"
          aria-labelledby="group-balances-title"
        >
            <div className="group-card__header">
              <div className="group-card__heading">
                <span className="group-card__icon" aria-hidden="true">
                  <AccountBalanceWalletRounded />
                </span>
                <div className="group-card__text">
                  <h2 className="group-card__title" id="group-balances-title">
                    Balances
                  </h2>
                  <p className="group-card__subtitle">Paid &amp; who pays whom</p>
                </div>
              </div>
            </div>

            {!calculation.isReady ? (
              <p className="group-balances__empty" role="status">
                Add valid expenses from at least two people to see balances.
              </p>
            ) : (
              <div className="group-balances-grid">
                {calculation.balances.map((balance) => {
                  const isCredit = balance.netBalance > 0;
                  const isSettled = balance.netBalance === 0;
                  const outgoing = calculation.settlements.filter(
                    (s) => s.from === balance.name,
                  );
                  const incoming = calculation.settlements.filter(
                    (s) => s.to === balance.name,
                  );

                  return (
                    <article className="group-balance-card" key={balance.name}>
                      <div className="group-balance-card__top">
                        <span
                          className="group-balance-avatar"
                          aria-hidden="true"
                        >
                          {balance.name?.[0]?.toUpperCase() || "?"}
                        </span>
                        <strong
                          className="group-balance-card__name"
                          title={balance.name}
                        >
                          {balance.name}
                        </strong>
                      </div>

                      <div className="group-balance-card__mid">
                        <span className="group-balance-card__paid">
                          Paid <strong>{formatCurrency(balance.totalPaid)}</strong>
                        </span>
                        <div
                          className={`group-balance-pill ${
                            isSettled
                              ? "is-settled"
                              : isCredit
                                ? "is-credit"
                                : "is-debt"
                          }`}
                        >
                          <span className="group-balance-pill__label">
                            {isSettled
                              ? "Settled"
                              : isCredit
                                ? "Receives"
                                : "Pays"}
                          </span>
                          <strong>
                            {formatCurrency(Math.abs(balance.netBalance))}
                          </strong>
                        </div>
                      </div>

                      <div className="group-balance-card__transfers">
                        {outgoing.length > 0 ? (
                          outgoing.map((s, idx) => (
                            <div
                              className="group-balance-transfer is-outgoing"
                              key={`${s.to}-${idx}`}
                              title={`Pay ${formatCurrency(s.amountPaise)} to ${s.to}`}
                            >
                              <span>Pay {s.to}</span>
                              <strong>{formatCurrency(s.amountPaise)}</strong>
                            </div>
                          ))
                        ) : incoming.length > 0 ? (
                          incoming.map((s, idx) => (
                            <div
                              className="group-balance-transfer is-incoming"
                              key={`${s.from}-${idx}`}
                              title={`From ${s.from}: ${formatCurrency(s.amountPaise)}`}
                            >
                              <span>From {s.from}</span>
                              <strong>{formatCurrency(s.amountPaise)}</strong>
                            </div>
                          ))
                        ) : (
                          <div className="group-balance-transfer is-settled">
                            <span>All settled up</span>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
      </div>
    </main>
  );
}

export default GroupSplit;