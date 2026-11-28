import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import AddRounded from "@mui/icons-material/AddRounded";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import GroupRounded from "@mui/icons-material/GroupRounded";
import KeyRounded from "@mui/icons-material/KeyRounded";
import LinkRounded from "@mui/icons-material/LinkRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import SettingsRounded from "@mui/icons-material/SettingsRounded";
import API_BASE_URL from "../../config/api";
import useAuth from "../../hooks/useAuth";
import useButtonFeedback from "../../hooks/useButtonFeedback";
import TripSplitShareSave from "../../components/TripSplitShareSave";
import "./TripSplit.css";

const request = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong");
  return data;
};

const money = (paise = 0, showDecimals = true) => {
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(paise / 100);
  return `Rs. ${formatted}`;
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const getRawId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return String(value._id || value.id || value);
};

const resolveMemberId = (paidBy, members = []) => {
  const raw = getRawId(paidBy);
  if (!raw) return "";
  const byMemberId = members.find((m) => String(m._id) === raw);
  if (byMemberId) return String(byMemberId._id);
  const byUserId = members.find(
    (m) => getRawId(m.user) === raw || String(m.userId || "") === raw
  );
  return byUserId ? String(byUserId._id) : raw;
};

/**
 * Computes fair-share balances dynamically across all current trip members.
 * - New members who join later automatically share existing expenses unless explicitly excluded.
 * - Removed members are excluded from future splits and their shares redistribute across remaining members.
 */
const computeDynamicBalances = (members = [], expenses = []) => {
  const activeIds = members.map((m) => String(m._id));
  const activeSet = new Set(activeIds);
  const memberNameMap = Object.fromEntries(
    members.map((m) => [String(m._id), m.name])
  );

  const paidMap = Object.fromEntries(activeIds.map((id) => [id, 0]));
  const owedMap = Object.fromEntries(activeIds.map((id) => [id, 0]));

  for (const exp of expenses) {
    const amount = Number(exp.amountPaise || 0);
    if (amount <= 0 || activeIds.length === 0) continue;

    const payerMemberId = resolveMemberId(exp.paidBy, members);
    if (activeSet.has(payerMemberId)) {
      paidMap[payerMemberId] += amount;
    }

    const excludedSet = new Set(
      (exp.excludedMembers || exp.excluded || []).map((id) =>
        resolveMemberId(id, members)
      )
    );
    const eligibleIds = activeIds.filter((id) => !excludedSet.has(id));
    const splitPool = eligibleIds.length > 0 ? eligibleIds : activeIds;

    const baseShare = Math.floor(amount / splitPool.length);
    let remainder = amount - baseShare * splitPool.length;

    splitPool.forEach((id) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      owedMap[id] += baseShare + extra;
    });
  }

  const balances = {};
  const debtors = [];
  const creditors = [];

  for (const id of activeIds) {
    const netBalance = paidMap[id] - owedMap[id];
    balances[id] = {
      paidPaise: paidMap[id],
      owedPaise: owedMap[id],
      netBalance,
    };

    if (netBalance < 0) {
      debtors.push({ id, name: memberNameMap[id], amount: -netBalance });
    } else if (netBalance > 0) {
      creditors.push({ id, name: memberNameMap[id], amount: netBalance });
    }
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const suggestedSettlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const settleAmount = Math.min(debtors[i].amount, creditors[j].amount);
    if (settleAmount > 0) {
      suggestedSettlements.push({
        from: debtors[i].id,
        fromName: debtors[i].name,
        to: creditors[j].id,
        toName: creditors[j].name,
        amountPaise: settleAmount,
      });
    }
    debtors[i].amount -= settleAmount;
    creditors[j].amount -= settleAmount;

    if (debtors[i].amount === 0) i += 1;
    if (creditors[j].amount === 0) j += 1;
  }

  return { balances, suggestedSettlements };
};


