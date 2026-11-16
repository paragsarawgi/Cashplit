import { useRef, useState } from "react";
import PublicNavbar from "../../components/layouts/PublicNavbar";
import Button from "../../components/common/Button";
import Expenses from "./Expenses";
import Participants from "./Participants";
import SplitMode from "./SplitMode";
import SplitResults from "./SplitResults";
import {
  calculateCustomShares,
  calculateEqualShares,
  calculateExpenseTotal,
  parseAmountToPaise,
} from "../../utils/billCalculations";
import "./BillSplit.css";

let idSequence = 0;
const createId = (prefix) => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  idSequence += 1;
  return `${prefix}-${Date.now()}-${idSequence}`;
};

const createExpense = (number) => ({
  id: createId("expense"),
  defaultDescription: `Expense ${number}`,
  description: "",
  amount: "",
});

const createParticipant = (name, isCreator = false) => ({
  id: isCreator ? "creator" : createId("participant"),
  name,
  isCreator,
});

const createInitialParticipants = () => [
  createParticipant("Me", true),
];

function BillSplit() {
  const expenseSequence = useRef(1);
  const [expenses, setExpenses] = useState(() => [createExpense(1)]);
  const [participants, setParticipants] = useState(createInitialParticipants);
  const [mode, setMode] = useState("equal");
  const [manualShares, setManualShares] = useState({});
  const [resetKey, setResetKey] = useState(0);

  const totalPaise = calculateExpenseTotal(expenses);
  const equalShares = calculateEqualShares(
    participants.map((participant) => participant.id),
    totalPaise,
  );
  const customAllocation = calculateCustomShares(
    participants,
    manualShares,
    totalPaise,
  );
  const hasInvalidExpense = expenses.some(
    (expense) =>
      expense.amount.trim() !== "" &&
      parseAmountToPaise(expense.amount) === null,
  );
  const totalError =
    hasInvalidExpense
      ? "Fix invalid expense amounts before calculating shares."
      : totalPaise <= 0
        ? "Add at least one expense with a valid amount."
        : null;
  const allocationValid =
    !totalError &&
    (mode === "equal" || customAllocation.isValid);
  const shares = mode === "equal" ? equalShares : customAllocation.shares;

  const handleExpenseChange = (expenseId, field, value) => {
    setExpenses((current) =>
      current.map((expense) =>
        expense.id === expenseId ? { ...expense, [field]: value } : expense,
      ),
    );
  };

  const handleAddExpense = () => {
    const nextNumber = expenseSequence.current + 1;
    expenseSequence.current = nextNumber;
    setExpenses((current) => [...current, createExpense(nextNumber)]);
  };

  const handleRemoveExpense = (expenseId) => {
    setExpenses((current) =>
      current.filter((expense) => expense.id !== expenseId),
    );
  };

  const handleAddParticipant = () => {
    const existingNumbers = participants
      .map((participant) => participant.name.match(/^Person (\d+)$/i))
      .filter(Boolean)
      .map((match) => Number(match[1]));
    const nextNumber = existingNumbers.length
      ? Math.max(...existingNumbers) + 1
      : 1;

    setParticipants((current) => [
      ...current,
      createParticipant(`Person ${nextNumber}`),
    ]);
    return null;
  };

  const handleRemoveParticipant = (participantId) => {
    setParticipants((current) =>
      current.filter((participant) => participant.id !== participantId),
    );
    setManualShares((current) => {
      const next = { ...current };
      delete next[participantId];
      return next;
    });
  };

  const handleNameChange = (participantId, value) => {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === participantId
          ? { ...participant, name: value }
          : participant,
      ),
    );
  };

  const handleCustomShareChange = (participantId, value) => {
    setManualShares((current) => {
      if (value.trim() === "") {
        const next = { ...current };
        delete next[participantId];
        return next;
      }

      return { ...current, [participantId]: value };
    });
  };

  const handleReset = () => {
    expenseSequence.current = 1;
    setExpenses([createExpense(1)]);
    setParticipants(createInitialParticipants());
    setMode("equal");
    setManualShares({});
    setResetKey((current) => current + 1);
  };

  return (
    <>
      <PublicNavbar />
      <main className="bill-split-page">
        <header className="bill-split-intro container">
          <div>
            {/* <p className="bill-split-intro__eyebrow">BillSplit</p> */}
            <h1>Split a bill. Keep it simple.</h1>
            <p>
              Add the expenses, add your people, and let Cashplit do the math.
              No sign-up, no app install required.
            </p>
          </div>
          <Button variant="secondary" onClick={handleReset}>
            Reset calculator
          </Button>
        </header>

        <div className="bill-split-layout container">
          <div className="bill-split-column">
            <Expenses
              expenses={expenses}
              onAddExpense={handleAddExpense}
              onChange={handleExpenseChange}
              onRemove={handleRemoveExpense}
            />
            <Participants
              key={resetKey}
              participants={participants}
              mode={mode}
              manualShares={manualShares}
              customAllocation={customAllocation}
              equalShares={equalShares}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
              onNameChange={handleNameChange}
              onCustomShareChange={handleCustomShareChange}
            />
          </div>

          <div className="bill-split-column bill-split-column--results">
            <SplitMode mode={mode} onModeChange={setMode} />
            <SplitResults
              participants={participants}
              totalPaise={totalPaise}
              shares={shares}
              allocationValid={allocationValid}
              customAllocation={customAllocation}
              totalError={totalError}
            />
          </div>
        </div>
      </main>
    </>
  );
}

export default BillSplit;
