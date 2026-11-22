import { useEffect, useRef } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import {
  calculateExpenseTotal,
  formatCurrency,
  parseAmountToPaise,
} from "../../utils/billCalculations";

function Expenses({ expenses, onAddExpense, onChange, onRemove }) {
  const totalPaise = calculateExpenseTotal(expenses);
  const canRemove = expenses.length > 1;
  const listRef = useRef(null);
  const focusNewRow = useRef(false);

  // New rows are prepended, so the first row is always the one just added.
  // Only focus after an explicit "add" click, never when a saved bill loads.
  useEffect(() => {
    if (!focusNewRow.current) {
      return;
    }
    focusNewRow.current = false;
    listRef.current?.querySelector(".expense-row__description input")?.focus();
  }, [expenses.length]);

  const handleAddExpense = () => {
    focusNewRow.current = true;
    onAddExpense();
  };

  return (
    <section className="bill-card expenses" aria-labelledby="expenses-title">
      <div className="bill-card__header">
        <div className="bill-card__heading">
          <span className="bill-card__icon" aria-hidden="true">
            <ReceiptLongRounded />
          </span>
          <div className="bill-card__text">
            <h2 className="bill-card__title" id="expenses-title">
              Expenses
            </h2>
            <p className="bill-card__subtitle">
              {expenses.length} {expenses.length === 1 ? "item" : "items"}
            </p>
          </div>
        </div>
        <button
          className="bill-action"
          type="button"
          onClick={handleAddExpense}
          aria-label="Add expense"
          title="Add expense"
        >
          <AddRounded />
        </button>
      </div>

      <div className="bill-scroll" ref={listRef}>
        {expenses.map((expense) => {
          const displayDescription =
            expense.description.trim() || expense.defaultDescription;
          const hasInvalidAmount =
            expense.amount.trim() !== "" &&
            parseAmountToPaise(expense.amount) === null;
          const errorId = `expense-error-${expense.id}`;

          return (
            <div className="bill-row expense-row" key={expense.id}>
              <label className="bill-field expense-row__description">
                <span className="sr-only">Expense description</span>
                <input
                  className="bill-field__input"
                  type="text"
                  placeholder={expense.defaultDescription}
                  value={expense.description}
                  onChange={(event) =>
                    onChange(expense.id, "description", event.target.value)
                  }
                />
              </label>
              <label
                className={`bill-field expense-row__amount${hasInvalidAmount ? " is-invalid" : ""}`}
              >
                <span className="sr-only">Expense amount</span>
                <span className="bill-field__prefix" aria-hidden="true">
                  Rs.
                </span>
                <input
                  className="bill-field__input"
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={expense.amount}
                  onChange={(event) =>
                    onChange(expense.id, "amount", event.target.value)
                  }
                  aria-invalid={hasInvalidAmount}
                  aria-describedby={hasInvalidAmount ? errorId : undefined}
                />
              </label>
              <button
                className="bill-icon-button expense-row__remove"
                type="button"
                onClick={() => onRemove(expense.id)}
                disabled={!canRemove}
                aria-label={`Remove ${displayDescription}`}
              >
                <DeleteOutlineRounded />
              </button>
              {hasInvalidAmount && (
                <p className="bill-field-error expense-row__error" id={errorId} role="alert">
                  Use a valid amount.
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="expense-total">
        <span>Total bill</span>
        <strong>{formatCurrency(totalPaise)}</strong>
      </div>
    </section>
  );
}

export default Expenses;