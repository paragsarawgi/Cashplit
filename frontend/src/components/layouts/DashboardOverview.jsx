import { useEffect, useMemo, useState } from "react";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import FlightTakeoffRounded from "@mui/icons-material/FlightTakeoffRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import AccessTimeRounded from "@mui/icons-material/AccessTimeRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { Link } from "react-router";
import { formatCurrency } from "../../utils/billCalculations";
import API_BASE_URL from "../../config/api";
import "./DashboardOverview.css";

const toTimestamp = (value) => {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
};

const formatDate = (value) => {
  const timestamp = toTimestamp(value);
  if (timestamp === null) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(timestamp);
};

const formatDateTime = (value) => {
  const timestamp = toTimestamp(value);
  if (timestamp === null) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
};

// Groups/trips: the API returns lastActivityAt (latest of group edits and expense
// add/edit/delete). BillSplits have no expenses, so updatedAt/createdAt apply.
const getActivityTimestamp = (record) =>
  toTimestamp(record.lastActivityAt) ??
  toTimestamp(record.updatedAt) ??
  toTimestamp(record.createdAt);

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

const readParticipantName = (participant) => {
  if (!participant) return "";
  if (typeof participant === "string") {
    // An unpopulated reference is an id, not a name.
    return OBJECT_ID_PATTERN.test(participant.trim()) ? "" : participant;
  }
  if (typeof participant !== "object") return "";
  // `user` may be null (GroupSplit), an unpopulated id string, or a populated object.
  const user =
    participant.user && typeof participant.user === "object" ? participant.user : {};
  return (
    participant.name ||
    participant.participantName ||
    participant.fullName ||
    participant.displayName ||
    participant.username ||
    user.name ||
    user.fullName ||
    user.displayName ||
    user.username ||
    ""
  );
};

const getParticipantNames = (_type, record) => {
  // GroupSplit and TripSplit members live in `members` ({ name, user, role }).
  // Ignore empty arrays so an empty list cannot hide a populated one.
  const participantLists = [
    record.members,
    record.participants,
    record.group?.members,
    record.group?.participants,
    record.data?.members,
    record.data?.participants,
  ];
  const participants =
    participantLists.find((list) => Array.isArray(list) && list.length > 0) || [];

  const names = participants
    .map((participant) => String(readParticipantName(participant) ?? "").trim())
    .filter(Boolean);
  const uniqueNames = [...new Set(names)];
  if (!uniqueNames.length) return { label: "No participants", full: "" };
  return {
    label:
      uniqueNames.length > 3
        ? `${uniqueNames.slice(0, 3).join(", ")} +${uniqueNames.length - 3} others`
        : uniqueNames.join(", "),
    full: uniqueNames.join(", "),
  };
};

const getRecordDetails = (type, record) => getParticipantNames(type, record);

const activityConfig = {
  billSplits: {
    label: "BillSplit",
    icon: ReceiptLongRounded,
    route: "/billsplit",
    getTitle: (record) => record.title || "Saved BillSplit",
  },
  groups: {
    label: "GroupSplit",
    icon: GroupsRounded,
    route: "/groupsplit",
    getTitle: (record) => record.title || record.name || "Untitled Group",
  },
  trips: {
    label: "TripSplit",
    icon: FlightTakeoffRounded,
    route: "/tripsplit",
    getTitle: (record) => record.title || record.name || "Untitled Trip",
  },
};

const getDetailPath = (type, id) => `${activityConfig[type].route}/${id}`;

const isTripAdmin = (record, dashboard) => {
  if (
    record.isAdmin === true ||
    record.isCreator === true ||
    record.isOwner === true ||
    record.currentUserRole === "admin" ||
    record.role === "admin"
  ) return true;

  const currentUserId =
    dashboard?.currentUser?._id ||
    dashboard?.user?._id ||
    dashboard?.currentUserId;
  if (currentUserId && record.createdBy) {
    const creatorId = record.createdBy._id || record.createdBy;
    if (String(creatorId) === String(currentUserId)) return true;
  }

  return (record.members || []).some((member) => {
    const isCurrentUser =
      member.isCurrentUser ||
      (currentUserId &&
        String(member.user?._id || member.user || member._id) === String(currentUserId));
    return isCurrentUser && member.role === "admin";
  });
};

