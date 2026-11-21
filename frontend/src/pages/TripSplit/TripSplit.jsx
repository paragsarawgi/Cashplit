import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import AddRounded from "@mui/icons-material/AddRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import SettingsRounded from "@mui/icons-material/SettingsRounded";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import API_BASE_URL from "../../config/api";
import useAuth from "../../hooks/useAuth";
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
const money = (paise = 0) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    paise / 100,
  );
const date = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export function TripJoin() {
  const { token } = useParams();
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  useEffect(() => {
    request(`/api/trips/invite/${token}`)
      .then((data) => setTrip(data.trip))
      .catch((err) => setError(err.message));
  }, [token]);
  const join = async () => {
    try {
      setJoining(true);
      const data = await request("/api/trips/join", {
        method: "POST",
        body: JSON.stringify({ invitationToken: token }),
      });
      navigate(`/tripsplit/${data.trip._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setJoining(false);
    }
  };
  if (isLoading || (!trip && !error))
    return (
      <main className="trip-page">
        <p>Loading invitation…</p>
      </main>
    );
  if (error)
    return (
      <main className="trip-page">
        <section className="trip-card">
          <h1>Invitation unavailable</h1>
          <p className="trip-error">{error}</p>
        </section>
      </main>
    );
  return (
    <main className="trip-page trip-join">
      <section className="trip-card">
        <p className="trip-eyebrow">TripSplit invitation</p>
        <h1>Join {trip.name}</h1>
        <p>
          {trip.memberCount} members · created {date(trip.startDate)}
        </p>
        {user ? (
          <button className="trip-primary" onClick={join} disabled={joining}>
            {joining ? "Joining…" : "Join shared expenses"}
          </button>
        ) : (
          <Link
            className="trip-primary"
            to={`/login?next=${encodeURIComponent(`/trips/join/${token}`)}`}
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
  const [balances, setBalances] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [invite, setInvite] = useState(location.state?.invite || null);
  const [settingsOpen, setSettingsOpen] = useState(
    new URLSearchParams(location.search).get("settings") === "1",
  );
  const [createForm, setCreateForm] = useState({ name: "", description: "" });
  const [settings, setSettings] = useState({
    name: "",
    description: "",
    startDate: "",
    endDate: "",
  });
  const [expenseForm, setExpenseForm] = useState({
    description: "",
    amount: "0",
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
      const [tripData, expenseData, balanceData] = await Promise.all([
        request(`/api/trips/${tripId}`),
        request(`/api/groups/${tripId}/expenses`),
        request(`/api/balances/${tripId}`),
      ]);
      setTrip(tripData.trip);
      setExpenses(expenseData.expenses);
      setBalances(balanceData);
      if (tripData.trip.role === "admin") {
        try {
          setInvite(await request(`/api/trips/${tripId}/invitation`));
        } catch (inviteError) {
          setInvite(null);
          if (inviteError.message !== "Invitation details are unavailable. Generate a new invitation once to enable sharing.") {
            setError(inviteError.message);
          }
        }
      } else {
        setInvite(null);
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) void load();
    // The loader intentionally refreshes only when the route or signed-in user changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, user]);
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
  const deleteTrip = async () => {
    if (!window.confirm("Delete this TripSplit and its access list?")) return;
    try {
      await request(`/api/trips/${tripId}`, { method: "DELETE" });
      navigate("/tripsplit");
    } catch (err) {
      setError(err.message);
    }
  };
  const addExpense = async (event) => {
    event.preventDefault();
    try {
      await request(`/api/groups/${tripId}/expenses`, {
        method: "POST",
        body: JSON.stringify({
          description: expenseForm.description,
          amountPaise: Math.round(Number(expenseForm.amount || 0) * 100),
          category: expenseForm.category || undefined,
          expenseDate: expenseForm.expenseDate,
          splitMode: "equal",
          participants: expenseForm.participants,
        }),
      });
      setExpenseForm((form) => ({
        ...form,
        description: "",
        amount: "0",
        category: "",
      }));
      setNotice("Expense added.");
      load();
    } catch (err) {
      setError(err.message);
    }
  };
  const copy = async (value) => {
    await navigator.clipboard.writeText(value);
    setNotice("Copied to clipboard.");
  };
  if (!user && tripId)
    return (
      <main className="trip-page">
        <section className="trip-card">
          <h1>Log in to view this TripSplit.</h1>
          <Link className="trip-primary" to="/login">
            Log in
          </Link>
        </section>
      </main>
    );
  if (!tripId)
    return (
      <main className="trip-page">
        <header className="trip-landing-heading">
          <h1>Manage complex shared expenses.</h1>
          <p>
            Collaborate with registered members, track shared spending, and
            settle clearly.
          </p>
        </header>
        <div className="trip-setup-grid">
          <section className="trip-create-card">
            <div className="trip-section-title">
              <h2>Create new TripSplit</h2>
              <AddRounded />
            </div>
            <form className="trip-form" onSubmit={create} noValidate={!user}>
              <label>
                TripSplit name
                <input
                  required
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm({ ...createForm, name: event.target.value })
                  }
                  placeholder="e.g. Flat expenses"
                />
              </label>
              <label>
                Description <span>(optional)</span>
                <textarea
                  value={createForm.description}
                  onChange={(event) =>
                    setCreateForm({
                      ...createForm,
                      description: event.target.value,
                    })
                  }
                  placeholder="What are you sharing?"
                />
              </label>
              <button className="trip-primary">Create TripSplit</button>
            </form>
          </section>
          <section className="trip-join-card">
            <h2>Join an existing TripSplit</h2>
            <p>Ask an admin for the joining code.</p>
            <form className="trip-form trip-join-form" onSubmit={joinByCode} noValidate={!user}>
              <input
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value)}
                placeholder="16-character joining code"
                required
              />
              <button className="trip-secondary">Join</button>
            </form>
          </section>
        </div>
        {user && <section className="trip-list-section">
          <div className="trip-section-title">
            <h2>Your TripSplits</h2>
            <span>{trips.length} saved</span>
          </div>
          {trips.length ? (
            <div className="trip-list">
              {trips.map((item) => (
                <article className="trip-item" key={item._id}>
                  <Link to={`/tripsplit/${item._id}`}>
                    <strong>{item.name}</strong>
                    <span>
                      {item.members.length} members ·{" "}
                      {item.role === "admin" ? "admin" : "member"}
                    </span>
                  </Link>
                  {item.role === "admin" && (
                    <div className="trip-item-actions">
                      <Link
                        to={`/tripsplit/${item._id}?settings=1`}
                        title="Settings"
                      >
                        <SettingsRounded />
                      </Link>
                      <button
                        title="Delete"
                        onClick={async () => {
                          if (window.confirm(`Delete ${item.name}?`)) {
                            try {
                              await request(`/api/trips/${item._id}`, {
                                method: "DELETE",
                              });
                              load();
                            } catch (err) {
                              setError(err.message);
                            }
                          }
                        }}
                      >
                        <DeleteOutlineRounded />
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="trip-empty">
              No TripSplits yet. Create one below or join with a secure code.
            </p>
          )}
        </section>}
        {error && <p className="trip-error">{error}</p>}
        {loginModalOpen && (
          <div
            className="trip-auth-overlay"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setLoginModalOpen(false);
              }
            }}
          >
            <section
              className="trip-auth-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="trip-auth-title"
              aria-describedby="trip-auth-description"
            >
              <button
                type="button"
                className="trip-auth-close"
                aria-label="Close login prompt"
                onClick={() => setLoginModalOpen(false)}
              >
                <CloseRounded />
              </button>
              <h2 id="trip-auth-title">We require user info</h2>
              <p id="trip-auth-description">Login for free</p>
              <button
                type="button"
                className="trip-primary trip-auth-login"
                onClick={() => navigate("/login")}
              >
                Login
              </button>
            </section>
          </div>
        )}
      </main>
    );
  if (!trip)
    return (
      <main className="trip-page">
        <p>{error || "Loading TripSplit…"}</p>
      </main>
    );
  const current = trip.members.find(
    (member) => String(member.user?._id || member.user) === String(user._id),
  );
  const isAdmin = trip.role === "admin";
  return (
    <main className="trip-page">
      <Link className="trip-back" to="/tripsplit">
        <ArrowBackRounded /> Back
      </Link>
      <header className="trip-heading">
        <div>
          <h1>{trip.name} <span className="trip-role">{trip.role === "admin" ? "admin" : "member"}</span></h1>
          <p>
            {trip.description || "Shared expenses"} · {trip.members.length}{" "}
            members
          </p>
        </div>
        <div className="trip-total"><span>Total Expense:</span><strong>{money(expenses.reduce((total, item) => total + item.amountPaise, 0))}</strong></div>
      </header>
      {isAdmin && invite && (
        <section className="trip-invite">
          <strong>Invite Code</strong><code>{invite.joinCode}</code>
          <button
            onClick={() => copy(invite.joinCode)}
            title="Copy joining code"
          >
            <ContentCopyRounded />
          </button>
          <span className="trip-invite-link" title={invite.invitationUrl}>{invite.invitationUrl}</span>
          <button onClick={() => copy(invite.invitationUrl)} className="trip-secondary"><ContentCopyRounded /> Copy link</button>
        </section>
      )}
      <div className="trip-grid">
        <section className="trip-card">
          <h2>Members</h2>
          {trip.members.map((member) => (
            <div className="trip-member" key={member._id}>
              <span>{member.name?.[0]?.toUpperCase()}</span>
              <div>
                <strong>{member.name}</strong>
                <small>{member.role === "admin" ? "admin" : "member"}</small>
              </div>
              {isAdmin && member.role !== "admin" && (
                <button
                  className="trip-icon-button"
                  title="Remove member"
                  onClick={async () => {
                    try {
                      await request(
                        `/api/trips/${tripId}/members/${member._id}`,
                        { method: "DELETE" },
                      );
                      load();
                    } catch (err) {
                      setError(err.message);
                    }
                  }}
                >
                  <CloseRounded />
                </button>
              )}
            </div>
          ))}
        </section>
        <section className="trip-card">
          <h2>Add expense</h2>
          <form className="trip-form" onSubmit={addExpense}>
            <label>
              Description
              <input
                required
                value={expenseForm.description}
                onChange={(event) =>
                  setExpenseForm({
                    ...expenseForm,
                    description: event.target.value,
                  })
                }
              />
            </label>
            <label>
              Amount (₹)
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={expenseForm.amount}
                onChange={(event) =>
                  setExpenseForm({ ...expenseForm, amount: event.target.value })
                }
              />
            </label>
            <label>Shared by</label>
            <div className="trip-checks">
              {trip.members.map((member) => (
                <label key={member._id}>
                  <input
                    type="checkbox"
                    checked={expenseForm.participants.includes(member._id)}
                    onChange={(event) =>
                      setExpenseForm({
                        ...expenseForm,
                        participants: event.target.checked
                          ? [...expenseForm.participants, member._id]
                          : expenseForm.participants.filter(
                              (id) => id !== member._id,
                            ),
                      })
                    }
                  />
                  {member.name}
                </label>
              ))}
            </div>
            {/* <small>Paid by you ({current?.name}).</small> */}
            <button className="trip-primary">
              <AddRounded /> Add expense
            </button>
          </form>
        </section>
      </div>
      <section className="trip-card">
        <h2>Expense history</h2>
        {expenses.length ? (
          expenses.map((item) => (
            <div className="trip-expense" key={item._id}>
              <div>
                <strong>{item.description}</strong>
                <span>
                  Paid by {trip.members.find((member) => String(member._id) === String(item.paidBy))?.name || "Unknown member"} · {date(item.expenseDate)} · {item.category || "General"}
                </span>
              </div>
              <strong>{money(item.amountPaise)}</strong>
            </div>
          ))
        ) : (
          <p className="trip-empty">No expenses recorded yet.</p>
        )}
      </section>
      <section className="trip-card">
        <h2>Balances</h2>
        {balances?.balances ? (
          Object.entries(balances.balances).map(([id, balance]) => (
            <div className="trip-expense" key={id}>
              <span>
                {trip.members.find((member) => String(member._id) === id)?.name}
              </span>
              <strong
                className={
                  balance.netBalance >= 0 ? "trip-credit" : "trip-debt"
                }
              >
                {balance.netBalance >= 0 ? "+" : "-"}
                {money(Math.abs(balance.netBalance))}
              </strong>
            </div>
          ))
        ) : (
          <p className="trip-empty">No balances yet.</p>
        )}
      </section>
      <section className="trip-settlement-summary">
        <h2>Suggested settlements</h2>
        {balances?.suggestedSettlements?.length ? balances.suggestedSettlements.map((settlement) => (
          <div className="trip-settlement-row" key={`${settlement.from}-${settlement.to}`}><span><strong>{settlement.fromName}</strong><ArrowForwardRounded /><strong>{settlement.toName}</strong></span><strong>{money(settlement.amountPaise)}</strong></div>
        )) : <p>Everyone is settled up.</p>}
      </section>
      {isAdmin && (
        <button
          className="trip-settings-button"
          onClick={() => setSettingsOpen(true)}
        >
          <SettingsRounded /> Trip settings
        </button>
      )}
      {(error || notice) && (
        <p className={error ? "trip-error" : "trip-notice"}>
          {error || notice}
        </p>
      )}
      {settingsOpen && (
        <div className="trip-modal-backdrop">
          <section className="trip-modal">
            <div className="trip-section-title">
              <h2>TripSplit settings</h2>
              <button
                className="trip-icon-button"
                onClick={() => setSettingsOpen(false)}
              >
                <CloseRounded />
              </button>
            </div>
            <form className="trip-form" onSubmit={saveSettings}>
              <label>
                Name
                <input
                  required
                  value={settings.name}
                  onChange={(event) =>
                    setSettings({ ...settings, name: event.target.value })
                  }
                />
              </label>
              <label>
                Description
                <textarea
                  value={settings.description}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      description: event.target.value,
                    })
                  }
                />
              </label>
              <div className="trip-date-grid">
                <label>
                  Start date
                  <input
                    type="date"
                    value={settings.startDate}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        startDate: event.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  End date
                  <input
                    type="date"
                    value={settings.endDate}
                    onChange={(event) =>
                      setSettings({ ...settings, endDate: event.target.value })
                    }
                  />
                </label>
              </div>
              <button className="trip-primary">Save settings</button>
              <button
                type="button"
                className="trip-delete-button"
                onClick={deleteTrip}
              >
                Delete TripSplit
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
export default TripSplit;
