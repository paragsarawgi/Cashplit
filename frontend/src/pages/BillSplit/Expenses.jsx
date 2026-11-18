import Button from "../../components/common/Button";
import AddRounded from "@mui/icons-material/AddRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import {
  calculateExpenseTotal,
  formatCurrency,
  parseAmountToPaise,
} from "../../utils/billCalculations";

function Expenses({ expenses, onAddExpense, onChange, onRemove }) {
  const totalPaise = calculateExpenseTotal(expenses);

  return (
    <section className="bill-card expenses" aria-labelledby="expenses-title">
      <div className="bill-card__heading">
        <div className="bill-section-heading">
          <span className="bill-section-icon" aria-hidden="true">
            <ReceiptLongRounded />
          </span>
          <h2 id="expenses-title">Expenses</h2>
        </div>
        <Button
          variant="outline"
          className="compact-button"
          onClick={onAddExpense}
        >
          <AddRounded />
          Add expense
        </Button>
      </div>

      <div className="expense-list">
        {expenses.map((expense) => {
          const displayDescription =
            expense.description.trim() || expense.defaultDescription;
          const hasInvalidAmount =
            expense.amount.trim() !== "" &&
            parseAmountToPaise(expense.amount) === null;

          return (
            <div className="expense-row" key={expense.id}>
              <label className="expense-description">
                <span className="sr-only">Expense description</span>
                <input
                  type="text"
                  placeholder={expense.defaultDescription}
                  value={expense.description}
                  onChange={(event) =>
                    onChange(expense.id, "description", event.target.value)
                  }
                />
              </label>
              <label className="expense-amount">
                <span className="sr-only">Expense amount</span>
                <span className="field__prefix" aria-hidden="true">Rs.</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={expense.amount}
                  onChange={(event) =>
                    onChange(expense.id, "amount", event.target.value)
                  }
                  aria-invalid={hasInvalidAmount}
                />
              </label>
              {expenses.length > 1 && (
                <button
                  className="icon-button"
                  type="button"
                  onClick={() => onRemove(expense.id)}
                  aria-label={`Remove ${displayDescription}`}
                >
                  ×
                </button>
              )}
              {hasInvalidAmount && (
                <span className="expense-error">Use a valid amount.</span>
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