function DashboardOverview({ dashboard }) {
  const [records, setRecords] = useState(dashboard);
  const [deleteError, setDeleteError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type, record }

  useEffect(() => {
    setRecords(dashboard);
  }, [dashboard]);

  const sections = [
    {
      key: "groups",
      title: "GroupSplit History",
      // description: "Groups you created and their recorded expenses.",
      icon: GroupsRounded,
      records: records.groups || [],
      empty: "No GroupSplits created.",
      action: "/groupsplit",
    },
    {
      key: "trips",
      title: "TripSplit History",
      // description: "Trips you created or joined.",
      icon: FlightTakeoffRounded,
      records: records.trips || [],
      empty: "No TripSplits created.",
      action: "/tripsplit",
    },
    {
      key: "billSplits",
      title: "BillSplit History",
      // description: "Your saved one-off bill calculations.",
      icon: ReceiptLongRounded,
      records: records.billSplits || [],
      empty: "No BillSplits created.",
      action: "/billsplit",
    },
  ];

  // Newest first by exact timestamp. Invalid/missing timestamps sink to the bottom;
  // ties fall back to _id (ObjectIds are time-ordered) so ordering is deterministic.
  const recentActivities = useMemo(
    () =>
      [
        ...(records.billSplits || []).map((record) => ({ ...record, activityType: "billSplits" })),
        ...(records.groups || []).map((record) => ({ ...record, activityType: "groups" })),
        ...(records.trips || []).map((record) => ({ ...record, activityType: "trips" })),
      ]
        .map((activity) => ({ ...activity, activityTime: getActivityTimestamp(activity) }))
        .sort(
          (a, b) =>
            (b.activityTime ?? 0) - (a.activityTime ?? 0) ||
            String(b._id).localeCompare(String(a._id))
        )
        .slice(0, 15),
    [records]
  );

  const [featuredActivity, ...otherActivities] = recentActivities;

  const handleDelete = (type, record) => {
    setConfirmDelete({ type, record });
    setDeleteError("");
  };

  const handleConfirmDelete = async () => {
    const { type, record } = confirmDelete;
    const resourcePaths = { billSplits: "billsplits", groups: "groups", trips: "trips" };
    setDeletingId(record._id);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/${resourcePaths[type]}/${record._id}`,
        { method: "DELETE", credentials: "include" }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to delete this record.");
      setRecords((previous) => ({
        ...previous,
        [type]: previous[type].filter((item) => item._id !== record._id),
      }));
      setConfirmDelete(null);
    } catch (error) {
      setDeleteError(error.message);
      setConfirmDelete(null);
    } finally {
      setDeletingId(null);
    }
  };

  const renderFeaturedActivity = (activity) => {
    const config = activityConfig[activity.activityType];
    const Icon = config.icon;
    const names = getRecordDetails(activity.activityType, activity);
    return (
      <Link
        className="recent-featured"
        to={getDetailPath(activity.activityType, activity._id)}
        aria-label={`Open ${config.getTitle(activity)}`}
      >
        <div className="recent-featured__top">
          <span className="recent-featured__icon"><Icon /></span>
          <span className="recent-featured__type">{config.label}</span>
          {/* <span className="recent-featured__badge">Latest</span> */}
        </div>
        <div className="recent-featured__content">
          <h3>{config.getTitle(activity)}</h3>
          <p title={names.full}>{names.label}</p>
        </div>
        <div className="recent-featured__footer">
          <strong>{formatCurrency(activity.totalPaise || 0)}</strong>
          <span className="recent-featured__date">
            Last activity: {formatDateTime(activity.activityTime)}
          </span>
        </div>
      </Link>
    );
  };

  const renderActivity = (activity) => {
    const config = activityConfig[activity.activityType];
    const Icon = config.icon;
    const names = getRecordDetails(activity.activityType, activity);
    return (
      <Link
        className="recent-activity"
        key={`${activity.activityType}-${activity._id}`}
        to={getDetailPath(activity.activityType, activity._id)}
        aria-label={`Open ${config.getTitle(activity)}`}
      >
        <span className="recent-activity__icon"><Icon /></span>
        <div className="recent-activity__content">
          <span className="recent-activity__type">{config.label}</span>
          <h3>{config.getTitle(activity)}</h3>
          <p title={names.full}>{names.label}</p>
        </div>
        <div className="recent-activity__meta">
          <strong>{formatCurrency(activity.totalPaise || 0)}</strong>
          <span className="recent-activity__date">{formatDateTime(activity.activityTime)}</span>
        </div>
      </Link>
    );
  };

  return (
    <div className="dashboard-overview">
      <section className="recent-activities-section">
        <div className="overview-section__header">
          <div className="overview-section__title">
            <span className="dashboard-section-icon"><AccessTimeRounded /></span>
            <div>
              <h2>Recent Splits</h2>
              {/* <p>Your latest activity across Cashplit.</p> */}
            </div>
          </div>
        </div>
        {featuredActivity ? (
          <div className="recent-activities-layout">
            {renderFeaturedActivity(featuredActivity)}
            {otherActivities.length > 0 && (
              <div className="recent-activities-list">
                {otherActivities.map((activity) => renderActivity(activity))}
              </div>
            )}
          </div>
        ) : (
          <div className="overview-empty-state">
            <p>No recent activities yet. Start by creating your first split!</p>
          </div>
        )}
      </section>

      {deleteError && <p className="dashboard-feedback dashboard-feedback--error" role="alert">{deleteError}</p>}

      {confirmDelete && (
        <div
          className="trip-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmDelete(null);
          }}
        >
          <section
            className="trip-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
          >
            <div className="trip-card-header">
              <div className="trip-card-header-left">
                <div className="trip-card-titles">
                  <h2 id="confirm-delete-title">Delete Split?</h2>
                  <p>
                    Are you sure you want to delete{" "}
                    <strong>{activityConfig[confirmDelete.type].getTitle(confirmDelete.record)}</strong>?
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="trip-icon-btn"
                onClick={() => setConfirmDelete(null)}
                aria-label="Close"
              >
                <CloseRounded />
              </button>
            </div>
            <div className="trip-modal-actions">
              <button
                type="button"
                className="trip-btn"
                onClick={() => setConfirmDelete(null)}
                disabled={deletingId === confirmDelete.record._id}
              >
                Cancel
              </button>
              <button
                type="button"
                className="trip-btn trip-btn-danger"
                onClick={handleConfirmDelete}
                disabled={deletingId === confirmDelete.record._id}
              >
                Delete
              </button>
            </div>
          </section>
        </div>
      )}

      {sections.map(({ key, title, description, icon: Icon, records: sectionRecords, empty, action }) => (
        <section className="overview-section" key={key}>
          <div className="overview-section__header">
            <div className="overview-section__title">
              <span className="dashboard-section-icon"><Icon /></span>
              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
            </div>
            <Link
              className="overview-section__add"
              to={action}
              aria-label={`Create ${key === "groups" ? "GroupSplit" : key === "trips" ? "TripSplit" : "BillSplit"}`}
              title={`Create ${key === "groups" ? "GroupSplit" : key === "trips" ? "TripSplit" : "BillSplit"}`}
            >
              <AddRounded />
            </Link>
          </div>

          {sectionRecords.length ? (
            <div className="overview-records">
              {sectionRecords.map((record) => {
                const names = getRecordDetails(key, record);
                const canDelete = key !== "trips" || isTripAdmin(record, dashboard);
                return (
                  <article className="overview-record" key={record._id}>
                    <Link
                      className="overview-record__link"
                      to={getDetailPath(key, record._id)}
                      aria-label={`Open ${activityConfig[key].getTitle(record)}`}
                    >
                      <div className="overview-record__details">
                        <h3>{activityConfig[key].getTitle(record)}</h3>
                        <p title={names.full}>{names.label}</p>
                      </div>
                      <div className="overview-record__amount-row">
                        <strong className="overview-record__amount">
                          {formatCurrency(record.totalPaise || 0)}
                        </strong>
                        <span className="overview-record__date">
                          {formatDate(getActivityTimestamp(record))}
                        </span>
                      </div>
                    </Link>
                    {canDelete && (
                      <button
                        type="button"
                        className="overview-record__delete"
                        aria-label={`Delete ${activityConfig[key].getTitle(record)}`}
                        title="Delete record"
                        disabled={deletingId === record._id}
                        onClick={() => handleDelete(key, record)}
                      >
                        <DeleteOutlineRounded />
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="overview-empty-state overview-empty-state--compact"><p>{empty}</p></div>
          )}
        </section>
      ))}
    </div>
  );
}

export default DashboardOverview;