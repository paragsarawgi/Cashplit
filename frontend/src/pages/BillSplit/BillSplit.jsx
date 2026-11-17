import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import SaveRounded from "@mui/icons-material/SaveRounded";
import Button from "../../components/common/Button";
import useAuth from "../../hooks/useAuth";
import API_BASE_URL from "../../config/api";
import Expenses from "./Expenses";
import Participants from "./Participants";
import SplitMode from "./SplitMode";
import SplitResults from "./SplitResults";
import {
  calculateCustomShares,
  calculateEqualShares,
  calculateExpenseTotal,
  formatPaiseForInput,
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
  const { billSplitId } = useParams();
  const { user } = useAuth();
  const expenseSequence = useRef(1);
  const [expenses, setExpenses] = useState(() => [createExpense(1)]);
  const [participants, setParticipants] = useState(createInitialParticipants);
  const [mode, setMode] = useState("equal");
  const [manualShares, setManualShares] = useState({});
  const [resetKey, setResetKey] = useState(0);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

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

  useEffect(() => {
    if (!billSplitId) {
      return undefined;
    }

    let isCurrent = true;
    const loadBillSplit = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/billsplits/${billSplitId}`,
          { credentials: "include" },
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Unable to load this BillSplit.");
        }
        if (!isCurrent) {
          return;
        }

        expenseSequence.current = data.billSplit.expenses.length;
        setExpenses(
          data.billSplit.expenses.map((expense, index) => ({
            id: `saved-expense-${expense._id || index}`,
            defaultDescription: expense.description,
            description: expense.description,
            amount: formatPaiseForInput(expense.amountPaise),
          })),
        );
        const loadedParticipants = data.billSplit.participants.map(
          (participant) => createParticipant(participant.name),
        );
        setParticipants(loadedParticipants);
        setMode(data.billSplit.splitMode);
        setManualShares(
          data.billSplit.splitMode === "custom"
            ? Object.fromEntries(
                data.billSplit.participants.map((participant, index) => [
                  loadedParticipants[index].id,
                  formatPaiseForInput(participant.sharePaise),
                ]),
              )
            : {},
        );
        setLoadError("");
      } catch (error) {
        if (isCurrent) {
          setLoadError(error.message);
        }
      }
    };

    loadBillSplit();
    return () => {
      isCurrent = false;
    };
  }, [billSplitId]);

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
    setSaveMessage("");
    setSaveError("");
  };

  const handleSaveBillSplit = async () => {
    if (!user) {
      return;
    }
    if (!allocationValid || participants.some((participant) => !participant.name.trim())) {
      setSaveError("Complete the BillSplit with valid amounts and participant names before saving.");
      return;
    }

    setIsSaving(true);
    setSaveMessage("");
    setSaveError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/billsplits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: `BillSplit - ${new Date().toLocaleDateString("en-IN")}`,
          splitMode: mode,
          totalPaise,
          expenses: expenses.map((expense) => ({
            description: expense.description.trim() || expense.defaultDescription,
            amountPaise: parseAmountToPaise(expense.amount),
          })),
          participants: participants.map((participant) => ({
            name: participant.name.trim(),
            sharePaise:
              shares.find((share) => share.participantId === participant.id)
                ?.amountPaise ?? 0,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to save this BillSplit.");
      }
      setSaveMessage("BillSplit saved. You can reopen it from your dashboard.");
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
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
          <Button variant="outline" onClick={handleReset}>
            <RestartAltRounded />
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
        <div className="bill-save-area">
          {user ? (
            <Button onClick={handleSaveBillSplit} disabled={isSaving}>
              <SaveRounded />
              {isSaving ? "Saving..." : "Save BillSplit"}
            </Button>
          ) : (
            <p>
              Want to save this BillSplit?{" "}
              <Link to="/login">Log in</Link> or{" "}
              <Link to="/signup">create an account</Link>.
            </p>
          )}
          {loadError && <p className="bill-save-message bill-save-message--error">{loadError}</p>}
          {saveError && <p className="bill-save-message bill-save-message--error">{saveError}</p>}
          {saveMessage && <p className="bill-save-message bill-save-message--success">{saveMessage}</p>}
        </div>
      </main>
    </>
  );
}

export default BillSplit;