export function TripJoin() {
  const { token } = useParams();
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  const [trip, setTrip] = useState(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  // Prevent the automatic join request from running more than once.
  const joinStartedRef = useRef(false);

  // Step 1: Fetch and validate the invitation.
  useEffect(() => {
    let cancelled = false;

    setTrip(null);
    setError("");
    setJoining(false);
    joinStartedRef.current = false;

    const loadInvitation = async () => {
      try {
        const data = await request(`/api/trips/invite/${token}`);

        if (!cancelled) {
          setTrip(data.trip);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      }
    };

    loadInvitation();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Step 2: Automatically join after both authentication and
  // invitation loading have completed.
  useEffect(() => {
    if (isLoading || !user || !trip || joining || joinStartedRef.current) {
      return;
    }

    // Set this synchronously before starting the request.
    // This prevents duplicate requests, including in React Strict Mode.
    joinStartedRef.current = true;

    const joinTrip = async () => {
      try {
        setJoining(true);
        setError("");

        const data = await request("/api/trips/join", {
          method: "POST",
          body: JSON.stringify({ invitationToken: token }),
        });

        navigate(`/tripsplit/${data.trip._id}`, {
          replace: true,
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setJoining(false);
      }
    };

    joinTrip();
  }, [isLoading, user, trip, joining, token, navigate]);

  // Step 3: A valid invitation but no session. Send the visitor to login and
  // return here afterwards. Login and signup both preserve `returnTo`.
  useEffect(() => {
    if (isLoading || user || !trip) return;

    navigate(`/login?returnTo=${encodeURIComponent(`/trips/join/${token}`)}`, {
      replace: true,
    });
  }, [isLoading, user, trip, token, navigate]);

  // Wait until authentication and invitation loading are complete.
  if (isLoading || (!trip && !error) || (user && joining) || (!user && trip)) {
    const statusText =
      isLoading || !trip
        ? "Loading invitation…"
        : user
          ? "Joining TripSplit…"
          : "Redirecting to login…";

    return (
      <main className="trip-page">
        <p className="trip-status-text">{statusText}</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="trip-page">
        <section className="trip-card trip-join-card-box">
          <h1>Unable to continue</h1>
          <p className="trip-error" role="alert">
            {error}
          </p>
          <Link className="trip-btn trip-btn-primary" to="/tripsplit">
            Go to TripSplit
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="trip-page trip-join">
      <section className="trip-card trip-join-card-box">
        <span className="trip-micro-tag">TripSplit Invitation</span>

        <h1>Join {trip.name}</h1>

        <p className="trip-subtitle">
          {trip.memberCount} members · Created {formatDate(trip.startDate)}
        </p>

        {user ? (
          <p className="trip-status-text">
            Preparing to join TripSplit…
          </p>
        ) : (
          <Link
            className="trip-btn trip-btn-primary"
            to={`/login?returnTo=${encodeURIComponent(
              `/trips/join/${token}`
            )}`}
          >
            Log in to join
          </Link>
        )}
      </section>
    </main>
  );
}


function TripSplit() {
  const { user } = useAuth();
  const { tripId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [trips, setTrips] = useState([]);
  const [trip, setTrip] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [invite, setInvite] = useState(location.state?.invite || null);
  const [settingsOpen, setSettingsOpen] = useState(
    new URLSearchParams(location.search).get("settings") === "1"
  );
  const [removeMemberConfirm, setRemoveMemberConfirm] = useState(null); // { memberId, memberName }
  const [removingMemberId, setRemovingMemberId] = useState(null);
  const [deleteTripConfirm, setDeleteTripConfirm] = useState(false);
  const [deleteExpenseConfirm, setDeleteExpenseConfirm] = useState(null); // { expenseId, description }
  const [deleteTargetTripId, setDeleteTargetTripId] = useState(null);
  const [deletingTrip, setDeletingTrip] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const [createForm, setCreateForm] = useState({ name: "", description: "" });
  const { feedback: copyLinkFeedback, run: runCopyLink } = useButtonFeedback();
  const { feedback: copyCodeFeedback, run: runCopyCode } = useButtonFeedback();
  const {
    feedback: addExpenseFeedback,
    isProcessing: addingExpense,
    run: runAddExpense,
  } = useButtonFeedback();
  const [settings, setSettings] = useState({
    name: "",
    description: "",
    startDate: "",
    endDate: "",
  });
  const [expenseForm, setExpenseForm] = useState({
    description: "",
    amount: "",
    category: "",
    expenseDate: new Date().toISOString().slice(0, 10),
    participants: [],
  });

  const load = async () => {
    try {
      setError("");
      if (!tripId) {
        setTrips((await request("/api/trips")).trips);
        return;
      }
      const [tripData, expenseData] = await Promise.all([
        request(`/api/trips/${tripId}`),
        request(`/api/groups/${tripId}/expenses`),
      ]);
      setTrip(tripData.trip);
      setExpenses(expenseData.expenses);

      try {
        const inviteData = await request(`/api/trips/${tripId}/invitation`);
        setInvite(inviteData);
      } catch {
        if (tripData.trip.joinCode || tripData.trip.invitationUrl) {
          setInvite({
            joinCode: tripData.trip.joinCode,
            invitationUrl:
              tripData.trip.invitationUrl ||
              (tripData.trip.invitationToken
                ? `${window.location.origin}/trips/join/${tripData.trip.invitationToken}`
                : ""),
          });
        } else {
          setInvite(null);
        }
      }

      setSettings({
        name: tripData.trip.name,
        description: tripData.trip.description || "",
        startDate: tripData.trip.startDate?.slice(0, 10) || "",
        endDate: tripData.trip.endDate?.slice(0, 10) || "",
      });

      setExpenseForm((current) => ({
        ...current,
        participants: tripData.trip.members.map((member) => member._id),
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (user) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, user]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const create = async (event) => {
    event.preventDefault();
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    try {
      const data = await request("/api/trips", {
        method: "POST",
        body: JSON.stringify(createForm),
      });
      navigate(`/tripsplit/${data.trip._id}`, {
        state: {
          invite: {
            joinCode: data.joinCode,
            invitationUrl: data.invitationUrl,
          },
        },
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const joinByCode = async (event) => {
    event.preventDefault();
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    try {
      const data = await request("/api/trips/join", {
        method: "POST",
        body: JSON.stringify({ joinCode }),
      });
      navigate(`/tripsplit/${data.trip._id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    try {
      const data = await request(`/api/trips/${tripId}`, {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      setTrip({ ...trip, ...data.trip });
      setSettingsOpen(false);
      setNotice("Trip settings saved.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveMember = async (memberId) => {
    setRemoveMemberConfirm(null);
    setRemovingMemberId(memberId);
    try {
      await request(`/api/trips/${tripId}/members/${memberId}`, {
        method: "DELETE",
      });
      setNotice("Member removed and expenses recalculated.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingMemberId(null);
    }
  };

  const deleteTrip = async (targetTripId) => {
    setDeleteTargetTripId(targetTripId);
    setDeleteTripConfirm(true);
    setDeleteError("");
  };

  const handleConfirmDeleteTrip = async () => {
    const targetId = deleteTargetTripId || tripId;
    setDeleteTargetTripId(null);
    setDeleteTripConfirm(false);
    setDeletingTrip(true);
    setDeleteError("");
    try {
      await request(`/api/trips/${targetId}`, { method: "DELETE" });
      navigate("/tripsplit");
    } catch (err) {
      setDeleteError(err.message);
      setDeleteTripConfirm(true);
    } finally {
      setDeletingTrip(false);
    }
  };

  const addExpense = async (event) => {
    event.preventDefault();
    const excludedMembers = trip.members
      .filter((m) => !expenseForm.participants.includes(m._id))
      .map((m) => m._id);

    await runAddExpense(async () => {
      await request(`/api/groups/${tripId}/expenses`, {
        method: "POST",
        body: JSON.stringify({
          description: expenseForm.description,
          amountPaise: Math.round(Number(expenseForm.amount || 0) * 100),
          category: expenseForm.category || undefined,
          expenseDate: expenseForm.expenseDate,
          splitMode: "equal",
          participants: expenseForm.participants,
          excludedMembers,
        }),
      });
      setExpenseForm((form) => ({
        ...form,
        description: "",
        amount: "",
        category: "",
      }));
      await load();
    }, {
      successMessage: "Expense added!",
      errorMessage: "Failed to add expense.",
    });
  };

  const deleteExpense = async (expenseId, description) => {
    setDeleteExpenseConfirm({ expenseId, description });
    setDeleteError("");
  };

  const handleConfirmDeleteExpense = async () => {
    const { expenseId, description } = deleteExpenseConfirm || {};
    setDeleteExpenseConfirm(null);
    setDeletingExpenseId(expenseId);
    setDeleteError("");
    try {
      await request(`/api/groups/${tripId}/expenses/${expenseId}`, {
        method: "DELETE",
      });
      setNotice("Expense deleted.");
      await load();
    } catch (err) {
      setDeleteError(err.message);
      setDeleteExpenseConfirm({ expenseId, description });
    } finally {
      setDeletingExpenseId(null);
    }
  };

  const copyLink = async () => {
    if (!invite?.invitationUrl) return;
    await runCopyLink(async () => {
      await navigator.clipboard.writeText(invite.invitationUrl);
    }, { successMessage: "Invite link copied!" });
  };

  const copyCode = async () => {
    if (!invite?.joinCode) return;
    await runCopyCode(async () => {
      await navigator.clipboard.writeText(invite.joinCode);
    }, { successMessage: "Invite code copied!" });
  };

  if (!user && tripId) {
    return (
      <main className="trip-page">
        <section className="trip-card">
          <h1>Log in to view this TripSplit.</h1>
          <Link className="trip-btn trip-btn-primary" to="/login">
            Log in
          </Link>
        </section>
      </main>
    );
  }

  /* ==========================================================================
     1. LANDING VIEW (/tripsplit)
     ========================================================================== */
  if (!tripId) {
    return (
      <main className="trip-page">
        <header className="trip-page-header">
          <div>
            <h1>TripSplit</h1>
            <p className="trip-intro">
              Collaborate with registered members, track shared spending, and
              settle clearly.
            </p>
          </div>
        </header>

        {error && (
          <div className="trip-banner-error" role="alert">
            {error}
          </div>
        )}

        <div className="trip-setup-grid">
          <section className="trip-featured-card trip-join-panel">
            <div className="trip-featured-circle" aria-hidden="true" />
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-icon-tile trip-icon-tile-light">
                  <KeyRounded />
                </div>
                <div className="trip-card-titles">
                  <h2>Join TripSplit</h2>
                  <p>Enter a 16-character code from an admin</p>
                </div>
              </div>
            </div>

            <form
              className="trip-form trip-join-form"
              onSubmit={joinByCode}
              noValidate={!user}
            >
              <div className="trip-field-group">
                <label className="trip-label-light" htmlFor="join-code-input">
                  Joining code
                </label>
                <div className="trip-field trip-field-translucent">
                  <input
                    id="join-code-input"
                    value={joinCode}
                    onChange={(event) => setJoinCode(event.target.value)}
                    placeholder="Paste 16-character code"
                    required
                  />
                </div>
              </div>
              <button className="trip-btn trip-btn-white" type="submit">
                Join TripSplit
              </button>
            </form>
          </section>

          <section className="trip-card trip-create-panel">
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-icon-tile">
                  <AddRounded />
                </div>
                <div className="trip-card-titles">
                  <h2>Create TripSplit</h2>
                  <p>Start a new shared expense group</p>
                </div>
              </div>
            </div>

            <form className="trip-form" onSubmit={create} noValidate={!user}>
              <div className="trip-field-group">
                <label className="trip-label" htmlFor="create-name-input">
                  TripSplit name
                </label>
                <div className="trip-field">
                  <input
                    id="create-name-input"
                    required
                    value={createForm.name}
                    onChange={(event) =>
                      setCreateForm({ ...createForm, name: event.target.value })
                    }
                    placeholder="e.g. Goa Trip or Flat 402"
                  />
                </div>
              </div>

              <div className="trip-field-group">
                <label className="trip-label" htmlFor="create-desc-input">
                  Description <span>(optional)</span>
                </label>
                <div className="trip-field trip-field-textarea">
                  <textarea
                    id="create-desc-input"
                    rows={2}
                    value={createForm.description}
                    onChange={(event) =>
                      setCreateForm({
                        ...createForm,
                        description: event.target.value,
                      })
                    }
                    placeholder="What are you sharing?"
                  />
                </div>
              </div>

              <button className="trip-btn trip-btn-primary" type="submit">
                Create TripSplit
              </button>
            </form>
          </section>
        </div>

        {user && (
          <section className="trip-card">
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-icon-tile">
                  <ReceiptLongRounded />
                </div>
                <div className="trip-card-titles">
                  <h2>Your TripSplits</h2>
                  <p>
                    {trips.length} {trips.length === 1 ? "group" : "groups"} saved
                  </p>
                </div>
              </div>
            </div>

            {trips.length ? (
              <div className="trip-history-grid">
                {trips.map((item) => (
                  <article
                    className="trip-inset-row trip-history-item"
                    key={item._id}
                  >
                    <Link
                      to={`/tripsplit/${item._id}`}
                      className="trip-history-link"
                      title={item.name}
                    >
                      <strong className="trip-ellipsis">{item.name}</strong>
                      <span className="trip-subtitle">
                        {item.members.length} members ·{" "}
                        <span className="trip-micro-tag">
                          {item.role === "admin" ? "Admin" : "Member"}
                        </span>
                      </span>
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <p className="trip-empty">
                No TripSplits yet. Join with a code or create your first group
                above.
              </p>
            )}
          </section>
        )}

        {loginModalOpen && (
          <div
            className="trip-modal-backdrop"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setLoginModalOpen(false);
              }
            }}
          >
            <section
              className="trip-modal trip-auth-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="trip-auth-title"
            >
              <button
                type="button"
                className="trip-icon-btn trip-modal-close"
                aria-label="Close login prompt"
                onClick={() => setLoginModalOpen(false)}
              >
                <CloseRounded />
              </button>
              <h2 id="trip-auth-title">Sign in required</h2>
              <p className="trip-subtitle">
                Log in for free to create or join a TripSplit.
              </p>
              <button
                type="button"
                className="trip-btn trip-btn-primary"
                onClick={() => navigate("/login")}
              >
                Log in
              </button>
            </section>
          </div>
        )}
      </main>
    );
  }

  /* ==========================================================================
     2. DETAIL VIEW (/tripsplit/:id)
     ========================================================================== */
  if (!trip) {
    return (
      <main className="trip-page">
        <p className="trip-status-text">{error || "Loading TripSplit…"}</p>
      </main>
    );
  }

  const isAdmin = trip.role === "admin";
  const currentUserId = String(user?._id || "");
  const currentMember = trip.members.find(
    (member) => getRawId(member.user) === currentUserId
  );
  const currentMemberId = String(currentMember?._id || "");

  const canDeleteExpense = (exp) => {
    if (isAdmin) return true;
    const rawPayerId = getRawId(exp.paidBy);
    const payerMemberId = resolveMemberId(exp.paidBy, trip.members);
    return (
      (currentMemberId && payerMemberId === currentMemberId) ||
      (currentUserId && rawPayerId === currentUserId)
    );
  };

  const totalExpensePaise = expenses.reduce(
    (total, item) => total + item.amountPaise,
    0
  );

  const dynamicBalances = computeDynamicBalances(trip.members, expenses);
  const settlements = dynamicBalances.suggestedSettlements;

  // The summary card is shown as soon as there is anything to summarise, so
  // Copy / Share as PNG / Save stay available even when everyone is settled.
  const showSummary = expenses.length > 0;

  const memberSummaries = trip.members.map((member) => {
    const memberId = String(member._id);
    const memberExpenses = expenses.filter(
      (exp) => resolveMemberId(exp.paidBy, trip.members) === memberId
    );
    const totalPaidPaise = memberExpenses.reduce(
      (sum, exp) => sum + exp.amountPaise,
      0
    );
    const balanceEntry = dynamicBalances.balances?.[memberId];
    const netBalance = balanceEntry ? balanceEntry.netBalance : 0;

    return {
      member,
      memberExpenses,
      totalPaidPaise,
      netBalance,
    };
  });

  return (
    <main className="trip-page">
      <div>
        <Link className="trip-back-link" to="/tripsplit">
          <ArrowBackRounded /> All TripSplits
        </Link>

        <header className="trip-detail-header">
          <div className="trip-detail-title-wrap">
            <div className="trip-title-row">
              <div className="trip-title-and-role">
                <h1 title={trip.name}>{trip.name}</h1>
                <span className="trip-role-badge">
                  {isAdmin ? "Admin" : "Member"}
                </span>
              </div>

              <div className="trip-mobile-total">
                <span className="trip-label">Total Expense</span>
                <strong className="trip-total-amount">
                  {money(totalExpensePaise, false)}
                </strong>
              </div>
            </div>
            <p className="trip-intro">
              {trip.description || "Shared expenses"} · {trip.members.length}{" "}
              {trip.members.length === 1 ? "member" : "members"}
            </p>
          </div>

          {isAdmin && (
            <div className="trip-detail-header-right">
              <button
                type="button"
                className="trip-icon-btn trip-settings-trigger"
                onClick={() => setSettingsOpen(true)}
                title="Trip settings"
                aria-label="Trip settings"
              >
                <SettingsRounded />
              </button>
            </div>
          )}
        </header>
      </div>

      {error && (
        <div className="trip-banner-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="trip-banner-notice" role="status">
          {notice}
        </div>
      )}

      <div
        className={`trip-top-split-grid ${
          showSummary ? "has-settlements" : "no-settlements"
        }`}
      >
        {showSummary && (
          <section className="trip-featured-card trip-settlement-top">
            <div className="trip-featured-circle" aria-hidden="true" />
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-card-titles">
                  <h2>Settlements</h2>
                  <p>
                    {settlements.length === 0
                      ? "Everyone is settled up"
                      : `${settlements.length} ${
                          settlements.length === 1 ? "transfer" : "transfers"
                        } to settle all balances`}
                  </p>
                </div>
              </div>
            </div>

            {settlements.length > 0 ? (
              <div className="trip-settlement-list">
                {settlements.map((settlement) => (
                  <div
                    className="trip-settlement-row"
                    key={`${settlement.from}-${settlement.to}`}
                  >
                    <span className="trip-settlement-parties">
                      <strong
                        className="trip-ellipsis"
                        title={settlement.fromName}
                      >
                        {settlement.fromName}
                      </strong>
                      <ArrowForwardRounded />
                      <strong
                        className="trip-ellipsis"
                        title={settlement.toName}
                      >
                        {settlement.toName}
                      </strong>
                    </span>
                    <strong className="trip-settlement-amount">
                      {money(settlement.amountPaise)}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="trip-settlement-status" role="status">
                No payments needed right now.
              </p>
            )}

            {/* Copy summary / Share as PNG / Save: same slot as GroupSplit's
                summary footer */}
            <div className="trip-summary-footer">
              <TripSplitShareSave
                tripName={trip.name}
                totalPaise={totalExpensePaise}
                members={memberSummaries.map(
                  ({ member, totalPaidPaise }) => ({
                    name: member.name,
                    totalPaidPaise,
                  }),
                )}
                settlements={settlements}
              />
            </div>
          </section>
        )}

        <div className="trip-top-right-stack">
          <section className="trip-card trip-desktop-total-card">
            <div className="trip-desktop-total-inner">
              <div className="trip-icon-tile">
                <ReceiptLongRounded />
              </div>
              <div className="trip-desktop-total-text">
                <span className="trip-label">Total Expense</span>
                <strong className="trip-total-amount">
                  {money(totalExpensePaise, false)}
                </strong>
              </div>
            </div>
          </section>

          {invite && (
            <section
              className="trip-card trip-invite-card"
              aria-label="Invite members"
            >
              <div className="trip-card-header">
                <div className="trip-card-header-left">
                  <div className="trip-icon-tile">
                    <KeyRounded />
                  </div>
                  <div className="trip-card-titles">
                    <h2>Invite Members</h2>
                    <p>Share code or invite link</p>
                  </div>
                </div>
              </div>

              <div className="trip-invite-body">
                {invite.joinCode && (
                  <div className="trip-invite-code-box">
                    <span className="trip-label">Invite Code</span>
                    <code className="trip-code-pill">{invite.joinCode}</code>
                  </div>
                )}

                <div className="trip-invite-buttons">
                  {invite.joinCode && (
                    <button
                      type="button"
                      className="trip-btn trip-btn-secondary"
                      onClick={copyCode}
                      disabled={Boolean(copyCodeFeedback)}
                    >
                      {copyCodeFeedback ? (
                        <>
                          <CheckCircleRounded />
                          {copyCodeFeedback.message}
                        </>
                      ) : (
                        <>
                          <ContentCopyRounded /> Copy code
                        </>
                      )}
                    </button>
                  )}
                  {invite.invitationUrl && (
                    <button
                      type="button"
                      className="trip-btn trip-btn-primary"
                      onClick={copyLink}
                      disabled={Boolean(copyLinkFeedback)}
                    >
                      {copyLinkFeedback ? (
                        <>
                          <CheckCircleRounded />
                          {copyLinkFeedback.message}
                        </>
                      ) : (
                        <>
                          <LinkRounded /> Copy link
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="trip-workspace-grid">
        <section className="trip-card trip-add-expense-card">
          <div className="trip-card-header">
            <div className="trip-card-header-left">
              <div className="trip-icon-tile">
                <AddRounded />
              </div>
              <div className="trip-card-titles">
                <h2>Add expense</h2>
                <p>Paid by you · split equally</p>
              </div>
            </div>
          </div>

          <form className="trip-form" onSubmit={addExpense}>
            <div className="trip-field-group">
              <label className="trip-label" htmlFor="expense-desc">
                Description
              </label>
              <div className="trip-field">
                <input
                  id="expense-desc"
                  required
                  placeholder="e.g. Dinner, Cab, Hotel"
                  value={expenseForm.description}
                  onChange={(event) =>
                    setExpenseForm({
                      ...expenseForm,
                      description: event.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="trip-field-group">
              <label className="trip-label" htmlFor="expense-amount">
                Amount
              </label>
              <div className="trip-field">
                <span className="trip-currency-prefix">Rs.</span>
                <input
                  id="expense-amount"
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={expenseForm.amount}
                  onChange={(event) =>
                    setExpenseForm({
                      ...expenseForm,
                      amount: event.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="trip-field-group">
              <span className="trip-label">
                Shared by ({expenseForm.participants.length} selected)
              </span>
              <div className="trip-checks">
                {trip.members.map((member) => {
                  const checked = expenseForm.participants.includes(member._id);
                  return (
                    <label
                      key={member._id}
                      className={`trip-check-chip ${
                        checked ? "is-checked" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) =>
                          setExpenseForm({
                            ...expenseForm,
                            participants: event.target.checked
                              ? [...expenseForm.participants, member._id]
                              : expenseForm.participants.filter(
                                  (id) => id !== member._id
                                ),
                          })
                        }
                      />
                      <span>{member.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button className="trip-btn trip-btn-primary" type="submit" disabled={addingExpense}>
              {addExpenseFeedback ? (
                <>
                  {addExpenseFeedback.type === "error" ? <CloseRounded /> : <CheckCircleRounded />}
                  {addExpenseFeedback.message}
                </>
              ) : addingExpense ? (
                <>
                  <AddRounded /> Adding...
                </>
              ) : (
                <>
                  <AddRounded /> Add expense
                </>
              )}
            </button>
          </form>
        </section>

        <section className="trip-card trip-members-card">
          <div className="trip-card-header">
            <div className="trip-card-header-left">
              <div className="trip-icon-tile">
                <GroupRounded />
              </div>
              <div className="trip-card-titles">
                <h2>Members</h2>
                <p>
                  {trip.members.length}{" "}
                  {trip.members.length === 1 ? "person" : "people"} in group
                </p>
              </div>
            </div>
          </div>

          <div className="trip-members-scroll">
            {trip.members.map((member) => (
              <div className="trip-inset-row trip-member-row" key={member._id}>
                <span className="trip-avatar" aria-hidden="true">
                  {member.name?.[0]?.toUpperCase()}
                </span>
                <div className="trip-member-info">
                  <strong className="trip-ellipsis" title={member.name}>
                    {member.name}
                  </strong>
                  <span className="trip-micro-tag">
                    {member.role === "admin" ? "Admin" : "Member"}
                  </span>
                </div>
                {isAdmin && member.role !== "admin" && (
                  <button
                    type="button"
                    className="trip-icon-btn trip-icon-btn-danger"
                    title={`Remove ${member.name}`}
                    aria-label={`Remove ${member.name}`}
                    onClick={() =>
                      setRemoveMemberConfirm({
                        memberId: member._id,
                        memberName: member.name,
                      })
                    }
                    disabled={removingMemberId === member._id}
                  >
                    <CloseRounded />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {removeMemberConfirm && (
        <div
          className="trip-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setRemoveMemberConfirm(null);
          }}
        >
          <section
            className="trip-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-member-title"
          >
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-card-titles">
                  <h2 id="remove-member-title">
                    Remove {removeMemberConfirm.memberName}?
                  </h2>
                  <p>
                    {removeMemberConfirm.memberName}'s expenses will be alloted to you.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="trip-icon-btn"
                onClick={() => setRemoveMemberConfirm(null)}
                aria-label="Close"
              >
                <CloseRounded />
              </button>
            </div>
            <div className="trip-modal-actions">
              <button
                type="button"
                className="trip-btn"
                onClick={() => setRemoveMemberConfirm(null)}
                disabled={removingMemberId === removeMemberConfirm.memberId}
              >
                Cancel
              </button>
              <button
                type="button"
                className="trip-btn trip-btn-danger"
                onClick={() =>
                  handleRemoveMember(removeMemberConfirm.memberId)
                }
                disabled={removingMemberId === removeMemberConfirm.memberId}
              >
                Remove
              </button>
            </div>
          </section>
        </div>
      )}

      <section className="trip-card">
        <div className="trip-card-header">
          <div className="trip-card-header-left">
            <div className="trip-icon-tile">
              <ReceiptLongRounded />
            </div>
            <div className="trip-card-titles">
              <h2>Expenses &amp; Balances by Member</h2>
              <p>
                {expenses.length}{" "}
                {expenses.length === 1 ? "expense" : "expenses"} recorded
              </p>
            </div>
          </div>
        </div>

        <div className="trip-person-grid">
          {memberSummaries.map(
            ({ member, memberExpenses, totalPaidPaise, netBalance }) => {
              const isPositive = netBalance >= 0;
              return (
                <article className="trip-person-card" key={member._id}>
                  <div className="trip-person-header">
                    <div className="trip-person-identity">
                      <span className="trip-avatar" aria-hidden="true">
                        {member.name?.[0]?.toUpperCase()}
                      </span>
                      <div className="trip-person-name-wrap">
                        <strong className="trip-ellipsis" title={member.name}>
                          {member.name}
                        </strong>
                        <span className="trip-subtitle">
                          Paid {money(totalPaidPaise)}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`trip-balance-pill ${
                        netBalance === 0
                          ? "is-settled"
                          : isPositive
                          ? "is-credit"
                          : "is-debt"
                      }`}
                    >
                      <span className="trip-balance-label">
                        {netBalance === 0
                          ? "Settled"
                          : isPositive
                          ? "Receives"
                          : "Pays"}
                      </span>
                      <strong>
                        {netBalance === 0
                          ? money(0)
                          : `${money(
                              Math.abs(netBalance)
                            )}`}
                      </strong>
                    </div>
                  </div>

                  {memberExpenses.length > 0 ? (
                    <ul
                      className={`trip-person-expenses ${
                        memberExpenses.length > 3 ? "is-scrollable" : ""
                      }`}
                    >
                      {memberExpenses.map((exp) => (
                        <li
                          className="trip-person-expense-item"
                          key={exp._id}
                        >
                          <div className="trip-person-expense-meta">
                            <strong
                              className="trip-ellipsis"
                              title={exp.description}
                            >
                              {exp.description}
                            </strong>
                            <span className="trip-subtitle">
                              {formatDate(exp.expenseDate)}
                              {exp.category ? ` · ${exp.category}` : ""}
                            </span>
                          </div>

                          <div className="trip-person-expense-right">
                            <strong className="trip-person-expense-amt">
                              {money(exp.amountPaise)}
                            </strong>
                            {canDeleteExpense(exp) && (
                              <button
                                type="button"
                                className="trip-icon-btn trip-icon-btn-danger trip-expense-delete-btn"
                                title={`Delete ${exp.description}`}
                                aria-label={`Delete ${exp.description}`}
                                onClick={() =>
                                  deleteExpense(exp._id, exp.description)
                                }
                              >
                                <DeleteOutlineRounded />
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="trip-person-empty">No expenses paid yet.</p>
                  )}
                </article>
              );
            }
          )}
        </div>
      </section>

      {settingsOpen && (
        <div
          className="trip-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSettingsOpen(false);
          }}
        >
          <section
            className="trip-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="trip-settings-title"
          >
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-icon-tile">
                  <SettingsRounded />
                </div>
                <div className="trip-card-titles">
                  <h2 id="trip-settings-title">TripSplit settings</h2>
                  <p>Update details or delete group</p>
                </div>
              </div>
              <button
                type="button"
                className="trip-icon-btn"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
              >
                <CloseRounded />
              </button>
            </div>

            <form className="trip-form" onSubmit={saveSettings}>
              <div className="trip-field-group">
                <label className="trip-label" htmlFor="settings-name">
                  Name
                </label>
                <div className="trip-field">
                  <input
                    id="settings-name"
                    required
                    value={settings.name}
                    onChange={(event) =>
                      setSettings({ ...settings, name: event.target.value })
                    }
                  />
                </div>
              </div>

              <div className="trip-field-group">
                <label className="trip-label" htmlFor="settings-desc">
                  Description
                </label>
                <div className="trip-field trip-field-textarea">
                  <textarea
                    id="settings-desc"
                    rows={3}
                    value={settings.description}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        description: event.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="trip-date-grid">
                <div className="trip-field-group">
                  <label className="trip-label" htmlFor="settings-start">
                    Start date
                  </label>
                  <div className="trip-field">
                    <input
                      id="settings-start"
                      type="date"
                      value={settings.startDate}
                      onChange={(event) =>
                        setSettings({
                          ...settings,
                          startDate: event.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="trip-field-group">
                  <label className="trip-label" htmlFor="settings-end">
                    End date
                  </label>
                  <div className="trip-field">
                    <input
                      id="settings-end"
                      type="date"
                      value={settings.endDate}
                      onChange={(event) =>
                        setSettings({
                          ...settings,
                          endDate: event.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="trip-modal-actions">
                <button className="trip-btn trip-btn-primary" type="submit">
                  Save settings
                </button>
                <button
                  type="button"
                  className="trip-btn trip-btn-danger"
                  onClick={() => deleteTrip(tripId)}
                >
                  Delete TripSplit
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {deleteError && (
        <div className="trip-banner-error" role="alert">{deleteError}</div>
      )}

      {deleteTripConfirm && (
        <div
          className="trip-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDeleteTripConfirm(false);
          }}
        >
          <section
            className="trip-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-trip-title"
          >
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-card-titles">
                  <h2 id="confirm-delete-trip-title">Delete Trip?</h2>
                  <p>
                    Are you sure you want to delete <strong>
                      {deleteTargetTripId
                        ? trips.find((t) => String(t._id) === String(deleteTargetTripId))?.name || trip?.name
                        : trip?.name
                    }</strong>
                    ? This will remove the trip and its access list permanently.
                    This action cannot be undone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="trip-icon-btn"
                onClick={() => setDeleteTripConfirm(false)}
                aria-label="Close"
              >
                <CloseRounded />
              </button>
            </div>
            <div className="trip-modal-actions">
              <button
                type="button"
                className="trip-btn"
                onClick={() => setDeleteTripConfirm(false)}
                disabled={deletingTrip}
              >
                Cancel
              </button>
              <button
                type="button"
                className="trip-btn trip-btn-danger"
                onClick={handleConfirmDeleteTrip}
                disabled={deletingTrip}
              >
                {deletingTrip ? "Deleting..." : "Delete Trip"}
              </button>
            </div>
          </section>
        </div>
      )}

      {deleteExpenseConfirm && (
        <div
          className="trip-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDeleteExpenseConfirm(null);
          }}
        >
          <section
            className="trip-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-expense-title"
          >
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-card-titles">
                  <h2 id="confirm-delete-expense-title">Delete Expense?</h2>
                  <p>
                    Are you sure you want to delete{" "}
                    <strong>
                      {deleteExpenseConfirm?.description || "this expense"}
                    </strong>
                    ? This action cannot be undone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="trip-icon-btn"
                onClick={() => setDeleteExpenseConfirm(null)}
                aria-label="Close"
              >
                <CloseRounded />
              </button>
            </div>
            <div className="trip-modal-actions">
              <button
                type="button"
                className="trip-btn"
                onClick={() => setDeleteExpenseConfirm(null)}
                disabled={deletingExpenseId === deleteExpenseConfirm?.expenseId}
              >
                Cancel
              </button>
              <button
                type="button"
                className="trip-btn trip-btn-danger"
                onClick={handleConfirmDeleteExpense}
                disabled={deletingExpenseId === deleteExpenseConfirm?.expenseId}
              >
                {deletingExpenseId === deleteExpenseConfirm?.expenseId
                  ? "Deleting..."
                  : "Delete Expense"}
              </button>
            </div>
          </section>
        </div>
      )}

    </main>
  );
}

export default TripSplit;