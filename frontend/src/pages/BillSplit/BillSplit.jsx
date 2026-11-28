import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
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

const TITLE_PREFIX = "BillSplit";
const TITLE_PATTERN = /^BillSplit\s*(\d+)$/i;

// highest existing "BillSplit N" + 1 (not count + 1): after deleting #2 of
// [1, 2, 3], count + 1 would hand out a duplicate "BillSplit 3".
const getNextTitleNumber = (billSplits) =>
  billSplits.reduce((highest, billSplit) => {
    const match = TITLE_PATTERN.exec((billSplit.title ?? "").trim());
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0) + 1;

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

// Same pattern as expenses: `name` is what the user typed ("" = still on the
// default, which the input shows as a placeholder), `defaultName` is the
// fallback label.
const createParticipant = ({ name = "", defaultName, isCreator = false }) => ({
  id: isCreator ? "creator" : createId("participant"),
  name,
  defaultName,
  isCreator,
});

const getParticipantName = (participant) =>
  participant.name.trim() || participant.defaultName;

// The payer row shows the logged-in user's name, or "Me" for guests.
// Adjust the fields to match what your auth context returns.
const getCreatorName = (user) =>
  [user?.username, user?.name, user?.fullName]
    .find((value) => typeof value === "string" && value.trim())
    ?.trim() || "Me";

const createInitialParticipants = () => [
  createParticipant({ name: "Me", defaultName: "Me", isCreator: true }),
];

function BillSplit() {
  const { billSplitId } = useParams();
  const { user } = useAuth();
  const isLoggedIn = Boolean(user);
  const expenseSequence = useRef(1);
  const [expenses, setExpenses] = useState(() => [createExpense(1)]);
  const [participants, setParticipants] = useState(createInitialParticipants);
  const [mode, setMode] = useState("equal");
  const [manualShares, setManualShares] = useState({});
  const [resetKey, setResetKey] = useState(0);
  const [title, setTitle] = useState("");
  const [originalTitle, setOriginalTitle] = useState("");
  const [nextTitleNumber, setNextTitleNumber] = useState(1);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Empty `title` means "use the auto title". It is shown as a placeholder, so
  // the async fetch below can never overwrite something the user already typed.
  const defaultTitle = `${TITLE_PREFIX} ${isLoggedIn ? nextTitleNumber : 1}`;

  // Everything outside the name inputs (results, shares, save payload) sees
  // the effective name, so an untouched "Person 2" still counts as a name.
  const creatorName = getCreatorName(user);
  const namedParticipants = participants.map((participant) =>
    participant.isCreator
      ? { ...participant, name: creatorName, defaultName: creatorName }
      : participant,
  );
  const resolvedParticipants = namedParticipants.map((participant) => ({
    ...participant,
    name: getParticipantName(participant),
  }));

  const totalPaise = calculateExpenseTotal(expenses);
  const equalShares = calculateEqualShares(
    participants.map((participant) => participant.id),
    totalPaise,
  );
  const customAllocation = calculateCustomShares(
    resolvedParticipants,
    manualShares,
    totalPaise,
  );
  const hasInvalidExpense = expenses.some(
    (expense) =>
      expense.amount.trim() !== "" &&
      parseAmountToPaise(expense.amount) === null,
  );
  const totalError = hasInvalidExpense
    ? "Fix invalid expense amounts before calculating shares."
    : totalPaise <= 0
      ? "Add at least one expense with a valid amount."
      : null;
  const allocationValid =
    !totalError && (mode === "equal" || customAllocation.isValid);
  const shares = mode === "equal" ? equalShares : customAllocation.shares;

  // NOTE: adjust the URL / response key to match what DashboardOverview uses
  // to list the user's BillSplits.
  const loadNextTitleNumber = useCallback(async () => {
    if (!isLoggedIn) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/billsplits`, {
        credentials: "include",
      });
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      setNextTitleNumber(
        getNextTitleNumber(Array.isArray(data.billSplits) ? data.billSplits : []),
      );
    } catch {
      // Non-critical: keep the previous default title.
    }
  }, [isLoggedIn]);

  useEffect(() => {
    loadNextTitleNumber();
  }, [loadNextTitleNumber]);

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
        setTitle(data.billSplit.title ?? "");
        setOriginalTitle(data.billSplit.title ?? "");
        setExpenses(
          data.billSplit.expenses.map((expense, index) => ({
            id: `saved-expense-${expense._id || index}`,
            defaultDescription: expense.description,
            description: expense.description,
            amount: formatPaiseForInput(expense.amountPaise),
          })),
        );
        const loadedParticipants = data.billSplit.participants.map(
          (participant) =>
            createParticipant({
              name: participant.name,
              defaultName: participant.name,
            }),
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

  // New items are prepended so they appear right under the section header.
  const handleAddExpense = () => {
    const nextNumber = expenseSequence.current + 1;
    expenseSequence.current = nextNumber;
    setExpenses((current) => [createExpense(nextNumber), ...current]);
  };

  const handleRemoveExpense = (expenseId) => {
    setExpenses((current) =>
      current.filter((expense) => expense.id !== expenseId),
    );
  };

  const handleAddParticipant = () => {
    const existingNumbers = resolvedParticipants
      .map((participant) => participant.name.match(/^Person (\d+)$/i))
      .filter(Boolean)
      .map((match) => Number(match[1]));
    const nextNumber = existingNumbers.length
      ? Math.max(...existingNumbers) + 1
      : 1;

    setParticipants((current) => [
      createParticipant({ defaultName: `Person ${nextNumber}` }),
      ...current,
    ]);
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
    setTitle("");
    setResetKey((current) => current + 1);
    setSaveMessage("");
    setSaveError("");
  };

  const handleSaveBillSplit = async () => {
    if (!user) {
      return;
    }
    if (!allocationValid) {
      setSaveError("Complete the BillSplit with valid amounts before saving.");
      return;
    }

    const isEdit = Boolean(billSplitId);
    setIsSaving(true);
    setSaveMessage("");
    setSaveError("");
    try {
      const url = isEdit
        ? `${API_BASE_URL}/api/billsplits/${billSplitId}`
        : `${API_BASE_URL}/api/billsplits`;
      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: title.trim() || originalTitle || defaultTitle,
          splitMode: mode,
          totalPaise,
          expenses: expenses.map((expense) => ({
            description: expense.description.trim() || expense.defaultDescription,
            amountPaise: parseAmountToPaise(expense.amount),
          })),
          participants: resolvedParticipants.map((participant) => ({
            name: participant.name,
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
      setSaveMessage(
        isEdit
          ? "BillSplit updated."
          : "BillSplit saved. You can reopen it from your dashboard."
      );
      if (!isEdit) {
        loadNextTitleNumber();
      }
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="bill-split-page">
      <header className="bill-split-intro container">
        <div className="bill-split-intro__text">
          <h1>Split a bill. Keep it simple.</h1>
          <p>
            Add the expenses, add your people, and let Cashplit do the math.
            No sign-up, no app install required.
          </p>
        </div>
        <span className="bill-split-intro__reset">
          <Button variant="outline" onClick={handleReset}>
            <RestartAltRounded />
            Reset
          </Button>
        </span>
      </header>

      {loadError && (
        <p className="bill-split-error container" role="alert">
          {loadError}
        </p>
      )}

      <div className="bill-split-layout container">
        <div className="bill-split-column bill-split-column--summary">
          <SplitResults
            participants={resolvedParticipants}
            mode={mode}
            totalPaise={totalPaise}
            shares={shares}
            allocationValid={allocationValid}
            customAllocation={customAllocation}
            totalError={totalError}
            title={title}
            defaultTitle={defaultTitle}
            onTitleChange={setTitle}
            onReset={handleReset}
            canSave={isLoggedIn}
            isSaving={isSaving}
            onSave={handleSaveBillSplit}
            saveMessage={saveMessage}
            saveError={saveError}
          />
          <SplitMode mode={mode} onModeChange={setMode} />
        </div>

        <div className="bill-split-column">
          <Expenses
            expenses={expenses}
            onAddExpense={handleAddExpense}
            onChange={handleExpenseChange}
            onRemove={handleRemoveExpense}
          />
          <Participants
            key={resetKey}
            participants={namedParticipants}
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
      </div>
    </main>
  );
}

export default BillSplit;