import { useMemo, useState } from "react";
import { useEffect } from "react";
import { Link, useParams } from "react-router";
import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import SaveRounded from "@mui/icons-material/SaveRounded";
import Button from "../../components/common/Button";
import useAuth from "../../hooks/useAuth";
import API_BASE_URL from "../../config/api";
import { formatCurrency, parseAmountToPaise } from "../../utils/billCalculations";
import { calculateSimpleGroupSplit } from "../../utils/groupCalculations";
import "./GroupSplit.css";

let idSequence = 0;
const createId = () => {
  idSequence += 1;
  return `expense-${Date.now()}-${idSequence}`;
};

const createExpense = () => ({
  id: createId(),
  amount: "",
  payer: "",
});

function GroupSplit() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const [groupName, setGroupName] = useState("Group 1");
  const [expenses, setExpenses] = useState(() => [createExpense()]);
  const [formError, setFormError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!groupId) {
      return undefined;
    }

    let isCurrent = true;
    const loadGroup = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/groups/${groupId}`, {
          credentials: "include",
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Unable to load this GroupSplit.");
        }
        if (!isCurrent) {
          return;
        }
        setGroupName(data.group.name);
        setExpenses(
          data.expenses.map((expense) => ({
            id: String(expense._id),
            amount: (expense.amountPaise / 100).toFixed(2),
            payer:
              data.group.members.find(
                (member) => String(member._id) === String(expense.paidBy),
              )?.name || "",
          })),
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

  const calculation = useMemo(
    () => calculateSimpleGroupSplit(expenses),
    [expenses],
  );

  const updateExpense = (expenseId, field, value) => {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === expenseId ? { ...expense, [field]: value } : expense,
      ),
    );
    setFormError("");
    setSaveMessage("");
  };

  const addExpense = () => {
    setExpenses((current) => [...current, createExpense()]);
  };

  const removeExpense = (expenseId) => {
    setExpenses((current) =>
      current.length === 1
        ? current
        : current.filter((expense) => expense.id !== expenseId),
    );
  };

  const resetCalculator = () => {
    setGroupName("Group 1");
    setExpenses([createExpense()]);
    setFormError("");
    setSaveMessage("");
  };

  const handleSaveGroup = async () => {
    if (!user) return;
    if (!calculation.isReady || !groupName.trim()) {
      setFormError("Add valid expenses from at least two people before saving.");
      return;
    }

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
          members: memberNames.map((name) => ({ name })),
          expenses: expenses.map((expense, index) => ({
            description: `Expense ${index + 1}`,
            amountPaise: parseAmountToPaise(expense.amount),
            payer: expense.payer.trim(),
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to save this GroupSplit.");
      }
      setSaveMessage("GroupSplit saved. You can manage it from your dashboard.");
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
            Add what was spent and who paid. Cashplit calculates the equal
            share and the fewest payments needed to settle up.
          </p>
        </div>
        <button className="outline-button" type="button" onClick={resetCalculator}>
          <RestartAltRounded />
          Reset
        </button>
      </header>

      <div className="group-split-content">
        <section className="group-card group-card--inputs">
          <div className="group-card__heading">
            <div className="section-icon"><ReceiptLongRounded /></div>
            <div>
              <h2>Expense details</h2>
            </div>
          </div>

          <label className="group-field group-name-field">
            <span>Group name</span>
            <input
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              maxLength={80}
            />
          </label>

          <div className="expense-list">
            <div className="expense-list__heading">
              <span>Expenses</span>
              <button className="outline-button" type="button" onClick={addExpense}>
                <AddRounded /> Add expense
              </button>
            </div>
            {expenses.map((expense, index) => {
              const invalidAmount =
                expense.amount.trim() !== "" &&
                (!parseAmountToPaise(expense.amount) ||
                  parseAmountToPaise(expense.amount) <= 0);
              const invalidPayer =
                expense.payer.trim() === "" && expense.amount.trim() !== "";

              return (
                <div className="group-expense-row" key={expense.id}>
                  <span className="expense-number">{index + 1}</span>
                  <label className="group-field">
                    <span className="sr-only">Amount for expense {index + 1}</span>
                    <div className="currency-input">
                      <span>Rs.</span>
                      <input
                        value={expense.amount}
                        onChange={(event) => updateExpense(expense.id, "amount", event.target.value)}
                        inputMode="decimal"
                        placeholder="Amount"
                        aria-label={`Amount for expense ${index + 1}`}
                      />
                    </div>
                  </label>
                  <label className="group-field">
                    <span className="sr-only">Paid by for expense {index + 1}</span>
                    <input
                      value={expense.payer}
                      onChange={(event) => updateExpense(expense.id, "payer", event.target.value)}
                      placeholder="Paid by (name)"
                      aria-label={`Paid by for expense ${index + 1}`}
                    />
                  </label>
                  {expenses.length > 1 && (
                    <button
                      className="group-icon-button"
                      type="button"
                      onClick={() => removeExpense(expense.id)}
                      aria-label={`Remove expense ${index + 1}`}
                    >
                      <DeleteOutlineRounded />
                    </button>
                  )}
                  {(invalidAmount || invalidPayer) && (
                    <span className="expense-error">
                      {invalidAmount ? "Enter a valid amount." : "Enter a payer name."}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <p className="group-input-hint">
            Each unique payer is treated as a participant. Add every person who
            should share the total at least once.
          </p>
        </section>

        <section className="group-results-card">
          <div className="results-card__header">
            <div>
              <h2>{groupName.trim() || "Group 1"}</h2>
            </div>
            <strong className="results-total">{formatCurrency(calculation.totalPaise)}</strong>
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
                  <div className="balance-table__row" key={balance.name}>
                    <strong>{balance.name}</strong>
                    <span>
                      {formatCurrency(balance.totalPaid)} / {formatCurrency(balance.fairSharePaise)}
                    </span>
                    <span className={balance.netBalance >= 0 ? "is-positive" : "is-negative"}>
                      {balance.netBalance >= 0 ? "+" : "-"}{formatCurrency(Math.abs(balance.netBalance))}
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
                    <div className="settlement-row" key={`${settlement.from}-${settlement.to}`}>
                      <span><strong>{settlement.from}</strong> pays <strong>{settlement.to}</strong></span>
                      <strong>{formatCurrency(settlement.amountPaise)}</strong>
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
            <Link to="/login">Log in</Link> or <Link to="/signup">create an account</Link>.
          </p>
        ) : (
          <div className="group-save-area">
            <Button onClick={handleSaveGroup} disabled={isSaving}>
              <SaveRounded /> {isSaving ? "Saving..." : "Save GroupSplit"}
            </Button>
            <span>Save this group to your dashboard.</span>
          </div>
        )}
        {formError && <p className="form-message form-message--error">{formError}</p>}
        {saveMessage && <p className="form-message form-message--success">{saveMessage}</p>}
      </div>
    </main>
  );
}

export default GroupSplit;
